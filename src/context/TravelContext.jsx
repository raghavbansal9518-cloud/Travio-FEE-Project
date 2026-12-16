import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { getTodayDate, getFutureDate } from '../utils/dateUtils';
import { useOptionalLanguage } from './LanguageContext';
import {
  calculateBadgeProgress,
  loadBadgeAchievements,
  mergeBadgesWithAchievements,
  recordBadgeUnlocks
} from '../services/badgeService';
import { getJournalOwner, loadJournalData } from '../services/journalService';
import {
  buildTripItemPayload,
  createEmptyTripPlan,
  normalizeTripItemKey
} from '../utils/tripPlanUtils';

const TravelContext = createContext(null);

const STORAGE_KEYS = {
  WISHLIST: 'travio_wishlist',
  WISHLIST_LEGACY: 'wishlist_destinations',
  WISHLIST_IDS: 'wishlist_ids',
  BOOKINGS: 'travio_bookings',
  BOOKINGS_LEGACY: 'travio_user_bookings',
  BOOKINGS_SCOPED_PREFIX: 'travio_bookings_v2:',
  TRIP_PLAN_SCOPED_PREFIX: 'travio_trip_plan_v1:'
};
const SAMPLE_BOOKING_IDS = new Set([
  'booking-seed-1',
  'booking-seed-2',
  'TRV-FL-839201',
  'TRV-TR-224361',
  'TRV-HT-910482'
]);

// Read the normalized signed-in owner used by user-scoped booking actions.
function getActiveUserEmail() {
  const email = getJournalOwner().trim().toLowerCase();
  return email === 'guest' ? '' : email;
}

function wishlistStorageKey(ownerEmail) {
  const owner = String(ownerEmail || '').trim().toLowerCase() || 'guest';
  return `${STORAGE_KEYS.WISHLIST}:${encodeURIComponent(owner)}`;
}

function normalizeStoredWishlistItems(parsed, ownerEmail) {
  return parsed.map((item) => {
    const defaultMatch = DEFAULT_WISHLIST.find(
      (d) =>
        String(d.id).toLowerCase() === String(item.id || '').toLowerCase() ||
        String(d.name || '').toLowerCase() === String(item.name || '').toLowerCase()
    );
    const status = item.status || defaultMatch?.status || 'saved';
    let category = item.category || defaultMatch?.category;
    if (!category || category === 'destinations') {
      const str = String(item.tags?.join(' ') || item.travelType || item.name || item.country || item.category || '').toLowerCase();
      if (str.includes('beach') || str.includes('coastal') || str.includes('goa') || str.includes('maldives') || str.includes('bali')) category = 'beaches';
      else if (str.includes('mountain') || str.includes('hill') || str.includes('alps') || str.includes('manali') || str.includes('ladakh')) category = 'mountains';
      else if (str.includes('heritage') || str.includes('culture') || str.includes('history') || str.includes('city') || str.includes('cities') || str.includes('jaipur') || str.includes('delhi') || str.includes('paris')) category = 'heritage';
      else if (str.includes('activit') || str.includes('adventure') || str.includes('sport') || str.includes('trek') || item.itemType === 'activity') category = 'activities';
      else if (str.includes('food') || str.includes('culinary') || str.includes('dining') || item.itemType === 'food') category = 'food';
      else category = 'destinations';
    }

    const isSeededDemo = item.demoRecord === true || (
      item.demoRecord !== false
      && defaultMatch
      && item.addedDate === defaultMatch.addedDate
      && item.description === defaultMatch.description
      && item.cardImage === defaultMatch.cardImage
    );

    const itemOwner = String(item.ownerEmail || item.userEmail || item.email || '').trim().toLowerCase();
    const resolvedOwner = !isSeededDemo ? (itemOwner || ownerEmail || '') : '';

    return {
      ...item,
      ...(resolvedOwner ? { ownerEmail: resolvedOwner } : {}),
      category,
      tags: item.tags || defaultMatch?.tags || [category.charAt(0).toUpperCase() + category.slice(1)],
      itemType: item.itemType || (category === 'activities' ? 'activity' : category === 'food' ? 'food' : 'destination'),
      addedDate: item.addedDate ? item.addedDate.replace('2025', '2026') : '15 Oct 2026',
      status,
      demoRecord: !!isSeededDemo
    };
  });
}

function loadWishlistForOwner(ownerEmail) {
  try {
    const scopedKey = wishlistStorageKey(ownerEmail);
    const scopedRaw = localStorage.getItem(scopedKey);
    if (scopedRaw !== null) {
      const parsed = JSON.parse(scopedRaw);
      if (!Array.isArray(parsed)) throw new Error('Saved wishlist data is not a list.');
      return normalizeStoredWishlistItems(parsed, ownerEmail);
    }

    if (!ownerEmail) {
      const canonical = localStorage.getItem(STORAGE_KEYS.WISHLIST);
      const saved = canonical !== null ? canonical : localStorage.getItem(STORAGE_KEYS.WISHLIST_LEGACY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new Error('Saved wishlist data is not a list.');
        return normalizeStoredWishlistItems(parsed, '');
      }
    }

    return DEFAULT_WISHLIST.map((item) => ({ ...item, demoRecord: true }));
  } catch (e) {
    console.error('Error loading wishlist from storage:', e);
    return [];
  }
}

function bookingStorageKey(ownerEmail) {
  const owner = String(ownerEmail || '').trim().toLowerCase() || 'guest';
  return `${STORAGE_KEYS.BOOKINGS_SCOPED_PREFIX}${encodeURIComponent(owner)}`;
}

function tripPlanStorageKey(ownerEmail) {
  const owner = String(ownerEmail || '').trim().toLowerCase() || 'guest';
  return `${STORAGE_KEYS.TRIP_PLAN_SCOPED_PREFIX}${encodeURIComponent(owner)}`;
}

function loadTripPlanForOwner(ownerEmail) {
  try {
    const raw = localStorage.getItem(tripPlanStorageKey(ownerEmail));
    if (!raw) return createEmptyTripPlan();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyTripPlan();
    return {
      ...createEmptyTripPlan(),
      ...parsed,
      items: Array.isArray(parsed.items) ? parsed.items : []
    };
  } catch {
    return createEmptyTripPlan();
  }
}

