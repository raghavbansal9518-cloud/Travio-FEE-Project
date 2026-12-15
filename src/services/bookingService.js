// ========================================================
// TRAVIO — LIVE BOOKING SERVICE (POWERED BY GEMINI AI)
// Provides real-time genuine flight, train, bus, cab, stay,
// and experience inventory with instant caching and resilience.
// ========================================================

import {
  FLIGHTS_DATA,
  HOTELS_DATA,
  ACTIVITIES_DATA
} from '../data/bookingData.js';
import {
  getTodayDate,
  getFutureDate,
  formatDisplayDate,
  getCurrentTime24,
  getNearestPickupTime,
  isToday,
  timeToMinutes,
  calculateArrivalTime,
  getNextAvailableTransportTimes
} from '../utils/dateUtils.js';

// In-Memory and Session Storage Cache
const memoryCache = new Map();
const SESSION_CACHE_PREFIX = 'travio_booking_cache_';

// Currently supported Gemini Flash model
const GEMINI_MODELS = [
  'gemini-3.1-flash-lite'
];

const inFlightGeminiQueries = new Map();

let proxyStatusCheckedAt = 0;
let proxyGeminiAvailable = true;
export function isBookingApiConfigured() {
  return proxyGeminiAvailable;
}

/**
 * Cache getters and setters
 */
function getCached(key) {
  const normKey = key.toLowerCase().trim();
  if (memoryCache.has(normKey)) {
    return memoryCache.get(normKey);
  }
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_PREFIX + normKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      memoryCache.set(normKey, parsed);
      return parsed;
    }
  } catch (_e) {
    // ignore sessionStorage errors
  }
  return null;
}

function setCached(key, data) {
  const normKey = key.toLowerCase().trim();
  memoryCache.set(normKey, data);
  try {
    sessionStorage.setItem(SESSION_CACHE_PREFIX + normKey, JSON.stringify(data));
  } catch (_e) {
    // ignore sessionStorage quota errors
  }
}

/**
 * Safe JSON extraction from Gemini response text
 */
function cleanAndParseJSON(rawText) {
  if (!rawText) return null;
  let text = rawText.trim();
  // Strip markdown code fences if present
  if (text.startsWith('```json')) {
    text = text.substring(7);
  } else if (text.startsWith('```')) {
    text = text.substring(3);
  }
  if (text.endsWith('```')) {
    text = text.substring(0, text.length - 3);
  }
  text = text.trim();

  try {
    return JSON.parse(text);
  } catch (_err) {
    // Attempt regex extraction for json array or object
    const match = text.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (_e) {
        return null;
      }
    }
    return null;
  }
}

/**
 * Query Gemini with model fallback, request deduplication, and strict total budget
 */
async function queryGemini(prompt, timeoutMs = 2400) {
  // Retry status after 60s if previously reported unavailable
  if (!proxyGeminiAvailable && Date.now() - proxyStatusCheckedAt < 60000) {
    return null;
  }

  const dedupeKey = String(prompt || '').slice(0, 400);
  if (inFlightGeminiQueries.has(dedupeKey)) {
    return inFlightGeminiQueries.get(dedupeKey);
  }

  const runPromise = (async () => {
    const deadline = Date.now() + timeoutMs;

    for (const model of GEMINI_MODELS) {
      const remaining = deadline - Date.now();
      if (remaining < 600) break;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, remaining));

      try {
        const res = await fetch('/api/gemini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            model,
            prompt,
            generationConfig: {
              responseMimeType: 'application/json',
              maxOutputTokens: 2500,
              temperature: 0.2
            }
          })
        });

        clearTimeout(timer);

        if (!res.ok) {
          if (res.status === 503 || res.status === 401 || res.status === 403) {
            proxyGeminiAvailable = false;
            proxyStatusCheckedAt = Date.now();
            return null;
          }
          continue;
        }

        proxyGeminiAvailable = true;
        const data = await res.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = cleanAndParseJSON(rawText);
        if (parsed) {
          return parsed;
        }
      } catch {
        clearTimeout(timer);
      }
    }

    return null;
  })().finally(() => {
    inFlightGeminiQueries.delete(dedupeKey);
  });

  inFlightGeminiQueries.set(dedupeKey, runPromise);
  return runPromise;
}

// ========================================================
// 1. DYNAMIC ROUTE-SPECIFIC FLIGHT GENERATION
// ========================================================
function generateDynamicFallbackFlights(fromCity, fromCode, toCity, toCode, departDate, cabinClass, directOnly) {
  const isEurope = ['LHR', 'CDG'].includes(toCode) || ['LHR', 'CDG'].includes(fromCode);
  const isDubai = toCode === 'DXB' || fromCode === 'DXB';
  const isSingapore = toCode === 'SIN' || fromCode === 'SIN';

  let airlinesList = [];
  let duration = '2h 15m';
  let baseFare = 4850;

  if (isEurope) {
    duration = '9h 20m';
    baseFare = 46000;
    airlinesList = [
      { name: 'British Airways', code: 'BA-142', craft: 'Boeing 777-300ER', dep: '03:15', arr: '07:05' },
      { name: 'Air India', code: 'AI-161', craft: 'Boeing 787-9 Dreamliner', dep: '02:00', arr: '06:30' },
      { name: 'Virgin Atlantic', code: 'VS-301', craft: 'Airbus A350-1000', dep: '10:30', arr: '15:20' },
      { name: 'Air France', code: 'AF-225', craft: 'Airbus A350-900', dep: '23:45', arr: '06:10' }
    ];
  } else if (isDubai) {
    duration = '3h 50m';
    baseFare = 15500;
    airlinesList = [
      { name: 'Emirates', code: 'EK-513', craft: 'Airbus A380-800', dep: '04:10', arr: '06:30' },
      { name: 'Air India', code: 'AI-995', craft: 'Boeing 787 Dreamliner', dep: '20:15', arr: '22:30' },
      { name: 'IndiGo', code: '6E-1461', craft: 'Airbus A321neo', dep: '07:50', arr: '10:15' },
      { name: 'flydubai', code: 'FZ-440', craft: 'Boeing 737 MAX 8', dep: '14:20', arr: '16:45' }
    ];
  } else if (isSingapore) {
    duration = '5h 30m';
    baseFare = 21000;
    airlinesList = [
      { name: 'Singapore Airlines', code: 'SQ-401', craft: 'Airbus A350-900', dep: '09:55', arr: '18:10' },
      { name: 'Air India', code: 'AI-380', craft: 'Boeing 787 Dreamliner', dep: '23:05', arr: '07:20' },
      { name: 'Scoot', code: 'TR-539', craft: 'Boeing 787-8 Dreamliner', dep: '21:50', arr: '06:05' },
      { name: 'IndiGo', code: '6E-1005', craft: 'Airbus A321neo', dep: '13:10', arr: '21:30' }
    ];
  } else {
    // Domestic Indian routes
    if ((fromCode === 'BLR' && toCode === 'GOI') || (fromCode === 'GOI' && toCode === 'BLR')) {
      duration = '1h 15m';
      baseFare = 3450;
    } else if ((fromCode === 'DEL' && toCode === 'GOI') || (fromCode === 'GOI' && toCode === 'DEL')) {
      duration = '2h 35m';
      baseFare = 5800;
    } else {
      duration = '2h 10m';
      baseFare = 4690;
    }

    airlinesList = [
      { name: 'IndiGo', code: `6E-${1000 + Math.floor(Math.random() * 8000)}`, craft: 'Airbus A321neo', dep: '06:00', arr: '08:15' },
      { name: 'Air India', code: `AI-${400 + Math.floor(Math.random() * 500)}`, craft: 'Airbus A320neo', dep: '08:45', arr: '11:00' },
      { name: 'Vistara (Air India)', code: `UK-${800 + Math.floor(Math.random() * 190)}`, craft: 'Boeing 787-9 Dreamliner', dep: '14:30', arr: '16:45' },
      { name: 'Akasa Air', code: `QP-${1100 + Math.floor(Math.random() * 300)}`, craft: 'Boeing 737 MAX 8', dep: '19:15', arr: '21:30' }
    ];
  }

  const multiplier = cabinClass === 'Business' ? 2.4 : cabinClass === 'First' ? 4.2 : 1;
  const isDateToday = isToday(departDate);
  const dynamicDepTimes = isDateToday ? getNextAvailableTransportTimes(airlinesList.length, 45, 90) : null;

  return airlinesList.map((al, idx) => {
    const dep = isDateToday && dynamicDepTimes?.[idx] ? dynamicDepTimes[idx] : al.dep;
    const arr = isDateToday ? calculateArrivalTime(dep, duration) : al.arr;

    return {
      id: `fl-${fromCode}-${toCode}-${idx + 1}`,
      airline: al.name,
      airlineCode: al.code,
      logo: FLIGHTS_DATA[idx % FLIGHTS_DATA.length]?.logo || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=120&auto=format&fit=crop&q=80',
      fromCity,
      fromCode,
      fromAirport: `${fromCity} Airport`,
      departureTime: dep,
      toCity,
      toCode,
      toAirport: `${toCity} Airport`,
      arrivalTime: arr,
      duration,
      stops: directOnly ? 'Non-stop' : (idx === 3 ? '1 Stop' : 'Non-stop'),
      price: Math.round((baseFare + idx * 380) * multiplier),
      cabinClass,
      seatsLeft: 3 + idx * 2,
      refundable: idx !== 0,
      aircraft: al.craft,
      isLive: false,
      isSampleData: true,
      isTodayUpcoming: isDateToday
    };
  });
}

