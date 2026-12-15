import fs from 'fs';
import path from 'path';
import { describe, it, expect, vi } from 'vitest';
import {
  calculateGstBreakdown,
  calculateCancellationRefund,
  getBookingTotal
} from '../src/utils/bookingUtils';
import {
  buildTripItemPayload,
  calculateTripTotals
} from '../src/utils/tripPlanUtils';
import {
  escapeHtml,
  sanitizeFilenamePart,
  generateOfficialTicketHtml
} from '../src/utils/ticketExportUtils';
import {
  getInstantFlights,
  getInstantStays,
  searchLiveFlights,
  searchLiveTrains,
  searchLiveStays,
  searchLiveCabs,
  checkLivePNR,
  checkLiveTrainTracking
} from '../src/services/bookingService';
import { handleApiProxy } from '../server/apiProxy';
import { buildGooglePlacePhotoUrl, parseGeminiJsonResponse } from '../src/services/apiService';
import store from '../src/store/store';
import { setSelectedBookingCategory, addRecentSearch } from '../src/store/uiSlice';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(chunk) {
      this.body = chunk;
    }
  };
}

describe('Booking Utils, Ticket Security, Fallbacks & Proxy', () => {
  it('computes 18% GST breakdown and 15% cancellation refund accurately', () => {
    expect(calculateGstBreakdown(11800)).toEqual({
      gross: 11800,
      baseFare: 10000,
      gstAmount: 1800
    });

    expect(calculateCancellationRefund(10000)).toEqual({
      grossFare: 10000,
      cancellationCharge: 1500,
      netRefund: 8500
    });

    expect(getBookingTotal({ totalCost: 0, amountPaid: 4200 })).toBe(4200);
  });

  it('escapes HTML payloads, sanitizes voucher filenames, and embeds local SVG QR', () => {
    const xss = '<script>alert("xss")</script>';
    expect(escapeHtml(xss)).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(sanitizeFilenamePart('../TRV/999?a=1')).toBe('___TRV_999_a_1');

    const html = generateOfficialTicketHtml({
      id: 'TRV-TEST-01',
      type: 'FLIGHT',
      title: xss,
      origin: 'DEL',
      destinationName: 'BOM',
      totalCost: 5900
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<svg');
    expect(html).not.toContain('qrserver.com');
  });

  it('returns honest fallback sample flags when AI backend is unavailable', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ ok: false, gemini: false, googlePlaces: false })
    });

    const stays = await searchLiveStays({ destination: 'Goa', guests: 2, maxPrice: 120000 });
    expect(Array.isArray(stays)).toBe(true);
    expect(stays.length).toBeGreaterThan(0);
    expect(stays.every((s) => s.isLive === false && s.isSampleData === true)).toBe(true);

    const flights = await searchLiveFlights({ fromCode: 'DEL', toCode: 'BOM' });
    expect(flights.length).toBeGreaterThan(0);
    expect(flights.every((f) => f.isLive === false && f.isSampleData === true)).toBe(true);

    const trains = await searchLiveTrains({
      fromStation: { city: 'New Delhi', code: 'NDLS' },
      toStation: { city: 'Kanpur', code: 'CNB' }
    });
    expect(trains.length).toBeGreaterThan(0);
    expect(trains.every((t) => t.isLive === false && t.isSampleData === true)).toBe(true);

    const pnr = await checkLivePNR('1234567890');
    expect(pnr.isLive).toBe(false);
    expect(pnr.isSampleData).toBe(true);

    const track = await checkLiveTrainTracking('22436');
    expect(track.isLive).toBe(false);
    expect(track.isSampleData).toBe(true);
  });

  it('calculates multi-stop cab fares safely even without optional arguments', () => {
    const direct = searchLiveCabs({ fromCity: 'Delhi NCR', toCity: 'Agra', serviceType: 'one-way' });
    const withStops = searchLiveCabs({
      fromCity: 'Delhi NCR',
      toCity: 'Agra',
      serviceType: 'one-way',
      stops: ['Mathura', 'Vrindavan']
    });

    expect(direct.length).toBeGreaterThan(0);
    expect(withStops[0].basePrice).toBeGreaterThan(direct[0].basePrice);
  });

  it('enforces method checks and photo path validation in apiProxy', async () => {
    const getRes = createMockRes();
    await handleApiProxy({ method: 'GET', url: '/api/status', headers: {} }, getRes, {});
    expect(getRes.statusCode).toBe(200);
    expect(JSON.parse(getRes.body)).toEqual({ ok: true, gemini: false, googlePlaces: false });

    const postRes = createMockRes();
    await handleApiProxy({ method: 'POST', url: '/api/status', headers: {} }, postRes, {});
    expect(postRes.statusCode).toBe(405);

    const badPhotoRes = createMockRes();
    await handleApiProxy(
      { method: 'GET', url: '/api/places/photo?name=../../etc/passwd', headers: {} },
      badPhotoRes,
      { GOOGLE_PLACES_API_KEY: 'dummy-test-key' }
    );
    expect(badPhotoRes.statusCode).toBe(400);
  });

  it('computes itemized unified trip totals, taxes, and promo discounts accurately', () => {
    const hotel = buildTripItemPayload({
      id: 'stay-swiss-1',
      category: 'HOTEL',
      title: 'Alpine Lodge',
      unitPrice: 10000,
      nights: 2,
      rooms: 1
    });
    const activity = buildTripItemPayload({
      id: 'act-swiss-1',
      category: 'ACTIVITY',
      title: 'Jungfraujoch Rail',
      unitPrice: 2500,
      quantity: 2
    });

    const totals = calculateTripTotals({ durationDays: 3, travelers: 2, items: [hotel, activity] }, 'TRAVIO500');
    expect(totals.subtotal).toBe(25000);
    expect(totals.taxes).toBe(3000);
    expect(totals.discount).toBe(500);
    expect(totals.grandTotal).toBe(27500);
  });

  it('returns instant offline flight/stay fallbacks and validates Vercel routing + food catalog', () => {
    const flights = getInstantFlights({ fromCity: 'Delhi', fromCode: 'DEL', toCity: 'Singapore', toCode: 'SIN' });
    expect(flights.length).toBeGreaterThan(0);
    expect(flights[0].toCode).toBe('SIN');

    const stays = getInstantStays({ destination: 'Singapore' });
    expect(stays.some((h) => h.name.includes('Marina Bay Sands'))).toBe(true);

    const vercelConfig = JSON.parse(fs.readFileSync(path.resolve('vercel.json'), 'utf8'));
    const spaSource = vercelConfig.rewrites?.[0]?.source || '';
    expect(spaSource).toContain('data/');
    expect(spaSource).toContain('api/');

    const catalog = JSON.parse(fs.readFileSync(path.resolve('public/data/foodGuideCatalog.json'), 'utf8'));
    expect(Array.isArray(catalog)).toBe(true);
    expect(catalog.length).toBeGreaterThan(1000);
  });

  it('centralizes API helpers cleanly and updates Redux UI slice state', () => {
    expect(buildGooglePlacePhotoUrl('places/abc/photos/123', 800)).toBe('/api/places/photo?name=places%2Fabc%2Fphotos%2F123&maxWidthPx=800');
    expect(parseGeminiJsonResponse('```json\n{"ok":true}\n```')).toEqual({ ok: true });

    store.dispatch(setSelectedBookingCategory('STAY'));
    expect(store.getState().ui.selectedBookingCategory).toBe('STAY');

    store.dispatch(addRecentSearch('Switzerland'));
    expect(store.getState().ui.recentSearches).toContain('Switzerland');
  });
});