// Parse one persisted booking list and surface invalid storage instead of hiding it.
function readStoredBookings(key) {
  try {
    const saved = localStorage.getItem(key);
    if (saved === null) return null;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Stored booking data is not a list.');
    return parsed;
  } catch (error) {
    console.error(`Failed to read bookings from ${key}:`, error);
    throw new Error(`Could not read booking data from ${key}: ${error.message || 'invalid data'}`);
  }
}

function getBookingOwner(booking) {
  return String(
    booking?.ownerEmail
    || booking?.userEmail
    || booking?.user?.email
    || booking?.passenger?.email
    || booking?.email
    || ''
  ).trim().toLowerCase();
}

// Load bookings scoped strictly to the active owner, safely migrating legacy records once.
function loadBookingsFromStorage(ownerEmail = getActiveUserEmail()) {
  const owner = String(ownerEmail || '').trim().toLowerCase() || 'guest';
  const scopedKey = bookingStorageKey(owner);
  const scopedExists = localStorage.getItem(scopedKey) !== null;

  let stored;
  if (scopedExists) {
    stored = readStoredBookings(scopedKey) || [];
  } else {
    const canonicalExists = localStorage.getItem(STORAGE_KEYS.BOOKINGS) !== null;
    const legacyList = canonicalExists
      ? readStoredBookings(STORAGE_KEYS.BOOKINGS) || []
      : readStoredBookings(STORAGE_KEYS.BOOKINGS_LEGACY) || [];

    stored = legacyList.filter((booking) => {
      if (!booking || booking.demoRecord === true) return false;
      const recOwner = getBookingOwner(booking);
      if (recOwner) return recOwner === owner;
      // Preserve legacy unowned records on Aarav's default demo account cleanly
      return owner === 'aarav.sharma@example.com' || owner === 'guest';
    });
  }

  const bookingsById = new Map();
  stored.forEach((booking) => {
    const id = String(booking?.id || booking?.bookingRef || '').trim();
    if (!id || bookingsById.has(id) || booking.demoRecord === true || SAMPLE_BOOKING_IDS.has(id)) return;
    const normalized = normalizeBooking({
      ...booking,
      ownerEmail: getBookingOwner(booking) || (owner === 'guest' ? '' : owner)
    });
    if (normalized) bookingsById.set(id, normalized);
  });

  return [...bookingsById.values()];
}

// Persist one canonical snapshot for the active owner safely with rollback.
function persistBookings(bookings, ownerEmail = getActiveUserEmail()) {
  const scopedKey = bookingStorageKey(ownerEmail);
  const serialized = JSON.stringify(bookings);
  const previousScoped = localStorage.getItem(scopedKey);

  try {
    if (previousScoped !== serialized) {
      localStorage.setItem(scopedKey, serialized);
    }
  } catch (error) {
    try {
      if (previousScoped === null) localStorage.removeItem(scopedKey);
      else localStorage.setItem(scopedKey, previousScoped);
    } catch (rollbackError) {
      console.error('Failed to restore booking storage after a persistence error:', rollbackError);
    }
    throw error;
  }
}

// Normalize known statuses while leaving unknown statuses non-confirmed.
function normalizeBookingStatus(status) {
  const value = String(status || '').trim();
  switch (value.toUpperCase()) {
    case 'CONFIRMED':
      return 'Confirmed';
    case 'CANCELLED':
    case 'CANCELED':
      return 'Cancelled';
    case 'COMPLETED':
      return 'Completed';
    case 'PENDING':
      return 'Pending';
    default:
      return value || 'Pending';
  }
}

// Prevent account-scoped actions from mutating another user's known booking.
function ensureBookingOwnership(booking) {
  const activeEmail = getActiveUserEmail();
  if (!activeEmail) return;
  const ownerEmail = String(
    booking.ownerEmail
    || booking.userEmail
    || booking.user?.email
    || booking.passenger?.email
    || booking.email
    || ''
  ).trim().toLowerCase();
  if (ownerEmail !== activeEmail) {
    throw new Error('This booking does not belong to the current user.');
  }
}

// Count distinct, confirmed flights owned by the active account.
function countConfirmedUserFlights(bookings, activeUserEmail) {
  if (!activeUserEmail || activeUserEmail === 'guest') return 0;

  const countedIds = new Set();
  let count = 0;
  bookings.forEach((booking) => {
    if (!booking) return;
    const id = String(booking?.id || '').trim().toLowerCase();
    const type = String(booking?.type ?? booking?.travelStyle ?? '').trim().toUpperCase();
    const status = String(booking?.status || '').trim().toLowerCase();
    const ownerEmail = String(
      booking?.ownerEmail
      ?? booking?.userEmail
      ?? booking?.user?.email
      ?? booking?.passenger?.email
      ?? booking?.email
      ?? ''
    ).trim().toLowerCase();

    if (
      !id
      || countedIds.has(id)
      || booking?.demoRecord
      || type !== 'FLIGHT'
      || status !== 'confirmed'
      || ownerEmail !== activeUserEmail
    ) {
      return;
    }

    countedIds.add(id);
    count += 1;
  });
  return count;
}