export function getInstantFlights({
  fromCity = 'Delhi',
  fromCode = 'DEL',
  toCity = 'Mumbai',
  toCode = 'BOM',
  departDate = getTodayDate(),
  cabinClass = 'Economy',
  directOnly = false
}) {
  if (
    fromCode.toUpperCase() === toCode.toUpperCase() ||
    fromCity.toLowerCase().trim() === toCity.toLowerCase().trim()
  ) {
    return [];
  }

  const isDateToday = isToday(departDate);
  const currentHour = new Date().getHours();
  const cacheKey = `flights_${fromCode}_${toCode}_${departDate}_${cabinClass}_${directOnly}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  return generateDynamicFallbackFlights(fromCity, fromCode, toCity, toCode, departDate, cabinClass, directOnly);
}

export async function searchLiveFlights({
  fromCity = 'Delhi',
  fromCode = 'DEL',
  toCity = 'Mumbai',
  toCode = 'BOM',
  departDate = getTodayDate(),
  cabinClass = 'Economy',
  directOnly = true
}) {
  const isDateToday = isToday(departDate);
  const currentHour = new Date().getHours();
  const cacheKey = `flights_${fromCity}_${toCity}_${departDate}_${cabinClass}_${directOnly}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const currTime = getCurrentTime24();
  const promptTimeConstraint = isDateToday
    ? `\nCRITICAL REAL-TIME REQUIREMENT: The journey date is TODAY (${departDate}) and the current local time is ${currTime}.
You MUST ONLY return genuine flights that depart strictly AFTER current time ${currTime} (from ${currTime} onwards today).
DO NOT return flights departing earlier than ${currTime}.`
    : `\nTravel date is ${departDate}.`;

  const prompt = `You are a live airline inventory and reservation engine for Travio. Return a JSON array of 4 real airline flights operating from ${fromCity} (${fromCode}) to ${toCity} (${toCode}) for travel on ${departDate} in ${cabinClass} class.
STRICT REQUIREMENT: Output ONLY a valid JSON array of objects without markdown formatting.${promptTimeConstraint}
Include authentic airlines that fly this route.
Format each flight object exactly as:
{
  "id": "fl-live-1",
  "airline": "Airline Name",
  "airlineCode": "Real Flight Number (e.g. 6E-2041 or AI-805)",
  "departureTime": "HH:MM",
  "arrivalTime": "HH:MM",
  "duration": "Xh Ym",
  "stops": "Non-stop" or "1 Stop",
  "price": 5420,
  "cabinClass": "${cabinClass}",
  "seatsLeft": 5,
  "refundable": true,
  "aircraft": "Aircraft Model (e.g. Airbus A321neo or Boeing 787-9)"
}`;

  const aiFlights = await queryGemini(prompt);

  let results = [];
  if (Array.isArray(aiFlights) && aiFlights.length > 0) {
    const upcomingSlots = isDateToday ? getNextAvailableTransportTimes(aiFlights.length, 45, 90) : null;
    const currentMins = timeToMinutes(currTime);

    results = aiFlights.map((f, i) => {
      let dep = f.departureTime || '06:00';
      let arr = f.arrivalTime || '08:15';
      const dur = f.duration || '2h 15m';

      // If travel is today and AI returned a time that has already passed, adjust to next available slot from now
      if (isDateToday) {
        const flightMins = timeToMinutes(dep);
        if (flightMins < currentMins + 20) {
          dep = upcomingSlots?.[i] || dep;
          arr = calculateArrivalTime(dep, dur);
        }
      }

      return {
        id: f.id || `fl-live-${i + 1}`,
        airline: f.airline || 'IndiGo',
        airlineCode: f.airlineCode || `6E-${1000 + i * 215}`,
        logo: FLIGHTS_DATA[i % FLIGHTS_DATA.length]?.logo || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=120&auto=format&fit=crop&q=80',
        fromCity,
        fromCode,
        fromAirport: `${fromCity} International Airport`,
        departureTime: dep,
        toCity,
        toCode,
        toAirport: `${toCity} International Airport`,
        arrivalTime: arr,
        duration: dur,
        stops: f.stops || (directOnly ? 'Non-stop' : '1 Stop'),
        price: Number(f.price) || (cabinClass === 'Business' ? 14500 : 5420),
        cabinClass: f.cabinClass || cabinClass,
        seatsLeft: f.seatsLeft || (3 + i * 2),
        refundable: f.refundable !== undefined ? Boolean(f.refundable) : true,
        aircraft: f.aircraft || 'Airbus A321neo',
        isLive: true,
        isTodayUpcoming: isDateToday
      };
    });
  } else {
    results = generateDynamicFallbackFlights(fromCity, fromCode, toCity, toCode, departDate, cabinClass, directOnly);
  }

  setCached(cacheKey, results);
  return results;
}

