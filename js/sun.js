/**
 * Sun position utilities using SunCalc library.
 * Generates sun positions at regular intervals for shadow computation.
 */
const Sun = (() => {
  /**
   * Get sun positions at regular intervals between two times.
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {Date} from - Start time
   * @param {Date} to - End time
   * @param {number} intervalMinutes - Interval in minutes (default 15)
   * @returns {Array<{time: Date, azimuth: number, altitude: number}>}
   */
  function getPositions(lat, lng, from, to, intervalMinutes = 15) {
    const positions = [];
    const intervalMs = intervalMinutes * 60 * 1000;
    let t = from.getTime();
    const end = to.getTime();

    while (t <= end) {
      const date = new Date(t);
      const pos = SunCalc.getPosition(date, lat, lng);
      positions.push({
        time: date,
        azimuth: pos.azimuth + Math.PI, // SunCalc azimuth is from south, convert to from north
        altitude: pos.altitude
      });
      t += intervalMs;
    }

    return positions;
  }

  /**
   * Check if the sun is above the horizon.
   */
  function isAboveHorizon(altitude) {
    return altitude > 0.01; // ~0.5 degrees threshold
  }

  return { getPositions, isAboveHorizon };
})();
