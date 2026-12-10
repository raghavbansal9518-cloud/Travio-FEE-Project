import { getTodayDate } from './dateUtils';

export const TRIP_TAX_RATE = 0.12;

export const TRIP_PROMO_CODES = {
  TRAVIO500: 500,
  SWISS1000: 1000
};

export function createEmptyTripPlan(destinationMeta = null) {
  return {
    destinationId: destinationMeta?.id || '',
    destinationName: destinationMeta?.name || '',
    country: destinationMeta?.country || '',
    flag: destinationMeta?.flag || '🌍',
    heroImage: destinationMeta?.heroImage || destinationMeta?.cardImage || destinationMeta?.image || '',
    startDate: getTodayDate(),
    durationDays: 5,
    travelers: 2,
    items: []
  };
}

export function normalizeTripItemKey(category, rawIdOrTitle) {
  const cat = String(category || 'ITEM').trim().toUpperCase();
  const base = String(rawIdOrTitle || '').trim().toLowerCase().replace(/\s+/g, '-');
  return `${cat}:${base}`;
}

export function parseRupeePrice(rawPrice, fallback = 0) {
  if (typeof rawPrice === 'number' && Number.isFinite(rawPrice)) {
    return Math.max(0, Math.round(rawPrice));
  }
  const digits = String(rawPrice || '').replace(/[^0-9]/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function buildTripItemPayload(rawItem = {}, destinationMeta = null, tripContext = {}) {
  const category = String(rawItem.category || rawItem.type || 'EXPERIENCE').trim().toUpperCase();
  const title = String(rawItem.title || rawItem.name || 'Travel Service').trim();
  const itemKey = rawItem.itemKey || normalizeTripItemKey(category, rawItem.id || title);
  const unitPrice = parseRupeePrice(rawItem.unitPrice ?? rawItem.pricePerNight ?? rawItem.price, 0);

  const defaultTravelers = Math.max(1, Number(tripContext.travelers) || 2);
  const defaultNights = Math.max(1, (Number(tripContext.durationDays) || 5) - 1);

  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemKey,
    category,
    title,
    provider: rawItem.provider || rawItem.carrier || rawItem.type || 'Travio Curated Partner',
    location: rawItem.location || destinationMeta?.name || rawItem.destination || '',
    destinationId: rawItem.destinationId || destinationMeta?.id || '',
    destinationName: rawItem.destinationName || destinationMeta?.name || rawItem.destination || '',
    unitPrice,
    quantity: category === 'HOTEL' ? 1 : Math.max(1, Number(rawItem.quantity) || defaultTravelers),
    nights: category === 'HOTEL' ? Math.max(1, Number(rawItem.nights) || defaultNights) : 1,
    rooms: category === 'HOTEL' ? Math.max(1, Number(rawItem.rooms) || 1) : 1,
    duration: rawItem.duration || '',
    unitLabel: rawItem.unitLabel || (category === 'HOTEL' ? 'per night' : 'per traveler'),
    image: rawItem.image || destinationMeta?.heroImage || destinationMeta?.cardImage || ''
  };
}

export function computeTripItemTotal(item, tripPlan = {}) {
  if (!item) return 0;
  const price = Math.max(0, Number(item.unitPrice) || 0);
  if (item.category === 'HOTEL') {
    const nights = Math.max(1, Number(item.nights) || Math.max(1, (Number(tripPlan.durationDays) || 5) - 1));
    const rooms = Math.max(1, Number(item.rooms) || 1);
    return price * nights * rooms;
  }
  const qty = Math.max(1, Number(item.quantity) || 1);
  return price * qty;
}

export function calculateTripTotals(tripPlan = {}, promoCode = '') {
  const items = Array.isArray(tripPlan.items) ? tripPlan.items : [];
  const subtotal = items.reduce((sum, item) => sum + computeTripItemTotal(item, tripPlan), 0);
  const taxes = Math.round(subtotal * TRIP_TAX_RATE);
  const normalizedPromo = String(promoCode || '').trim().toUpperCase();
  const rawDiscount = TRIP_PROMO_CODES[normalizedPromo] || 0;
  const discount = subtotal > 0 ? Math.min(subtotal, rawDiscount) : 0;
  const grandTotal = Math.max(0, subtotal + taxes - discount);

  return {
    itemCount: items.length,
    subtotal,
    taxes,
    discount,
    promoCode: rawDiscount > 0 ? normalizedPromo : '',
    grandTotal
  };
}