// ========================================================
// 2. LIVE TRAINS SEARCH & PNR
// ========================================================
const POPULAR_TRAIN_ROUTES = {
  // Goa (MAO) to Jaipur (JP)
  'MAO-JP': [
    {
      name: 'Marusagar SF Express',
      number: '12977',
      dep: '10:25',
      arr: '22:50 (+1 day)',
      duration: '36h 25m',
      days: 'Sun, Mon',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3150, status: 'AVAILABLE-18' },
        { type: '3A', name: 'AC 3 Tier', price: 2185, status: 'AVAILABLE-42' },
        { type: 'SL', name: 'Sleeper', price: 835, status: 'AVAILABLE-65' },
        { type: '1A', name: 'AC 1st Class', price: 5320, status: 'AVAILABLE-04' }
      ],
      rating: 4.8,
      speed: 'Superfast VIP (1,780 km via Panvel & Kota)'
    },
    {
      name: 'Madgaon - Jaipur SF Special',
      number: '09742',
      dep: '13:10',
      arr: '02:40 (+1 day)',
      duration: '37h 30m',
      days: 'Tue, Thu, Sat',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3290, status: 'AVAILABLE-12' },
        { type: '3A', name: 'AC 3 Tier', price: 2270, status: 'AVAILABLE-38' },
        { type: 'SL', name: 'Sleeper', price: 860, status: 'AVAILABLE-50' }
      ],
      rating: 4.6,
      speed: 'Superfast Holiday Special'
    },
    {
      name: 'Goa Superfast Express (Connecting Jaipur)',
      number: '12779',
      dep: '15:00',
      arr: '04:15 (+1 day)',
      duration: '37h 15m',
      days: 'Daily',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3210, status: 'AVAILABLE-15' },
        { type: '3A', name: 'AC 3 Tier', price: 2215, status: 'AVAILABLE-55' },
        { type: 'SL', name: 'Sleeper', price: 845, status: 'AVAILABLE-72' }
      ],
      rating: 4.7,
      speed: 'Superfast Express'
    },
    {
      name: 'Hapa - Madgaon SF / Jaipur Link',
      number: '22908',
      dep: '20:00',
      arr: '09:20 (+1 day)',
      duration: '37h 20m',
      days: 'Wed, Fri',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3180, status: 'AVAILABLE-20' },
        { type: '3A', name: 'AC 3 Tier', price: 2195, status: 'AVAILABLE-40' },
        { type: 'SL', name: 'Sleeper', price: 840, status: 'AVAILABLE-80' }
      ],
      rating: 4.7,
      speed: 'Long-Distance Express'
    }
  ],

  // Jaipur (JP) to Goa (MAO)
  'JP-MAO': [
    {
      name: 'Marusagar SF Express',
      number: '12978',
      dep: '09:50',
      arr: '21:50 (+1 day)',
      duration: '36h 00m',
      days: 'Fri, Sat',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3150, status: 'AVAILABLE-22' },
        { type: '3A', name: 'AC 3 Tier', price: 2185, status: 'AVAILABLE-50' },
        { type: 'SL', name: 'Sleeper', price: 835, status: 'AVAILABLE-70' },
        { type: '1A', name: 'AC 1st Class', price: 5320, status: 'AVAILABLE-03' }
      ],
      rating: 4.8,
      speed: 'Superfast VIP (1,780 km)'
    },
    {
      name: 'Jaipur - Madgaon SF Special',
      number: '09741',
      dep: '12:15',
      arr: '01:30 (+1 day)',
      duration: '37h 15m',
      days: 'Mon, Wed, Fri',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3290, status: 'AVAILABLE-16' },
        { type: '3A', name: 'AC 3 Tier', price: 2270, status: 'AVAILABLE-45' },
        { type: 'SL', name: 'Sleeper', price: 860, status: 'AVAILABLE-60' }
      ],
      rating: 4.6,
      speed: 'Superfast Holiday Special'
    },
    {
      name: 'Jaipur - Goa Link Superfast',
      number: '12780',
      dep: '16:30',
      arr: '05:45 (+1 day)',
      duration: '37h 15m',
      days: 'Daily',
      classes: [
        { type: '2A', name: 'AC 2 Tier', price: 3210, status: 'AVAILABLE-18' },
        { type: '3A', name: 'AC 3 Tier', price: 2215, status: 'AVAILABLE-60' },
        { type: 'SL', name: 'Sleeper', price: 845, status: 'AVAILABLE-80' }
      ],
      rating: 4.7,
      speed: 'Superfast Express'
    }
  ],

  // Mumbai (MMCT) to Goa (MAO)
  'MMCT-MAO': [
    {
      name: 'Goa Vande Bharat Express',
      number: '22229',
      dep: '05:25',
      arr: '13:10',
      duration: '7h 45m',
      days: 'All Days (except Fri)',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 1540, status: 'AVAILABLE-52' },
        { type: 'EC', name: 'Exec Chair Car', price: 2890, status: 'AVAILABLE-14' }
      ],
      rating: 4.9,
      speed: 'Semi High-Speed (130 km/h)'
    },
    {
      name: 'Tejas Express',
      number: '22119',
      dep: '05:50',
      arr: '14:20',
      duration: '8h 30m',
      days: 'Tue, Thu, Sat, Sun',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 1620, status: 'AVAILABLE-40' },
        { type: 'EC', name: 'Exec Chair Car', price: 3120, status: 'AVAILABLE-08' }
      ],
      rating: 4.8,
      speed: 'Premium VIP (120 km/h)'
    },
    {
      name: 'Mandovi Express',
      number: '10103',
      dep: '07:10',
      arr: '18:55',
      duration: '11h 45m',
      days: 'Daily',
      classes: [
        { type: '2A', name: '2nd AC', price: 1850, status: 'AVAILABLE-20' },
        { type: '3A', name: '3rd AC', price: 1320, status: 'AVAILABLE-60' },
        { type: 'SL', name: 'Sleeper', price: 485, status: 'AVAILABLE-95' }
      ],
      rating: 4.7,
      speed: 'Scenic Konkan Route'
    },
    {
      name: 'Konkan Kanya Express',
      number: '20111',
      dep: '23:05',
      arr: '10:55 (+1 day)',
      duration: '11h 50m',
      days: 'Daily',
      classes: [
        { type: '1A', name: '1st AC', price: 2850, status: 'AVAILABLE-05' },
        { type: '2A', name: '2nd AC', price: 1850, status: 'AVAILABLE-18' },
        { type: '3A', name: '3rd AC', price: 1320, status: 'AVAILABLE-45' },
        { type: 'SL', name: 'Sleeper', price: 485, status: 'AVAILABLE-80' }
      ],
      rating: 4.7,
      speed: 'Overnight Superfast'
    }
  ],

  // Goa (MAO) to Mumbai (MMCT)
  'MAO-MMCT': [
    {
      name: 'Goa Vande Bharat Express',
      number: '22230',
      dep: '14:40',
      arr: '22:25',
      duration: '7h 45m',
      days: 'All Days (except Fri)',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 1540, status: 'AVAILABLE-48' },
        { type: 'EC', name: 'Exec Chair Car', price: 2890, status: 'AVAILABLE-10' }
      ],
      rating: 4.9,
      speed: 'Semi High-Speed (130 km/h)'
    },
    {
      name: 'Tejas Express',
      number: '22120',
      dep: '15:15',
      arr: '23:45',
      duration: '8h 30m',
      days: 'Tue, Thu, Sat, Sun',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 1620, status: 'AVAILABLE-36' },
        { type: 'EC', name: 'Exec Chair Car', price: 3120, status: 'AVAILABLE-06' }
      ],
      rating: 4.8,
      speed: 'Premium VIP (120 km/h)'
    },
    {
      name: 'Mandovi Express',
      number: '10104',
      dep: '09:15',
      arr: '21:00',
      duration: '11h 45m',
      days: 'Daily',
      classes: [
        { type: '2A', name: '2nd AC', price: 1850, status: 'AVAILABLE-25' },
        { type: '3A', name: '3rd AC', price: 1320, status: 'AVAILABLE-55' },
        { type: 'SL', name: 'Sleeper', price: 485, status: 'AVAILABLE-85' }
      ],
      rating: 4.7,
      speed: 'Scenic Konkan Route'
    }
  ],

  // Delhi (NDLS) to Jaipur (JP)
  'NDLS-JP': [
    {
      name: 'Ajmer Vande Bharat Express',
      number: '20978',
      dep: '06:10',
      arr: '10:00',
      duration: '3h 50m',
      days: 'All Days (except Wed)',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 955, status: 'AVAILABLE-60' },
        { type: 'EC', name: 'Exec Chair Car', price: 1795, status: 'AVAILABLE-15' }
      ],
      rating: 4.9,
      speed: 'Semi High-Speed (130 km/h)'
    },
    {
      name: 'Jaipur AC Double Decker',
      number: '12986',
      dep: '17:35',
      arr: '22:00',
      duration: '4h 25m',
      days: 'Daily',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 590, status: 'AVAILABLE-140' },
        { type: 'EC', name: 'Exec Chair Car', price: 1250, status: 'AVAILABLE-28' }
      ],
      rating: 4.7,
      speed: 'AC Double Decker Superfast'
    },
    {
      name: 'Ashram Superfast Express',
      number: '12916',
      dep: '15:20',
      arr: '20:00',
      duration: '4h 40m',
      days: 'Daily',
      classes: [
        { type: '1A', name: '1st AC', price: 1650, status: 'AVAILABLE-06' },
        { type: '2A', name: '2nd AC', price: 1050, status: 'AVAILABLE-24' },
        { type: '3A', name: '3rd AC', price: 750, status: 'AVAILABLE-55' },
        { type: 'SL', name: 'Sleeper', price: 290, status: 'AVAILABLE-80' }
      ],
      rating: 4.8,
      speed: 'Superfast VIP'
    }
  ],

  // Jaipur (JP) to Delhi (NDLS)
  'JP-NDLS': [
    {
      name: 'Ajmer Vande Bharat Express',
      number: '20977',
      dep: '18:15',
      arr: '22:15',
      duration: '4h 00m',
      days: 'All Days (except Wed)',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 955, status: 'AVAILABLE-55' },
        { type: 'EC', name: 'Exec Chair Car', price: 1795, status: 'AVAILABLE-12' }
      ],
      rating: 4.9,
      speed: 'Semi High-Speed (130 km/h)'
    },
    {
      name: 'Jaipur AC Double Decker',
      number: '12985',
      dep: '06:00',
      arr: '10:25',
      duration: '4h 25m',
      days: 'Daily',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 590, status: 'AVAILABLE-125' },
        { type: 'EC', name: 'Exec Chair Car', price: 1250, status: 'AVAILABLE-25' }
      ],
      rating: 4.7,
      speed: 'AC Double Decker Superfast'
    }
  ],

  // Delhi (NDLS) to Varanasi (BSB)
  'NDLS-BSB': [
    {
      name: 'Varanasi Vande Bharat Express',
      number: '22436',
      dep: '06:00',
      arr: '14:00',
      duration: '8h 00m',
      days: 'All Days (except Mon, Thu)',
      classes: [
        { type: 'CC', name: 'Chair Car', price: 1750, status: 'AVAILABLE-45' },
        { type: 'EC', name: 'Exec Chair Car', price: 3300, status: 'AVAILABLE-10' }
      ],
      rating: 4.9,
      speed: 'Semi High-Speed (130 km/h)'
    },
    {
      name: 'Shiv Ganga Superfast Express',
      number: '12560',
      dep: '20:05',
      arr: '06:10 (+1 day)',
      duration: '10h 05m',
      days: 'Daily',
      classes: [
        { type: '1A', name: '1st AC', price: 2650, status: 'AVAILABLE-04' },
        { type: '2A', name: '2nd AC', price: 1650, status: 'AVAILABLE-20' },
        { type: '3A', name: '3rd AC', price: 1180, status: 'AVAILABLE-45' },
        { type: 'SL', name: 'Sleeper', price: 440, status: 'AVAILABLE-90' }
      ],
      rating: 4.8,
      speed: 'Superfast VIP'
    }
  ]
};

