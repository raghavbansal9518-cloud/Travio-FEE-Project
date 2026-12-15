import { DESTINATION_CATEGORY_INDEX as DESTINATIONS } from '../data/destinationCategoryIndex';
import { getTodayDate } from '../utils/dateUtils';
import { getJournalOwner, loadJournalData } from './journalService';

const BADGE_STATE_PREFIX = 'travio_badge_achievements:';
const BADGE_RESET_PREFIX = 'travio_badge_progress_reset:';
const BADGE_RESET_VERSION = '1';
const REVERSIBLE_BADGE_IDS = new Set(['wishlist-dreamer']);
const SAMPLE_BOOKING_IDS = new Set([
  'booking-seed-1',
  'booking-seed-2',
  'TRV-FL-839201',
  'TRV-TR-224361',
  'TRV-HT-910482'
]);
const ELIGIBLE_TRIP_TYPES = new Set(['FLIGHT', 'TRAIN', 'BUS', 'CAB', 'HOTEL', 'STAY', 'PACKAGE']);
const MONTH_INDEX = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
};
const CITY_COUNTRY_MAP = {
  delhi: 'India',
  'new delhi': 'India',
  mumbai: 'India',
  bangalore: 'India',
  bengaluru: 'India',
  kolkata: 'India',
  hyderabad: 'India',
  chennai: 'India',
  pune: 'India',
  ahmedabad: 'India',
  chandigarh: 'India',
  kochi: 'India',
  lucknow: 'India',
  surat: 'India',
  indore: 'India',
  bhopal: 'India',
  patna: 'India',
  dehradun: 'India',
  haridwar: 'India',
  mysuru: 'India',
  mysore: 'India',
  coorg: 'India',
  munnar: 'India',
  ooty: 'India',
  shimla: 'India',
  manali: 'India',
  goa: 'India',
  jaipur: 'India',
  udaipur: 'India',
  varanasi: 'India',
  rishikesh: 'India',
  ladakh: 'India',
  leh: 'India',
  agra: 'India',
  amritsar: 'India',
  darjeeling: 'India',
  srinagar: 'India',
  kashmir: 'India',
  london: 'United Kingdom',
  paris: 'France',
  nice: 'France',
  switzerland: 'Switzerland',
  zurich: 'Switzerland',
  interlaken: 'Switzerland',
  zermatt: 'Switzerland',
  lucerne: 'Switzerland',
  geneva: 'Switzerland',
  dubai: 'UAE',
  'abu dhabi': 'UAE',
  singapore: 'Singapore',
  tokyo: 'Japan',
  kyoto: 'Japan',
  osaka: 'Japan',
  bali: 'Indonesia',
  phuket: 'Thailand',
  bangkok: 'Thailand',
  krabi: 'Thailand',
  maldives: 'Maldives',
  male: 'Maldives',
  santorini: 'Greece',
  athens: 'Greece',
  mykonos: 'Greece',
  rome: 'Italy',
  venice: 'Italy',
  milan: 'Italy',
  florence: 'Italy',
  cappadocia: 'Turkey',
  istanbul: 'Turkey',
  barcelona: 'Spain',
  madrid: 'Spain',
  amsterdam: 'Netherlands',
  vienna: 'Austria',
  prague: 'Czech Republic',
  sydney: 'Australia',
  melbourne: 'Australia',
  'new york': 'United States',
  'los angeles': 'United States',
  'san francisco': 'United States',
  seoul: 'South Korea',
  hanoi: 'Vietnam',
  vietnam: 'Vietnam',
  reykjavik: 'Iceland',
  iceland: 'Iceland',
  norway: 'Norway',
  oslo: 'Norway',
  mauritius: 'Mauritius',
  seychelles: 'Seychelles'
};

