// ========================================================
// TRAVIO — CENTRALIZED API INTEGRATION SERVICE
// All backend proxy calls (/api/*) and external third-party API
// integrations (Gemini AI, Google Places, Open-Meteo Weather,
// OpenStreetMap Nominatim, and static catalog endpoints) live here.
// ========================================================

const DEFAULT_API_TIMEOUT_MS = 3500;
const STATUS_CACHE_TTL_MS = 60 * 1000;

/**
 * Fetch helper with bounded retry on network errors or 5xx responses.
 */
export async function fetchWithRetry(url, options, retries = 1) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, options);
      if (res.ok || res.status < 500 || attempt === retries) {
        return res;
      }
    } catch (err) {
      lastError = err;
      if (err?.name === 'AbortError' || attempt === retries) {
        throw err;
      }
    }
  }
  throw lastError || new Error('Request failed');
}

let cachedApiStatus = null;
let cachedApiStatusAt = 0;

/**
 * Extract JSON safely from raw Gemini text responses (with optional markdown fences).
 */
export function parseGeminiJsonResponse(rawText) {
  if (!rawText) return null;
  let text = String(rawText).trim();

  if (text.startsWith('```json')) {
    text = text.slice(7);
  } else if (text.startsWith('```')) {
    text = text.slice(3);
  }
  if (text.endsWith('```')) {
    text = text.slice(0, -3);
  }
  text = text.trim();

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * 1. Backend Health & API Configuration Check (/api/status)
 */
export async function getBackendApiStatus(forceRefresh = false) {
  if (!forceRefresh && cachedApiStatus !== null && Date.now() - cachedApiStatusAt < STATUS_CACHE_TTL_MS) {
    return cachedApiStatus;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);

  try {
    const res = await fetch('/api/status', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      cachedApiStatus = await res.json();
      cachedApiStatusAt = Date.now();
      return cachedApiStatus;
    }
  } catch {
    clearTimeout(timer);
  }

  cachedApiStatus = { googlePlaces: false, gemini: false };
  cachedApiStatusAt = Date.now();
  return cachedApiStatus;
}

/**
 * 2. Gemini AI Proxy Call (/api/gemini)
 * Keeps server API keys protected in serverless/backend proxy.
 */
export async function callGeminiProxy({
  model = 'gemini-3.1-flash-lite',
  prompt,
  generationConfig = { temperature: 0.2, maxOutputTokens: 1500 },
  timeoutMs = DEFAULT_API_TIMEOUT_MS
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ model, prompt, generationConfig })
    });

    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, status: res.status, data: null, parsedJson: null };
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsedJson = parseGeminiJsonResponse(rawText);

    return { ok: true, status: res.status, data, parsedJson };
  } catch {
    clearTimeout(timer);
    return { ok: false, status: 0, data: null, parsedJson: null };
  }
}

/**
 * 3. Google Places Text Search Proxy (/api/places/search)
 */
export async function searchGooglePlacesApi(textQuery, timeoutMs = 2000) {
  const status = await getBackendApiStatus();
  if (!status.googlePlaces) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/places/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textQuery, languageCode: 'en' }),
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!response.ok) return null;
    const data = await response.json();
    return data?.places?.[0] || null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

/**
 * 4. Google Places Photo Proxy URL Builder (/api/places/photo)
 */
export function buildGooglePlacePhotoUrl(photoName, maxWidthPx = 800) {
  if (!photoName) return null;
  return `/api/places/photo?name=${encodeURIComponent(photoName)}&maxWidthPx=${maxWidthPx}`;
}

/**
 * 5. Open-Meteo Live Weather Forecast API
 */
export async function fetchWeatherForecast({ lat, lon, compact = false, signal } = {}) {
  const currentFields = compact
    ? 'temperature_2m,relative_humidity_2m,is_day,weather_code'
    : 'temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,surface_pressure,is_day';

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${currentFields}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
  const res = await fetchWithRetry(url, signal ? { signal } : undefined, 1);
  if (!res.ok) {
    throw new Error(`Weather API error (${res.status})`);
  }
  return res.json();
}

/**
 * 6. Open-Meteo City Geocoding Search API
 */
export async function searchLocationGeocoding(query) {
  const res = await fetchWithRetry(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,
    undefined,
    1
  );
  if (!res.ok) {
    throw new Error(`Geocoding error (${res.status})`);
  }
  return res.json();
}

/**
 * 7. OpenStreetMap Nominatim Reverse Geocoding API (Interactive Map Click)
 */
export async function reverseGeocodeCoords(lat, lon) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
  );
  if (!res.ok) return null;
  return res.json();
}

/**
 * 8. Food Guide Static Catalog Endpoint (/data/foodGuideCatalog.json)
 */
export async function fetchFoodCatalogJson() {
  const res = await fetch('/data/foodGuideCatalog.json');
  if (!res.ok) return null;
  return res.json();
}
