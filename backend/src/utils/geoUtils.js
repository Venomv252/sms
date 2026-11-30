/**
 * Geolocation Utility Functions
 * Haversine formula for calculating distance between coordinates
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  // Validate inputs
  if (!isValidCoordinate(lat1, lon1) || !isValidCoordinate(lat2, lon2)) {
    throw new Error('Invalid coordinates provided');
  }

  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

/**
 * Convert degrees to radians
 * @param {number} degrees
 * @returns {number} Radians
 */
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Validate if coordinates are valid
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {boolean} True if valid
 */
export function isValidCoordinate(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    !isNaN(lat) &&
    !isNaN(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export function formatDistance(distanceKm) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} meters`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Check if GPS data is fresh (not stale)
 * @param {Date} timestamp - Last update timestamp
 * @param {number} maxAgeMinutes - Maximum age in minutes (default: 5)
 * @returns {boolean} True if fresh
 */
export function isGPSDataFresh(timestamp, maxAgeMinutes = 5) {
  if (!timestamp) return false;

  const now = new Date();
  const updateTime = new Date(timestamp);
  const ageMinutes = (now - updateTime) / (1000 * 60);

  return ageMinutes <= maxAgeMinutes;
}

/**
 * Sort locations by distance from a reference point
 * @param {Array} locations - Array of objects with lat, lon properties
 * @param {number} refLat - Reference latitude
 * @param {number} refLon - Reference longitude
 * @returns {Array} Sorted array with added distance property
 */
export function sortByDistance(locations, refLat, refLon) {
  return locations
    .map(location => ({
      ...location,
      distance: calculateDistance(
        refLat,
        refLon,
        location.latitude || location.lat,
        location.longitude || location.lon
      ),
    }))
    .sort((a, b) => a.distance - b.distance);
}

/**
 * Filter locations within a certain radius
 * @param {Array} locations - Array of objects with lat, lon, distance properties
 * @param {number} maxRadiusKm - Maximum radius in kilometers
 * @returns {Array} Filtered array
 */
export function filterByRadius(locations, maxRadiusKm) {
  return locations.filter(loc => loc.distance <= maxRadiusKm);
}