export const BADGE_DEFINITIONS = [
  {
    id: 'first-adventure',
    name: 'First Adventure',
    category: 'Milestones',
    filter: 'milestones',
    description: 'Your first journey marks the beginning of your travel story.',
    requirement: 'Complete 1 eligible trip.',
    target: 1,
    metric: 'trips',
    accent: '#ffd451',
    image: '/images/hero-bg.webp',
    related: ['adventure']
  },
  {
    id: 'frequent-traveller',
    name: 'Frequent Traveller',
    category: 'Milestones',
    filter: 'milestones',
    description: 'Your passion for exploring takes you on more journeys.',
    requirement: 'Complete 10 eligible trips.',
    target: 10,
    metric: 'trips',
    accent: '#b68aff',
    image: '/images/hero-bg.webp',
    related: ['cities']
  },
  {
    id: 'global-explorer',
    name: 'Global Explorer',
    category: 'Exploration',
    filter: 'exploration',
    description: 'Discover the world, one country at a time.',
    requirement: 'Visit 5 different countries.',
    target: 5,
    metric: 'countries',
    accent: '#4ee5c1',
    image: '/images/featured-destination.webp',
    related: ['cities']
  },
  {
    id: 'city-wanderer',
    name: 'City Wanderer',
    category: 'Destinations',
    filter: 'destinations',
    description: 'Explore different cities and experience their unique atmosphere.',
    requirement: 'Visit 5 different cities.',
    target: 5,
    metric: 'cities',
    accent: '#ffad55',
    image: '/images/paris_bg.webp',
    related: ['cities']
  },
  {
    id: 'mountain-explorer',
    name: 'Mountain Explorer',
    category: 'Destinations',
    filter: 'destinations',
    description: 'Discover breathtaking mountain destinations.',
    requirement: 'Visit 5 unique mountain destinations.',
    target: 5,
    metric: 'mountains',
    accent: '#48bfff',
    image: '/images/swiss_alps_bg.webp',
    related: ['mountains']
  },
  {
    id: 'beach-lover',
    name: 'Beach Lover',
    category: 'Destinations',
    filter: 'destinations',
    description: 'Explore beautiful coastal destinations.',
    requirement: 'Visit 5 unique beach destinations.',
    target: 5,
    metric: 'beaches',
    accent: '#28dfd3',
    image: '/images/beach.webp',
    related: ['beaches']
  },
  {
    id: 'cultural-traveller',
    name: 'Cultural Traveller',
    category: 'Exploration',
    filter: 'exploration',
    description: 'Experience history, heritage and culture around the world.',
    requirement: 'Visit 5 unique cultural destinations.',
    target: 5,
    metric: 'culture',
    accent: '#ff71cf',
    image: '/images/japan.webp',
    related: ['historical']
  },
  {
    id: 'adventure-seeker',
    name: 'Adventure Seeker',
    category: 'Activities',
    filter: 'activities',
    description: 'Step outside your comfort zone and embrace adventure.',
    requirement: 'Complete 5 qualifying adventure activities.',
    target: 5,
    metric: 'adventures',
    accent: '#ff9a56',
    image: '/images/adventure.webp',
    related: ['adventure']
  },
  {
    id: 'photo-master',
    name: 'Photo Master',
    category: 'Activities',
    filter: 'activities',
    description: 'Preserve your journeys through travel photography.',
    requirement: 'Save 10 unique travel photos in the journal.',
    target: 10,
    metric: 'photos',
    accent: '#65c8ff',
    image: '/images/japan.webp',
    related: ['nature']
  },
  {
    id: 'wishlist-dreamer',
    name: 'Wishlist Dreamer',
    category: 'Exploration',
    filter: 'exploration',
    description: 'Every great journey starts with a dream.',
    requirement: 'Add 3 unique destinations to your wishlist.',
    target: 3,
    metric: 'wishlist',
    accent: '#f43f5e',
    image: '/images/featured-destination.webp',
    related: ['beaches', 'mountains']
  }
];

export const RETAINED_BADGE_IDS = new Set(BADGE_DEFINITIONS.map((badge) => badge.id));
const DESTINATION_CATEGORY_NAMES = ['mountains', 'cities', 'beaches', 'culture'];
const ADVENTURE_PATTERN = /\b(adventure|hike|hiking|trek|trekking|climb|climbing|scuba|rafting|paraglid\w*|ski|skiing|kayak\w*|safari|snorkel\w*|zipline|bungee|skydiv\w*|canyon\w*|surf|surfing|expedition|parasail\w*|quad\s*bike|hot\s*air\s*balloon|dive|diving)\b/i;

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // ignore inaccessible storage
  }
  return null;
}

