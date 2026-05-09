const Favorites = {
  key: 'artExplorerFavorites',
  all() {
    try { return JSON.parse(localStorage.getItem(this.key)) || []; }
    catch { return []; }
  },
  save(items) { localStorage.setItem(this.key, JSON.stringify(items)); },
  exists(source, id) { return this.all().some(item => item.source === source && String(item.id) === String(id)); },
  add(artwork) {
    const items = this.all();
    if (!this.exists(artwork.source, artwork.id)) {
      items.push(artwork);
      this.save(items);
    }
  },
  toggle(artwork) {
    if (this.exists(artwork.source, artwork.id)) {
      this.remove(artwork.source, artwork.id);
      return false;
    } else {
      this.add(artwork);
      return true;
    }
  },
  remove(source, id) { this.save(this.all().filter(item => !(item.source === source && String(item.id) === String(id)))); }
};
