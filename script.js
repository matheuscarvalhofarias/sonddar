(() => {
  const header = document.querySelector('[data-header]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const year = document.querySelector('[data-year]');

  if (year) year.textContent = String(new Date().getFullYear());

  const updateHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const closeMenu = () => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
  };

  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      menu.classList.toggle('is-open', !isOpen);
    });
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
  }
})();

// Mini mapa do hero: Brasília, rota monitorada (MapLibre + CARTO dark, sem chave)
(() => {
  const el = document.getElementById('mini-map');
  if (!el || typeof maplibregl === 'undefined') return;
  const route = [
    [-47.9297, -15.7801], [-47.9150, -15.7720], [-47.8980, -15.7760],
    [-47.8825, -15.7620], [-47.8680, -15.7480], [-47.8520, -15.7350]
  ];
  const map = new maplibregl.Map({
    container: el,
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    center: [-47.8900, -15.7570],
    zoom: 11.4,
    interactive: false,
    attributionControl: { compact: true }
  });
  map.on('load', () => {
    map.addSource('rota', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: route } } });
    map.addLayer({ id: 'rota', type: 'line', source: 'rota',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#2fb3ec', 'line-width': 2.5, 'line-dasharray': [0.1, 1.6] } });
    const pin = document.createElement('div');
    pin.className = 'vehicle-pin';
    new maplibregl.Marker({ element: pin }).setLngLat(route[route.length - 1]).addTo(map);
    new maplibregl.Marker({ color: '#e9f1f2', scale: 0.55 }).setLngLat(route[0]).addTo(map);
  });
})();
