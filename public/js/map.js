let activeMap = null;
function renderMuseumMap(museum) {
  setTimeout(() => {
    if (!museum || !museum.lat || !museum.lng) return;
    if (activeMap) activeMap.remove();
    activeMap = L.map('museumMap').setView([museum.lat, museum.lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(activeMap);
    L.marker([museum.lat, museum.lng]).addTo(activeMap).bindPopup(museum.name).openPopup();
    activeMap.invalidateSize();
  }, 200);
}
