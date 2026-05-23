/**
 * Fetch parking areas from OpenStreetMap via Overpass API.
 */
const Parking = (() => {
  const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

  /**
   * Fetch parking spots within a radius.
   * @param {number} lat
   * @param {number} lng
   * @param {number} radius - meters
   * @returns {Promise<Array<{id: number, name: string, type: string, lat: number, lng: number, polygon: Array|null}>>}
   */
  async function fetch(lat, lng, radius) {
    const query = `
      [out:json][timeout:25];
      (
        way["amenity"="parking"](around:${radius},${lat},${lng});
        node["amenity"="parking"](around:${radius},${lat},${lng});
        relation["amenity"="parking"](around:${radius},${lat},${lng});
        way["parking"="street_side"](around:${radius},${lat},${lng});
        way["parking"="lane"](around:${radius},${lat},${lng});
      );
      out body;
      >;
      out skel qt;
    `;

    const response = await window.fetch(OVERPASS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(query)
    });

    if (!response.ok) throw new Error('Overpass API error: ' + response.status);

    const data = await response.json();
    return parse(data);
  }

  function parse(data) {
    const nodes = {};
    const parkings = [];

    for (const el of data.elements) {
      if (el.type === 'node') {
        nodes[el.id] = [el.lat, el.lon];
      }
    }

    for (const el of data.elements) {
      if (el.type === 'node' && el.tags && (el.tags.amenity === 'parking' || el.tags.parking)) {
        parkings.push({
          id: el.id,
          name: el.tags.name || 'Parcheggio',
          type: formatType(el.tags),
          lat: el.lat,
          lng: el.lon,
          polygon: null
        });
      } else if (el.type === 'way' && el.tags && (el.tags.amenity === 'parking' || el.tags.parking)) {
        const polygon = [];
        for (const nid of el.nodes) {
          if (nodes[nid]) polygon.push(nodes[nid]);
        }
        if (polygon.length >= 2) {
          const centroid = getCentroid(polygon);
          parkings.push({
            id: el.id,
            name: el.tags.name || 'Parcheggio',
            type: formatType(el.tags),
            lat: centroid[0],
            lng: centroid[1],
            polygon: polygon
          });
        }
      }
    }

    return parkings;
  }

  function getCentroid(polygon) {
    let latSum = 0, lngSum = 0;
    for (const p of polygon) {
      latSum += p[0];
      lngSum += p[1];
    }
    return [latSum / polygon.length, lngSum / polygon.length];
  }

  function formatType(tags) {
    if (tags.parking === 'underground') return 'Sotterraneo';
    if (tags.parking === 'multi-storey') return 'Multipiano';
    if (tags.parking === 'surface') return 'Superficie';
    if (tags.parking === 'street_side') return 'Bordo strada';
    if (tags.parking === 'lane') return 'Corsia';
    if (tags.access === 'private') return 'Privato';
    return 'Pubblico';
  }

  return { fetch };
})();
