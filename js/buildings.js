/**
 * Fetch building footprints and heights from OpenStreetMap via Overpass API.
 */
const Buildings = (() => {
  const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
  const DEFAULT_HEIGHT = 9; // 3 floors × 3m
  const FLOOR_HEIGHT = 3;

  /**
   * Fetch buildings within a radius from a point.
   * @param {number} lat
   * @param {number} lng
   * @param {number} radius - meters
   * @returns {Promise<Array<{id: number, polygon: Array<[number,number]>, height: number}>>}
   */
  async function fetch(lat, lng, radius) {
    const query = `
      [out:json][timeout:25];
      (
        way["building"](around:${radius},${lat},${lng});
        relation["building"](around:${radius},${lat},${lng});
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
    const buildings = [];

    for (const el of data.elements) {
      if (el.type === 'node') {
        nodes[el.id] = [el.lat, el.lon];
      }
    }

    for (const el of data.elements) {
      if (el.type === 'way' && el.tags && el.tags.building) {
        const polygon = [];
        for (const nid of el.nodes) {
          if (nodes[nid]) polygon.push(nodes[nid]);
        }
        if (polygon.length >= 3) {
          buildings.push({
            id: el.id,
            polygon: polygon,
            height: extractHeight(el.tags)
          });
        }
      }
    }

    return buildings;
  }

  function extractHeight(tags) {
    if (tags.height) {
      const h = parseFloat(tags.height);
      if (!isNaN(h)) return h;
    }
    if (tags['building:levels']) {
      const levels = parseInt(tags['building:levels'], 10);
      if (!isNaN(levels)) return levels * FLOOR_HEIGHT;
    }
    return DEFAULT_HEIGHT;
  }

  return { fetch };
})();
