const Api = {
  async search({ q, page = 1, source = 'both', hasImage = false }) {
    const params = new URLSearchParams({ q, page, source, hasImage });
    const res = await fetch(`/api/search?${params}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Search failed');
    return data;
  },
  async artwork(source, id) {
    const res = await fetch(`/api/artwork/${source}/${id}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Artwork request failed');
    return data;
  },
  async artist(name) {
    const res = await fetch(`/api/artist/${encodeURIComponent(name)}`);
    return res.json();
  },
  async relatedWorks(name) {
    const res = await fetch(`/api/artist/${encodeURIComponent(name)}/works`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Related works request failed');
    return data.results || [];
  }
};