// Parse YYYY-MM-DD, DD Mon YYYY, or ISO strings strictly without calendar rollover.
export function asDate(value) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value !== 'string' && typeof value !== 'number') return null;

  const raw = String(value).trim();
  if (!raw) return null;

  const rangeMatch = raw.match(/^(\d{4}-\d{2}-\d{2})\s+to\s+\d{4}-\d{2}-\d{2}$/);
  const dateToken = rangeMatch ? rangeMatch[1] : raw;

  const isoOnly = dateToken.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoOnly) {
    const year = Number(isoOnly[1]);
    const month = Number(isoOnly[2]) - 1;
    const day = Number(isoOnly[3]);
    const date = new Date(year, month, day, 12, 0, 0, 0);
    return (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) ? date : null;
  }

  const legacy = dateToken.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (legacy) {
    const day = Number(legacy[1]);
    const month = MONTH_INDEX[legacy[2].toLowerCase()];
    const year = Number(legacy[3]);
    if (month === undefined) return null;
    const date = new Date(year, month, day, 12, 0, 0, 0);
    return (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) ? date : null;
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toDateKey(value) {
  const date = asDate(value);
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayReference() {
  return asDate(getTodayDate()) || new Date();
}

function onOrBeforeToday(value) {
  const date = asDate(value);
  if (!date) return false;
  const today = getTodayReference();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return date <= today;
}

function belongsToCurrentOwner(record, activeOwner) {
  if (!record || typeof record !== 'object') return false;
  const recordOwner = String(
    record.ownerEmail
    || record.userEmail
    || record.user?.email
    || record.passenger?.email
    || record.email
    || ''
  ).trim().toLowerCase();

  if (!recordOwner || !activeOwner || activeOwner === 'guest') return false;
  return recordOwner === activeOwner;
}

function isValidEligibleBooking(booking, activeOwner) {
  if (!booking || typeof booking !== 'object') return false;
  if (booking.demoRecord === true) return false;

  const bookingId = String(booking.id || booking.bookingRef || '').trim();
  if (booking.demoRecord !== false && bookingId && SAMPLE_BOOKING_IDS.has(bookingId)) return false;
  if (!belongsToCurrentOwner(booking, activeOwner)) return false;

  const status = String(booking.status || '').trim().toLowerCase();
  if (status !== 'confirmed' && status !== 'completed') return false;

  const rawDep = booking.departureDate || booking.date || '';
  const rawRet = booking.returnDate || '';

  if (rawDep !== '' && !asDate(rawDep)) return false;
  if (rawRet !== '' && !asDate(rawRet)) return false;

  return true;
}

// Resolve a record against known destination definitions without arbitrary substring matching.
function getDestination(value, id) {
  const idKey = String(id || '').trim().toLowerCase();
  const valueKey = String(value || '').trim().toLowerCase();
  const shortName = valueKey.split(',')[0].replace(/\s*\([^)]*\)/g, '').trim();
  const slugShort = shortName.replace(/\s+/g, '-');

  if (idKey) {
    const byId = DESTINATIONS.find((destination) => String(destination.id).toLowerCase() === idKey);
    if (byId) return byId;
  }

  if (!valueKey && !shortName) return null;

  return DESTINATIONS.find((destination) => {
    const destId = String(destination.id).toLowerCase();
    const destName = String(destination.name).toLowerCase();
    const baseName = destName.replace(/\s*\([^)]*\)/g, '').trim();
    const parenMatch = destName.match(/\(([^)]+)\)/);
    const parenName = parenMatch ? parenMatch[1].trim() : '';
    const segments = baseName.split(/\s*&\s*/).map((part) => part.trim()).filter(Boolean);

    return (
      (valueKey && destName === valueKey)
      || (shortName && (
        destId === shortName
        || destId === slugShort
        || destName === shortName
        || baseName === shortName
        || parenName === shortName
        || segments.includes(shortName)
      ))
    );
  }) || null;
}

// Classify destination categories from authoritative destination metadata or explicit record tags.
function destinationCategories(name, id, record) {
  const destination = getDestination(name, id);
  if (destination) {
    const cat = String(destination.category || '').toLowerCase();
    const travelType = String(destination.travelType || '').toLowerCase();
    return {
      mountains: cat === 'mountains',
      cities: cat === 'cities',
      beaches: cat === 'beaches',
      culture: cat === 'historical' || travelType === 'cultural' || travelType === 'heritage' || travelType === 'historical'
    };
  }

  const metaTokens = [
    record?.category,
    record?.travelType
  ]
    .filter(Boolean)
    .map((token) => String(token).trim().toLowerCase());

  const hasToken = (pattern) => metaTokens.some((token) => pattern.test(token));

  return {
    mountains: hasToken(/^(mountains?|alps|himalayas?|hill\s*station)$/),
    cities: hasToken(/^(city|cities|urban|metropolis)$/),
    beaches: hasToken(/^(beach|beaches|coast|coastal)$/),
    culture: hasToken(/^(historical|history|heritage|culture|cultural)$/)
  };
}