export const DEFAULT_WISHLIST = [
  {
    id: 'shimla',
    name: 'Shimla',
    country: 'Himachal Pradesh, India',
    flag: '🇮🇳',
    category: 'mountains',
    rating: 4.4,
    reviews: '12K+ reviews',
    tags: ['Hill Station', 'Nature'],
    cardImage: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
    description: 'A charming hill station known for its colonial architecture, scenic views and pleasant weather.',
    addedDate: '12 Oct 2026',
    status: 'saved',
    budgetStarting: '₹14,500'
  },
  {
    id: 'manali',
    name: 'Manali',
    country: 'Himachal Pradesh, India',
    flag: '🇮🇳',
    category: 'mountains',
    rating: 4.3,
    reviews: '10K+ reviews',
    tags: ['Adventure', 'Nature'],
    cardImage: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=800&auto=format&fit=crop&q=80',
    description: 'A beautiful valley surrounded by snow-capped mountains, perfect for adventure and relaxation.',
    addedDate: '10 Oct 2026',
    status: 'planned',
    budgetStarting: '₹16,800'
  },
  {
    id: 'goa',
    name: 'Goa',
    country: 'Goa, India',
    flag: '🇮🇳',
    category: 'beaches',
    rating: 4.5,
    reviews: '24K+ reviews',
    tags: ['Beach', 'Nightlife'],
    cardImage: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80',
    description: 'Famous for its stunning beaches, vibrant culture, water sports and lively nightlife.',
    addedDate: '8 Oct 2026',
    status: 'visited',
    budgetStarting: '₹18,000'
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    country: 'Rajasthan, India',
    flag: '🇮🇳',
    category: 'heritage',
    rating: 4.3,
    reviews: '18K+ reviews',
    tags: ['Heritage', 'Culture'],
    cardImage: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
    description: 'The Pink City is known for its royal palaces, rich history and vibrant markets.',
    addedDate: '5 Oct 2026',
    status: 'planned',
    budgetStarting: '₹12,500'
  },
  {
    id: 'tokyo',
    name: 'Japan (Tokyo)',
    country: 'Tokyo, Japan',
    flag: '🇯🇵',
    category: 'heritage',
    rating: 4.7,
    reviews: '32K+ reviews',
    tags: ['Culture', 'City Life'],
    cardImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80',
    description: 'A perfect blend of tradition and modernity with temples, cherry blossoms and amazing food.',
    addedDate: '3 Oct 2026',
    status: 'saved',
    budgetStarting: '₹85,000'
  },
  {
    id: 'ladakh',
    name: 'Ladakh',
    country: 'Ladakh, India',
    flag: '🇮🇳',
    category: 'mountains',
    rating: 4.6,
    reviews: '8K+ reviews',
    tags: ['Adventure', 'Mountains'],
    cardImage: 'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=800&auto=format&fit=crop&q=80',
    heroImage: 'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=800&auto=format&fit=crop&q=80',
    description: 'A land of high passes, pristine lakes and breathtaking landscapes.',
    addedDate: '28 Sep 2026',
    status: 'visited',
    budgetStarting: '₹28,000'
  }
];

// Convert legacy and category-specific booking records into the shared UI shape.
// Convert legacy and category-specific booking shapes into the shared UI model.
export const normalizeBooking = (b) => {
  if (!b) return null;
  const id = b.id || b.bookingRef || `TRV-${Math.floor(100000 + Math.random() * 900000)}`;
  
  // Detect clean category type
  let type = (b.type || b.travelStyle || '').toUpperCase();
  if (!['FLIGHT', 'TRAIN', 'HOTEL', 'STAY', 'BUS', 'CAB', 'EXPERIENCE'].includes(type)) {
    if (id.includes('FL-') || b.title?.toLowerCase().includes('flight') || b.title?.toLowerCase().includes('air')) type = 'FLIGHT';
    else if (id.includes('TR-') || b.title?.toLowerCase().includes('train') || b.title?.toLowerCase().includes('express')) type = 'TRAIN';
    else if (id.includes('HT-') || b.title?.toLowerCase().includes('hotel') || b.title?.toLowerCase().includes('resort') || b.title?.toLowerCase().includes('villa')) type = 'HOTEL';
    else if (id.includes('BS-') || b.title?.toLowerCase().includes('bus')) type = 'BUS';
    else if (id.includes('CB-') || b.title?.toLowerCase().includes('cab') || b.title?.toLowerCase().includes('sedan') || b.title?.toLowerCase().includes('suv')) type = 'CAB';
    else if (id.includes('EXP-') || id.includes('ACT-') || b.title?.toLowerCase().includes('tour') || b.title?.toLowerCase().includes('pass') || b.title?.toLowerCase().includes('safari') || b.title?.toLowerCase().includes('dive') || b.title?.toLowerCase().includes('trek')) type = 'EXPERIENCE';
    else type = 'FLIGHT';
  }
  if (type === 'STAY') type = 'HOTEL';

  const destName = b.destinationName || b.destination?.name || b.toCity || b.to || b.title || 'Goa';
  const origin = b.origin || b.fromCity || b.from || (type === 'FLIGHT' ? 'Delhi (DEL)' : type === 'TRAIN' ? 'New Delhi (NDLS)' : 'New Delhi');
  const carrier = b.carrier || (type === 'FLIGHT' ? 'Air India' : type === 'TRAIN' ? 'Indian Railways (IRCTC)' : type === 'HOTEL' ? (destName + ' Luxury Resort') : type === 'EXPERIENCE' ? 'TRAVIO VIP Experience' : 'TRAVIO Partner');
  const title = b.title || (type === 'FLIGHT' ? `${carrier} (${id.split('-')?.[2] || 'AI-805'})` : type === 'HOTEL' ? `${destName} Grand Stay` : `${destName} Journey`);
  
  let depDate = b.departureDate || b.date || getTodayDate();
  if (depDate === '2026-09-04') {
    depDate = getTodayDate();
  }
  let retDate = b.returnDate || depDate;
  if (retDate === '2026-09-04' || retDate === '2026-09-08' || retDate === '2026-09-10' || retDate < depDate) {
    retDate = (type === 'HOTEL' || type === 'STAY') ? getFutureDate(4, depDate) : (type === 'FLIGHT' ? getFutureDate(6, depDate) : depDate);
  }
  const duration = b.duration || (b.durationDays ? `${b.durationDays} Days` : '1 Day');
  const durationDays = Number(b.durationDays || 1);
  const travelers = Number(b.travelers || (b.seats?.includes('Adult') ? parseInt(b.seats.split('Adult')[0].slice(-2)) || 2 : 1));
  
  let defaultSeats = 'Confirmed Seat';
  if (type === 'FLIGHT') defaultSeats = 'Seat 14B • Window (Economy)';
  else if (type === 'TRAIN') defaultSeats = 'Coach C-2 • Berth 32 (Chair Car)';
  else if (type === 'HOTEL') defaultSeats = `${travelers > 1 ? '1 Luxury Suite • 2 Adults' : '1 Deluxe Room • 1 Adult'}`;
  else if (type === 'BUS') defaultSeats = 'Seat 18 • Window (AC Sleeper)';
  else if (type === 'CAB') defaultSeats = '4 Seater Sedan • AC Express';
  else if (type === 'EXPERIENCE') defaultSeats = `${travelers} Verified VIP Pass(es)`;
  else if (type === 'PACKAGE') defaultSeats = `${travelers} Traveler(s) • Unified Trip Pass`;

  const seats = b.seats || defaultSeats;

  let defaultTime = '08:30 - 10:45 (2h 15m)';
  if (type === 'FLIGHT') defaultTime = '06:00 - 08:15 (2h 15m)';
  else if (type === 'TRAIN') defaultTime = '06:00 - 10:08 (4h 08m)';
  else if (type === 'HOTEL') defaultTime = 'Check-in: 02:00 PM • Check-out: 11:00 AM';
  else if (type === 'BUS') defaultTime = '21:00 - 06:30 (9h 30m)';
  else if (type === 'CAB') defaultTime = 'Pickup: 09:00 AM (Chauffeur Dedicated)';
  else if (type === 'EXPERIENCE') defaultTime = 'Slot: 10:00 AM - 01:00 PM';
  else if (type === 'PACKAGE') defaultTime = 'Unified Multi-Service Itinerary';

  const time = (b.time && b.time !== 'Scheduled') ? b.time : defaultTime;
  const flag = b.destinationFlag || (type === 'FLIGHT' ? '✈️' : type === 'TRAIN' ? '🚆' : type === 'HOTEL' ? '🏨' : type === 'BUS' ? '🚌' : type === 'CAB' ? '🚕' : type === 'PACKAGE' ? '🗺️' : '🎟️');
  const country = b.destinationCountry || `${origin} → ${destName}`;

  let defaultNotes = `${title} (${seats})`;
  if (type === 'FLIGHT') defaultNotes = 'Non-stop • Cabin Baggage 7kg + Check-in 15kg • In-flight Refreshment';
  else if (type === 'TRAIN') defaultNotes = 'Superfast Express • Electric Locomotive • Clean Rail Guarantee';
  else if (type === 'HOTEL') defaultNotes = 'Complimentary Breakfast • Free High-Speed WiFi • Pool & Gym Access';
  else if (type === 'EXPERIENCE') defaultNotes = 'VIP Fast-track Access • Certified Local Guide Included • Safety Equipment Provided';

  return {
    ...b,
    id,
    type,
    title,
    carrier,
    origin,
    destinationName: destName,
    destinationCountry: country,
    destinationFlag: flag,
    destinationImage: b.destinationImage || b.image || (type === 'FLIGHT' ? 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop&q=80' : type === 'TRAIN' ? 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80'),
    departureDate: depDate,
    returnDate: retDate,
    time,
    duration,
    durationDays,
    travelers,
    seats,
    travelStyle: type,
    rating: Number.isFinite(Number(b.rating)) && Number(b.rating) > 0 ? Number(b.rating) : undefined,
    totalCost: Number(b.totalCost || b.amountPaid || b.price || 4500),
    specialNotes: b.specialNotes || b.extra || defaultNotes,
    status: normalizeBookingStatus(b.status),
    createdAt: b.createdAt || new Date().toISOString()
  };
};

