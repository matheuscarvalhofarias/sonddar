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

  // Carrega o vídeo de fundo do hero sem competir com FCP/LCP inicial
  const heroVideo = document.querySelector('.hero-video[data-src]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  if (heroVideo && !reducedMotion && !saveData) {
    let loaded = false;
    const loadHeroVideo = () => {
      if (loaded) return;
      loaded = true;
      heroVideo.src = heroVideo.getAttribute('data-src') || '';
      heroVideo.load();
      heroVideo.play().catch(() => {});
    };
    const triggerEvents = ['pointerdown', 'scroll', 'keydown', 'mousemove', 'touchstart'];
    const onFirstSignal = () => {
      triggerEvents.forEach((ev) => window.removeEventListener(ev, onFirstSignal));
      loadHeroVideo();
    };
    triggerEvents.forEach((ev) => window.addEventListener(ev, onFirstSignal, { passive: true, once: true }));
    window.addEventListener('load', () => {
      window.setTimeout(loadHeroVideo, 350);
    }, { once: true });
  }
})();

// Globo 3D (Mapbox Standard sem fundo) carregado sob demanda ao interagir/aproximar da seção
(() => {
  const el = document.getElementById('intro-globe');
  const section = document.getElementById('solucoes') || el;
  if (!el) return;

  let mapboxRequested = false;

  const loadMapboxAssets = () => {
    const cssPromise = new Promise((resolve) => {
      const existing = document.querySelector('link[data-mapbox-css]');
      if (existing) {
        resolve();
        return;
      }
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.css';
      link.setAttribute('data-mapbox-css', '');
      link.onload = () => resolve();
      link.onerror = () => resolve();
      const mainCss = document.querySelector('link[href="styles.css"]');
      if (mainCss && mainCss.parentNode) {
        mainCss.parentNode.insertBefore(link, mainCss);
      } else {
        document.head.insertBefore(link, document.head.firstChild);
      }
    });

    const jsPromise = typeof window.mapboxgl !== 'undefined'
      ? Promise.resolve()
      : new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.9.4/mapbox-gl.js';
          script.async = true;
          script.onload = () => resolve();
          script.onerror = reject;
          document.head.appendChild(script);
        });

    return Promise.all([cssPromise, jsPromise]);
  };

  const bootGlobe = () => {
    if (mapboxRequested) return;
    mapboxRequested = true;
    loadMapboxAssets().then(() => {
      if (typeof mapboxgl !== 'undefined') initGlobe();
    }).catch(() => {
      mapboxRequested = false;
    });
  };

  const onUserScrollIntent = () => {
    ['scroll', 'wheel', 'touchstart'].forEach((ev) => window.removeEventListener(ev, onUserScrollIntent));
    bootGlobe();
  };
  ['scroll', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, onUserScrollIntent, { passive: true, once: true }));

  if (window.location.hash === '#solucoes') {
    bootGlobe();
  } else if ('IntersectionObserver' in window) {
    const loaderObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loaderObserver.disconnect();
          bootGlobe();
        }
      },
      { rootMargin: '120px 0px' }
    );
    loaderObserver.observe(el);
  } else {
    window.addEventListener('load', bootGlobe, { once: true });
  }

  function initGlobe() {
  const stage = document.querySelector('[data-globe-stage]');
  const toggleBtn = document.querySelector('[data-globe-toggle]');
  const resetBtn = document.querySelector('[data-globe-reset]');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Trajeto fictício em Brasília (Asa Sul -> Eixo Monumental)
  const routeCoords = [
    [-47.8976, -15.8068], // Onde o alarme foi disparado
    [-47.8952, -15.8034],
    [-47.8926, -15.7995],
    [-47.8902, -15.7962],
    [-47.8878, -15.7932],
    [-47.8848, -15.7918],
    [-47.8812, -15.7924],
    [-47.8784, -15.7938]  // Posição atual do veículo
  ];
  const alarmCoords = routeCoords[0];
  const vehicleCoords = routeCoords[routeCoords.length - 1];

  const routeBounds = routeCoords.reduce(
    (bounds, coord) => bounds.extend(coord),
    new mapboxgl.LngLatBounds(routeCoords[0], routeCoords[0])
  );

  const getGlobeZoom = () => {
    const size = Math.min(el.clientWidth || 500, el.clientHeight || 500);
    return Math.max(0.7, Math.min(1.65, Math.log2((0.82 * size * Math.PI) / 512)));
  };

  mapboxgl.accessToken = 'pk.eyJ1IjoibWF0aGV1c2ZmYXJpYXMtOTgiLCJhIjoiY213NDNtNGJyMDBkODJ5cG1vOXdtbW01eiJ9.OosGL1cctbtPaUzj89vBbw';

  const map = new mapboxgl.Map({
    container: el,
    style: 'mapbox://styles/mapbox/standard',
    config: { basemap: { lightPreset: 'day' } },
    projection: 'globe',
    center: [-47.8825, -12],
    zoom: getGlobeZoom(),
    pitch: 8,
    scrollZoom: false,
    boxZoom: false,
    doubleClickZoom: false,
    touchZoomRotate: false,
    dragRotate: false,
    dragPan: window.matchMedia('(pointer: fine)').matches,
    canvasContextAttributes: { antialias: true, alpha: true },
    attributionControl: { compact: true }
  });

  let isZoomed = false;
  let userPaused = reducedMotionQuery.matches;
  let isInteracting = false;
  let isInView = false;
  let rafId = 0;
  let lastFrame = 0;
  const degreesPerSecond = 8;

  const setRouteVisibility = (visible) => {
    if (map.getLayer('alarm-route-glow')) {
      map.setPaintProperty('alarm-route-glow', 'line-opacity', visible ? 0.3 : 0);
    }
    if (map.getLayer('alarm-route-dots')) {
      map.setPaintProperty('alarm-route-dots', 'line-opacity', visible ? 1 : 0);
    }
  };

  const setupGlobeAndRoute = () => {
    map.setFog(null);

    if (!map.getSource('alarm-route')) {
      map.addSource('alarm-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: routeCoords
          }
        }
      });
    }

    if (!map.getLayer('alarm-route-glow')) {
      map.addLayer({
        id: 'alarm-route-glow',
        type: 'line',
        source: 'alarm-route',
        slot: 'top',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#2fb3ec',
          'line-width': 10,
          'line-blur': 5,
          'line-opacity': isZoomed ? 0.3 : 0,
          'line-opacity-transition': { duration: 450 }
        }
      });
    }

    if (!map.getLayer('alarm-route-dots')) {
      map.addLayer({
        id: 'alarm-route-dots',
        type: 'line',
        source: 'alarm-route',
        slot: 'top',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#0087cd',
          'line-width': 4.5,
          'line-dasharray': [0.1, 2.2],
          'line-opacity': isZoomed ? 1 : 0,
          'line-opacity-transition': { duration: 450 }
        }
      });
    }
  };

  map.on('style.load', setupGlobeAndRoute);
  map.on('load', () => {
    map.resize();
    if (!isZoomed) map.setZoom(getGlobeZoom());
    map.setFog(null);
    setRouteVisibility(isZoomed);
    syncSpin();
  });

  // Marcador 1: Ponto onde o alarme foi disparado (adicionado apenas ao aproximar)
  const alarmEl = document.createElement('div');
  alarmEl.className = 'sonddar-alarm-marker';
  alarmEl.innerHTML =
    '<span class="sonddar-alarm-label"><i aria-hidden="true">!</i>Alarme disparado</span>' +
    '<span class="sonddar-alarm-dot" aria-hidden="true"><span></span></span>';
  const alarmMarker = new mapboxgl.Marker({ element: alarmEl, anchor: 'bottom' })
    .setLngLat(alarmCoords);

  // Marcador 2: Pin oficial da Sonddar (no globo exibe "Clique para localizar")
  const markerEl = document.createElement('button');
  markerEl.type = 'button';
  markerEl.className = 'sonddar-vehicle-marker';
  markerEl.setAttribute('aria-label', 'Clique para localizar seu veículo');
  markerEl.innerHTML =
    '<span class="sonddar-vehicle-label"><i aria-hidden="true"></i><span data-vehicle-text>Clique para localizar</span></span>' +
    '<span class="sonddar-pin-wrap">' +
    '<span class="sonddar-pin-pulse" aria-hidden="true"></span>' +
    '<span class="sonddar-pin-core" aria-hidden="true"></span>' +
    '<img class="sonddar-pin-img" src="assets/sonddar-pin.png" alt="" width="42" height="62" decoding="async">' +
    '</span>';
  const vehicleTextEl = markerEl.querySelector('[data-vehicle-text]');

  new mapboxgl.Marker({ element: markerEl, anchor: 'bottom' })
    .setLngLat(vehicleCoords)
    .addTo(map);

  const updateToggleLabel = () => {
    if (!toggleBtn) return;
    toggleBtn.textContent = userPaused ? 'Girar globo' : 'Pausar rotação';
  };
  updateToggleLabel();

  const stopSpin = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrame = 0;
  };

  const spinFrame = (now) => {
    if (isZoomed || userPaused || isInteracting || !isInView) {
      stopSpin();
      return;
    }
    if (lastFrame) {
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      const center = map.getCenter();
      let nextLng = center.lng - degreesPerSecond * dt;
      if (nextLng < -180) nextLng += 360;
      map.jumpTo({ center: [nextLng, center.lat] });
    }
    lastFrame = now;
    rafId = requestAnimationFrame(spinFrame);
  };

  const syncSpin = () => {
    if (!isZoomed && !userPaused && !isInteracting && isInView) {
      if (!rafId) rafId = requestAnimationFrame(spinFrame);
    } else {
      stopSpin();
    }
  };

  const getZoomPadding = () => {
    const compact = (el.clientWidth || 500) < 420;
    return compact
      ? { top: 88, bottom: 54, left: 50, right: 50 }
      : { top: 112, bottom: 72, left: 78, right: 78 };
  };

  const zoomToVehicle = () => {
    if (isZoomed) return;
    isZoomed = true;
    stopSpin();

    if (stage) stage.classList.add('is-zoomed');
    if (toggleBtn) toggleBtn.hidden = true;
    if (resetBtn) resetBtn.hidden = false;
    if (vehicleTextEl) vehicleTextEl.textContent = 'Seu veículo · Agora';
    alarmMarker.addTo(map);
    requestAnimationFrame(() => alarmEl.classList.add('is-visible'));
    setRouteVisibility(true);

    map.fitBounds(routeBounds, {
      padding: getZoomPadding(),
      pitch: 48,
      bearing: -14,
      maxZoom: 14.4,
      duration: reducedMotionQuery.matches ? 0 : 2500,
      essential: true
    });
  };

  const resetToGlobe = () => {
    if (!isZoomed) return;
    isZoomed = false;

    if (stage) stage.classList.remove('is-zoomed');
    if (toggleBtn) toggleBtn.hidden = false;
    if (resetBtn) resetBtn.hidden = true;
    if (vehicleTextEl) vehicleTextEl.textContent = 'Clique para localizar';
    alarmEl.classList.remove('is-visible');
    alarmMarker.remove();
    setRouteVisibility(false);

    map.flyTo({
      center: [-47.8825, -12],
      zoom: getGlobeZoom(),
      pitch: 8,
      bearing: 0,
      duration: reducedMotionQuery.matches ? 0 : 1700,
      essential: true
    });

    map.once('moveend', () => {
      if (!isZoomed) syncSpin();
    });
  };

  // Detecta clique simples (sem confundir com arraste para girar o globo)
  let downPos = null;
  el.addEventListener('pointerdown', (event) => {
    downPos = { x: event.clientX, y: event.clientY };
  });
  el.addEventListener('pointerup', (event) => {
    if (!downPos || isZoomed) return;
    const dist = Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y);
    downPos = null;
    if (dist < 6) zoomToVehicle();
  });

  markerEl.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!isZoomed) zoomToVehicle();
  });
  if (resetBtn) resetBtn.addEventListener('click', resetToGlobe);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isZoomed) resetToGlobe();
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      updateToggleLabel();
      syncSpin();
    });
  }

  const releaseInteraction = () => {
    if (!isInteracting) return;
    isInteracting = false;
    syncSpin();
  };

  map.on('mousedown', () => { isInteracting = true; syncSpin(); });
  map.on('touchstart', () => { isInteracting = true; syncSpin(); });
  map.on('dragend', releaseInteraction);
  window.addEventListener('pointerup', releaseInteraction, { passive: true });
  window.addEventListener('resize', () => {
    map.resize();
    if (isZoomed) {
      map.fitBounds(routeBounds, {
        padding: getZoomPadding(),
        pitch: 48,
        bearing: -14,
        maxZoom: 14.4,
        duration: 0
      });
    } else {
      map.setZoom(getGlobeZoom());
    }
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        if (isInView) map.resize();
        syncSpin();
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
  } else {
    isInView = true;
    map.on('load', syncSpin);
  }
  }
})();