function normalizeCountry(value) {
  const raw = String(value || '').trim();
  if (!raw || /^(global destination|confirmed itinerary|luxury retreat|custom multi-city trip)$/i.test(raw)) {
    return '';
  }
  const parts = raw.split(',').map((part) => part.trim()).filter(Boolean);
  const candidate = parts.length > 1 ? parts[parts.length - 1] : raw;
  const cleanCandidate = candidate.replace(/\s*\([^)]*\)/g, '').trim();
  if (!cleanCandidate || /^(global destination|confirmed itinerary|luxury retreat)$/i.test(cleanCandidate)) {
    return '';
  }
  return CITY_COUNTRY_MAP[cleanCandidate.toLowerCase()] || cleanCandidate;
}

function normalizeVisit(record, source) {
  const name = record.destinationName || record.destination || record.toCity || record.location || record.name || '';
  const destination = getDestination(name, record.destinationId || (source === 'visited destination' ? record.id : ''));
  const id = destination?.id || record.destinationId || (source === 'visited destination' ? record.id : '');
  const cleanCity = String(name || '')
    .split(',')[0]
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toLowerCase();
  const recordCountry = record.destinationCountry && !/→|->/.test(record.destinationCountry)
    ? normalizeCountry(record.destinationCountry)
    : '';
  const country = normalizeCountry(destination?.country)
    || normalizeCountry(record.country)
    || recordCountry
    || CITY_COUNTRY_MAP[cleanCity]
    || normalizeCountry(name.includes(',') ? name : '');
  return {
    id: String(record.id || `${source}-${id || name}`),
    source,
    name: String(destination?.name || name || 'Travel destination').trim(),
    country,
    destinationId: id ? String(id).trim() : '',
    date: record.date || record.departureDate || '',
    image: record.image || record.destinationImage || record.cardImage || record.heroImage || '',
    categories: destinationCategories(name, id, record)
  };
}