// Own persistent travel state and derive badge, booking, and wishlist views.
export const TravelProvider = ({ children }) => {
  const langCtx = useOptionalLanguage();
  const tr = useCallback((key, vars) => {
    if (langCtx?.t) return langCtx.t(key, vars);
    if (!vars) return key;
    return String(key).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
  }, [langCtx]);
  const [activeUserEmail, setActiveUserEmail] = useState(getActiveUserEmail);

  // --- Wishlist State (scoped per active account) ---
  const [wishlistState, setWishlistState] = useState(() => {
    const owner = getActiveUserEmail();
    return { owner, items: loadWishlistForOwner(owner) };
  });
  const wishlist = wishlistState.items;
  const setWishlist = useCallback((updater) => {
    const currentOwner = getActiveUserEmail();
    setWishlistState((prev) => {
      const baseItems = prev.owner === currentOwner ? prev.items : loadWishlistForOwner(currentOwner);
      const nextItems = typeof updater === 'function' ? updater(baseItems) : updater;
      return { owner: currentOwner, items: Array.isArray(nextItems) ? nextItems : baseItems };
    });
  }, []);

  // --- Bookings State (scoped per active account) ---
  const [bookingsState, setBookingsState] = useState(() => {
    const owner = getActiveUserEmail();
    try {
      return { owner, bookings: loadBookingsFromStorage(owner), error: '' };
    } catch (e) {
      console.error('Error loading bookings from storage:', e);
      return { owner, bookings: [], error: e.message || 'Booking storage could not be read.' };
    }
  });
  const bookings = bookingsState.bookings;
  const bookingStorageError = bookingsState.error;

  // --- Unified Trip Planner State (scoped per active account) ---
  const [tripPlanState, setTripPlanState] = useState(() => {
    const owner = getActiveUserEmail();
    return { owner, plan: loadTripPlanForOwner(owner) };
  });
  const tripPlan = tripPlanState.plan;

  const setTripPlan = useCallback((updater) => {
    const currentOwner = getActiveUserEmail();
    setTripPlanState((prev) => {
      const basePlan = prev.owner === currentOwner ? prev.plan : loadTripPlanForOwner(currentOwner);
      const nextPlan = typeof updater === 'function' ? updater(basePlan) : updater;
      return { owner: currentOwner, plan: nextPlan && typeof nextPlan === 'object' ? nextPlan : basePlan };
    });
  }, []);

  const setBookings = useCallback((updater, ownerOverride) => {
    const currentOwner = ownerOverride !== undefined ? ownerOverride : getActiveUserEmail();
    setBookingsState((prev) => {
      const base = prev.owner === currentOwner ? prev.bookings : loadBookingsFromStorage(currentOwner);
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { owner: currentOwner, bookings: Array.isArray(next) ? next : base, error: '' };
    });
  }, []);

  const setBookingStorageError = useCallback((msg) => {
    setBookingsState((prev) => ({ ...prev, error: msg }));
  }, []);

  // Reload the authoritative list when another tab changes this account's key.
  useEffect(() => {
    const scopedKey = bookingStorageKey(activeUserEmail);
    const syncBookings = (event) => {
      if (event.key !== null && event.key !== scopedKey && event.key !== 'auth_email') return;
      const owner = getActiveUserEmail();
      try {
        setBookingsState({ owner, bookings: loadBookingsFromStorage(owner), error: '' });
      } catch (error) {
        setBookingsState({ owner, bookings: [], error: error.message || 'Booking storage could not be read.' });
        console.error('Failed to synchronize bookings from browser storage:', error);
      }
    };

    window.addEventListener('storage', syncBookings);
    return () => window.removeEventListener('storage', syncBookings);
  }, [activeUserEmail]);

  const refreshBookings = useCallback(() => {
    const owner = getActiveUserEmail();
    try {
      const latest = loadBookingsFromStorage(owner);
      setBookingsState({ owner, bookings: latest, error: '' });
      return latest;
    } catch (error) {
      setBookingsState((prev) => ({ ...prev, error: error.message || 'Booking storage could not be read.' }));
      console.error('Failed to refresh bookings from browser storage:', error);
      throw error;
    }
  }, []);

  useEffect(() => {
    const updateActiveUser = (event) => {
      if (event.type === 'travio_profile_updated') {
        setActiveUserEmail(String(event.detail?.email || '').trim().toLowerCase());
      } else if (event.key === 'auth_email') {
        setActiveUserEmail(String(event.newValue || '').trim().toLowerCase());
      }
    };

    window.addEventListener('travio_profile_updated', updateActiveUser);
    window.addEventListener('storage', updateActiveUser);
    return () => {
      window.removeEventListener('travio_profile_updated', updateActiveUser);
      window.removeEventListener('storage', updateActiveUser);
    };
  }, []);

  // --- Toast Notification State ---
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ message, type, id });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((current) => current?.id === id ? null : current);
    }, 3200);
  }, []);

  // Reload account-scoped wishlist & bookings whenever active user switches.
  useEffect(() => {
    setWishlistState((prev) => (
      prev.owner === activeUserEmail
        ? prev
        : { owner: activeUserEmail, items: loadWishlistForOwner(activeUserEmail) }
    ));
    setBookingsState((prev) => {
      if (prev.owner === activeUserEmail) return prev;
      try {
        return { owner: activeUserEmail, bookings: loadBookingsFromStorage(activeUserEmail), error: '' };
      } catch (err) {
        return { owner: activeUserEmail, bookings: [], error: err.message || 'Booking storage could not be read.' };
      }
    });
    setTripPlanState((prev) => (
      prev.owner === activeUserEmail
        ? prev
        : { owner: activeUserEmail, plan: loadTripPlanForOwner(activeUserEmail) }
    ));
  }, [activeUserEmail]);

  // Persist account-scoped unified trip itinerary
  useEffect(() => {
    try {
      localStorage.setItem(tripPlanStorageKey(tripPlanState.owner), JSON.stringify(tripPlanState.plan));
    } catch (e) {
      console.error('Failed to sync trip plan to storage:', e);
    }
  }, [tripPlanState]);

  // Sync wishlist to the owning account's localStorage key whenever it changes
  useEffect(() => {
    try {
      const serialized = JSON.stringify(wishlistState.items);
      localStorage.setItem(wishlistStorageKey(wishlistState.owner), serialized);
      if (!wishlistState.owner) {
        localStorage.setItem(STORAGE_KEYS.WISHLIST, serialized);
        localStorage.setItem(STORAGE_KEYS.WISHLIST_LEGACY, serialized);
      }
      const ids = wishlistState.items.map((item) => item.id);
      localStorage.setItem(STORAGE_KEYS.WISHLIST_IDS, JSON.stringify(ids));
    } catch (e) {
      console.error('Failed to sync wishlist to storage:', e);
    }
  }, [wishlistState]);

  // Sync bookings to the active owner's localStorage key whenever they change
  useEffect(() => {
    if (bookingsState.error) return;
    try {
      persistBookings(bookingsState.bookings, bookingsState.owner);
    } catch (e) {
      setBookingStorageError(e.message || 'Booking storage could not be saved.');
      console.error('Failed to sync bookings to storage:', e);
    }
  }, [bookingsState, setBookingStorageError]);

  // --- Live Badges & Journal Synchronization ---
  // Recompute achievements from travel activity and refresh the journal count on cross-page updates.
  const [badgeState, setBadgeState] = useState(() => {
    try {
      const computed = calculateBadgeProgress(wishlist, bookings);
      const achievements = loadBadgeAchievements();
      return mergeBadgesWithAchievements(computed, achievements);
    } catch {
      return [];
    }
  });
  const [badgeUnlockQueue, setBadgeUnlockQueue] = useState([]);
  const previousBadgeUnlocks = useRef(null);
  const previousBadgeOwner = useRef(getActiveUserEmail());

  const [journalCount, setJournalCount] = useState(() => {
    try {
      const data = loadJournalData();
      return (data.userEntries || []).length;
    } catch {
      return 0;
    }
  });

  // Recompute badge state and queue only genuine locked-to-unlocked transitions.
  const checkBadgeUnlocks = useCallback((customWishlist, customBookings) => {
    try {
      const currentOwner = getActiveUserEmail();
      if (previousBadgeOwner.current !== currentOwner) {
        previousBadgeOwner.current = currentOwner;
        previousBadgeUnlocks.current = null;
        setBadgeUnlockQueue([]);
      }

      const activeWishlist = customWishlist || (
        wishlistState.owner === currentOwner ? wishlistState.items : loadWishlistForOwner(currentOwner)
      );
      const activeBookings = customBookings || bookings;
      const computed = calculateBadgeProgress(activeWishlist, activeBookings);
      const { achievements } = recordBadgeUnlocks(computed);
      const merged = mergeBadgesWithAchievements(computed, achievements);
      setBadgeState(merged);

      const currentUnlocks = new Map(merged.map((badge) => [
        badge.id,
        badge.unlocked
      ]));
      let newlyUnlocked = [];
      if (previousBadgeUnlocks.current === null) {
        previousBadgeUnlocks.current = currentUnlocks;
      } else {
        newlyUnlocked = merged
          .filter((badge) => currentUnlocks.get(badge.id) && previousBadgeUnlocks.current.get(badge.id) === false)
          .map((badge) => badge.id);
        previousBadgeUnlocks.current = currentUnlocks;
        if (newlyUnlocked.length) {
          setBadgeUnlockQueue((queue) => [
            ...queue,
            ...newlyUnlocked.filter((id) => !queue.includes(id))
          ]);
        }
      }

      if (newlyUnlocked.length > 0) {
        newlyUnlocked.forEach((id) => {
          const badge = merged.find((b) => b.id === id);
          if (badge) {
            showToast(tr('🎉 Achievement Unlocked: {name}!', { name: tr(badge.name) }), 'success');
          }
        });
      }

      try {
        const jData = loadJournalData();
        setJournalCount((jData.userEntries || []).length);
      } catch (_err) {
        // Ignore unavailable journal entries during badge calculation
      }

      return merged;
    } catch (err) {
      console.error('Error recalculating badges:', err);
    }
  }, [wishlistState, bookings, showToast, tr]);

  const dismissBadgeUnlock = useCallback((badgeId) => {
    setBadgeUnlockQueue((queue) => queue.filter((id) => id !== badgeId));
  }, []);

  // Reset transition tracking on account switch and recompute account-scoped badges.
  const previousOwnerRef = useRef(activeUserEmail);
  useEffect(() => {
    if (previousOwnerRef.current !== activeUserEmail) {
      previousOwnerRef.current = activeUserEmail;
      previousBadgeUnlocks.current = null;
      setBadgeUnlockQueue([]);
    }
    checkBadgeUnlocks(undefined, bookings);
  }, [wishlistState, bookings, activeUserEmail, checkBadgeUnlocks]);

  // Listen to cross-feature storage or custom update events (e.g. from Journal)
  useEffect(() => {
    // Recompute shared achievements when wishlist, booking, or journal data changes.
    const handleDataChanged = () => {
      checkBadgeUnlocks();
    };
    window.addEventListener('travio_data_changed', handleDataChanged);
    window.addEventListener('storage', handleDataChanged);
    return () => {
      window.removeEventListener('travio_data_changed', handleDataChanged);
      window.removeEventListener('storage', handleDataChanged);
    };
  }, [checkBadgeUnlocks]);

  // Wishlist Helpers
  // Check destination membership using the same normalized IDs as toggleWishlist.
  const isWishlisted = useCallback((id) => {
    if (!id) return false;
    const cleanId = String(id).toLowerCase().trim();
    return wishlist.some(
      (item) => String(item.id).toLowerCase() === cleanId || String(item.name || '').toLowerCase().includes(cleanId)
    );
  }, [wishlist]);

  // Add or remove a destination while preserving existing wishlist metadata.
  const toggleWishlist = useCallback((destination) => {
    if (!destination || !destination.id) return;
    const cleanId = String(destination.id).toLowerCase().trim();
    const alreadySaved = isWishlisted(cleanId);

    if (alreadySaved) {
      setWishlist((prev) =>
        prev.filter(
          (item) =>
            String(item.id).toLowerCase() !== cleanId &&
            String(item.name || '').toLowerCase() !== String(destination.name || '').toLowerCase()
        )
      );
      showToast(tr('Removed "{name}" from your Wishlist', { name: tr(destination.name || destination.title) }), 'info');
    } else {
      const now = new Date();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const todayFormatted = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

      let rawCategory = String(destination.category || destination.itemType || destination.travelType || destination.location || destination.country || '').toLowerCase();
      let tagsStr = Array.isArray(destination.tags) ? destination.tags.join(' ').toLowerCase() : '';
      let combined = `${rawCategory} ${tagsStr} ${String(destination.name || '').toLowerCase()}`;

      let category = 'destinations';
      if (combined.includes('beach') || combined.includes('coastal') || combined.includes('goa') || combined.includes('maldives') || combined.includes('bali')) category = 'beaches';
      else if (combined.includes('mountain') || combined.includes('hill') || combined.includes('alps') || combined.includes('manali') || combined.includes('ladakh') || combined.includes('himalaya')) category = 'mountains';
      else if (combined.includes('heritage') || combined.includes('culture') || combined.includes('history') || combined.includes('city') || combined.includes('cities') || combined.includes('jaipur') || combined.includes('delhi') || combined.includes('paris') || combined.includes('rome') || combined.includes('kyoto')) category = 'heritage';
      else if (combined.includes('activit') || combined.includes('adventure') || combined.includes('sport') || combined.includes('trek') || combined.includes('dive') || combined.includes('snorkel') || combined.includes('ski') || destination.itemType === 'activity') category = 'activities';
      else if (combined.includes('food') || combined.includes('dining') || combined.includes('culinary') || destination.itemType === 'food') category = 'food';
      else if (destination.category) category = destination.category.toLowerCase();

      const normalizedItem = {
        id: destination.id,
        name: destination.name || destination.title,
        country: destination.country || destination.location || 'Global Destination',
        flag: destination.flag || '🌍',
        rating: destination.rating || 4.8,
        reviews: destination.reviews || '1.2K',
        budgetStarting: destination.budgetStarting || (destination.price ? `₹${Number(destination.price).toLocaleString('en-IN')}` : '₹25,000'),
        budgetNum: destination.budgetNum || parseInt(String(destination.price || '').replace(/[^0-9]/g, '')) || 25000,
        cardImage: destination.cardImage || destination.heroImage || destination.image || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
        heroImage: destination.heroImage || destination.cardImage || destination.image,
        image: destination.image || destination.cardImage || destination.heroImage,
        tagline: destination.tagline || destination.description || destination.desc || 'Experience the wonder',
        bestTime: destination.bestTime || destination.weather?.bestSeason || 'Year-round',
        travelType: destination.travelType || category,
        category,
        itemType: destination.itemType || (category === 'activities' ? 'activity' : category === 'food' ? 'food' : 'destination'),
        tags: Array.isArray(destination.tags) && destination.tags.length > 0 ? destination.tags : [category.charAt(0).toUpperCase() + category.slice(1)],
        addedDate: destination.addedDate || todayFormatted,
        status: destination.status || 'saved'
      };

      setWishlist((prev) => [{
        ...normalizedItem,
        ownerEmail: getActiveUserEmail(),
        demoRecord: false
      }, ...prev]);
      showToast(tr('Added "{name}" to your Wishlist! ❤️', { name: tr(normalizedItem.name) }), 'success');
    }
  }, [isWishlisted, setWishlist, showToast, tr]);

  // Update a saved destination's visit state and clear its demo-only marker.
  const updateWishlistStatus = useCallback((id, newStatus) => {
    if (!id) return;
    const cleanId = String(id).toLowerCase().trim();
    const ownerEmail = getActiveUserEmail();
    setWishlist((prev) =>
      prev.map((item) => {
        const matchId = String(item.id || '').toLowerCase().trim() === cleanId;
        const matchName = String(item.name || '').toLowerCase().trim() === cleanId;
        return matchId || matchName
          ? { ...item, status: newStatus, ownerEmail, demoRecord: false }
          : item;
      })
    );
    const label = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);
    showToast(tr('Marked destination as {status}! ✨', { status: tr(label) }), 'success');
  }, [setWishlist, showToast, tr]);

  // Remove a destination by its normalized ID.
  const removeFromWishlist = useCallback((id) => {
    if (!id) return;
    const cleanId = String(id).toLowerCase().trim();
    const found = wishlist.find((i) => String(i.id).toLowerCase() === cleanId);
    setWishlist((prev) => prev.filter((item) => String(item.id).toLowerCase() !== cleanId));
    if (found) {
      showToast(tr('Removed "{name}" from Wishlist', { name: tr(found.name) }), 'info');
    }
  }, [wishlist, setWishlist, showToast, tr]);

  // Clear only wishlist records, leaving bookings and other user data intact.
  const clearWishlist = useCallback(() => {
    setWishlist([]);
    showToast(tr('Wishlist cleared'), 'info');
  }, [setWishlist, showToast, tr]);

  // Booking Helpers
  // Persist a newly confirmed booking before publishing it to React state.
  const addBooking = useCallback((bookingData = {}) => {
    const raw = {
      ...bookingData,
      demoRecord: false,
      ownerEmail: getActiveUserEmail(),
      destinationId: bookingData.destination?.id || bookingData.destinationId,
      destinationName: bookingData.destination?.name || bookingData.destinationName,
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };
    const newBooking = normalizeBooking(raw);
    let current;
    try {
      current = loadBookingsFromStorage();
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be read.');
      throw error;
    }
    if (current.some((booking) => booking.id === newBooking.id)) {
      throw new Error(`Booking ${newBooking.id} already exists.`);
    }
    const updated = [newBooking, ...current];
    try {
      persistBookings(updated);
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be saved.');
      throw error;
    }
    setBookings(updated);
    showToast(tr('Reservation confirmed! Ref: {id} 🎉', { id: newBooking.id }), 'success');
    return newBooking;
  }, [setBookings, setBookingStorageError, showToast, tr]);

  // Update passenger details on the authoritative stored booking record.
  const updateBooking = useCallback((bookingId, updatedDetails) => {
    const id = String(bookingId || '').trim();
    let current;
    try {
      current = loadBookingsFromStorage();
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be read.');
      throw error;
    }
    const existing = current.find((booking) => booking.id === id);
    if (!existing) throw new Error('This booking could not be found.');
    ensureBookingOwnership(existing);

    const updated = current.map((booking) => (
      booking.id === id
        ? { ...booking, passenger: { ...booking.passenger, ...updatedDetails } }
        : booking
    ));
    try {
      persistBookings(updated);
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be saved.');
      throw error;
    }
    setBookings(updated);
    return true;
  }, [setBookings, setBookingStorageError]);

  // Persist a reversible status transition before callers report cancellation.
  const cancelBooking = useCallback((bookingId) => {
    const cleanId = String(bookingId || '').trim();
    if (!cleanId) throw new Error('A valid booking ID is required.');

    let current;
    try {
      current = loadBookingsFromStorage();
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be read.');
      throw error;
    }
    const booking = current.find((item) => item.id === cleanId);
    if (!booking) throw new Error('This booking could not be found. Refresh and try again.');
    const status = normalizeBookingStatus(booking.status);
    if (status === 'Cancelled') throw new Error('This booking has already been cancelled.');
    if (status !== 'Confirmed' && status !== 'Pending') {
      throw new Error('Only confirmed or pending bookings can be cancelled.');
    }

    ensureBookingOwnership(booking);

    const updated = current.map((item) => (
      item.id === cleanId ? { ...item, status: 'Cancelled' } : item
    ));
    try {
      persistBookings(updated);
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be saved.');
      throw new Error(`Cancellation could not be saved: ${error.message || 'storage is unavailable'}`);
    }
    setBookings(updated);
    return true;
  }, [setBookings, setBookingStorageError]);

  // Permanently remove one booking without reseeding or replacing other records.
  const deleteBooking = useCallback((bookingId) => {
    const id = String(bookingId || '').trim();
    if (!id) {
      showToast(tr('Could not delete booking record: invalid booking ID'), 'error');
      return false;
    }
    let current;
    try {
      current = loadBookingsFromStorage();
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be read.');
      showToast(tr('Could not delete booking record: {message}', { message: error.message || tr('storage is unavailable') }), 'error');
      return false;
    }
    const target = current.find((booking) => booking.id === id);
    if (!target) {
      showToast(tr('Could not delete booking record: booking was not found'), 'error');
      return false;
    }
    try {
      ensureBookingOwnership(target);
    } catch (error) {
      showToast(tr(error.message), 'error');
      return false;
    }
    const remaining = current.filter((booking) => booking.id !== id);
    try {
      persistBookings(remaining);
      setBookings(remaining);
      showToast(tr('Booking record deleted'), 'info');
      return true;
    } catch (error) {
      setBookingStorageError(error.message || 'Booking storage could not be saved.');
      showToast(tr('Could not delete booking record: {message}', { message: error.message || tr('storage is unavailable') }), 'error');
      return false;
    }
  }, [setBookings, setBookingStorageError, showToast, tr]);

  // Unified Trip Itinerary Actions
  const isInTripPlan = useCallback((category, rawIdOrTitle) => {
    const key = normalizeTripItemKey(category, rawIdOrTitle);
    return tripPlan.items.some((item) => item.itemKey === key);
  }, [tripPlan.items]);

  const addToTripPlan = useCallback((rawItem, destinationMeta = null) => {
    const currentPlan = tripPlan;
    const itemPayload = buildTripItemPayload(rawItem, destinationMeta, currentPlan);
    const alreadyExists = currentPlan.items.some((item) => item.itemKey === itemPayload.itemKey);

    if (alreadyExists) {
      showToast(tr('"{title}" is already in your trip itinerary', { title: tr(itemPayload.title) }), 'info');
      return { added: false, reason: 'duplicate', item: itemPayload };
    }

    const nextDestName = currentPlan.destinationName || destinationMeta?.name || itemPayload.destinationName || 'Custom Trip';
    const nextDestId = currentPlan.destinationId || destinationMeta?.id || itemPayload.destinationId || '';
    const nextCountry = currentPlan.country || destinationMeta?.country || '';
    const nextFlag = (currentPlan.flag && currentPlan.flag !== '🌍' ? currentPlan.flag : '') || destinationMeta?.flag || '🌍';
    const nextHero = currentPlan.heroImage || destinationMeta?.heroImage || destinationMeta?.cardImage || itemPayload.image || '';

    setTripPlan((prev) => ({
      ...prev,
      destinationId: nextDestId || prev.destinationId,
      destinationName: nextDestName || prev.destinationName,
      country: nextCountry || prev.country,
      flag: nextFlag || prev.flag,
      heroImage: nextHero || prev.heroImage,
      items: [...prev.items, itemPayload]
    }));

    showToast(tr('Added "{title}" to your {dest} Trip Plan!', { title: tr(itemPayload.title), dest: tr(nextDestName) }), 'success');
    return { added: true, item: itemPayload };
  }, [tripPlan, setTripPlan, showToast, tr]);

  const updateTripPlanDetails = useCallback((updates = {}) => {
    setTripPlan((prev) => ({
      ...prev,
      ...updates,
      durationDays: updates.durationDays !== undefined ? Math.max(1, Number(updates.durationDays) || 1) : prev.durationDays,
      travelers: updates.travelers !== undefined ? Math.max(1, Number(updates.travelers) || 1) : prev.travelers
    }));
  }, [setTripPlan]);

  const updateTripItem = useCallback((uid, updates = {}) => {
    setTripPlan((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.uid !== uid) return item;
        return {
          ...item,
          ...updates,
          quantity: updates.quantity !== undefined ? Math.max(1, Number(updates.quantity) || 1) : item.quantity,
          nights: updates.nights !== undefined ? Math.max(1, Number(updates.nights) || 1) : item.nights,
          rooms: updates.rooms !== undefined ? Math.max(1, Number(updates.rooms) || 1) : item.rooms
        };
      })
    }));
  }, [setTripPlan]);

  const removeTripItem = useCallback((uid) => {
    const target = tripPlan.items.find((i) => i.uid === uid);
    setTripPlan((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.uid !== uid)
    }));
    if (target) {
      showToast(tr('Removed "{title}" from trip itinerary', { title: tr(target.title) }), 'info');
    }
  }, [tripPlan.items, setTripPlan, showToast, tr]);

  const clearTripPlan = useCallback(() => {
    setTripPlan((prev) => ({
      ...createEmptyTripPlan(),
      startDate: prev.startDate
    }));
    showToast(tr('Trip itinerary cleared'), 'info');
  }, [setTripPlan, showToast, tr]);

  const contextValue = useMemo(() => ({
    wishlist,
    wishlistCount: wishlist.length,
    isWishlisted,
    toggleWishlist,
    updateWishlistStatus,
    removeFromWishlist,
    clearWishlist,
    tripPlan,
    tripItemsCount: tripPlan.items.length,
    isInTripPlan,
    addToTripPlan,
    updateTripPlanDetails,
    updateTripItem,
    removeTripItem,
    clearTripPlan,
    bookings,
    bookingStorageError,
    refreshBookings,
    bookingsCount: bookings.filter((b) => b.status === 'Confirmed').length,
    confirmedFlightBookingsCount: countConfirmedUserFlights(bookings, activeUserEmail),
    addBooking,
    updateBooking,
    cancelBooking,
    deleteBooking,
    badges: badgeState,
    badgeUnlockQueue,
    dismissBadgeUnlock,
    unlockedBadgesCount: badgeState.filter((b) => b.unlocked).length,
    journalCount,
    checkBadgeUnlocks,
    refreshBadges: checkBadgeUnlocks,
    showToast
  }), [
    wishlist,
    isWishlisted,
    toggleWishlist,
    updateWishlistStatus,
    removeFromWishlist,
    clearWishlist,
    tripPlan,
    isInTripPlan,
    addToTripPlan,
    updateTripPlanDetails,
    updateTripItem,
    removeTripItem,
    clearTripPlan,
    bookings,
    bookingStorageError,
    refreshBookings,
    activeUserEmail,
    addBooking,
    updateBooking,
    cancelBooking,
    deleteBooking,
    badgeState,
    badgeUnlockQueue,
    dismissBadgeUnlock,
    journalCount,
    checkBadgeUnlocks,
    showToast
  ]);

  return (
    <TravelContext.Provider value={contextValue}>
      {children}

      {/* Global Glass Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: toast.type === 'success' 
              ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.95), rgba(5, 150, 105, 0.95))' 
              : 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
            color: '#ffffff',
            padding: '14px 22px',
            borderRadius: '16px',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.5), 0 0 1px 1px rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            zIndex: 9999,
            fontSize: '14px',
            fontWeight: 600,
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}
        >
          <span className="material-symbols-rounded" style={{ fontSize: '20px' }}>
            {toast.type === 'success' ? 'check_circle' : 'info'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}
    </TravelContext.Provider>
  );
};

// Provide typed-by-convention access to the shared travel context.
export const useTravel = () => {
  const context = useContext(TravelContext);
  if (!context) {
    throw new Error('useTravel must be used within a TravelProvider');
  }
  return context;
};

export default TravelContext;