// Copiar credenciais da conta de teste grátis (Web e App Gconnect)
(() => {
  const buttons = document.querySelectorAll('[data-copy]');
  const statusEl = document.querySelector('[data-copy-status]');
  if (!buttons.length) return;

  const fallbackCopy = (text) => {
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  };

  buttons.forEach((btn) => {
    let timer = 0;
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy') || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(value);
        } else {
          fallbackCopy(value);
        }
      } catch {
        fallbackCopy(value);
      }

      btn.textContent = 'Copiado!';
      btn.classList.add('is-copied');
      if (statusEl) statusEl.textContent = `Copiado: ${value}`;

      clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.textContent = 'Copiar';
        btn.classList.remove('is-copied');
      }, 1800);
    });
  });
})();

// Formulário de contato: validação após interação (:user-invalid + ARIA) e envio via WhatsApp
(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const statusEl = form.querySelector('[data-form-status]');
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const fields = [...form.querySelectorAll('input, textarea')];

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const syncField = (el, forceShow = false) => {
    const isInvalid = supportsUserInvalid
      ? (forceShow ? !el.validity.valid : el.matches(':user-invalid'))
      : (forceShow || el.classList.contains('user-invalid-fallback')) && !el.validity.valid;

    if (!supportsUserInvalid) {
      el.classList.toggle('user-invalid-fallback', isInvalid);
    }
    el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
    linkError(el, isInvalid);
  };

  fields.forEach((el) => {
    el.addEventListener('blur', () => {
      if (el.value.trim() !== '') syncField(el, !supportsUserInvalid);
    });
    el.addEventListener('input', () => {
      if (el.getAttribute('aria-invalid') === 'true') syncField(el, !supportsUserInvalid);
    });
    el.addEventListener('invalid', () => {
      syncField(el, true);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      fields.forEach((el) => syncField(el, true));
      const firstInvalid = fields.find((el) => !el.validity.valid);
      if (firstInvalid) firstInvalid.focus();
      if (statusEl) statusEl.textContent = 'Revise os campos destacados antes de enviar.';
      return;
    }

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();

    const text = [
      'Olá, vim pelo site da Sonddar Sat!',
      `Nome: ${name}`,
      `Telefone: ${phone}`,
      `E-mail: ${email}`,
      `Mensagem: ${message}`
    ].join('\n');

    const url = `https://api.whatsapp.com/send?phone=5561983473738&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');

    if (statusEl) statusEl.textContent = 'Abrindo conversa no WhatsApp com seus dados.';
    form.reset();
    fields.forEach((el) => {
      el.classList.remove('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
    });
  });
})();
