const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;
const HARVARD_API_KEY = process.env.HARVARD_API_KEY;
const PAGE_SIZE = 12;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function cleanText(value, fallback = 'Unknown') {
  if (!value || String(value).trim() === '') return fallback;
  return String(value).trim();
}

function metMuseumInfo() {
  return {
    name: 'The Metropolitan Museum of Art',
    lat: 40.7794,
    lng: -73.9632,
    address: '1000 5th Ave, New York, NY 10028'
  };
}

function harvardMuseumInfo() {
  return {
    name: 'Harvard Art Museums',
    lat: 42.3744,
    lng: -71.1143,
    address: '32 Quincy St, Cambridge, MA 02138'
  };
}

function normalizeMetObject(obj) {
  return {
    source: 'met',
    id: obj.objectID,
    title: cleanText(obj.title, 'Untitled'),
    artist: cleanText(obj.artistDisplayName || obj.artistAlphaSort, 'Unknown artist'),
    date: cleanText(obj.objectDate, 'Unknown date'),
    medium: cleanText(obj.medium, 'Unknown medium'),
    dimensions: cleanText(obj.dimensions, 'Unknown dimensions'),
    image: obj.primaryImageSmall || obj.primaryImage || '',
    url: obj.objectURL || '',
    museum: metMuseumInfo()
  };
}

function normalizeHarvardObject(obj) {
  const image = obj.primaryimageurl || (obj.images && obj.images[0] && obj.images[0].baseimageurl) || '';
  const artist = obj.people && obj.people.length ? obj.people.map(p => p.name).join(', ') : obj.person || '';
  return {
    source: 'harvard',
    id: obj.id,
    title: cleanText(obj.title, 'Untitled'),
    artist: cleanText(artist, 'Unknown artist'),
    date: cleanText(obj.dated || obj.datebegin || obj.century, 'Unknown date'),
    medium: cleanText(obj.medium || obj.technique, 'Unknown medium'),
    dimensions: cleanText(obj.dimensions, 'Unknown dimensions'),
    image,
    url: obj.url || '',
    museum: harvardMuseumInfo()
  };
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'CSCI571-ArtExplorer/1.0' } });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

async function searchMet(q, page, hasImage) {
  const params = new URLSearchParams({ q });
  if (hasImage === 'true') params.set('hasImages', 'true');
  const data = await fetchJson(`https://collectionapi.metmuseum.org/public/collection/v1/search?${params}`);
  const ids = data.objectIDs || [];
  const start = (page - 1) * PAGE_SIZE;
  const pageIds = ids.slice(start, start + PAGE_SIZE);
  const detailResults = await Promise.allSettled(
    pageIds.map(id => fetchJson(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`))
  );
  let items = detailResults
    .filter(r => r.status === 'fulfilled')
    .map(r => normalizeMetObject(r.value));
  if (hasImage === 'true') items = items.filter(item => item.image);
  return { items, total: ids.length };
}

async function searchHarvard(q, page, hasImage) {
  if (!HARVARD_API_KEY) return { items: [], total: 0, warning: 'Missing HARVARD_API_KEY on server.' };
  const params = new URLSearchParams({ keyword: q, apikey: HARVARD_API_KEY, size: String(PAGE_SIZE), page: String(page) });
  if (hasImage === 'true') params.set('hasimage', '1');
  const data = await fetchJson(`https://api.harvardartmuseums.org/object?${params}`);
  return {
    items: (data.records || []).map(normalizeHarvardObject),
    total: data.info ? data.info.totalrecords : 0
  };
}

app.get('/api/search', async (req, res) => {
  try {
    const q = cleanText(req.query.q, '');
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const source = req.query.source || 'both';
    const hasImage = req.query.hasImage === 'true' ? 'true' : 'false';

    if (!q) return res.status(400).json({ error: 'Search query is required.' });

    let results = [];
    let total = 0;
    const warnings = [];

    if (source === 'met' || source === 'both') {
      const met = await searchMet(q, page, hasImage);
      results = results.concat(met.items);
      total += met.total;
      if (met.warning) warnings.push(met.warning);
    }

    if (source === 'harvard' || source === 'both') {
      const harvard = await searchHarvard(q, page, hasImage);
      results = results.concat(harvard.items);
      total += harvard.total;
      if (harvard.warning) warnings.push(harvard.warning);
    }

    res.json({ page, pageSize: PAGE_SIZE, total, totalPages: Math.max(Math.ceil(total / PAGE_SIZE), 1), results, warnings });
  } catch (err) {
    res.status(500).json({ error: 'Unable to search artworks right now.', details: err.message });
  }
});

app.get('/api/artwork/:source/:id', async (req, res) => {
  try {
    const { source, id } = req.params;
    if (source === 'met') {
      const data = await fetchJson(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
      return res.json(normalizeMetObject(data));
    }
    if (source === 'harvard') {
      if (!HARVARD_API_KEY) return res.status(500).json({ error: 'Missing HARVARD_API_KEY on server.' });
      const data = await fetchJson(`https://api.harvardartmuseums.org/object/${id}?apikey=${HARVARD_API_KEY}`);
      return res.json(normalizeHarvardObject(data));
    }
    res.status(400).json({ error: 'Invalid source.' });
  } catch (err) {
    res.status(500).json({ error: 'Unable to fetch artwork details.', details: err.message });
  }
});

app.get('/api/artist/:name', async (req, res) => {
  try {
    const name = req.params.name;
    if (!name || name === 'Unknown artist') return res.json({ title: name, extract: 'No artist biography available.', url: '' });
    const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`);
    res.json({ title: data.title || name, extract: data.extract || 'No biography found on Wikipedia.', url: data.content_urls?.desktop?.page || '' });
  } catch (err) {
    res.json({ title: req.params.name, extract: 'No biography found on Wikipedia.', url: '' });
  }
});

app.get('/api/artist/:name/works', async (req, res) => {
  try {
    const name = req.params.name;
    const met = await searchMet(name, 1, 'true').catch(() => ({ items: [] }));
    const harvard = await searchHarvard(name, 1, 'true').catch(() => ({ items: [] }));
    res.json({ results: [...met.items, ...harvard.items].slice(0, 12) });
  } catch (err) {
    res.status(500).json({ error: 'Unable to fetch related works.', details: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Art Explorer running on port ${PORT}`);
});
