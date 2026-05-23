/**
 * Shadow projection calculations.
 * Projects building footprints into shadow polygons based on sun position.
 */
const Shadow = (() => {
  const DEG_PER_METER_LAT = 1 / 111320;

  function degPerMeterLng(lat) {
    return 1 / (111320 * Math.cos(lat * Math.PI / 180));
  }

  /**
   * Project a building polygon into its shadow polygon.
   * @param {Array<[number,number]>} polygon - Building footprint [[lat,lng],...]
   * @param {number} height - Building height in meters
   * @param {number} azimuth - Sun azimuth in radians (from north, clockwise)
   * @param {number} altitude - Sun altitude in radians
   * @returns {Array<[number,number]>} Shadow polygon including building footprint
   */
  function projectBuilding(polygon, height, azimuth, altitude) {
    if (altitude <= 0.01) return [];

    const shadowLength = height / Math.tan(altitude);

    // Shadow direction is opposite to sun azimuth
    const shadowDir = azimuth + Math.PI;
    const dxNorm = Math.sin(shadowDir); // east component
    const dyNorm = Math.cos(shadowDir); // north component

    const shadowPoints = polygon.map(([lat, lng]) => {
      const dlat = dyNorm * shadowLength * DEG_PER_METER_LAT;
      const dlng = dxNorm * shadowLength * degPerMeterLng(lat);
      return [lat + dlat, lng + dlng];
    });

    // Combine building footprint and shadow tips into a convex-ish polygon
    return [...polygon, ...shadowPoints.reverse()];
  }

  /**
   * Check if a point is inside a polygon using ray casting.
   * @param {number} lat
   * @param {number} lng
   * @param {Array<[number,number]>} polygon
   * @returns {boolean}
   */
  function pointInPolygon(lat, lng, polygon) {
    let inside = false;
    const n = polygon.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [yi, xi] = polygon[i];
      const [yj, xj] = polygon[j];
      if (((yi > lat) !== (yj > lat)) &&
          (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  /**
   * Check if a point is in shadow from any building at a given sun position.
   * @param {number} lat
   * @param {number} lng
   * @param {Array} buildings - [{polygon, height}]
   * @param {number} azimuth - Sun azimuth radians
   * @param {number} altitude - Sun altitude radians
   * @returns {boolean}
   */
  function isPointInShadow(lat, lng, buildings, azimuth, altitude) {
    if (altitude <= 0.01) return true; // sun below horizon = all shadow

    for (const b of buildings) {
      const shadowPoly = projectBuilding(b.polygon, b.height, azimuth, altitude);
      if (shadowPoly.length > 0 && pointInPolygon(lat, lng, shadowPoly)) {
        return true;
      }
    }
    return false;
  }

  return { projectBuilding, pointInPolygon, isPointInShadow };
})();
