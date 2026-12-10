/**
 * TRAVIO SECURE API PROXY
 * Keeps secret keys (Gemini, Google Places) strictly on the server
 * and prevents them from ever leaking into browser bundles.
 */

const MAX_BODY_BYTES = 64 * 1024; // 64 KB limit for JSON payloads
const PLACES_PHOTO_NAME_PATTERN = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

function applyCorsHeaders(req, res, env) {
  const requestOrigin = String(req.headers?.origin || '').trim();
  const configuredOrigins = String(env.ALLOWED_ORIGIN || process.env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestOrigin);
  if (requestOrigin && (configuredOrigins.includes(requestOrigin) || isLocalOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export async function handleApiProxy(req, res, env = {}) {
  const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
  const placesKey = env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_PLACES_API_KEY || '';

  applyCorsHeaders(req, res, env);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    parsedUrl = { pathname: req.url, searchParams: new URLSearchParams() };
  }
  const pathname = parsedUrl.pathname;

  // 1. GET /api/status - Check integration availability without exposing secrets
  if (pathname === '/api/status') {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    sendJson(res, 200, {
      ok: true,
      gemini: Boolean(geminiKey),
      googlePlaces: Boolean(placesKey)
    });
    return true;
  }

  const readJsonBody = async () => {
    if (req.body && typeof req.body === 'object') {
      return req.body;
    }
    return new Promise((resolve, reject) => {
      let data = '';
      let size = 0;
      req.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          const err = new Error('Request payload too large');
          err.statusCode = 413;
          reject(err);
          req.destroy();
          return;
        }
        data += chunk;
      });
      req.on('end', () => {
        try {
          resolve(data ? JSON.parse(data) : {});
        } catch {
          const err = new Error('Invalid JSON request body');
          err.statusCode = 400;
          reject(err);
        }
      });
      req.on('error', reject);
    });
  };

  // 2. POST /api/gemini - Server-side query to Google Gemini API
  if (pathname === '/api/gemini') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    if (!geminiKey) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured. Using local sample data instead.'
      });
      return true;
    }

    try {
      const body = await readJsonBody();
      const rawModel = typeof body.model === 'string' && /^[a-zA-Z0-9._-]+$/.test(body.model.trim())
        ? body.model.trim()
        : 'gemini-3.1-flash-lite';
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const contents = Array.isArray(body.contents) && body.contents.length > 0
        ? body.contents
        : (prompt ? [{ parts: [{ text: prompt }] }] : null);

      if (!contents) {
        sendJson(res, 400, { error: 'A prompt or contents payload is required.' });
        return true;
      }

      const generationConfig = body.generationConfig && typeof body.generationConfig === 'object'
        ? body.generationConfig
        : {};

      const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(rawModel)}:generateContent`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);

      const apiRes = await fetch(geminiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiKey
        },
        body: JSON.stringify({ contents, generationConfig }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const responseData = await apiRes.json();
      sendJson(res, apiRes.status, responseData);
      return true;
    } catch (err) {
      const status = err.statusCode || (err.name === 'AbortError' ? 504 : 500);
      sendJson(res, status, {
        error: err.name === 'AbortError' ? 'Gemini API request timed out' : (err.message || 'Error proxying to Gemini API')
      });
      return true;
    }
  }

  // 3. POST /api/places/search - Server-side query to Google Places API (New)
  if (pathname === '/api/places/search') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    if (!placesKey) {
      sendJson(res, 503, {
        error: 'GOOGLE_PLACES_API_KEY is not configured. Using local verified dataset.'
      });
      return true;
    }

    try {
      const body = await readJsonBody();
      const textQuery = typeof body.textQuery === 'string' ? body.textQuery.trim() : '';
      const languageCode = typeof body.languageCode === 'string' && /^[a-zA-Z-]{2,10}$/.test(body.languageCode)
        ? body.languageCode
        : 'en';

      if (!textQuery) {
        sendJson(res, 400, { error: 'textQuery is required.' });
        return true;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const apiRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': placesKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.photos,places.location,places.types,places.primaryType,places.editorialSummary'
        },
        body: JSON.stringify({
          textQuery: textQuery.slice(0, 120),
          languageCode
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const responseData = await apiRes.json();
      sendJson(res, apiRes.status, responseData);
      return true;
    } catch (err) {
      const status = err.statusCode || (err.name === 'AbortError' ? 504 : 500);
      sendJson(res, status, {
        error: err.name === 'AbortError' ? 'Google Places API request timed out' : (err.message || 'Error proxying to Google Places API')
      });
      return true;
    }
  }

  // 4. GET /api/places/photo - Bounded server-side photo fetch
  if (pathname === '/api/places/photo') {
    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    const photoName = String(parsedUrl.searchParams.get('name') || '').trim();
    const parsedWidth = Number.parseInt(parsedUrl.searchParams.get('maxWidthPx') || '800', 10);
    const boundedWidth = Number.isFinite(parsedWidth) ? Math.min(1600, Math.max(64, parsedWidth)) : 800;

    if (!placesKey) {
      sendJson(res, 503, { error: 'GOOGLE_PLACES_API_KEY not configured' });
      return true;
    }

    if (!PLACES_PHOTO_NAME_PATTERN.test(photoName)) {
      sendJson(res, 400, { error: 'Invalid photo resource name parameter' });
      return true;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      const photoEndpoint = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${boundedWidth}&key=${encodeURIComponent(placesKey)}`;
      const apiRes = await fetch(photoEndpoint, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!apiRes.ok) {
        sendJson(res, apiRes.status, { error: 'Failed to retrieve photo from Google Places' });
        return true;
      }

      const contentType = apiRes.headers.get('content-type') || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const buffer = await apiRes.arrayBuffer();
      res.statusCode = 200;
      res.end(Buffer.from(buffer));
      return true;
    } catch {
      sendJson(res, 500, { error: 'Error retrieving photo from Google Places' });
      return true;
    }
  }

  return false;
}

export function createVercelHandler(routePath) {
  return async function vercelApiHandler(req, res) {
    const rawUrl = String(req.url || '');
    const queryIndex = rawUrl.indexOf('?');
    const query = queryIndex >= 0 ? rawUrl.slice(queryIndex) : '';
    const proxiedReq = rawUrl.startsWith('/api/')
      ? req
      : new Proxy(req, {
          get(target, prop) {
            if (prop === 'url') return `${routePath}${query}`;
            const value = Reflect.get(target, prop, target);
            return typeof value === 'function' ? value.bind(target) : value;
          }
        });

    const handled = await handleApiProxy(proxiedReq, res, process.env);
    if (!handled && !res.writableEnded) {
      sendJson(res, 404, { error: 'Endpoint not found' });
    }
  };
}
