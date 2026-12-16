import process from 'node:process';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { handleApiProxy } from '../api/_proxy.js';
import statusHandler from '../api/status.js';
import {
  fetchWithRetry,
  parseGeminiJsonResponse,
  buildGooglePlacePhotoUrl,
  fetchWeatherForecast,
  searchLocationGeocoding,
  reverseGeocodeCoords
} from '../src/services/apiService.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    writableEnded: false,
    headers,
    bodyText: '',
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    end(chunk = '') {
      res.bodyText += String(chunk || '');
      res.writableEnded = true;
    }
  };
  return res;
}

describe('Backend API Proxy (/api/*) & Frontend API Service', () => {
  const origGemini = process.env.GEMINI_API_KEY;
  const origPlaces = process.env.GOOGLE_PLACES_API_KEY;

  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_PLACES_API_KEY;
  });

  afterEach(() => {
    if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
    else delete process.env.GEMINI_API_KEY;
    if (origPlaces !== undefined) process.env.GOOGLE_PLACES_API_KEY = origPlaces;
    else delete process.env.GOOGLE_PLACES_API_KEY;
  });

  it('serves GET /api/status without exposing secret values and blocks non-GET methods', async () => {
    const res = createMockRes();
    await statusHandler({ method: 'GET', url: '/', headers: { host: 'localhost:5173' } }, res);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.bodyText)).toEqual({ ok: true, gemini: false, googlePlaces: false });

    const postRes = createMockRes();
    await handleApiProxy({ method: 'POST', url: '/api/status', headers: { host: 'localhost:5173' } }, postRes, {});
    expect(postRes.statusCode).toBe(405);
  });

  it('returns 503 when Gemini or Places keys are absent and validates Places photo resource names', async () => {
    const geminiRes = createMockRes();
    await handleApiProxy(
      { method: 'POST', url: '/api/gemini', headers: { host: 'localhost:5173' }, body: { prompt: 'Hi' } },
      geminiRes,
      {}
    );
    expect(geminiRes.statusCode).toBe(503);

    const badPhotoRes = createMockRes();
    await handleApiProxy(
      { method: 'GET', url: '/api/places/photo?name=../../etc/passwd', headers: { host: 'localhost:5173' } },
      badPhotoRes,
      { GOOGLE_PLACES_API_KEY: 'dummy-test-value' }
    );
    expect(badPhotoRes.statusCode).toBe(400);
  });

  it('parses fenced Gemini JSON responses and formats Google Places photo proxy URLs safely', () => {
    const parsed = parseGeminiJsonResponse('```json\n{"city":"Goa","rating":4.8}\n```');
    expect(parsed).toEqual({ city: 'Goa', rating: 4.8 });
    expect(parseGeminiJsonResponse('invalid')).toBeNull();

    expect(buildGooglePlacePhotoUrl('places/abc/photos/123', 600)).toBe(
      '/api/places/photo?name=places%2Fabc%2Fphotos%2F123&maxWidthPx=600'
    );
    expect(buildGooglePlacePhotoUrl('')).toBeNull();
  });

  it('calls third-party Open-Meteo and OpenStreetMap REST endpoints through apiService', async () => {
    const mockJson = { current: { temperature_2m: 26 }, results: [{ name: 'Goa' }], address: { city: 'Panaji' } };
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(mockJson) }));

    const forecast = await fetchWeatherForecast({ lat: 15.2993, lon: 74.124, compact: true });
    expect(forecast.current.temperature_2m).toBe(26);
    expect(globalThis.fetch.mock.calls[0][0]).toContain('https://api.open-meteo.com/v1/forecast');

    const geo = await searchLocationGeocoding('Goa');
    expect(geo.results[0].name).toBe('Goa');
    expect(globalThis.fetch.mock.calls[1][0]).toContain('https://geocoding-api.open-meteo.com/v1/search');

    const rev = await reverseGeocodeCoords(15.2993, 74.124);
    expect(rev.address.city).toBe('Panaji');
    expect(globalThis.fetch.mock.calls[2][0]).toContain('https://nominatim.openstreetmap.org/reverse');
  });

  it('retries once on transient 5xx responses via fetchWithRetry', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) });

    const res = await fetchWithRetry('https://example.com/test', undefined, 1);
    expect(res.ok).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });
});
