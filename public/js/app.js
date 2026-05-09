const state = { q: '', page: 1, source: 'both', hasImage: false, totalPages: 1, lastResults: [] };
const $ = id => document.getElementById(id);
let debounceTimer = null;

function showAlert(message, type = 'danger') {
  $('alertArea').innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
}

function clearAlert() {
  $('alertArea').innerHTML = '';
}

function updateFavoriteCount() {
  $('favoriteCount').textContent = Favorites.all().length;
}

function placeholderImage() {
  return 'https://placehold.co/600x400?text=No+Image';
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;'
  }[c]));
}

function cardTemplate(item, removable = false) {
  const badge = item.source === 'met' ? 'MET' : 'HARVARD';
  const badgeClass = item.source === 'met' ? 'bg-danger' : 'bg-success';

  return `<div class="col-sm-6 col-lg-4 col-xl-3">
    <div class="card art-card h-100" data-source="${item.source}" data-id="${item.id}">
      <img class="card-img-top art-img" src="${item.image || placeholderImage()}" alt="${escapeHtml(item.title)}">
      <div class="card-body d-flex flex-column">
        <div class="mb-2">
          <span class="badge ${badgeClass} source-badge">${badge}</span>
        </div>
        <h5 class="card-title fs-6">${escapeHtml(item.title)}</h5>
        <p class="card-text small text-muted mb-3">
          ${escapeHtml(item.artist)}<br>
          ${escapeHtml(item.date)}
        </p>
        ${
          removable
            ? `<button class="btn btn-sm btn-outline-danger mt-auto remove-fav" data-source="${item.source}" data-id="${item.id}">Remove from Favorites</button>`
            : `<button class="btn btn-sm btn-primary mt-auto view-detail">View Details</button>`
        }
      </div>
    </div>
  </div>`;
}

function showLoading() {
  $('loadingArea').classList.remove('d-none');
  $('loadingArea').innerHTML = Array.from({ length: 8 }, () => `
    <div class="col-sm-6 col-lg-4 col-xl-3">
      <div class="card">
        <div class="skeleton skeleton-img"></div>
        <div class="card-body">
          <div class="skeleton rounded mb-2" style="height:20px"></div>
          <div class="skeleton rounded mb-2" style="height:16px;width:70%"></div>
          <div class="skeleton rounded" style="height:32px"></div>
        </div>
      </div>
    </div>
  `).join('');

  $('resultsGrid').innerHTML = '';
  $('emptyState').classList.add('d-none');
}

function hideLoading() {
  $('loadingArea').classList.add('d-none');
}

async function runSearch(page = 1) {
  clearAlert();

  state.q = $('searchInput').value.trim();
  state.source = $('sourceSelect').value;
  state.hasImage = $('hasImageCheck').checked;
  state.page = page;

  if (!state.q) {
    showAlert('Please enter a search term.', 'warning');
    return;
  }

  showLoading();

  try {
    const data = await Api.search(state);
    state.totalPages = data.totalPages || 1;
    state.lastResults = data.results || [];

    renderResults(data);

    if (data.warnings && data.warnings.length) {
      showAlert(data.warnings.join(' '), 'warning');
    }
  } catch (err) {
    $('resultsGrid').innerHTML = '';
    $('pagination').classList.add('d-none');
    showAlert(err.message);
  } finally {
    hideLoading();
  }
}

function renderResults(data) {
  const results = data.results || [];

  if ($('result-count')) {
    $('result-count').textContent = `${data.total || results.length} results found`;
  }

  $('resultsGrid').innerHTML = results.map(item => cardTemplate(item)).join('');

  $('emptyState').classList.toggle('d-none', results.length !== 0);
  $('pagination').classList.toggle('d-none', results.length === 0);

  $('pageIndicator').textContent = `Page ${data.page} of ${data.totalPages}`;
  $('prevBtn').disabled = data.page <= 1;
  $('nextBtn').disabled = data.page >= data.totalPages;
}

