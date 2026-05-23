/**
 * Shade scoring and color mapping for parking spots.
 */
const Score = (() => {
  /**
   * Calculate shade score for a parking spot.
   * @param {number} lat - Parking latitude
   * @param {number} lng - Parking longitude
   * @param {Array} buildings - Building data [{polygon, height}]
   * @param {Array} sunPositions - [{azimuth, altitude}]
   * @returns {number} Score 0.0 (no shade) to 1.0 (full shade)
   */
  function calculate(lat, lng, buildings, sunPositions) {
    if (sunPositions.length === 0) return 1.0;

    let shadedCount = 0;
    for (const sp of sunPositions) {
      if (Shadow.isPointInShadow(lat, lng, buildings, sp.azimuth, sp.altitude)) {
        shadedCount++;
      }
    }
    return shadedCount / sunPositions.length;
  }

  /**
   * Map a shade score to a color (red → yellow → green).
   * @param {number} score - 0.0 to 1.0
   * @returns {string} CSS color string
   */
  function toColor(score) {
    // HSL interpolation: 0 (red) → 60 (yellow) → 120 (green)
    const hue = score * 120;
    const saturation = 85;
    const lightness = 45;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }

  /**
   * Map score to a fill color with transparency.
   */
  function toFillColor(score) {
    const hue = score * 120;
    return `hsla(${hue}, 85%, 45%, 0.35)`;
  }

  return { calculate, toColor, toFillColor };
})();