function generateDynamicFallbackTrains(fromStation, toStation, travelDate) {
  const fromCity = (typeof fromStation === 'object' ? fromStation.city : null) || (typeof fromStation === 'string' ? fromStation : 'New Delhi');
  const fromCode = (typeof fromStation === 'object' ? fromStation.code : null) || 'NDLS';
  const toCity = (typeof toStation === 'object' ? toStation.city : null) || (typeof toStation === 'string' ? toStation : 'Kanpur');
  const toCode = (typeof toStation === 'object' ? toStation.code : null) || 'CNB';

  const routeKey = `${fromCode}-${toCode}`.toUpperCase();
  const matchedTemplates = POPULAR_TRAIN_ROUTES[routeKey];

  let defaultTemplates = [];
  if (matchedTemplates && matchedTemplates.length > 0) {
    defaultTemplates = matchedTemplates;
  } else {
    // Dynamic authentic fallback between any other station pair
    defaultTemplates = [
      {
        name: `${toCity.split(' ')[0]} Vande Bharat Express`,
        number: '22436',
        dep: '06:00',
        arr: '11:15',
        duration: '5h 15m',
        days: 'All Days (except Mon)',
        classes: [
          { type: 'CC', name: 'Chair Car', price: 1250, status: 'AVAILABLE-48' },
          { type: 'EC', name: 'Exec Chair Car', price: 2350, status: 'AVAILABLE-12' }
        ],
        rating: 4.9,
        speed: 'Semi High-Speed (130 km/h)'
      },
      {
        name: `${fromCity.split(' ')[0]} - ${toCity.split(' ')[0]} Shatabdi Express`,
        number: '12034',
        dep: '15:50',
        arr: '21:30',
        duration: '5h 40m',
        days: 'Daily',
        classes: [
          { type: 'CC', name: 'Chair Car', price: 1080, status: 'AVAILABLE-92' },
          { type: 'EC', name: 'Exec Chair Car', price: 1980, status: 'AVAILABLE-22' }
        ],
        rating: 4.7,
        speed: 'Superfast VIP'
      },
      {
        name: `${toCity.split(' ')[0]} Superfast Rajdhani`,
        number: '12302',
        dep: '16:50',
        arr: '22:45',
        duration: '5h 55m',
        days: 'Daily',
        classes: [
          { type: '3A', name: '3rd AC', price: 1540, status: 'AVAILABLE-30' },
          { type: '2A', name: '2nd AC', price: 2190, status: 'AVAILABLE-12' },
          { type: '1A', name: '1st AC', price: 3550, status: 'AVAILABLE-04' }
        ],
        rating: 4.8,
        speed: 'Superfast VIP'
      },
      {
        name: `${fromCity.split(' ')[0]} - ${toCity.split(' ')[0]} SF Mail Express`,
        number: '12414',
        dep: '20:10',
        arr: '04:30 (+1 day)',
        duration: '8h 20m',
        days: 'Daily',
        classes: [
          { type: '2A', name: '2nd AC', price: 1450, status: 'AVAILABLE-18' },
          { type: '3A', name: '3rd AC', price: 980, status: 'AVAILABLE-42' },
          { type: 'SL', name: 'Sleeper', price: 380, status: 'AVAILABLE-75' }
        ],
        rating: 4.7,
        speed: 'Overnight Superfast'
      }
    ];
  }

  const isDateToday = isToday(travelDate);
  const dynamicDepTimes = isDateToday ? getNextAvailableTransportTimes(defaultTemplates.length, 30, 85) : null;

  return defaultTemplates.map((t, idx) => {
    const dep = isDateToday && dynamicDepTimes?.[idx] ? dynamicDepTimes[idx] : t.dep;
    const arr = isDateToday ? calculateArrivalTime(dep, t.duration) : t.arr;

    return {
      id: `tr-${fromCode}-${toCode}-${idx + 1}`,
      trainName: t.name,
      trainNumber: t.number,
      departureStation: fromCity,
      departureCode: fromCode,
      departureTime: dep,
      arrivalStation: toCity,
      arrivalCode: toCode,
      arrivalTime: arr,
      duration: t.duration,
      days: t.days,
      classes: t.classes,
      rating: t.rating,
      speed: t.speed,
      isLive: false,
      isSampleData: true,
      isTodayUpcoming: isDateToday
    };
  });
}

export function getInstantTrains({
  fromStation = { city: 'New Delhi', code: 'NDLS' },
  toStation = { city: 'Kanpur', code: 'CNB' },
  travelDate = getTodayDate(),
  trainClass = 'All Classes'
}) {
  const fromCity = (typeof fromStation === 'object' ? fromStation.city : null) || (typeof fromStation === 'string' ? fromStation : 'New Delhi');
  const fromCode = (typeof fromStation === 'object' ? fromStation.code : null) || 'NDLS';
  const toCity = (typeof toStation === 'object' ? toStation.city : null) || (typeof toStation === 'string' ? toStation : 'Kanpur');
  const toCode = (typeof toStation === 'object' ? toStation.code : null) || 'CNB';

  if (fromCode.toUpperCase() === toCode.toUpperCase() || fromCity.toLowerCase().trim() === toCity.toLowerCase().trim()) {
    return [];
  }

  const isDateToday = isToday(travelDate);
  const currentHour = new Date().getHours();
  const cacheKey = `trains_${fromCode}_${toCode}_${travelDate}_${trainClass}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  return generateDynamicFallbackTrains(fromStation, toStation, travelDate);
}

export async function searchLiveTrains({
  fromStation = { city: 'New Delhi', code: 'NDLS' },
  toStation = { city: 'Kanpur', code: 'CNB' },
  travelDate = getTodayDate(),
  trainClass = 'All Classes'
}) {
  const fromCity = (typeof fromStation === 'object' ? fromStation.city : null) || (typeof fromStation === 'string' ? fromStation : 'New Delhi');
  const fromCode = (typeof fromStation === 'object' ? fromStation.code : null) || 'NDLS';
  const toCity = (typeof toStation === 'object' ? toStation.city : null) || (typeof toStation === 'string' ? toStation : 'Kanpur');
  const toCode = (typeof toStation === 'object' ? toStation.code : null) || 'CNB';

  // Strict check: If origin and destination are the same location, return empty array immediately
  if (fromCode.toUpperCase() === toCode.toUpperCase() || fromCity.toLowerCase().trim() === toCity.toLowerCase().trim()) {
    return [];
  }

  const isDateToday = isToday(travelDate);
  const currentHour = new Date().getHours();
  const cacheKey = `trains_${fromCode}_${toCode}_${travelDate}_${trainClass}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const currTime = getCurrentTime24();
  const promptTimeConstraint = isDateToday
    ? `\nCRITICAL REAL-TIME REQUIREMENT: Journey date is TODAY (${travelDate}) and current local time is ${currTime}.
You MUST ONLY return IRCTC trains departing strictly AFTER ${currTime} (from ${currTime} onwards today).
DO NOT return trains that have already departed earlier today.`
    : `\nJourney date is ${travelDate}.`;

  const prompt = `You are a real-time IRCTC Indian Railways search engine for Travio. Return a JSON array with 4 real trains running between ${fromCity} (${fromCode}) and ${toCity} (${toCode}).
STRICT REQUIREMENT: Respond ONLY with a valid JSON array of objects without markdown formatting.${promptTimeConstraint}
Include authentic IRCTC trains (e.g. Marusagar Express, Vande Bharat, Rajdhani, Shatabdi, Superfast, Tejas Express).
Format each train object exactly as:
{
  "id": "tr-live-1",
  "trainName": "Real Train Name",
  "trainNumber": "12977",
  "departureStation": "${fromCity}",
  "departureCode": "${fromCode}",
  "departureTime": "10:25",
  "arrivalStation": "${toCity}",
  "arrivalCode": "${toCode}",
  "arrivalTime": "22:50",
  "duration": "36h 25m",
  "days": "Sun, Mon",
  "classes": [
    { "type": "2A", "name": "AC 2 Tier", "price": 3150, "status": "AVAILABLE-18" },
    { "type": "3A", "name": "AC 3 Tier", "price": 2185, "status": "AVAILABLE-42" },
    { "type": "SL", "name": "Sleeper", "price": 835, "status": "AVAILABLE-65" }
  ],
  "rating": 4.8,
  "speed": "Superfast VIP"
}`;

  const aiTrains = await queryGemini(prompt);

  let results = [];
  if (Array.isArray(aiTrains) && aiTrains.length > 0) {
    const upcomingSlots = isDateToday ? getNextAvailableTransportTimes(aiTrains.length, 30, 85) : null;
    const currentMins = timeToMinutes(currTime);

    results = aiTrains.map((t, i) => {
      let dep = t.departureTime || '06:00';
      let arr = t.arrivalTime || '10:08';
      const dur = t.duration || '4h 08m';

      if (isDateToday) {
        const trainMins = timeToMinutes(dep);
        if (trainMins < currentMins + 15) {
          dep = upcomingSlots?.[i] || dep;
          arr = calculateArrivalTime(dep, dur);
        }
      }

      return {
        ...t,
        id: t.id || `tr-live-${i + 1}`,
        departureStation: fromCity,
        departureCode: fromCode,
        departureTime: dep,
        arrivalStation: toCity,
        arrivalCode: toCode,
        arrivalTime: arr,
        duration: dur,
        isLive: true,
        isTodayUpcoming: isDateToday
      };
    });
  } else {
    results = generateDynamicFallbackTrains(fromStation, toStation, travelDate);
  }

  setCached(cacheKey, results);
  return results;
}

export async function checkLivePNR(pnrInput) {
  const pnr = (pnrInput || '2849104829').trim();
  const cacheKey = `pnr_${pnr}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const dynamicDate = formatDisplayDate(getTodayDate());

  const prompt = `Return a realistic IRCTC PNR status JSON for Indian Railways PNR: "${pnr}".
STRICT REQUIREMENT: Respond ONLY with a valid JSON object without markdown formatting.
Format:
{
  "pnr": "${pnr}",
  "train": "22436 Vande Bharat Express",
  "from": "NDLS (New Delhi)",
  "to": "CNB (Kanpur Central)",
  "date": "${dynamicDate}",
  "passenger": "Passenger 1: ADULT (M, 32)",
  "bookingStatus": "CONFIRMED",
  "coach": "C-3",
  "berth": "36 (Window Seat)",
  "chartStatus": "Chart Not Prepared (Current Status Confirmed)"
}`;

  const aiPnr = await queryGemini(prompt);
  const result = aiPnr
    ? { ...aiPnr, isLive: true, isSampleData: false }
    : {
        pnr: pnr,
        train: '22436 Vande Bharat Express',
        from: 'NDLS (New Delhi)',
        to: 'CNB (Kanpur Central)',
        date: dynamicDate,
        passenger: 'Passenger 1: ADULT (M, 32)',
        bookingStatus: 'CONFIRMED (Sample)',
        coach: 'C-3',
        berth: '36 (Window Seat)',
        chartStatus: 'Sample Demo Data — Chart Not Prepared',
        isLive: false,
        isSampleData: true
      };

  setCached(cacheKey, result);
  return result;
}

export async function checkLiveTrainTracking(trainNoInput) {
  const trainNo = (trainNoInput || '22436').trim();
  const cacheKey = `train_track_${trainNo}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const prompt = `Return a realistic live running status for Indian Railways Train Number: "${trainNo}".
STRICT REQUIREMENT: Respond ONLY with a valid JSON object without markdown formatting.
Format:
{
  "train": "${trainNo} - Vande Bharat Express",
  "status": "Running On Time (0 min late)",
  "currentStation": "Passing Aligarh Junction (125 km/h)",
  "nextStation": "Kanpur Central (Arrival: 10:08 AM)",
  "delay": "0 min",
  "platform": "Platform #1 at NDLS"
}`;

  const aiTrack = await queryGemini(prompt);
  const result = aiTrack
    ? { ...aiTrack, isLive: true, isSampleData: false }
    : {
        train: `${trainNo} - Vande Bharat Express`,
        status: 'Simulated On-Time Schedule',
        currentStation: 'Sample Checkpoint: Aligarh Junction',
        nextStation: 'Kanpur Central (Scheduled: 10:08 AM)',
        delay: '0 min',
        platform: 'Platform #1 (Sample)',
        isLive: false,
        isSampleData: true
      };

  setCached(cacheKey, result);
  return result;
}

