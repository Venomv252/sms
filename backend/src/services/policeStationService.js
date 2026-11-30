/**
 * Police Station Service
 * Uses OpenStreetMap Nominatim API to find nearby police stations
 */

import { calculateDistance, isValidCoordinate } from '../utils/geoUtils.js';

// Cache for police station results (24-hour cache)
const cache = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Nominatim API configuration
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'SchoolERP-Transport-System/1.0';
const RATE_LIMIT_MS = process.env.NOMINATIM_RATE_LIMIT_MS || 1000; // 1 request per second

// Last request timestamp for rate limiting
let lastRequestTime = 0;

/**
 * Wait for rate limit
 */
async function waitForRateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  
  if (timeSinceLastRequest < RATE_LIMIT_MS) {
    const waitTime = RATE_LIMIT_MS - timeSinceLastRequest;
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  
  lastRequestTime = Date.now();
}

/**
 * Generate cache key from coordinates
 */
function getCacheKey(lat, lon, radiusKm) {
  // Round to 2 decimal places to increase cache hits
  const roundedLat = Math.round(lat * 100) / 100;
  const roundedLon = Math.round(lon * 100) / 100;
  return `${roundedLat},${roundedLon},${radiusKm}`;
}

/**
 * Get cached results if available and fresh
 */
function getCachedResults(cacheKey) {
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  // Remove stale cache entry
  if (cached) {
    cache.delete(cacheKey);
  }
  
  return null;
}

/**
 * Cache results
 */
function cacheResults(cacheKey, data) {
  cache.set(cacheKey, {
    data,
    timestamp: Date.now(),
  });
  
  // Limit cache size to 100 entries
  if (cache.size > 100) {
    const firstKey = cache.keys().next().value;
    cache.delete(firstKey);
  }
}

/**
 * Find nearby police stations using Nominatim Overpass API
 * @param {number} latitude - User's latitude
 * @param {number} longitude - User's longitude
 * @param {number} radiusKm - Search radius in kilometers (default: 10)
 * @param {number} maxResults - Maximum number of results (default: 5)
 * @returns {Promise<Array>} Array of police stations
 */
export async function findNearbyPoliceStations(
  latitude,
  longitude,
  radiusKm = 10,
  maxResults = 5
) {
  // Validate coordinates
  if (!isValidCoordinate(latitude, longitude)) {
    throw new Error('Invalid coordinates provided');
  }

  // Check cache first
  const cacheKey = getCacheKey(latitude, longitude, radiusKm);
  const cached = getCachedResults(cacheKey);
  
  if (cached) {
    console.log('Returning cached police station results');
    return cached;
  }

  try {
    // Wait for rate limit
    await waitForRateLimit();

    // Calculate bounding box for search
    // 1 degree latitude ≈ 111 km
    // 1 degree longitude ≈ 111 km * cos(latitude)
    const latDelta = radiusKm / 111;
    const lonDelta = radiusKm / (111 * Math.cos((latitude * Math.PI) / 180));

    const minLat = latitude - latDelta;
    const maxLat = latitude + latDelta;
    const minLon = longitude - lonDelta;
    const maxLon = longitude + lonDelta;

    // Search for police stations using Nominatim search API
    const searchUrl = new URL(`${NOMINATIM_BASE_URL}/search`);
    searchUrl.searchParams.set('format', 'json');
    searchUrl.searchParams.set('q', 'police station');
    searchUrl.searchParams.set('bounded', '1');
    searchUrl.searchParams.set('viewbox', `${minLon},${maxLat},${maxLon},${minLat}`);
    searchUrl.searchParams.set('limit', '20'); // Get more results to filter
    searchUrl.searchParams.set('addressdetails', '1');
    searchUrl.searchParams.set('extratags', '1');

    console.log(`Fetching police stations from Nominatim: ${searchUrl.toString()}`);

    const response = await fetch(searchUrl.toString(), {
      headers: {
        'User-Agent': USER_AGENT,
      },
    });

    if (!response.ok) {
      throw new Error(`Nominatim API returned ${response.status}: ${response.statusText}`);
    }

    const results = await response.json();

    // Process and filter results
    const policeStations = results
      .map(place => {
        const placeLat = parseFloat(place.lat);
        const placeLon = parseFloat(place.lon);
        
        // Calculate distance from user
        const distance = calculateDistance(latitude, longitude, placeLat, placeLon);

        // Extract phone number if available
        const phone = place.extratags?.phone || 
                     place.extratags?.['contact:phone'] ||
                     null;

        return {
          name: place.display_name.split(',')[0].trim() || 'Police Station',
          address: place.display_name,
          coordinates: {
            lat: placeLat,
            lon: placeLon,
          },
          distance,
          phone,
          phoneAvailable: !!phone,
          osmId: place.osm_id,
          osmType: place.osm_type,
        };
      })
      // Filter to only results within radius
      .filter(station => station.distance <= radiusKm)
      // Sort by distance
      .sort((a, b) => a.distance - b.distance)
      // Limit results
      .slice(0, maxResults);

    // Cache results
    cacheResults(cacheKey, policeStations);

    console.log(`Found ${policeStations.length} police stations within ${radiusKm}km`);

    return policeStations;
  } catch (error) {
    console.error('Error fetching police stations from Nominatim:', error.message);
    
    // Return cached results even if stale, or empty array
    const staleCache = cache.get(cacheKey);
    if (staleCache) {
      console.log('Returning stale cached results due to API error');
      return staleCache.data;
    }
    
    // Return empty array instead of throwing to prevent dashboard errors
    return [];
  }
}

/**
 * Clear all cached police station results
 * Useful for testing or manual cache invalidation
 */
export function clearPoliceStationCache() {
  cache.clear();
  console.log('Police station cache cleared');
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  return {
    size: cache.size,
    entries: Array.from(cache.keys()),
  };
}
