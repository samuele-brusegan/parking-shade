/**
 * Map initialization and rendering with Leaflet.
 */
const MapView = (() => {
  let map = null;
  let userMarker = null;
  let resultsLayer = null;
  let buildingsLayer = null;

  const DARK_TILES = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>';

  function init() {
    map = L.map('map', {
      zoomControl: false,
      attributionControl: true
    }).setView([45.4408, 12.3155], 15); // Default: Venice

    L.tileLayer(DARK_TILES, {
      attribution: TILE_ATTR,
      maxZoom: 19,
      subdomains: 'abcd'
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    resultsLayer = L.layerGroup().addTo(map);
    buildingsLayer = L.layerGroup().addTo(map);

    return map;
  }

  function setUserPosition(lat, lng) {
    if (userMarker) map.removeLayer(userMarker);

    userMarker = L.circleMarker([lat, lng], {
      radius: 8,
      fillColor: '#4fc3f7',
      fillOpacity: 1,
      color: '#fff',
      weight: 2
    }).addTo(map).bindPopup('📍 La tua posizione');

    map.setView([lat, lng], 16);
  }

  function clearResults() {
    resultsLayer.clearLayers();
    buildingsLayer.clearLayers();
  }

  /**
   * Render scored parking spots on the map.
   * @param {Array} parkings - [{lat, lng, name, type, score, polygon}]
   */
  function renderParkings(parkings) {
    resultsLayer.clearLayers();

    for (const p of parkings) {
      const color = Score.toColor(p.score);
      const pct = Math.round(p.score * 100);

      // Render polygon if available
      if (p.polygon && p.polygon.length >= 3) {
        L.polygon(p.polygon, {
          color: color,
          weight: 2,
          fillColor: color,
          fillOpacity: 0.25
        }).addTo(resultsLayer);
      }

      // Marker at centroid
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: 12,
        fillColor: color,
        fillOpacity: 0.9,
        color: '#fff',
        weight: 2
      }).addTo(resultsLayer);

      marker.bindPopup(`
        <div class="parking-popup">
          <div class="parking-name">${p.name}</div>
          <div class="parking-type">${p.type}</div>
          <div class="shade-percent" style="color:${color}">${pct}%</div>
          <div class="shade-label">copertura ombra</div>
        </div>
      `);

      // Label on marker
      marker.bindTooltip(`${pct}%`, {
        permanent: true,
        direction: 'center',
        className: 'shade-tooltip'
      });
    }
  }

  /**
   * Render building footprints (optional, for debug/visualization).
   */
  function renderBuildings(buildings) {
    buildingsLayer.clearLayers();
    for (const b of buildings) {
      L.polygon(b.polygon, {
        color: '#555',
        weight: 1,
        fillColor: '#333',
        fillOpacity: 0.3
      }).addTo(buildingsLayer);
    }
  }

  function getMap() {
    return map;
  }

  return { init, setUserPosition, clearResults, renderParkings, renderBuildings, getMap };
})();
