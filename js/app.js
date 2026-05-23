/**
 * Main application logic for Parking Shade Finder.
 */
(() => {
  let userLat = null;
  let userLng = null;
  let deferredPrompt = null;

  const btnSearch = document.getElementById('btn-search');
  const btnLocate = document.getElementById('btn-locate');
  const btnInstall = document.getElementById('btn-install');
  const departureInput = document.getElementById('departure-time');
  const radiusSelect = document.getElementById('radius-select');
  const loadingEl = document.getElementById('loading');
  const loadingText = document.getElementById('loading-text');
  const legendEl = document.getElementById('legend');

  // Initialize
  function init() {
    MapView.init();
    setDefaultDeparture();
    bindEvents();
    registerSW();
    geolocate();
  }

  function setDefaultDeparture() {
    const now = new Date();
    now.setHours(now.getHours() + 2);
    now.setMinutes(0, 0, 0);
    departureInput.value = formatDateTimeLocal(now);
  }

  function formatDateTimeLocal(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d}T${h}:${min}`;
  }

  function bindEvents() {
    btnSearch.addEventListener('click', search);
    btnLocate.addEventListener('click', geolocate);

    // Allow setting position by clicking on the map
    MapView.getMap().on('click', (e) => {
      userLat = e.latlng.lat;
      userLng = e.latlng.lng;
      MapView.setUserPosition(userLat, userLng);
    });

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      btnInstall.style.display = 'flex';
    });

    btnInstall.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      btnInstall.style.display = 'none';
    });
  }

  function geolocate() {
    if (!navigator.geolocation) {
      alert('Geolocalizzazione non supportata dal browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLat = pos.coords.latitude;
        userLng = pos.coords.longitude;
        MapView.setUserPosition(userLat, userLng);
      },
      () => {
        // Fallback: Venice, Piazzale Roma
        userLat = 45.4408;
        userLng = 12.3155;
        MapView.setUserPosition(userLat, userLng);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function search() {
    if (userLat === null || userLng === null) {
      alert('Seleziona la tua posizione sulla mappa o attiva il GPS');
      return;
    }

    const departureStr = departureInput.value;
    if (!departureStr) {
      alert('Seleziona un orario di partenza');
      return;
    }

    const departure = new Date(departureStr);
    const now = new Date();

    if (departure <= now) {
      alert('L\'ora di partenza deve essere nel futuro');
      return;
    }

    const radius = parseInt(radiusSelect.value, 10);

    showLoading('Scaricamento dati parcheggi...');
    btnSearch.disabled = true;
    MapView.clearResults();
    legendEl.style.display = 'none';

    try {
      // Fetch parking and buildings in parallel
      updateLoadingText('Scaricamento parcheggi e edifici...');
      const [parkings, buildings] = await Promise.all([
        Parking.fetch(userLat, userLng, radius),
        Buildings.fetch(userLat, userLng, radius + 100) // slightly larger radius for buildings
      ]);

      if (parkings.length === 0) {
        hideLoading();
        btnSearch.disabled = false;
        alert('Nessun parcheggio trovato nella zona. Prova ad aumentare il raggio o spostarti sulla mappa.');
        return;
      }

      // Render buildings
      MapView.renderBuildings(buildings);

      // Calculate sun positions
      updateLoadingText(`Calcolo ombre per ${parkings.length} parcheggi...`);
      const sunPositions = Sun.getPositions(userLat, userLng, now, departure, 15);

      // Score each parking
      const scored = parkings.map((p) => {
        const score = Score.calculate(p.lat, p.lng, buildings, sunPositions);
        return { ...p, score };
      });

      // Sort: best (highest shade) first
      scored.sort((a, b) => b.score - a.score);

      // Render
      MapView.renderParkings(scored);
      legendEl.style.display = 'block';

      // Fit map to results
      if (scored.length > 0) {
        const bounds = L.latLngBounds(scored.map((p) => [p.lat, p.lng]));
        bounds.extend([userLat, userLng]);
        MapView.getMap().fitBounds(bounds, { padding: [50, 50] });
      }

    } catch (err) {
      console.error('Search error:', err);
      alert('Errore durante la ricerca: ' + err.message);
    } finally {
      hideLoading();
      btnSearch.disabled = false;
    }
  }

  function showLoading(text) {
    loadingText.textContent = text || 'Calcolo in corso...';
    loadingEl.style.display = 'flex';
  }

  function updateLoadingText(text) {
    loadingText.textContent = text;
  }

  function hideLoading() {
    loadingEl.style.display = 'none';
  }

  function registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration failed:', err);
      });
    }
  }

  // Boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