function destinationKey(record) {
  if (record.destinationId) {
    return String(record.destinationId).toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  const cleanName = String(record.name || '')
    .split(',')[0]
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const cleanCountry = String(record.country || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return cleanName ? `${cleanName}|${cleanCountry}` : '';
}

function uniqueBy(items, keyFor) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFor(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isAdventureBooking(booking, destination) {
  const cat = String(booking.category || destination?.category || '').toLowerCase();
  if (cat === 'adventure') return true;
  const titleText = String(booking.title || '').trim();
  return Boolean(titleText && ADVENTURE_PATTERN.test(titleText));
}

function datesOverlapOrMatch(dateA, startB, endB) {
  if (!dateA || !startB) return false;
  if (dateA === startB) return true;
  if (endB && dateA >= startB && dateA <= endB) return true;
  return false;
}

export function calculateBadgeProgress(wishlist, bookings) {
  const activeOwner = getJournalOwner();

  let entries = [];
  try {
    entries = safeArray(loadJournalData().userEntries).filter((entry) => {
      if (!entry || typeof entry !== 'object' || entry.status === 'draft' || entry.isDemo || entry.demoRecord) {
        return false;
      }
      const entryOwner = String(entry.ownerEmail || entry.ownerId || '').trim().toLowerCase();
      return !entryOwner || entryOwner === activeOwner;
    });
  } catch (error) {
    console.error('Could not load journal entries for badge progress:', error);
    entries = [];
  }

  // Completed/past-or-today journal entries (excludes future planned entries and invalid dates)
  const completedEntries = entries.filter((entry) => entry.date && onOrBeforeToday(entry.date));

  // 1. User-marked visited destinations from wishlist (excluding demo seed records)
  const visitedFromWishlist = safeArray(wishlist)
    .filter((destination) =>
      destination
      && !destination.demoRecord
      && destination.status === 'visited'
      && belongsToCurrentOwner(destination, activeOwner)
    )
    .map((destination) => normalizeVisit(destination, 'visited destination'));

  // 2. Confirmed & completed bookings belonging to the active user (never cancelled or demo seed records)
  const completedUserBookings = uniqueBy(
    safeArray(bookings).filter((booking) => isValidEligibleBooking(booking, activeOwner)),
    (booking) => String(booking.id || booking.bookingRef || '').trim() || `${booking.destinationName}-${booking.departureDate}`
  );

  const completedExperiences = completedUserBookings.filter((booking) =>
    ['EXPERIENCE', 'ACTIVITY'].includes(String(booking.type || booking.travelStyle || '').trim().toUpperCase())
  );

  const tripBookings = completedUserBookings.filter((booking) =>
    ELIGIBLE_TRIP_TYPES.has(String(booking.type || booking.travelStyle || '').trim().toUpperCase())
  );

  const journalTravelEntries = completedEntries.filter((entry) =>
    ['trip', 'photo'].includes(entry.kind)
  );
  const journalTrips = journalTravelEntries.filter((entry) => entry.kind === 'trip');

  const bookingVisits = tripBookings.map((booking) => normalizeVisit(booking, 'completed trip'));

  const journalVisits = journalTravelEntries.map((entry) => normalizeVisit({
    id: entry.id,
    destination: entry.destination || entry.location,
    destinationId: entry.destinationId,
    date: entry.date,
    image: entry.image,
    tags: entry.tags,
    category: entry.category
  }, 'journal entry'));

  const visits = uniqueBy(
    [...bookingVisits, ...journalVisits, ...visitedFromWishlist],
    destinationKey
  );

  const countries = uniqueBy(
    visits.filter((visit) => visit.country),
    (visit) => visit.country.toLowerCase()
  );

  // Deduplicate trips across booking + journal sources (matching tripId or same destination/date window)
  const tripRecords = [];
  const countedBookingIds = new Set();
  const seenTripKeys = new Set();

  const sortedTripBookings = [...tripBookings].sort((a, b) => {
    const cmp = toDateKey(a.departureDate || a.date).localeCompare(toDateKey(b.departureDate || b.date));
    if (cmp !== 0) return cmp;
    const typeA = String(a.type || a.travelStyle || '').trim().toUpperCase();
    const typeB = String(b.type || b.travelStyle || '').trim().toUpperCase();
    const isStayA = typeA === 'HOTEL' || typeA === 'STAY' ? 0 : 1;
    const isStayB = typeB === 'HOTEL' || typeB === 'STAY' ? 0 : 1;
    return isStayA - isStayB;
  });

  sortedTripBookings.forEach((booking) => {
    const visit = normalizeVisit(booking, 'completed trip');
    const destKey = destinationKey(visit);
    const startKey = toDateKey(booking.departureDate || booking.date);
    const type = String(booking.type || booking.travelStyle || '').trim().toUpperCase();
    const endKey = (type === 'HOTEL' || type === 'STAY')
      ? (toDateKey(booking.returnDate) || startKey)
      : startKey;
    const bookingId = String(booking.id || booking.bookingRef || '').trim();
    const dedupeKey = destKey && startKey ? `${destKey}|${startKey}` : `id:${bookingId}`;

    if (bookingId) countedBookingIds.add(bookingId);
    const existingMatch = destKey && startKey
      ? tripRecords.find((existing) =>
        existing.destKey === destKey && (
          datesOverlapOrMatch(startKey, existing.startKey, existing.endKey)
          || (endKey && endKey > startKey && datesOverlapOrMatch(existing.startKey, startKey, endKey))
        )
      )
      : null;

    if (existingMatch) {
      if (startKey && (!existingMatch.startKey || startKey < existingMatch.startKey)) {
        existingMatch.startKey = startKey;
      }
      if (endKey && (!existingMatch.endKey || endKey > existingMatch.endKey)) {
        existingMatch.endKey = endKey;
      }
      return;
    }

    if (seenTripKeys.has(dedupeKey)) return;
    seenTripKeys.add(dedupeKey);

    tripRecords.push({
      id: bookingId || dedupeKey,
      destKey,
      startKey,
      endKey,
      name: booking.destinationName || booking.title || visit.name || 'Completed trip',
      date: booking.departureDate || booking.date,
      source: 'Completed booking'
    });
  });

  journalTrips.forEach((entry) => {
    const linkedTripId = String(entry.tripId || '').trim();
    if (linkedTripId && countedBookingIds.has(linkedTripId)) return;

    const visit = normalizeVisit({
      id: entry.id,
      destination: entry.destination || entry.location,
      destinationId: entry.destinationId,
      date: entry.date
    }, 'journal entry');
    const destKey = destinationKey(visit);
    const entryDateKey = toDateKey(entry.date);

    const matchesExistingTrip = tripRecords.some((existing) =>
      existing.destKey && destKey && existing.destKey === destKey && datesOverlapOrMatch(entryDateKey, existing.startKey, existing.endKey)
    );
    if (matchesExistingTrip) return;

    const dedupeKey = destKey && entryDateKey ? `${destKey}|${entryDateKey}` : `journal:${entry.id}`;
    if (seenTripKeys.has(dedupeKey)) return;
    seenTripKeys.add(dedupeKey);

    tripRecords.push({
      id: String(entry.id || dedupeKey),
      destKey,
      startKey: entryDateKey,
      endKey: entryDateKey,
      name: entry.destination || entry.location || entry.title || 'Journal trip',
      date: entry.date,
      source: 'Journal entry'
    });
  });

  // Unique travel photos saved in published journal entries
  const photos = uniqueBy(entries.flatMap((entry) => {
    const gallery = safeArray(entry.gallery).map((photo) => (
      typeof photo === 'string' ? photo : photo?.image || photo?.url
    ));
    return [entry.image, ...gallery]
      .filter((image) => typeof image === 'string' && image.trim())
      .map((image, index) => ({
        id: `${entry.id}-photo-${index}`,
        image: image.trim(),
        name: entry.title || 'Travel photo',
        date: entry.date,
        source: 'Journal photo'
      }));
  }), (photo) => photo.image);

  // Qualifying adventure activities from completed experiences & completed journal entries
  const adventureRecords = [];
  const countedAdventureBookingIds = new Set();

  completedExperiences.forEach((booking) => {
    const destination = getDestination(booking.destinationName, booking.destinationId);
    if (!isAdventureBooking(booking, destination)) return;
    const bookingId = String(booking.id || booking.bookingRef || '').trim();
    if (bookingId) countedAdventureBookingIds.add(bookingId);
    adventureRecords.push({
      id: bookingId || `${booking.title}-${booking.departureDate}`,
      name: booking.title || booking.destinationName || 'Adventure experience',
      date: booking.departureDate || booking.date,
      source: 'Confirmed experience'
    });
  });

  completedUserBookings.forEach((booking) => {
    if (String(booking.type || '').trim().toUpperCase() !== 'PACKAGE') return;
    safeArray(booking.itineraryItems).forEach((item, idx) => {
      const cat = String(item?.category || '').trim().toUpperCase();
      if (cat !== 'EXPERIENCE' && cat !== 'ACTIVITY') return;
      const itemTitle = item?.title || booking.destinationName || 'Adventure experience';
      if (!isAdventureBooking({ ...item, title: itemTitle }, getDestination(booking.destinationName, booking.destinationId))) return;
      adventureRecords.push({
        id: item?.uid || `${booking.id}-pkg-act-${idx}`,
        name: itemTitle,
        date: booking.departureDate || booking.date,
        source: 'Trip planner activity'
      });
    });
  });

  completedEntries.forEach((entry) => {
    const linkedTripId = String(entry.tripId || '').trim();
    if (linkedTripId && countedAdventureBookingIds.has(linkedTripId)) return;

    const explicitActivities = safeArray(entry.activities)
      .map((act) => (typeof act === 'string'
        ? { name: act, category: '' }
        : { name: act?.name || act?.title || '', category: act?.category || '' }))
      .filter((act) =>
        act.name && (
          String(act.category).toLowerCase() === 'adventure'
          || ADVENTURE_PATTERN.test(act.name)
        )
      );

    explicitActivities.forEach((act, idx) => {
      adventureRecords.push({
        id: `${entry.id}-act-${idx}`,
        name: act.name,
        date: entry.date,
        source: 'Journal activity'
      });
    });
  });

  const adventures = uniqueBy(
    adventureRecords,
    (item) => String(item.id || `${item.name}-${item.date}`).toLowerCase()
  );

  // Unique user-saved destinations in wishlist (reversible metric)
  const wishlistKeys = new Set();
  const wishlistRecords = safeArray(wishlist).filter((item) => {
    if (!item || item.demoRecord) return false;
    if (!belongsToCurrentOwner(item, activeOwner)) return false;
    const resolved = getDestination(item.name, item.id);
    const idKey = String(resolved?.id || item.id || '').trim().toLowerCase();
    const country = normalizeCountry(resolved?.country || item.country).toLowerCase();
    const cleanName = String(resolved?.name || item.name || '').trim().toLowerCase();
    const keys = [idKey && `id:${idKey}`, cleanName && `place:${cleanName}|${country}`].filter(Boolean);
    if (!keys.length) return false;
    const isDuplicate = keys.some((key) => wishlistKeys.has(key));
    keys.forEach((key) => wishlistKeys.add(key));
    return !isDuplicate;
  }).map((item) => ({
    id: item.id,
    name: item.name,
    source: 'Wishlist'
  }));

  const destinationMetrics = Object.fromEntries(
    DESTINATION_CATEGORY_NAMES.map((category) => [category, []])
  );
  visits.forEach((visit) => {
    DESTINATION_CATEGORY_NAMES.forEach((category) => {
      if (visit.categories[category]) destinationMetrics[category].push(visit);
    });
  });

  const metrics = {
    ...destinationMetrics,
    trips: tripRecords,
    countries,
    photos,
    adventures,
    wishlist: wishlistRecords
  };

  return BADGE_DEFINITIONS.map((badge) => {
    const records = metrics[badge.metric] || [];
    const progress = Math.min(records.length, badge.target);
    return {
      ...badge,
      progress,
      unlocked: progress >= badge.target,
      reversible: REVERSIBLE_BADGE_IDS.has(badge.id),
      records,
      percentage: Math.min(100, Math.round((progress / badge.target) * 100))
    };
  });
}

function achievementKey() {
  return `${BADGE_STATE_PREFIX}${encodeURIComponent(getJournalOwner())}`;
}

function resetBadgeAchievementsOnce() {
  const storage = getStorage();
  if (!storage) return;
  const ownerKey = encodeURIComponent(getJournalOwner());
  const resetKey = `${BADGE_RESET_PREFIX}${ownerKey}`;
  if (storage.getItem(resetKey) === BADGE_RESET_VERSION) return;

  storage.removeItem(achievementKey());
  storage.setItem(resetKey, BADGE_RESET_VERSION);
}

function sanitizeAchievements(rawAchievements) {
  const sanitized = {};
  Object.entries(rawAchievements).forEach(([badgeId, record]) => {
    if (RETAINED_BADGE_IDS.has(badgeId) && record && typeof record === 'object') {
      sanitized[badgeId] = record;
    }
  });
  return sanitized;
}

export function loadBadgeAchievements() {
  const storage = getStorage();
  if (!storage) return {};

  resetBadgeAchievementsOnce();
  const key = achievementKey();
  const stored = storage.getItem(key);
  if (!stored) return {};

  const achievements = JSON.parse(stored);
  if (!achievements || Array.isArray(achievements) || typeof achievements !== 'object') {
    throw new Error('Saved badge achievements have an unexpected format.');
  }

  const sanitized = sanitizeAchievements(achievements);
  if (Object.keys(sanitized).length !== Object.keys(achievements).length) {
    storage.setItem(key, JSON.stringify(sanitized));
  }
  return sanitized;
}

export function recordBadgeUnlocks(badges) {
  const storage = getStorage();
  const achievements = loadBadgeAchievements();
  const newlyUnlocked = [];
  let changed = false;

  badges.forEach((badge) => {
    if (badge.unlocked && !achievements[badge.id]) {
      achievements[badge.id] = { unlockedAt: new Date().toISOString() };
      newlyUnlocked.push(badge.id);
      changed = true;
    } else if (badge.reversible && !badge.unlocked && achievements[badge.id]) {
      delete achievements[badge.id];
      changed = true;
    }
  });

  if (changed && storage) {
    storage.setItem(achievementKey(), JSON.stringify(achievements));
  }
  return { achievements, newlyUnlocked };
}

export function mergeBadgesWithAchievements(computedBadges, achievements = {}) {
  return safeArray(computedBadges).map((badge) => {
    const achievedRecord = achievements?.[badge.id];
    const unlocked = badge.reversible
      ? Boolean(badge.unlocked)
      : Boolean(badge.unlocked || achievedRecord);
    return {
      ...badge,
      unlocked,
      unlockedAt: achievedRecord?.unlockedAt || null
    };
  });
}

function resolveRecordYear(value, fallbackValue) {
  const parsed = asDate(value) || asDate(fallbackValue);
  return parsed ? parsed.getFullYear() : null;
}

function resolveValidRating(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 1 && num <= 5 ? num : null;
}

// Compute real user travel metrics (trips, countries, destinations, avg rating) for Dashboard & Profile.
export function calculateTravelStats(wishlist, bookings, period = 'year') {
  const activeOwner = getJournalOwner();
  const currentYear = (getTodayReference() || new Date()).getFullYear();
  const filterByYear = period === 'year';

  let entries = [];
  try {
    entries = safeArray(loadJournalData().userEntries).filter((entry) => {
      if (!entry || typeof entry !== 'object' || entry.status === 'draft' || entry.isDemo || entry.demoRecord) {
        return false;
      }
      const entryOwner = String(entry.ownerEmail || entry.ownerId || '').trim().toLowerCase();
      return !entryOwner || entryOwner === activeOwner;
    });
  } catch {
    entries = [];
  }

  const activeBookings = uniqueBy(
    safeArray(bookings).filter((booking) => {
      if (!booking || typeof booking !== 'object' || booking.demoRecord === true) return false;
      const bookingId = String(booking.id || booking.bookingRef || '').trim();
      if (booking.demoRecord !== false && bookingId && SAMPLE_BOOKING_IDS.has(bookingId)) return false;
      if (!belongsToCurrentOwner(booking, activeOwner)) return false;
      return String(booking.status || '').trim().toLowerCase() !== 'cancelled';
    }),
    (booking) => String(booking.id || booking.bookingRef || '').trim() || `${booking.destinationName}-${booking.departureDate}`
  );

  const visitedWishlist = safeArray(wishlist).filter((item) => (
    item
    && !item.demoRecord
    && item.status === 'visited'
    && belongsToCurrentOwner(item, activeOwner)
  ));

  const matchesPeriod = (primaryDate, fallbackDate) => {
    if (!filterByYear) return true;
    const year = resolveRecordYear(primaryDate, fallbackDate);
    return year === null || year === currentYear;
  };

  const periodBookings = activeBookings.filter((booking) =>
    matchesPeriod(booking.departureDate || booking.date, booking.createdAt)
  );
  const periodEntries = entries.filter((entry) =>
    matchesPeriod(entry.date, entry.createdAt)
  );
  const periodVisited = visitedWishlist.filter((item) =>
    matchesPeriod(item.visitedDate || item.addedDate, item.updatedAt)
  );

  const bookingKeys = new Set();
  periodBookings.forEach((booking) => {
    const visit = normalizeVisit(booking, 'booking');
    const dKey = destinationKey(visit);
    const dateToken = toDateKey(booking.departureDate || booking.date);
    if (dKey && dateToken) {
      bookingKeys.add(`${dKey}|${dateToken}`);
    }
  });

  const extraJournalTrips = periodEntries.filter((entry) => {
    if (entry.kind !== 'trip') return false;
    const visit = normalizeVisit({
      id: entry.id,
      destination: entry.destination || entry.location,
      destinationId: entry.destinationId,
      date: entry.date
    }, 'journal');
    const dKey = destinationKey(visit);
    const dateToken = toDateKey(entry.date);
    return !(dKey && dateToken && bookingKeys.has(`${dKey}|${dateToken}`));
  });

  const packageSubVisits = [];
  periodBookings.forEach((booking) => {
    if (Array.isArray(booking.itineraryItems)) {
      booking.itineraryItems.forEach((item, idx) => {
        if (item?.location || item?.destinationName || item?.destinationId) {
          packageSubVisits.push(normalizeVisit({
            id: `${booking.id}-sub-${idx}`,
            destinationName: item.destinationName || item.location || booking.destinationName,
            destinationId: item.destinationId || booking.destinationId,
            country: item.country || booking.destinationCountry,
            date: booking.departureDate || booking.date
          }, 'package-item'));
        }
      });
    }
  });

  const bookingVisits = periodBookings.map((booking) => normalizeVisit(booking, 'booking'));
  const journalVisits = periodEntries
    .filter((entry) => ['trip', 'photo'].includes(entry.kind))
    .map((entry) => normalizeVisit({
      id: entry.id,
      destination: entry.destination || entry.location,
      destinationId: entry.destinationId,
      date: entry.date
    }, 'journal'));
  const wishlistVisits = periodVisited.map((item) => normalizeVisit(item, 'visited destination'));

  const uniqueVisits = uniqueBy(
    [...bookingVisits, ...packageSubVisits, ...journalVisits, ...wishlistVisits],
    destinationKey
  );

  const uniqueCountries = uniqueBy(
    uniqueVisits.filter((visit) => visit.country),
    (visit) => visit.country.toLowerCase()
  );

  const ratings = [];
  periodBookings.forEach((booking) => {
    const dest = getDestination(
      booking.destinationName || booking.toCity || booking.to,
      booking.destinationId
    );
    const val = resolveValidRating(booking.rating) ?? resolveValidRating(dest?.rating);
    if (val !== null) ratings.push(val);
  });
  periodVisited.forEach((item) => {
    const dest = getDestination(item.name, item.id);
    const val = resolveValidRating(item.rating) ?? resolveValidRating(dest?.rating);
    if (val !== null) ratings.push(val);
  });
  periodEntries.forEach((entry) => {
    const val = resolveValidRating(entry.rating);
    if (val !== null) ratings.push(val);
  });

  const avgRating = ratings.length > 0
    ? (ratings.reduce((sum, score) => sum + score, 0) / ratings.length).toFixed(1)
    : null;

  return {
    trips: periodBookings.length + extraJournalTrips.length,
    countries: uniqueCountries.length,
    destinations: uniqueVisits.length,
    avgRating,
    ratedCount: ratings.length
  };
}