async function showDetail(source, id) {
  clearAlert();

  $('searchView').classList.add('d-none');
  $('favoritesView').classList.add('d-none');
  $('detailView').classList.remove('d-none');

  $('detailView').innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-border text-primary"></div>
      <p class="mt-3">Loading artwork details...</p>
    </div>
  `;

  try {
    const art = await Api.artwork(source, id);
    const isFav = Favorites.exists(art.source, art.id);

    $('detailView').innerHTML = `
      <button id="backToResults" class="btn btn-outline-secondary mb-3">Back to Results</button>

      <div class="card shadow-sm overflow-hidden">
        <div class="card-body">
          <div class="row g-4 align-items-start">
            <div class="col-lg-5">
              <img class="img-fluid rounded detail-img w-100" src="${art.image || placeholderImage()}" alt="${escapeHtml(art.title)}">
            </div>

            <div class="col-lg-7">
              <h2 class="mb-2">${escapeHtml(art.title)}</h2>
              <p class="text-muted mb-3">${escapeHtml(art.museum.name)}</p>

              <ul class="nav nav-tabs mb-3" id="detailTabs" role="tablist">
                <li class="nav-item">
                  <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#overviewTab" type="button">Overview</button>
                </li>
                <li class="nav-item">
                  <button class="nav-link" data-bs-toggle="tab" data-bs-target="#bioTab" type="button">Biography</button>
                </li>
                <li class="nav-item">
                  <button class="nav-link" data-bs-toggle="tab" data-bs-target="#relatedTab" type="button">Related Works</button>
                </li>
                <li class="nav-item">
                  <button class="nav-link" id="locationTabBtn" data-bs-toggle="tab" data-bs-target="#locationTab" type="button">Museum Location</button>
                </li>
              </ul>

              <div class="tab-content">
                <div class="tab-pane fade show active" id="overviewTab">
                  <dl class="row">
                    <dt class="col-sm-4">Artist</dt>
                    <dd class="col-sm-8">${escapeHtml(art.artist)}</dd>

                    <dt class="col-sm-4">Date</dt>
                    <dd class="col-sm-8">${escapeHtml(art.date)}</dd>

                    <dt class="col-sm-4">Medium</dt>
                    <dd class="col-sm-8">${escapeHtml(art.medium)}</dd>

                    <dt class="col-sm-4">Dimensions</dt>
                    <dd class="col-sm-8">${escapeHtml(art.dimensions)}</dd>
                  </dl>

                  ${art.url ? `<a href="${art.url}" target="_blank" class="btn btn-outline-primary me-2">Museum Page</a>` : ''}

                  <button id="favoriteBtn" class="btn ${isFav ? 'btn-danger' : 'btn-primary'}">
                    ${isFav ? 'Remove from Favorites' : 'Add to Favorites'}
                  </button>
                </div>

                <div class="tab-pane fade" id="bioTab">
                  <div id="bioContent" class="py-3">
                    <div class="spinner-border spinner-border-sm"></div> Loading biography...
                  </div>
                </div>

                <div class="tab-pane fade" id="relatedTab">
                  <div id="relatedContent" class="row g-4 py-3">
                    <div class="col-12">
                      <div class="spinner-border spinner-border-sm"></div> Loading related works...
                    </div>
                  </div>
                </div>

                <div class="tab-pane fade" id="locationTab">
                  <div class="py-3">
                    <h4>${escapeHtml(art.museum.name)}</h4>
                    <p class="text-muted mb-3">${escapeHtml(art.museum.address || 'Address unavailable')}</p>
                    <div id="museumMap"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    $('backToResults').onclick = () => {
      $('detailView').classList.add('d-none');
      $('searchView').classList.remove('d-none');
    };

    $('favoriteBtn').onclick = () => {
      if (Favorites.exists(art.source, art.id)) {
        Favorites.remove(art.source, art.id);
        $('favoriteBtn').className = 'btn btn-primary';
        $('favoriteBtn').textContent = 'Add to Favorites';
      } else {
        Favorites.add(art);
        $('favoriteBtn').className = 'btn btn-danger';
        $('favoriteBtn').textContent = 'Remove from Favorites';
      }

      updateFavoriteCount();
    };

    loadBiography(art.artist);
    loadRelatedWorks(art.artist, art.source, art.id);

    $('locationTabBtn').addEventListener('shown.bs.tab', () => {
      renderMuseumMap(art.museum);
    });

  } catch (err) {
    showAlert(err.message);
  }
}

async function loadBiography(artist) {
  const bio = await Api.artist(artist);

  $('bioContent').innerHTML = `
    <h4>${escapeHtml(bio.title || artist)}</h4>
    <p>${escapeHtml(bio.extract)}</p>
    ${bio.url ? `<a href="${bio.url}" target="_blank" class="btn btn-outline-primary">Read full Wikipedia article</a>` : ''}
  `;
}

async function loadRelatedWorks(artist, currentSource, currentId) {
  const works = await Api.relatedWorks(artist);
  const filtered = works.filter(w => !(w.source === currentSource && String(w.id) === String(currentId)));

  $('relatedContent').innerHTML = filtered.length
    ? filtered.map(w => cardTemplate(w)).join('')
    : '<div class="col-12"><p class="text-muted">No related works found.</p></div>';
}

function showFavorites() {
  $('searchView').classList.add('d-none');
  $('detailView').classList.add('d-none');
  $('favoritesView').classList.remove('d-none');

  const items = Favorites.all();

  $('favoritesGrid').innerHTML = items.map(item => cardTemplate(item, true)).join('');
  $('favoritesEmpty').classList.toggle('d-none', items.length > 0);
}

$('searchForm').addEventListener('submit', e => {
  e.preventDefault();
  runSearch(1);
});

$('searchInput').addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    if ($('searchInput').value.trim().length >= 2) runSearch(1);
  }, 300);
});

$('sourceSelect').addEventListener('change', () => {
  if (state.q || $('searchInput').value.trim()) runSearch(1);
});

$('hasImageCheck').addEventListener('change', () => {
  if (state.q || $('searchInput').value.trim()) runSearch(1);
});

$('prevBtn').onclick = () => runSearch(Math.max(state.page - 1, 1));
$('nextBtn').onclick = () => runSearch(state.page + 1);

$('showFavoritesBtn').onclick = showFavorites;

$('showSearchBtn').onclick = () => {
  $('favoritesView').classList.add('d-none');
  $('detailView').classList.add('d-none');
  $('searchView').classList.remove('d-none');
};

$('backToSearchFromFav').onclick = () => $('showSearchBtn').click();

document.body.addEventListener('click', e => {
  const removeBtn = e.target.closest('.remove-fav');

  if (removeBtn) {
    e.stopPropagation();
    Favorites.remove(removeBtn.dataset.source, removeBtn.dataset.id);
    updateFavoriteCount();
    showFavorites();
    return;
  }

  const card = e.target.closest('.art-card');

  if (card && !removeBtn) {
    showDetail(card.dataset.source, card.dataset.id);
  }
});

updateFavoriteCount();