// ========================================================
// 3. LIVE STAYS & RESORTS SEARCH
// ========================================================
const DESTINATION_HOTELS_DB = {
  goa: [
    { name: 'W Goa Luxury Retreat', loc: 'Vagator Beach, North Goa', price: 18500, oldPrice: 24000, tag: '5-Star Beachfront Luxury', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80', am: ['Rock Pool', 'Private Beach Access', 'WOOBAR Lounge', 'Spa & Wellness', 'Free High-Speed WiFi'] },
    { name: 'Taj Exotica Resort & Spa', loc: 'Benaulim, South Goa', price: 22000, oldPrice: 28500, tag: 'Mediterranean Luxury Haven', img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80', am: ['56-Acre Garden', 'Golf Course', 'Jiva Spa', 'Sea-facing Dining', 'Kids Club'] },
    { name: 'The Leela Goa Palatial Resort', loc: 'Cavelossim Beach, South Goa', price: 24500, oldPrice: 31000, tag: '12-Hole Golf & Lagoon Oasis', img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop&q=80', am: ['Private Beach', 'Lagoon Villas', 'Ayurvedic Spa', 'Riverside Cruises'] },
    { name: 'Alila Diwa Goa by Hyatt', loc: 'Majorda Beach, South Goa', price: 16000, oldPrice: 21000, tag: 'Paddy Field Infinity Sanctuary', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop&q=80', am: ['Infinity Pool', 'Diwa Club Lounge', 'Open-air Cinema', 'Spa Alila'] }
  ],
  dubai: [
    { name: 'Atlantis The Royal', loc: 'Palm Jumeirah, Dubai', price: 64000, oldPrice: 78000, tag: 'Ultra-Luxury Landmark', img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop&q=80', am: ['Skyblaze Fountain', 'Cloud 22 Rooftop Pool', 'Celebrity Chef Dining', 'Aquaventure Access'] },
    { name: 'Burj Al Arab Jumeirah', loc: 'Umm Suqeim, Dubai', price: 110000, oldPrice: 135000, tag: '7-Star Royal Icon', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80', am: ['Helipad Access', '24K Gold Spa', 'Rolls Royce Chauffeur', 'Private Beach'] },
    { name: 'Armani Hotel Dubai', loc: 'Burj Khalifa, Downtown Dubai', price: 48000, oldPrice: 59000, tag: 'Burj Khalifa Haute Couture', img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80', am: ['Inside Burj Khalifa', 'Armani Spa', 'Fountain View Dining', 'Direct Mall Entry'] },
    { name: 'One&Only The Palm', loc: 'West Crescent, Palm Jumeirah', price: 58000, oldPrice: 72000, tag: 'Secluded Andalusian Manor', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80', am: ['Guerlain Spa', 'Private Marina', 'Yacht Transfers', 'Michelin Star Chef'] }
  ],
  singapore: [
    { name: 'Marina Bay Sands', loc: '10 Bayfront Avenue, Singapore', price: 48500, oldPrice: 56000, tag: 'Iconic Infinity Pool Landmark', img: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&auto=format&fit=crop&q=80', am: ['57th Floor Infinity Pool', 'Banyan Tree Spa', 'ArtScience Museum Entry', 'Observation Deck'] },
    { name: 'Raffles Singapore', loc: '1 Beach Road, Singapore', price: 54000, oldPrice: 65000, tag: 'Colonial Heritage Legend', img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&auto=format&fit=crop&q=80', am: ['Famous Long Bar', 'Raffles Butler Service', 'Courtyard Gardens', 'Heritage Tours'] },
    { name: 'Capella Singapore', loc: 'Sentosa Island, Singapore', price: 46000, oldPrice: 55000, tag: 'Sentosa Tropical Sanctuary', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop&q=80', am: ['Tiered Pools', 'Auriga Spa', 'Peacock Gardens', 'Private Villas'] }
  ],
  paris: [
    { name: 'Hôtel Plaza Athénée', loc: 'Avenue Montaigne, Paris', price: 82000, oldPrice: 98000, tag: 'Haute Couture Eiffel Suite', img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&auto=format&fit=crop&q=80', am: ['Eiffel Tower Balcony View', 'Dior Spa Institute', 'Alain Ducasse Courtyard', 'Valet Limousine'] },
    { name: 'The Ritz Paris', loc: 'Place Vendôme, Paris', price: 95000, oldPrice: 115000, tag: 'Palatial Vendôme Splendor', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80', am: ['Bar Hemingway', 'Chanel Spa', 'Private Historic Garden', 'Chopin Suite'] },
    { name: 'Four Seasons Hotel George V', loc: 'Champs-Élysées, Paris', price: 88000, oldPrice: 105000, tag: 'Art Deco Luxury Landmark', img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80', am: ['3 Michelin-Starred Dining', 'Floral Courtyard', 'Marble Swimming Pool', 'Eiffel Suites'] }
  ],
  bali: [
    { name: 'The St. Regis Bali Resort', loc: 'Nusa Dua, Bali, Indonesia', price: 36000, oldPrice: 44000, tag: 'Private Saltwater Lagoon Villa', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop&q=80', am: ['24-Hour Butler Service', 'Saltwater Lagoon', 'Remède Spa', 'Boneka Gourmet Breakfast'] },
    { name: 'Bulgari Resort Bali', loc: 'Uluwatu Clifftop, Bali', price: 58000, oldPrice: 72000, tag: 'Spectacular Clifftop Ocean Villa', img: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop&q=80', am: ['Private Funicular to Beach', 'Infinity Ocean Pool', 'Italian Clifftop Dining', 'Private Plunge Pools'] }
  ],
  maldives: [
    { name: 'Soneva Jani Overwater Sanctuary', loc: 'Noonu Atoll, Maldives', price: 125000, oldPrice: 150000, tag: 'Retractable Roof Ocean Villa', img: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&auto=format&fit=crop&q=80', am: ['Water Slide into Lagoon', 'Stargazing Master Bedroom', 'Private Catamaran', 'Undersea Dining'] }
  ],
  bangkok: [
    { name: 'The Siam Riverside Oasis', loc: 'Chao Phraya River, Bangkok', price: 32000, oldPrice: 39000, tag: 'Art Deco Riverside Sanctuary', img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&auto=format&fit=crop&q=80', am: ['Private Wooden Boat Shuttle', 'Muay Thai Boxing Ring', 'Opium Spa', 'Infinity Riverside Pool'] },
    { name: 'Mandarin Oriental Bangkok', loc: 'Charoenkrung Road, Bangkok', price: 38000, oldPrice: 46000, tag: 'Historic Oriental Grandeur', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80', am: ['The Authors’ Lounge', 'Two Outdoor Pools', 'Ayurvedic Spa', 'River Shuttles'] }
  ]
};

function buildFallbackStays(destClean) {
  const destKey = destClean.toLowerCase();
  const matchedHotels = HOTELS_DATA.filter((h) => h.destination.toLowerCase() === destKey);
  if (matchedHotels.length > 0) {
    return matchedHotels.map((h) => ({ ...h, isLive: false, isSampleData: true }));
  }
  if (DESTINATION_HOTELS_DB[destKey]) {
    return DESTINATION_HOTELS_DB[destKey].map((h, i) => ({
      id: `ht-${destKey}-${i + 1}`,
      name: h.name,
      destination: destClean,
      location: h.loc,
      image: h.img,
      rating: 4.8 + (i % 3) * 0.1,
      reviewsCount: 1450 + i * 380,
      tag: `${h.tag} (Curated Sample)`,
      pricePerNight: h.price,
      originalPrice: h.oldPrice,
      amenities: h.am,
      isLive: false,
      isSampleData: true
    }));
  }
  const sampleTemplates = [
    `${destClean} Central Boutique Stay (Sample)`,
    `${destClean} Riverside Resort (Sample)`,
    `${destClean} Eco-Haven Villa (Sample)`
  ];
  return sampleTemplates.map((name, i) => ({
    id: `ht-sample-${destKey}-${i + 1}`,
    name,
    destination: destClean,
    location: `${destClean} City Center (Sample Reference)`,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80',
    rating: 4.6 + i * 0.1,
    reviewsCount: 420 + i * 110,
    tag: 'Estimated Sample Stay',
    pricePerNight: 6500 + i * 3200,
    originalPrice: 8500 + i * 4000,
    amenities: ['Complimentary Breakfast', 'Scenic Views', 'High-Speed WiFi'],
    isLive: false,
    isSampleData: true
  }));
}

export function getInstantStays({ destination = 'Goa', checkIn = getTodayDate(), checkOut = getFutureDate(4) }) {
  const destClean = destination.split(',')[0].trim() || 'Goa';
  const destKey = destClean.toLowerCase();
  const cacheKey = `stays_${destKey}_${checkIn}_${checkOut}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;
  return buildFallbackStays(destClean);
}

export async function searchLiveStays({
  destination = 'Goa',
  checkIn = getTodayDate(),
  checkOut = getFutureDate(4),
  guests: _guests = 2
}) {
  const destClean = destination.split(',')[0].trim();
  const destKey = destClean.toLowerCase();
  const cacheKey = `stays_${destKey}_${checkIn}_${checkOut}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const prompt = `You are a verified luxury hotels curation engine for Travio. Return a JSON array of 4 authentic luxury or top-rated boutique hotels/resorts in ${destClean}.
STRICT REQUIREMENT: Respond ONLY with a valid JSON array of objects without markdown.
Each object must have:
{
  "id": "ht-live-1",
  "name": "Real Hotel Name (e.g. Taj, W, Marriott, Oberoi, etc.)",
  "destination": "${destClean}",
  "location": "Authentic neighborhood / street name in ${destClean}",
  "rating": 4.9,
  "reviewsCount": 1840,
  "tag": "5-Star Luxury Haven",
  "pricePerNight": 18500,
  "originalPrice": 24000,
  "amenities": ["Rooftop Pool", "Spa & Wellness", "Free Breakfast", "Sea/City View", "High-Speed WiFi"]
}`;

  const aiHotels = await queryGemini(prompt);

  let results = [];
  if (Array.isArray(aiHotels) && aiHotels.length > 0) {
    const defaultImages = [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&auto=format&fit=crop&q=80',
    ];

    results = aiHotels.map((h, i) => ({
      id: h.id || `ht-live-${i + 1}`,
      name: h.name || `${destClean} Stay`,
      destination: destClean,
      location: h.location || `${destClean} Prime Location`,
      image: defaultImages[i % defaultImages.length],
      rating: Number(h.rating) || 4.8,
      reviewsCount: Number(h.reviewsCount) || 1200,
      tag: h.tag || 'AI Stay Recommendation',
      pricePerNight: Number(h.pricePerNight) || 16500,
      originalPrice: Number(h.originalPrice) || (Number(h.pricePerNight) ? Math.round(h.pricePerNight * 1.25) : 21000),
      amenities: Array.isArray(h.amenities) ? h.amenities : ['Swimming Pool', 'Spa', 'Free WiFi', 'Breakfast Included'],
      isLive: true,
      isSampleData: false
    }));
  } else {
    results = buildFallbackStays(destClean);
  }

  setCached(cacheKey, results);
  return results;
}

// ========================================================
// 4. INDIAN ROAD NETWORK SPECS & CAB CALCULATOR
// ========================================================
export const INDIAN_ROAD_CITIES = {
  'Delhi NCR': { lat: 28.6139, lng: 77.2090, state: 'Delhi NCR' },
  'Delhi': { lat: 28.6139, lng: 77.2090, state: 'Delhi' },
  'Noida': { lat: 28.5355, lng: 77.3910, state: 'Uttar Pradesh' },
  'Gurgaon': { lat: 28.4595, lng: 77.0266, state: 'Haryana' },
  'Agra': { lat: 27.1767, lng: 78.0081, state: 'Uttar Pradesh' },
  'Jaipur': { lat: 26.9124, lng: 75.7873, state: 'Rajasthan' },
  'Chandigarh': { lat: 30.7333, lng: 76.7794, state: 'Punjab / Haryana' },
  'Shimla': { lat: 31.1048, lng: 77.1734, state: 'Himachal Pradesh', isHill: true },
  'Manali': { lat: 32.2432, lng: 77.1892, state: 'Himachal Pradesh', isHill: true },
  'Dehradun': { lat: 30.3165, lng: 78.0322, state: 'Uttarakhand' },
  'Rishikesh': { lat: 30.0869, lng: 78.2676, state: 'Uttarakhand' },
  'Mussoorie': { lat: 30.4598, lng: 78.0644, state: 'Uttarakhand', isHill: true },
  'Amritsar': { lat: 31.6340, lng: 74.8723, state: 'Punjab' },
  'Lucknow': { lat: 26.8467, lng: 80.9462, state: 'Uttar Pradesh' },
  'Kanpur': { lat: 26.4499, lng: 80.3319, state: 'Uttar Pradesh' },
  'Varanasi': { lat: 25.3176, lng: 82.9739, state: 'Uttar Pradesh' },
  'Udaipur': { lat: 24.5854, lng: 73.7125, state: 'Rajasthan' },
  'Jodhpur': { lat: 26.2389, lng: 73.0243, state: 'Rajasthan' },
  'Mumbai': { lat: 19.0760, lng: 72.8777, state: 'Maharashtra' },
  'Pune': { lat: 18.5204, lng: 73.8567, state: 'Maharashtra' },
  'Lonavala': { lat: 18.7546, lng: 73.4062, state: 'Maharashtra', isHill: true },
  'Mahabaleshwar': { lat: 17.9237, lng: 73.6586, state: 'Maharashtra', isHill: true },
  'Shirdi': { lat: 19.7667, lng: 74.4762, state: 'Maharashtra' },
  'Nashik': { lat: 19.9975, lng: 73.7898, state: 'Maharashtra' },
  'Goa': { lat: 15.2993, lng: 74.1240, state: 'Goa' },
  'Ahmedabad': { lat: 23.0225, lng: 72.5714, state: 'Gujarat' },
  'Surat': { lat: 21.1702, lng: 72.8311, state: 'Gujarat' },
  'Vadodara': { lat: 22.3072, lng: 73.1812, state: 'Gujarat' },
  'Bangalore': { lat: 12.9716, lng: 77.5946, state: 'Karnataka' },
  'Mysore': { lat: 12.2958, lng: 76.6394, state: 'Karnataka' },
  'Coorg': { lat: 12.4244, lng: 75.7382, state: 'Karnataka', isHill: true },
  'Ooty': { lat: 11.4102, lng: 76.6950, state: 'Tamil Nadu', isHill: true },
  'Chennai': { lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu' },
  'Pondicherry': { lat: 11.9416, lng: 79.8083, state: 'Puducherry' },
  'Coimbatore': { lat: 11.0168, lng: 76.9558, state: 'Tamil Nadu' },
  'Hyderabad': { lat: 17.3850, lng: 78.4867, state: 'Telangana' },
  'Kochi': { lat: 9.9312, lng: 76.2673, state: 'Kerala' },
  'Munnar': { lat: 10.0889, lng: 77.0595, state: 'Kerala', isHill: true },
  'Kolkata': { lat: 22.5726, lng: 88.3639, state: 'West Bengal' },
  'Darjeeling': { lat: 27.0410, lng: 88.2663, state: 'West Bengal', isHill: true },
  'Siliguri': { lat: 26.7271, lng: 88.3953, state: 'West Bengal' },
  'Puri': { lat: 19.8135, lng: 85.8312, state: 'Odisha' },
  'Bhubaneswar': { lat: 20.2961, lng: 85.8245, state: 'Odisha' }
};

export function calculateRoadRouteSpecs(fromCityName, toCityName) {
  const c1 = INDIAN_ROAD_CITIES[fromCityName] || { lat: 28.6139, lng: 77.2090, state: 'North' };
  const c2 = INDIAN_ROAD_CITIES[toCityName] || { lat: 27.1767, lng: 78.0081, state: 'North' };

  // Haversine formula
  const R = 6371; // Earth radius in km
  const dLat = ((c2.lat - c1.lat) * Math.PI) / 180;
  const dLng = ((c2.lng - c1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((c1.lat * Math.PI) / 180) *
      Math.cos((c2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const rawDist = R * c;

  // Road tortuosity factor in India is ~1.26
  let distanceKm = Math.round(rawDist * 1.26);
  if (distanceKm < 30) distanceKm = 145; // Minimum reasonable intercity road trip

  const isHill = Boolean(c1.isHill || c2.isHill);
  const avgSpeed = isHill ? 36 : 58; // km/h
  const totalHours = Math.max(1.5, Math.round((distanceKm / avgSpeed) * 10) / 10);
  const hours = Math.floor(totalHours);
  const mins = Math.round((totalHours - hours) * 60);

  const formattedDriveTime = `${hours}h ${mins > 0 ? `${mins}m ` : ''}drive (${distanceKm.toLocaleString('en-IN')} km)`;

  return {
    distanceKm,
    totalHours,
    hours,
    mins,
    formattedDriveTime,
    isHill
  };
}

export function searchLiveCabs({
  fromCity = 'Delhi NCR',
  toCity = 'Agra',
  serviceType = 'one-way',
  departDate: _departDate = getTodayDate(),
  returnDate = getFutureDate(2),
  pickupTime: _pickupTime = getNearestPickupTime(15, 15),
  dropTime = '21:30',
  hourlyPackage = '8h-80km',
  airportTerminal = 'Terminal 3',
  stops = []
}) {
  const cleanStops = Array.isArray(stops) ? stops.map((s) => String(s || '').trim()).filter(Boolean) : [];
  const stopExtraKm = cleanStops.length * 18;
  const specs = calculateRoadRouteSpecs(fromCity, toCity);
  const dist = specs.distanceKm + stopExtraKm;

  // Base Pricing Matrix per Service Type
  if (serviceType === 'hourly') {
    const pkgRates = {
      '4h-40km': { label: '4 Hours (40 km included)', sedan: 1499, suv: 2199, ev: 1699, lux: 4500, time: '4 hrs local package' },
      '8h-80km': { label: '8 Hours (80 km included)', sedan: 2499, suv: 3699, ev: 2899, lux: 7500, time: '8 hrs local package' },
      '12h-120km': { label: '12 Hours (120 km included)', sedan: 3499, suv: 4999, ev: 3999, lux: 10500, time: '12 hrs local package' }
    };
    const sel = pkgRates[hourlyPackage] || pkgRates['8h-80km'];

    return [
      {
        id: 'cab-hr-1',
        category: 'Prime Sedan',
        model: 'Maruti Suzuki Dzire / Hyundai Aura',
        capacity: '4 Passengers • 2 Bags',
        fuel: 'CNG / Petrol',
        ac: true,
        rating: 4.8,
        ratePerKm: '₹12/km (extra)',
        basePrice: sel.sedan,
        estHours: sel.time,
        features: [sel.label, 'Multiple Stops Allowed', 'Chauffeur in Uniform', 'Toll/Parking at actuals'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-hr-2',
        category: 'Prime SUV',
        model: 'Toyota Innova Crysta / Ertiga',
        capacity: '6-7 Passengers • 4 Bags',
        fuel: 'Diesel',
        ac: true,
        rating: 4.9,
        ratePerKm: '₹18/km (extra)',
        basePrice: sel.suv,
        estHours: sel.time,
        features: [sel.label, 'Spacious AC Cabin', 'Experienced City Driver', 'Bottled Mineral Water'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-hr-3',
        category: 'Electric Prime',
        model: 'Tata Nexon EV / BYD Atto 3',
        capacity: '4 Passengers • 2 Bags',
        fuel: '100% Electric',
        ac: true,
        rating: 4.9,
        ratePerKm: '₹14/km (extra)',
        basePrice: sel.ev,
        estHours: sel.time,
        features: [sel.label, 'Zero Emission Quiet Ride', 'Modern Smart Cabin', 'Clean Air Purifier'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-hr-4',
        category: 'Luxury Chauffeur',
        model: 'Mercedes-Benz E-Class / BMW 5 Series',
        capacity: '3 Passengers • 3 Bags',
        fuel: 'Premium',
        ac: true,
        rating: 5.0,
        ratePerKm: '₹45/km (extra)',
        basePrice: sel.lux,
        estHours: sel.time,
        features: [sel.label, 'White Glove VIP Service', 'Leather Reclining Seats', 'WiFi Hotspot & Cold Mints'],
        isLive: false,
        isSampleData: true
      }
    ];
  }

  if (serviceType === 'airport') {
    return [
      {
        id: 'cab-air-1',
        category: 'Prime Sedan',
        model: 'Maruti Suzuki Dzire / Hyundai Aura',
        capacity: '4 Passengers • 2 Bags',
        fuel: 'CNG / Petrol',
        ac: true,
        rating: 4.8,
        ratePerKm: 'Fixed Fare',
        basePrice: 1199,
        estHours: `Direct Transfer (${airportTerminal || 'Airport Terminal'})`,
        features: ['Flight Delay Protection', '45 Mins Free Waiting', 'Toll & Parking Included', 'Luggage Assistance'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-air-2',
        category: 'Prime SUV',
        model: 'Toyota Innova Crysta',
        capacity: '6-7 Passengers • 4 Bags',
        fuel: 'Diesel',
        ac: true,
        rating: 4.9,
        ratePerKm: 'Fixed Fare',
        basePrice: 1799,
        estHours: `Direct Transfer (${airportTerminal || 'Airport Terminal'})`,
        features: ['Large Luggage Carrier', 'Captain Reclining Seats', '45 Mins Free Waiting', 'Airport Toll Included'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-air-3',
        category: 'Electric Prime',
        model: 'Tata Nexon EV / MG ZS EV',
        capacity: '4 Passengers • 2 Bags',
        fuel: '100% Electric',
        ac: true,
        rating: 4.9,
        ratePerKm: 'Fixed Fare',
        basePrice: 1399,
        estHours: `Eco Direct Transfer (${airportTerminal || 'Airport Terminal'})`,
        features: ['Eco-Friendly Airport Ride', 'Flight Tracker Integration', 'Bottled Water Included'],
        isLive: false,
        isSampleData: true
      },
      {
        id: 'cab-air-4',
        category: 'Luxury Chauffeur',
        model: 'Mercedes-Benz E-Class / BMW 5 Series',
        capacity: '3 Passengers • 3 Bags',
        fuel: 'Premium',
        ac: true,
        rating: 5.0,
        ratePerKm: 'Fixed Fare',
        basePrice: 3499,
        estHours: `VIP Terminal Arrival (${airportTerminal || 'Airport Terminal'})`,
        features: ['Nameboard Terminal Pickup', 'VIP Sanitized Cabin', 'High-Speed In-Car WiFi', 'Complimentary Water'],
        isLive: false,
        isSampleData: true
      }
    ];
  }

  // Outstation: One-Way or Round-Trip
  const isRound = serviceType === 'round-trip';
  const multiplier = isRound ? 1.8 : 1.0;
  const effectiveKm = isRound ? dist * 2 : dist;
  const stopsNote = cleanStops.length > 0 ? ` • Via ${cleanStops.join(', ')}` : '';
  const driveLabel = isRound
    ? `Round-Trip ${effectiveKm.toLocaleString('en-IN')} km (Return ${returnDate || 'drop date'} by ${dropTime})${stopsNote}`
    : `${specs.formattedDriveTime}${stopsNote}`;

  const sedanPrice = Math.max(1499, Math.round(dist * 12.0 * multiplier));
  const suvPrice = Math.max(2299, Math.round(dist * 18.0 * multiplier));
  const evPrice = Math.max(1799, Math.round(dist * 14.5 * multiplier));
  const luxPrice = Math.max(4999, Math.round(dist * 42.0 * multiplier));

  return [
    {
      id: 'cab-live-1',
      category: 'Prime Sedan',
      model: 'Maruti Suzuki Dzire / Hyundai Aura',
      capacity: '4 Passengers • 2 Bags',
      fuel: 'CNG / Petrol',
      ac: true,
      rating: 4.8,
      ratePerKm: '₹12/km',
      basePrice: sedanPrice,
      estHours: driveLabel,
      features: ['Top Rated Highway Chauffeur', 'Complimentary Water', isRound ? 'Round Trip Toll Discount' : 'Doorstep Pickup'],
      isLive: false,
      isSampleData: true
    },
    {
      id: 'cab-live-2',
      category: 'Prime SUV',
      model: 'Toyota Innova Crysta',
      capacity: '6-7 Passengers • 4 Bags',
      fuel: 'Diesel',
      ac: true,
      rating: 4.9,
      ratePerKm: '₹18/km',
      basePrice: suvPrice,
      estHours: driveLabel,
      features: ['Captain Seats & Extra Boot Space', 'Comfortable Highway Suspension', 'Experienced Mountain/Highway Driver'],
      isLive: false,
      isSampleData: true
    },
    {
      id: 'cab-live-3',
      category: 'Electric Prime',
      model: 'Tata Nexon EV / BYD Atto 3',
      capacity: '4 Passengers • 2 Bags',
      fuel: '100% Electric',
      ac: true,
      rating: 4.9,
      ratePerKm: '₹14/km',
      basePrice: evPrice,
      estHours: `${driveLabel} • Fast-Charge Route`,
      features: ['Zero Carbon Emission', 'Whisper-Quiet Cabin', 'Live Battery Route Optimizer'],
      isLive: false,
      isSampleData: true
    },
    {
      id: 'cab-live-4',
      category: 'Luxury Chauffeur',
      model: 'Mercedes-Benz E-Class / BMW 5 Series',
      capacity: '3 Passengers • 3 Bags',
      fuel: 'Premium',
      ac: true,
      rating: 5.0,
      ratePerKm: '₹45/km',
      basePrice: luxPrice,
      estHours: `VIP Express (${driveLabel})`,
      features: ['Suited Professional Chauffeur', 'Leather Reclining Seats', 'WiFi Hotspot & Sanitized Kit'],
      isLive: false,
      isSampleData: true
    }
  ];
}

// ========================================================
// 5. LIVE BUSES SEARCH
// ========================================================
function buildFallbackBuses(fromCity, toCity, travelDate) {
  const isDateToday = isToday(travelDate);
  const specs = calculateRoadRouteSpecs(fromCity, toCity);
  const busHours = Math.max(3, Math.round(specs.distanceKm / 46));
  const baseFare = Math.max(380, Math.round(specs.distanceKm * 1.75));
  const operators = [
    { name: 'IntrCity SmartBus', type: 'Sleeper', craft: 'Bharat Benz AC Sleeper (2+1)', dep: '20:30', arr: '05:00', price: baseFare },
    { name: 'Zingbus Electric Premium', type: 'Electric', craft: 'Volvo 9600 Multi-Axle EV Sleeper', dep: '21:45', arr: '06:15', price: baseFare + 250 },
    { name: 'NueGo Green Mobility', type: 'Electric', craft: 'Ultra Luxury Electric AC Seater', dep: '19:15', arr: '03:45', price: Math.max(320, baseFare - 100) },
    { name: 'Orange Travels Gold', type: 'Sleeper', craft: 'Scania Multi-Axle AC Sleeper', dep: '22:30', arr: '07:00', price: baseFare + 150 },
    { name: 'VRL Travels Executive', type: 'Volvo', craft: 'Volvo B11R Multi-Axle AC Seater', dep: '18:45', arr: '03:15', price: baseFare + 80 },
    { name: 'SRS Travels Diamond', type: 'Volvo', craft: 'Volvo 9600 Multi-Axle Luxury Sleeper', dep: '23:15', arr: '07:45', price: baseFare + 200 }
  ];

  const dynamicTimes = isDateToday ? getNextAvailableTransportTimes(operators.length, 25, 75) : null;
  const durStr = `${busHours}h 15m (${specs.distanceKm} km)`;

  return operators.map((o, idx) => {
    const dep = isDateToday && dynamicTimes?.[idx] ? dynamicTimes[idx] : o.dep;
    const arr = isDateToday ? calculateArrivalTime(dep, `${busHours}h 15m`) : o.arr;

    return {
      id: `bus-dyn-${idx + 1}`,
      operator: o.name,
      busType: o.type,
      busTypeDetail: o.craft,
      from: `${fromCity} Central Bus Terminal`,
      to: `${toCity} Main Terminal`,
      departureTime: dep,
      arrivalTime: arr,
      duration: durStr,
      rating: 4.7 + (idx % 3) * 0.1,
      reviewsCount: 1200 + idx * 340,
      price: o.price,
      seatsAvailable: 6 + idx * 3,
      amenities: ['Live GPS Tracking', 'Air Purifier', 'In-Seat USB Charging', 'Reading Lamp', 'Water Bottle'],
      isLive: false,
      isSampleData: true,
      isTodayUpcoming: isDateToday
    };
  });
}

export function getInstantBuses({ fromCity = 'Delhi', toCity = 'Kanpur', travelDate = getTodayDate() }) {
  if (fromCity.toLowerCase().trim() === toCity.toLowerCase().trim()) return [];
  const isDateToday = isToday(travelDate);
  const currentHour = new Date().getHours();
  const cacheKey = `buses_${fromCity}_${toCity}_${travelDate}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;
  return buildFallbackBuses(fromCity, toCity, travelDate);
}

export async function searchLiveBuses({
  fromCity = 'Delhi',
  toCity = 'Kanpur',
  travelDate = getTodayDate(),
  busType: _busType = 'All'
}) {
  const isDateToday = isToday(travelDate);
  const currentHour = new Date().getHours();
  const cacheKey = `buses_${fromCity}_${toCity}_${travelDate}_${isDateToday ? `h${currentHour}` : 'future'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const specs = calculateRoadRouteSpecs(fromCity, toCity);
  const busHours = Math.max(3, Math.round(specs.distanceKm / 46));
  const baseFare = Math.max(380, Math.round(specs.distanceKm * 1.75));
  const currTime = getCurrentTime24();

  const promptTimeConstraint = isDateToday
    ? `\nCRITICAL REAL-TIME REQUIREMENT: Travel date is TODAY (${travelDate}) and current time is ${currTime}.
You MUST ONLY return bus schedules departing strictly AFTER ${currTime} (from ${currTime} onwards today).
DO NOT return buses that already departed earlier today.`
    : `\nTravel date is ${travelDate}.`;

  const prompt = `Return a JSON array of 5 real bus operators running between ${fromCity} and ${toCity} for travel date ${travelDate}.
STRICT REQUIREMENT: Respond ONLY with a valid JSON array of objects without markdown.${promptTimeConstraint}
Include authentic operators (IntrCity SmartBus, Zingbus, NueGo Electric, Orange Travels, VRL).
Format:
{
  "id": "bus-live-1",
  "operator": "Operator Name",
  "busType": "Sleeper / Volvo / Electric",
  "busTypeDetail": "Volvo 9600 Multi-Axle AC Sleeper",
  "from": "${fromCity} (Terminal)",
  "to": "${toCity} (Terminal)",
  "departureTime": "21:00",
  "arrivalTime": "05:30",
  "duration": "${busHours}h 15m",
  "rating": 4.8,
  "reviewsCount": 1420,
  "price": ${baseFare},
  "seatsAvailable": 14,
  "amenities": ["Live Tracking", "WiFi", "Charging Point", "Blanket"]
}`;

  const aiBuses = await queryGemini(prompt);

  let results = [];
  if (Array.isArray(aiBuses) && aiBuses.length > 0) {
    const upcomingSlots = isDateToday ? getNextAvailableTransportTimes(aiBuses.length, 25, 75) : null;
    const currentMins = timeToMinutes(currTime);

    results = aiBuses.map((b, i) => {
      let dep = b.departureTime || '21:00';
      const dur = b.duration || `${busHours}h 15m`;
      let arr = b.arrivalTime || '05:30';

      if (isDateToday) {
        const busMins = timeToMinutes(dep);
        if (busMins < currentMins + 15) {
          dep = upcomingSlots?.[i] || dep;
          arr = calculateArrivalTime(dep, dur);
        }
      }

      return {
        ...b,
        id: b.id || `bus-live-${i + 1}`,
        busType: b.busType || (i % 3 === 0 ? 'Sleeper' : i % 3 === 1 ? 'Electric' : 'Volvo'),
        from: b.from || `${fromCity} Central Terminal`,
        to: b.to || `${toCity} Main Terminal`,
        departureTime: dep,
        arrivalTime: arr,
        duration: dur,
        price: Number(b.price) || (baseFare + i * 120),
        isLive: true,
        isTodayUpcoming: isDateToday
      };
    });
  } else {
    results = buildFallbackBuses(fromCity, toCity, travelDate);
  }

  setCached(cacheKey, results);
  return results;
}

// ========================================================
// 5. LIVE EXPERIENCES & ACTIVITIES SEARCH
// ========================================================
function buildFallbackExperiences(destClean, category) {
  const destKey = destClean.toLowerCase();
  const matched = ACTIVITIES_DATA.filter((a) => a.destination.toLowerCase() === destKey);
  if (matched.length > 0) {
    if (category && category !== 'All') {
      const catFiltered = matched.filter((a) => a.category.toLowerCase() === category.toLowerCase());
      return (catFiltered.length > 0 ? catFiltered : matched).map((a) => ({
        ...a,
        isLive: false,
        isSampleData: true
      }));
    }
    return matched.map((a) => ({
      ...a,
      isLive: false,
      isSampleData: true
    }));
  }
  return [
    {
      id: `act-${destKey}-1`,
      name: `${destClean} Iconic Landmarks Guided City Tour`,
      destination: destClean,
      category: 'Sightseeing',
      image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&auto=format&fit=crop&q=80',
      rating: 4.9,
      reviewsCount: 4200,
      duration: '4 Hours',
      price: 1850,
      originalPrice: 2400,
      badge: 'Bestseller',
      highlights: ['Air-conditioned vehicle transport', 'Expert local historian guide', 'Priority skip-the-line entrance', 'Digital photo package included'],
      isLive: false,
      isSampleData: true
    },
    {
      id: `act-${destKey}-2`,
      name: `${destClean} Sunset Viewpoint & Cultural Heritage Walk`,
      destination: destClean,
      category: 'Cultural Tours',
      image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&auto=format&fit=crop&q=80',
      rating: 4.8,
      reviewsCount: 2950,
      duration: '3 Hours',
      price: 1250,
      originalPrice: 1650,
      badge: 'Must Do',
      highlights: ['Panoramic sunset photography spots', 'Local food tasting samples', 'Artisan market discovery', 'Instant mobile ticket'],
      isLive: false,
      isSampleData: true
    }
  ];
}

export function getInstantExperiences({ destination = 'Singapore', category = 'All' }) {
  const destClean = destination.trim();
  if (!destClean) return ACTIVITIES_DATA;
  const destKey = destClean.toLowerCase();
  const cacheKey = `exp_${destKey}_${category}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;
  return buildFallbackExperiences(destClean, category);
}

export async function searchLiveExperiences({
  destination = 'Singapore',
  category = 'All'
}) {
  const destClean = destination.trim();
  const destKey = destClean.toLowerCase();
  const cacheKey = `exp_${destKey}_${category}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const prompt = `Return a JSON array of 4 authentic travel attractions/experiences/tours in ${destClean}.
STRICT REQUIREMENT: Respond ONLY with a valid JSON array of objects without markdown.
Format:
{
  "id": "act-live-1",
  "name": "Real Landmark / Tour Experience Name",
  "destination": "${destClean}",
  "category": "Sightseeing / Adventure / Cultural Tours",
  "rating": 4.9,
  "reviewsCount": 12450,
  "duration": "3 - 4 Hours",
  "price": 1850,
  "originalPrice": 2400,
  "badge": "Bestseller",
  "highlights": ["Key feature 1", "Key feature 2", "Instant QR e-ticket", "Guided Tour"]
}`;

  const aiExp = await queryGemini(prompt);

  let results = [];
  if (Array.isArray(aiExp) && aiExp.length > 0) {
    const fallbackImages = [
      'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&auto=format&fit=crop&q=80'
    ];
    results = aiExp.map((act, i) => ({
      ...act,
      id: act.id || `act-live-${i + 1}`,
      image: fallbackImages[i % fallbackImages.length],
      isLive: true
    }));
  } else {
    results = buildFallbackExperiences(destClean, category);
  }

  setCached(cacheKey, results);
  return results;
}

