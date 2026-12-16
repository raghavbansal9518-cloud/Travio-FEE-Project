export const INTL_LOCALES = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  ja: 'ja-JP'
};

const MONTH_REPLACEMENTS = {
  es: {
    January: 'enero', February: 'febrero', March: 'marzo', April: 'abril',
    May: 'mayo', June: 'junio', July: 'julio', August: 'agosto',
    September: 'septiembre', October: 'octubre', November: 'noviembre', December: 'diciembre',
    Jan: 'ene', Feb: 'feb', Mar: 'mar', Apr: 'abr', Jun: 'jun', Jul: 'jul',
    Aug: 'ago', Sep: 'sep', Sept: 'sep', Oct: 'oct', Nov: 'nov', Dec: 'dic'
  },
  fr: {
    January: 'janvier', February: 'février', March: 'mars', April: 'avril',
    May: 'mai', June: 'juin', July: 'juillet', August: 'août',
    September: 'septembre', October: 'octobre', November: 'novembre', December: 'décembre',
    Jan: 'janv.', Feb: 'févr.', Mar: 'mars', Apr: 'avr.', Jun: 'juin', Jul: 'juil.',
    Aug: 'août', Sep: 'sept.', Sept: 'sept.', Oct: 'oct.', Nov: 'nov.', Dec: 'déc.'
  },
  de: {
    January: 'Januar', February: 'Februar', March: 'März', April: 'April',
    May: 'Mai', June: 'Juni', July: 'Juli', August: 'August',
    September: 'September', October: 'Oktober', November: 'November', December: 'Dezember',
    Jan: 'Jan', Feb: 'Feb', Mar: 'Mär', Apr: 'Apr', Jun: 'Jun', Jul: 'Jul',
    Aug: 'Aug', Sep: 'Sep', Sept: 'Sep', Oct: 'Okt', Nov: 'Nov', Dec: 'Dez'
  },
  it: {
    January: 'gennaio', February: 'febbraio', March: 'marzo', April: 'aprile',
    May: 'maggio', June: 'giugno', July: 'luglio', August: 'agosto',
    September: 'settembre', October: 'ottobre', November: 'novembre', December: 'dicembre',
    Jan: 'gen', Feb: 'feb', Mar: 'mar', Apr: 'apr', Jun: 'giu', Jul: 'lug',
    Aug: 'ago', Sep: 'set', Sept: 'set', Oct: 'ott', Nov: 'nov', Dec: 'dic'
  },
  ja: {
    January: '1月', February: '2月', March: '3月', April: '4月',
    May: '5月', June: '6月', July: '7月', August: '8月',
    September: '9月', October: '10月', November: '11月', December: '12月',
    Jan: '1月', Feb: '2月', Mar: '3月', Apr: '4月', Jun: '6月', Jul: '7月',
    Aug: '8月', Sep: '9月', Sept: '9月', Oct: '10月', Nov: '11月', Dec: '12月'
  }
};

const UNIT_WORDS = {
  es: {
    place: 'lugar', places: 'lugares', dish: 'plato', dishes: 'platos',
    stop: 'parada', stops: 'paradas', day: 'Día', days: 'días',
    night: 'noche', nights: 'noches', week: 'semana', weeks: 'semanas',
    hour: 'hora', hours: 'horas', min: 'min', mins: 'mins',
    person: 'persona', traveler: 'viajero', travelers: 'viajeros',
    minRead: 'min de lectura', stopLabel: 'Parada', of: 'de',
    reviews: 'reseñas', passengers: 'Pasajeros', bags: 'Maletas',
    rooms: 'habitación(es)', adults: 'adulto(s)', includedServices: 'servicio(s) incluido(s)',
    checkIn: 'Entrada', checkOut: 'Salida', plusDay: 'día', plusDays: 'días',
    boardingIn: 'Embarque en', finalCall: 'Última llamada',
    available: 'DISPONIBLE', rac: 'RAC', wl: 'LISTA DE ESPERA', rlwl: 'LISTA REMOTA'
  },
  fr: {
    place: 'lieu', places: 'lieux', dish: 'plat', dishes: 'plats',
    stop: 'étape', stops: 'étapes', day: 'Jour', days: 'jours',
    night: 'nuit', nights: 'nuits', week: 'semaine', weeks: 'semaines',
    hour: 'heure', hours: 'heures', min: 'min', mins: 'min',
    person: 'personne', traveler: 'voyageur', travelers: 'voyageurs',
    minRead: 'min de lecture', stopLabel: 'Étape', of: 'sur',
    reviews: 'avis', passengers: 'Passagers', bags: 'Bagages',
    rooms: 'chambre(s)', adults: 'adulte(s)', includedServices: 'service(s) inclus',
    checkIn: 'Arrivée', checkOut: 'Départ', plusDay: 'jour', plusDays: 'jours',
    boardingIn: 'Embarquement dans', finalCall: 'Dernier appel',
    available: 'DISPONIBLE', rac: 'RAC', wl: 'LISTE D’ATTENTE', rlwl: 'LISTE DISTANTE'
  },
  de: {
    place: 'Ort', places: 'Orte', dish: 'Gericht', dishes: 'Gerichte',
    stop: 'Stopp', stops: 'Stopps', day: 'Tag', days: 'Tage',
    night: 'Nacht', nights: 'Nächte', week: 'Woche', weeks: 'Wochen',
    hour: 'Stunde', hours: 'Stunden', min: 'Min.', mins: 'Min.',
    person: 'Person', traveler: 'Reisender', travelers: 'Reisende',
    minRead: 'Min. Lesezeit', stopLabel: 'Stopp', of: 'von',
    reviews: 'Bewertungen', passengers: 'Passagiere', bags: 'Gepäckstücke',
    rooms: 'Zimmer', adults: 'Erwachsene', includedServices: 'enthaltene Leistung(en)',
    checkIn: 'Anreise', checkOut: 'Abreise', plusDay: 'Tag', plusDays: 'Tage',
    boardingIn: 'Boarding in', finalCall: 'Letzter Aufruf',
    available: 'VERFÜGBAR', rac: 'RAC', wl: 'WARTELISTE', rlwl: 'FERNWARTELISTE'
  },
  it: {
    place: 'luogo', places: 'luoghi', dish: 'piatto', dishes: 'piatti',
    stop: 'tappa', stops: 'tappe', day: 'Giorno', days: 'giorni',
    night: 'notte', nights: 'notti', week: 'settimana', weeks: 'settimane',
    hour: 'ora', hours: 'ore', min: 'min', mins: 'min',
    person: 'persona', traveler: 'viaggiatore', travelers: 'viaggiatori',
    minRead: 'min di lettura', stopLabel: 'Tappa', of: 'di',
    reviews: 'recensioni', passengers: 'Passeggeri', bags: 'Bagagli',
    rooms: 'camera/e', adults: 'adulto/i', includedServices: 'servizio/i incluso/i',
    checkIn: 'Arrivo', checkOut: 'Partenza', plusDay: 'giorno', plusDays: 'giorni',
    boardingIn: 'Imbarco tra', finalCall: 'Ultima chiamata',
    available: 'DISPONIBILE', rac: 'RAC', wl: 'LISTA D’ATTESA', rlwl: 'LISTA REMOTA'
  },
  ja: {
    place: 'か所', places: 'か所', dish: '品', dishes: '品',
    stop: 'スポット', stops: 'スポット', day: '日目', days: '日間',
    night: '泊', nights: '泊', week: '週間', weeks: '週間',
    hour: '時間', hours: '時間', min: '分', mins: '分',
    person: '名', traveler: '名', travelers: '名',
    minRead: '分で読めます', stopLabel: 'スポット', of: '/',
    reviews: '件のレビュー', passengers: '名', bags: '荷物',
    rooms: '室', adults: '大人', includedServices: '含まれるサービス',
    checkIn: 'チェックイン', checkOut: 'チェックアウト', plusDay: '日', plusDays: '日',
    boardingIn: '搭乗まで', finalCall: '最終搭乗案内',
    available: '空席あり', rac: 'RAC', wl: 'キャンセル待ち', rlwl: '遠隔待機'
  }
};

const MONTH_REGEX = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Sept|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g;

/**
 * Translate repeating dynamic strings (e.g., "36 places", "Day 2", "November – February",
 * "₹14,500 / night", "India & Japan", "Tokyo, Japan") when no exact dictionary entry matches.
 */
export function translatePattern(rawText, language, lookupPhrase) {
  if (typeof rawText !== 'string' || language === 'en') return rawText;
  const text = rawText.trim();
  if (!text) return rawText;

  const u = UNIT_WORDS[language];
  if (!u) return rawText;

  // 1. "Day 1", "Day 2", etc.
  const dayMatch = text.match(/^Day\s+(\d+)$/i);
  if (dayMatch) {
    return language === 'ja' ? `${dayMatch[1]}${u.day}` : `${u.day} ${dayMatch[1]}`;
  }

  // 2. "Stop 1 of 4"
  const stopOfMatch = text.match(/^Stop\s+(\d+)\s+of\s+(\d+)$/i);
  if (stopOfMatch) {
    if (language === 'ja') return `${u.stopLabel} ${stopOfMatch[1]}/${stopOfMatch[2]}`;
    return `${u.stopLabel} ${stopOfMatch[1]} ${u.of} ${stopOfMatch[2]}`;
  }

  // 3. "36 places" / "1 place" / "8 dishes" / "4 stops" / "5 Days" / "3 Hours"
  const countUnitMatch = text.match(/^([\d,]+(?:\s*[–-]\s*\d+)?\+?)\s+(places?|dishes?|stops?|days?|nights?|weeks?|hours?|mins?|travelers?)$/i);
  if (countUnitMatch) {
    const [, numPart, unitRaw] = countUnitMatch;
    const key = unitRaw.toLowerCase();
    const mapped =
      key === 'place' ? u.place :
      key === 'places' ? u.places :
      key === 'dish' ? u.dish :
      key === 'dishes' ? u.dishes :
      key === 'stop' ? u.stop :
      key === 'stops' ? u.stops :
      key === 'day' ? (language === 'ja' ? u.days : (u.day.toLowerCase())) :
      key === 'days' ? u.days :
      key === 'night' ? u.night :
      key === 'nights' ? u.nights :
      key === 'week' ? u.week :
      key === 'weeks' ? u.weeks :
      key === 'hour' ? u.hour :
      key === 'hours' ? u.hours :
      key === 'min' ? u.min :
      key === 'mins' ? u.mins :
      key === 'traveler' ? u.traveler :
      u.travelers;
    return language === 'ja' ? `${numPart}${mapped}` : `${numPart} ${mapped}`;
  }

  // 4. "5 min read"
  const readMatch = text.match(/^(\d+)\s+min\s+read$/i);
  if (readMatch) {
    return language === 'ja' ? `${readMatch[1]}${u.minRead}` : `${readMatch[1]} ${u.minRead}`;
  }

  // 5. "2h 15m" flight/train duration & "3.5 Hours" & "1.2 km (10 min driving)"
  if (language === 'ja' && /^\d+h\s+\d+m$/i.test(text)) {
    return text.replace(/h\s*/i, '時間').replace(/m$/i, '分');
  }
  const kmDriveMatch = text.match(/^([\d.]+)\s*km\s*\((\d+)\s*min(?:\s+(driving|walking|drive))?\)$/i);
  if (kmDriveMatch) {
    const [, km, mins, modeRaw] = kmDriveMatch;
    const mode = (modeRaw || '').toLowerCase();
    const modeWord =
      mode === 'walking'
        ? (lookupPhrase?.('walking') || 'walking')
        : mode
          ? (lookupPhrase?.('driving') || 'driving')
          : '';
    return modeWord
      ? `${km} km (${mins} ${u.min} ${modeWord})`
      : `${km} km (${mins} ${u.min})`;
  }

  // 5b. Booking statuses, allocation summaries, reviews, cabs, and check-in times
  const boardingFinalMatch = text.match(/^Boarding in\s+(.+?)\s*•\s*Final Call$/i);
  if (boardingFinalMatch) {
    const tVal = translatePattern(boardingFinalMatch[1], language, lookupPhrase) || boardingFinalMatch[1];
    return `${u.boardingIn} ${tVal} • ${u.finalCall}`;
  }
  const boardingMatch = text.match(/^Boarding in\s+(.+)$/i);
  if (boardingMatch) {
    const tVal = translatePattern(boardingMatch[1], language, lookupPhrase) || boardingMatch[1];
    return `${u.boardingIn} ${tVal}`;
  }
  const railStatusMatch = text.match(/^(AVAILABLE|RAC|WL|RLWL)-(\d+)$/i);
  if (railStatusMatch) {
    const [, kind, count] = railStatusMatch;
    const prefix = u[kind.toLowerCase()] || kind;
    return `${prefix}-${count}`;
  }
  const reviewsMatch = text.match(/^([\d.,]+K?\+?)\s+reviews$/i);
  if (reviewsMatch) {
    return language === 'ja' ? `${reviewsMatch[1]}${u.reviews}` : `${reviewsMatch[1]} ${u.reviews}`;
  }
  const cabCapMatch = text.match(/^(\d+(?:\s*[-–]\s*\d+)?)\s+Passengers\s*•\s*(\d+)\s+Bags?$/i);
  if (cabCapMatch) {
    const [, pCount, bCount] = cabCapMatch;
    return language === 'ja'
      ? `${pCount}${u.passengers} • ${u.bags}${bCount}個`
      : `${pCount} ${u.passengers} • ${bCount} ${u.bags}`;
  }
  const roomGuestMatch = text.match(/^(\d+)\s+Room\(s\),\s*(\d+)\s+Adult(?:s|\(s\))?$/i);
  if (roomGuestMatch) {
    const [, rCount, aCount] = roomGuestMatch;
    return language === 'ja'
      ? `${rCount}${u.rooms}・${u.adults}${aCount}名`
      : `${rCount} ${u.rooms}, ${aCount} ${u.adults}`;
  }
  const pkgAllocMatch = text.match(/^(\d+)\s+Traveler\(s\)\s*•\s*(\d+)\s+Included Service\(s\)$/i);
  if (pkgAllocMatch) {
    const [, tCount, sCount] = pkgAllocMatch;
    const travelerWord = Number(tCount) === 1 ? u.traveler : u.travelers;
    return language === 'ja'
      ? `旅行者${tCount}${travelerWord} • ${u.includedServices}${sCount}件`
      : `${tCount} ${travelerWord} • ${sCount} ${u.includedServices}`;
  }
  const checkInOutMatch = text.match(/^Check-in:\s*(.+?)\s*•\s*Check-out:\s*(.+)$/i);
  if (checkInOutMatch) {
    return `${u.checkIn}: ${checkInOutMatch[1]} • ${u.checkOut}: ${checkInOutMatch[2]}`;
  }
  const singleCheckInMatch = text.match(/^Check-in:\s*(.+)$/i);
  if (singleCheckInMatch) {
    return `${u.checkIn}: ${singleCheckInMatch[1]}`;
  }
  const unifiedTripMatch = text.match(/^(.+?)\s+Unified Trip Itinerary$/i);
  if (unifiedTripMatch) {
    const destTranslated = lookupPhrase?.(unifiedTripMatch[1].trim()) || translatePattern(unifiedTripMatch[1].trim(), language, lookupPhrase) || unifiedTripMatch[1].trim();
    const labelMap = {
      es: `Itinerario de Viaje Unificado: ${destTranslated}`,
      fr: `Itinéraire de Voyage Unifié : ${destTranslated}`,
      de: `Einheitlicher Reiseplan: ${destTranslated}`,
      it: `Itinerario di Viaggio Unificato: ${destTranslated}`,
      ja: `${destTranslated} 統合旅行プラン`
    };
    return labelMap[language] || text;
  }
  const plusDayMatch = text.match(/^\(\+(\d+)\s+days?\)$/i);
  if (plusDayMatch) {
    const n = Number(plusDayMatch[1]);
    return language === 'ja' ? `(+${n}${u.plusDay})` : `(+${n} ${n === 1 ? u.plusDay : u.plusDays})`;
  }
  const suffixParenMatch = text.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (suffixParenMatch) {
    const [, leftRaw, innerRaw] = suffixParenMatch;
    const leftTrans = lookupPhrase?.(leftRaw.trim()) || translatePattern(leftRaw.trim(), language, lookupPhrase);
    const innerTrans = lookupPhrase?.(innerRaw.trim()) || translatePattern(innerRaw.trim(), language, lookupPhrase);
    if (leftTrans !== leftRaw.trim() || innerTrans !== innerRaw.trim()) {
      return `${leftTrans || leftRaw.trim()} (${innerTrans || innerRaw.trim()})`;
    }
  }
  if (text.includes(' • ')) {
    const segments = text.split(' • ').map((s) => s.trim());
    const translatedSegments = segments.map((seg) => lookupPhrase?.(seg) || translatePattern(seg, language, lookupPhrase) || seg);
    if (translatedSegments.some((seg, idx) => seg !== segments[idx])) {
      return translatedSegments.join(' • ');
    }
  }

  // 6. "₹14,500 / night" or "₹2,500 / person"
  const rateMatch = text.match(/^(.+?)\s*\/\s*(night|person|adult|room|guest)$/i);
  if (rateMatch) {
    const [, pricePart, unitKey] = rateMatch;
    const translatedUnit =
      lookupPhrase?.(unitKey.toLowerCase()) ||
      u[unitKey.toLowerCase()] ||
      unitKey;
    return `${pricePart} / ${translatedUnit}`;
  }

  // 7. Month ranges or dates like "November – February", "April – May & Oct – Nov"
  if (MONTH_REGEX.test(text)) {
    MONTH_REGEX.lastIndex = 0;
    const months = MONTH_REPLACEMENTS[language];
    if (months) {
      let updated = text.replace(MONTH_REGEX, (m) => months[m] || m);
      if (/\b(?:Snow|Monsoon|Peak|Off-Peak)\b/i.test(updated)) {
        updated = updated
          .replace(/\bSnow\b/g, lookupPhrase?.('Snow') || 'Snow')
          .replace(/\bMonsoon\b/g, lookupPhrase?.('Monsoon') || 'Monsoon');
      }
      return updated;
    }
  }

  // 8. Generated food guide & destination detail templates
  const resolvePart = (rawPart) => {
    const trimmed = String(rawPart || '').trim();
    if (!trimmed) return '';
    return lookupPhrase?.(trimmed) || translatePattern(trimmed, language, lookupPhrase) || trimmed;
  };

  const TEMPLATE_RULES = [
    {
      re: /^Experience the authentic local flavors, vibrant markets, and signature delicacies of (.+)\.$/,
      t: {
        es: (a) => `Descubre los auténticos sabores locales, mercados vibrantes y delicias emblemáticas de ${a}.`,
        fr: (a) => `Découvrez les saveurs locales authentiques, les marchés animés et les spécialités emblématiques de ${a}.`,
        de: (a) => `Entdecken Sie die authentischen lokalen Aromen, lebhaften Märkte und Spezialitäten von ${a}.`,
        it: (a) => `Scopri gli autentici sapori locali, i mercati vivaci e le specialità tipiche di ${a}.`,
        ja: (a) => `${a}の本格的な郷土料理、活気ある市場、名物グルメをご堪能ください。`
      }
    },
    {
      re: /^Traditional culinary heritage of (.+)$/,
      t: {
        es: (a) => `Patrimonio culinario tradicional de ${a}`,
        fr: (a) => `Patrimoine culinaire traditionnel de ${a}`,
        de: (a) => `Traditionelles kulinarisches Erbe von ${a}`,
        it: (a) => `Patrimonio culinario tradizionale di ${a}`,
        ja: (a) => `${a}の伝統的な食文化`
      }
    },
    {
      re: /^Famous for authentic (.+)$/,
      t: {
        es: (a) => `Famoso por su auténtico ${a}`,
        fr: (a) => `Réputé pour son authentique ${a}`,
        de: (a) => `Bekannt für authentisches ${a}`,
        it: (a) => `Famoso per l'autentico ${a}`,
        ja: (a) => `本格的な「${a}」で有名`
      }
    },
    {
      re: /^(.+) Heritage Dining$/,
      t: {
        es: (a) => `Gastronomía Tradicional de ${a}`,
        fr: (a) => `Table Traditionnelle de ${a}`,
        de: (a) => `Traditionsküche ${a}`,
        it: (a) => `Cucina Storica di ${a}`,
        ja: (a) => `${a} 伝統ダイニング`
      }
    },
    {
      re: /^The (.+) Food Quarter$/,
      t: {
        es: (a) => `Barrio Gastronómico de ${a}`,
        fr: (a) => `Quartier Gourmand de ${a}`,
        de: (a) => `Genießerviertel ${a}`,
        it: (a) => `Quartiere Gastronomico di ${a}`,
        ja: (a) => `${a} フードクオーター`
      }
    },
    {
      re: /^(.+) Central Bazaar$/,
      t: {
        es: (a) => `Bazar Central de ${a}`,
        fr: (a) => `Bazar Central de ${a}`,
        de: (a) => `Zentralbasar von ${a}`,
        it: (a) => `Bazar Centrale di ${a}`,
        ja: (a) => `${a} 中央バザール`
      }
    },
    {
      re: /^Old Town (.+)$/,
      t: {
        es: (a) => `Casco Antiguo de ${a}`,
        fr: (a) => `Vieille Ville de ${a}`,
        de: (a) => `Altstadt von ${a}`,
        it: (a) => `Città Vecchia di ${a}`,
        ja: (a) => `${a} 旧市街`
      }
    },
    {
      re: /^(.+) Heritage Kitchen$/,
      t: {
        es: (a) => `Cocina Tradicional de ${a}`,
        fr: (a) => `Cuisine Traditionnelle de ${a}`,
        de: (a) => `Traditionsküche ${a}`,
        it: (a) => `Cucina Tipica di ${a}`,
        ja: (a) => `${a} 伝統キッチン`
      }
    },
    {
      re: /^(.+) Heritage Spot$/,
      t: {
        es: (a) => `Rincón Histórico de ${a}`,
        fr: (a) => `Adresse Historique de ${a}`,
        de: (a) => `Traditionslokal ${a}`,
        it: (a) => `Locale Storico di ${a}`,
        ja: (a) => `${a} 名店スポット`
      }
    },
    {
      re: /^Central Street, (.+)$/,
      t: {
        es: (a) => `Calle Central, ${a}`,
        fr: (a) => `Rue Centrale, ${a}`,
        de: (a) => `Hauptstraße, ${a}`,
        it: (a) => `Via Centrale, ${a}`,
        ja: (a) => `${a} 中心通り`
      }
    },
    {
      re: /^(.+) Signature Heritage Food Walk$/,
      t: {
        es: (a) => `Ruta Gastronómica Emblemática de ${a}`,
        fr: (a) => `Parcours Gastronomique Emblématique de ${a}`,
        de: (a) => `Kulinarischer Traditionsspaziergang ${a}`,
        it: (a) => `Percorso Gastronomico Storico di ${a}`,
        ja: (a) => `${a} 名物伝統フードウォーク`
      }
    },
    {
      re: /^(.+) Street Bites & Sweet Delicacies$/,
      t: {
        es: (a) => `Bocados Callejeros y Dulces de ${a}`,
        fr: (a) => `Saveurs de Rue et Douceurs de ${a}`,
        de: (a) => `Streetfood & Süße Spezialitäten in ${a}`,
        it: (a) => `Street Food e Dolci Tipici di ${a}`,
        ja: (a) => `${a} ストリートフード＆スイーツ巡り`
      }
    },
    {
      re: /^(.+) Food Trail(?: \((\d+) Stops\))?$/,
      t: {
        es: (a, n) => `Ruta Gastronómica de ${a}${n ? ` (${n} paradas)` : ''}`,
        fr: (a, n) => `Parcours Gourmand de ${a}${n ? ` (${n} étapes)` : ''}`,
        de: (a, n) => `Genussroute ${a}${n ? ` (${n} Stopps)` : ''}`,
        it: (a, n) => `Itinerario Gastronomico di ${a}${n ? ` (${n} tappe)` : ''}`,
        ja: (a, n) => `${a} フードトレイル${n ? `（${n}スポット）` : ''}`
      }
    },
    {
      re: /^(.+) Grand Heritage Resort & Spa$/,
      t: {
        es: (a) => `${a} Grand Heritage Resort & Spa`,
        fr: (a) => `${a} Grand Heritage Resort & Spa`,
        de: (a) => `${a} Grand Heritage Resort & Spa`,
        it: (a) => `${a} Grand Heritage Resort & Spa`,
        ja: (a) => `${a} グランド・ヘリテージ・リゾート＆スパ`
      }
    },
    {
      re: /^(.+) Boutique Eco-Lodge & Suites$/,
      t: {
        es: (a) => `Eco-Lodge Boutique y Suites en ${a}`,
        fr: (a) => `Écolodge Boutique et Suites à ${a}`,
        de: (a) => `Boutique-Öko-Lodge & Suiten ${a}`,
        it: (a) => `Eco-Lodge Boutique e Suite di ${a}`,
        ja: (a) => `${a} ブティック・エコロッジ＆スイート`
      }
    },
    {
      re: /^(.+) Main Peak Viewpoint$/,
      t: {
        es: (a) => `Mirador de la Cumbre Principal de ${a}`,
        fr: (a) => `Belvédère du Sommet Principal de ${a}`,
        de: (a) => `Hauptgipfel-Aussichtspunkt ${a}`,
        it: (a) => `Belvedere della Vetta Principale di ${a}`,
        ja: (a) => `${a} 主峰展望台`
      }
    },
    {
      re: /^(.+) Golden Bay & Shoreline$/,
      t: {
        es: (a) => `Bahía Dorada y Costa de ${a}`,
        fr: (a) => `Baie Dorée et Littoral de ${a}`,
        de: (a) => `Goldene Bucht & Küste von ${a}`,
        it: (a) => `Baia Dorata e Litorale di ${a}`,
        ja: (a) => `${a} ゴールデンベイ＆海岸線`
      }
    },
    {
      re: /^(.+) Central Plaza & Iconic Landmark$/,
      t: {
        es: (a) => `Plaza Central y Monumento Emblemático de ${a}`,
        fr: (a) => `Place Centrale et Monument Emblématique de ${a}`,
        de: (a) => `Zentralplatz & Wahrzeichen von ${a}`,
        it: (a) => `Piazza Centrale e Monumento Simbolo di ${a}`,
        ja: (a) => `${a} 中央広場＆象徴的ランドマーク`
      }
    },
    {
      re: /^(.+) UNESCO Heritage Citadel$/,
      t: {
        es: (a) => `Ciudadela Patrimonio UNESCO de ${a}`,
        fr: (a) => `Citadelle du Patrimoine UNESCO de ${a}`,
        de: (a) => `UNESCO-Welterbe-Zitadelle ${a}`,
        it: (a) => `Cittadella Patrimonio UNESCO di ${a}`,
        ja: (a) => `${a} ユネスコ世界遺産シタデル`
      }
    },
    {
      re: /^(.+) Grand Waterfall & Canyon$/,
      t: {
        es: (a) => `Gran Cascada y Cañón de ${a}`,
        fr: (a) => `Grande Cascade et Canyon de ${a}`,
        de: (a) => `Großer Wasserfall & Schlucht von ${a}`,
        it: (a) => `Grande Cascata e Canyon di ${a}`,
        ja: (a) => `${a} 大滝＆渓谷`
      }
    },
    {
      re: /^(.+) Adventure Canyon & Base Camp$/,
      t: {
        es: (a) => `Cañón de Aventura y Campamento Base de ${a}`,
        fr: (a) => `Canyon d'Aventure et Camp de Base de ${a}`,
        de: (a) => `Abenteuer-Canyon & Basislager ${a}`,
        it: (a) => `Canyon d'Avventura e Campo Base di ${a}`,
        ja: (a) => `${a} アドベンチャー渓谷＆ベースキャンプ`
      }
    },
    {
      re: /^Arrival & Welcome to (.+)$/,
      t: {
        es: (a) => `Llegada y bienvenida a ${a}`,
        fr: (a) => `Arrivée et accueil à ${a}`,
        de: (a) => `Ankunft & Willkommen in ${a}`,
        it: (a) => `Arrivo e benvenuto a ${a}`,
        ja: (a) => `${a}へ到着・チェックイン`
      }
    },
    {
      re: /^Arrive in (.+), check into your scenic stay, and unwind$/,
      t: {
        es: (a) => `Llega a ${a}, instálate en tu alojamiento panorámico y relájate`,
        fr: (a) => `Arrivez à ${a}, installez-vous dans votre hébergement et détendez-vous`,
        de: (a) => `Kommen Sie in ${a} an, beziehen Sie Ihre Unterkunft und entspannen Sie`,
        it: (a) => `Arriva a ${a}, effettua il check-in nella tua struttura e rilassati`,
        ja: (a) => `${a}に到着後、眺めの良い宿泊先にチェックインしてくつろぎましょう`
      }
    },
    {
      re: /^Morning guided exploration of (.+)'s top must-see attractions$/,
      t: {
        es: (a) => `Exploración guiada matutina por las atracciones imprescindibles de ${a}`,
        fr: (a) => `Découverte guidée matinale des incontournables de ${a}`,
        de: (a) => `Geführte Morgentour zu den wichtigsten Sehenswürdigkeiten von ${a}`,
        it: (a) => `Esplorazione guidata mattutina delle attrazioni imperdibili di ${a}`,
        ja: (a) => `午前中は${a}の必見スポットをガイド付きで巡ります`
      }
    },
    {
      re: /^Catch an unforgettable early morning sunrise over (.+)$/,
      t: {
        es: (a) => `Contempla un amanecer inolvidable sobre ${a}`,
        fr: (a) => `Admirez un lever de soleil inoubliable sur ${a}`,
        de: (a) => `Erleben Sie einen unvergesslichen Sonnenaufgang über ${a}`,
        it: (a) => `Ammira un'alba indimenticabile su ${a}`,
        ja: (a) => `${a}に昇る忘れられない朝日を鑑賞しましょう`
      }
    },
    {
      re: /^(.+) is one of (.+)'s most captivating destinations, celebrated for its unique (.+) landscapes, authentic local culture, and memorable travel experiences\. Visitors from around the world are drawn to its scenic vistas, rich traditions, and diverse outdoor pursuits\.$/,
      t: {
        es: (a, b, c) => `${a} es uno de los destinos más cautivadores de ${b}, famoso por sus paisajes de ${c}, su auténtica cultura local y sus experiencias inolvidables.`,
        fr: (a, b, c) => `${a} est l'une des destinations les plus captivantes de ${b}, réputée pour ses paysages de ${c}, sa culture authentique et ses expériences mémorables.`,
        de: (a, b, c) => `${a} zählt zu den faszinierendsten Reisezielen in ${b} und begeistert mit einzigartiger ${c}-Landschaft, authentischer Kultur und unvergesslichen Erlebnissen.`,
        it: (a, b, c) => `${a} è una delle mete più affascinanti di ${b}, celebre per i suoi paesaggi (${c}), la cultura autentica e le esperienze memorabili.`,
        ja: (a, b, c) => `${a}は${b}屈指の魅力的な旅先で、個性豊かな自然（${c}）や本物の地域文化、心に残る旅の体験で知られています。`
      }
    },
    {
      re: /^Authentic Flavors of (.+)$/,
      t: {
        es: (a) => `Sabores Auténticos de ${a}`,
        fr: (a) => `Saveurs Authentiques de ${a}`,
        de: (a) => `Authentische Aromen aus ${a}`,
        it: (a) => `Sapori Autentici di ${a}`,
        ja: (a) => `${a}の本格グルメ`
      }
    },
    {
      re: /^Traditional (.+) Specialty$/,
      t: {
        es: (a) => `Especialidad Tradicional de ${a}`,
        fr: (a) => `Spécialité Traditionnelle de ${a}`,
        de: (a) => `Traditionelle Spezialität aus ${a}`,
        it: (a) => `Specialità Tradizionale di ${a}`,
        ja: (a) => `伝統的な${a}の名物料理`
      }
    },
    {
      re: /^Best time to visit \((.+)\)$/,
      t: {
        es: (a) => `Mejor época para visitar (${a})`,
        fr: (a) => `Meilleure période pour visiter (${a})`,
        de: (a) => `Beste Reisezeit (${a})`,
        it: (a) => `Periodo migliore per visitare (${a})`,
        ja: (a) => `ベストシーズン（${a}）`
      }
    },
    {
      re: /^(.+) official languages, English widely spoken$/,
      t: {
        es: (a) => `Idiomas oficiales de ${a}; el inglés se habla ampliamente`,
        fr: (a) => `Langues officielles (${a}) ; l'anglais est largement parlé`,
        de: (a) => `Amtssprachen (${a}), Englisch weit verbreitet`,
        it: (a) => `Lingue ufficiali (${a}), inglese ampiamente parlato`,
        ja: (a) => `${a}の公用語（英語も広く通じます）`
      }
    },
    {
      re: /^(.+) Currency \/ USD \/ Cards$/,
      t: {
        es: (a) => `Moneda de ${a} / USD / Tarjetas`,
        fr: (a) => `Devise (${a}) / USD / Cartes`,
        de: (a) => `Währung (${a}) / USD / Karten`,
        it: (a) => `Valuta (${a}) / USD / Carte`,
        ja: (a) => `${a}通貨 / 米ドル / クレジットカード`
      }
    },
    {
      re: /^(.+), Solo & Family$/,
      t: {
        es: (a) => `${a}, En solitario y Familia`,
        fr: (a) => `${a}, Solo et Famille`,
        de: (a) => `${a}, Alleinreisende & Familie`,
        it: (a) => `${a}, Viaggi in solitaria e Famiglia`,
        ja: (a) => `${a}・一人旅・家族旅行`
      }
    },
    {
      re: /^Travel photograph from (.+)$/,
      t: {
        es: (a) => `Fotografía de viaje de ${a}`,
        fr: (a) => `Photo de voyage de ${a}`,
        de: (a) => `Reisefoto aus ${a}`,
        it: (a) => `Foto di viaggio da ${a}`,
        ja: (a) => `${a}の旅の写真`
      }
    },
    {
      re: /^(.+) Traditional Fish Curry & Steamed Rice$/,
      t: {
        es: (a) => `Curry de pescado tradicional y arroz al vapor de ${a}`,
        fr: (a) => `Curry de poisson traditionnel et riz vapeur de ${a}`,
        de: (a) => `Traditionelles Fischcurry mit Dampfreis nach ${a}-Art`,
        it: (a) => `Curry di pesce tradizionale e riso al vapore di ${a}`,
        ja: (a) => `${a}の伝統的なフィッシュカレーと蒸しご飯`
      }
    },
    {
      re: /^Fresh catch of the day simmered in rich coconut milk, tart kokum, and freshly pounded coastal red chillies in (.+)\.$/,
      t: {
        es: (a) => `Pesca fresca del día cocida a fuego lento en rica leche de coco, kokum ácido y chiles rojos costeros recién molidos en ${a}.`,
        fr: (a) => `Pêche fraîche du jour mijotée dans du lait de coco onctueux, du kokum acidulé et des piments rouges côtiers fraîchement pilés à ${a}.`,
        de: (a) => `Tagesfrischer Fang, langsam geköchelt in cremiger Kokosmilch, säuerlichem Kokum und frisch zerstoßenen roten Küstenchilis in ${a}.`,
        it: (a) => `Pescato fresco del giorno cotto a fuoco lento in ricco latte di cocco, kokum aspro e peperoncini rossi costieri appena pestati a ${a}.`,
        ja: (a) => `${a}で味わう、濃厚なココナッツミルク、爽やかな酸味のコクム、挽きたての海辺の赤唐辛子でじっくり煮込んだ本日の鮮魚。`
      }
    },
    {
      re: /^(.+) Spiced Calamari \/ Squid Masala$/,
      t: {
        es: (a) => `Calamar especiado / Masala de calamar de ${a}`,
        fr: (a) => `Calamars épicés / Masala de calamars de ${a}`,
        de: (a) => `Gewürzter Tintenfisch / Tintenfisch-Masala aus ${a}`,
        it: (a) => `Calamari speziati / Masala di calamari di ${a}`,
        ja: (a) => `${a}のスパイシーイカマサラ`
      }
    },
    {
      re: /^(.+) Crab Sukka Masala$/,
      t: {
        es: (a) => `Masala seco de cangrejo (Sukka) de ${a}`,
        fr: (a) => `Masala sec de crabe (Sukka) de ${a}`,
        de: (a) => `Krabben-Sukka-Masala nach ${a}-Art`,
        it: (a) => `Masala secco di granchio (Sukka) di ${a}`,
        ja: (a) => `${a}のクラブ・スッカ・マサラ`
      }
    },
    {
      re: /^(.+) Authentic Pad Thai with Tiger Prawns$/,
      t: {
        es: (a) => `Auténtico Pad Thai con langostinos tigre de ${a}`,
        fr: (a) => `Authentique Pad Thaï aux crevettes tigrées de ${a}`,
        de: (a) => `Authentisches Pad Thai mit Riesengarnelen aus ${a}`,
        it: (a) => `Autentico Pad Thai con gamberoni tigre di ${a}`,
        ja: (a) => `${a}の本格タイガープローン・パッタイ`
      }
    },
    {
      re: /^Aromatic lemongrass, galangal, kaffir lime leaves, and bird's eye chillies simmered with fresh prawns and oyster mushrooms in (.+)\.$/,
      t: {
        es: (a) => `Hierba limón aromática, galanga, hojas de lima kaffir y chiles ojo de pájaro cocidos a fuego lento con langostinos frescos y setas ostra en ${a}.`,
        fr: (a) => `Citronnelle parfumée, galanga, feuilles de combava et piments oiseau mijotés avec des crevettes fraîches et des pleurotes à ${a}.`,
        de: (a) => `Aromatisches Zitronengras, Galgant, Kaffirlimettenblätter und Thai-Chilis, sanft geköchelt mit frischen Garnelen und Austernpilzen in ${a}.`,
        it: (a) => `Citronella aromatica, galanga, foglie di lime kaffir e peperoncini Thai cotti a fuoco lento con gamberi freschi e funghi orecchioni a ${a}.`,
        ja: (a) => `${a}で味わう、香り高いレモングラス、ガランガル、コブミカンの葉、赤唐辛子を新鮮なエビとヒラタケと共に煮込んだ一品。`
      }
    },
    {
      re: /^(.+) Fragrant Green Curry with Jasmine Rice$/,
      t: {
        es: (a) => `Curry verde aromático con arroz jazmín de ${a}`,
        fr: (a) => `Curry vert parfumé et riz jasmin de ${a}`,
        de: (a) => `Duftendes grünes Curry mit Jasminreis aus ${a}`,
        it: (a) => `Curry verde fragrante con riso gelsomino di ${a}`,
        ja: (a) => `${a}の香り高いグリーンカレーとジャスミンライス`
      }
    },
    {
      re: /^(.+) Famous Pastrami on Double-Baked Rye$/,
      t: {
        es: (a) => `Famoso pastrami sobre pan de centeno horneado dos veces de ${a}`,
        fr: (a) => `Célèbre pastrami sur pain de seigle cuit deux fois de ${a}`,
        de: (a) => `Berühmtes Pastrami auf doppelt gebackenem Roggenbrot in ${a}`,
        it: (a) => `Famoso pastrami su pane di segale a doppia cottura di ${a}`,
        ja: (a) => `${a}名物 二度焼きライ麦パンのパストラミサンド`
      }
    },
    {
      re: /^Crispy foldable crust topped with seasoned tomato sauce, whole milk mozzarella, and charred crispy pepperoni cups in (.+)\.$/,
      t: {
        es: (a) => `Masa crujiente y plegable cubierta con salsa de tomate sazonada, mozzarella de leche entera y crujientes rodajas de pepperoni tostadas en ${a}.`,
        fr: (a) => `Pâte croustillante et souple garnie de sauce tomate assaisonnée, mozzarella au lait entier et tranches de pepperoni grillées à ${a}.`,
        de: (a) => `Knuspriger, faltbarer Pizzaboden mit gewürzter Tomatensauce, Vollmilch-Mozzarella und kross gerösteten Pepperoni-Scheiben in ${a}.`,
        it: (a) => `Impasto croccante e pieghevole con salsa di pomodoro condita, mozzarella di latte intero e salame piccante croccante a ${a}.`,
        ja: (a) => `${a}の人気ピッツァ。香ばしくカリッと焼いた生地に特製トマトソース、濃厚モッツァレラ、パリッと焦がしたペパロニをたっぷり乗せて。`
      }
    },
    {
      re: /^(.+) Gourmet Smash Burger with Aged Cheddar$/,
      t: {
        es: (a) => `Smash Burger gourmet con cheddar curado de ${a}`,
        fr: (a) => `Smash Burger gourmet au cheddar affiné de ${a}`,
        de: (a) => `Gourmet-Smash-Burger mit gereiftem Cheddar in ${a}`,
        it: (a) => `Smash Burger gourmet con cheddar stagionato di ${a}`,
        ja: (a) => `${a}の熟成チェダー入りグルメスマッシュバーガー`
      }
    },
    {
      re: /^(.+) Spaghetti alla Carbonara Tradizionale$/,
      t: {
        es: (a) => `Espaguetis a la carbonara tradicional de ${a}`,
        fr: (a) => `Spaghettis à la carbonara traditionnelle de ${a}`,
        de: (a) => `Spaghetti alla Carbonara nach traditioneller Art aus ${a}`,
        it: (a) => `Spaghetti alla Carbonara Tradizionale di ${a}`,
        ja: (a) => `${a}の伝統的なスパゲッティ・アッラ・カルボナーラ`
      }
    },
    {
      re: /^(.+) Creamy Tagliolini al Limone & Burrata$/,
      t: {
        es: (a) => `Tagliolini cremosos al limón y burrata de ${a}`,
        fr: (a) => `Tagliolini crémeux au citron et burrata de ${a}`,
        de: (a) => `Cremige Zitronen-Tagliolini mit Burrata in ${a}`,
        it: (a) => `Tagliolini cremosi al limone e burrata di ${a}`,
        ja: (a) => `${a}のクリーミーなレモン風味タリオリーニとブッラータ`
      }
    },
    {
      re: /^(.+) Grilled Mediterranean Sea Bass \(Branzino\)$/,
      t: {
        es: (a) => `Lubina mediterránea a la parrilla (Branzino) de ${a}`,
        fr: (a) => `Bar de Méditerranée grillé (Branzino) de ${a}`,
        de: (a) => `Gegrillter Mittelmeer-Wolfsbarsch (Branzino) in ${a}`,
        it: (a) => `Branzino del Mediterraneo alla griglia di ${a}`,
        ja: (a) => `${a}の地中海産スズキ（ブランジーノ）のグリル`
      }
    },
    {
      re: /^(.+) Steamed Mountain Momos with Spicy Sesame Chutney$/,
      t: {
        es: (a) => `Momos de montaña al vapor con chutney picante de sésamo de ${a}`,
        fr: (a) => `Momos de montagne vapeur avec chutney épicé au sésame de ${a}`,
        de: (a) => `Gedämpfte Berg-Momos mit würzigem Sesam-Chutney aus ${a}`,
        it: (a) => `Momo di montagna al vapore con chutney piccante al sesamo di ${a}`,
        ja: (a) => `${a}の山岳蒸し餃子（モモ）スパイシー胡麻チャツネ添え`
      }
    },
    {
      re: /^(.+) Traditional Siddu with Desi Ghee & Mint Chutney$/,
      t: {
        es: (a) => `Siddu tradicional con ghee artesanal y chutney de menta de ${a}`,
        fr: (a) => `Siddu traditionnel au ghee pur et chutney à la menthe de ${a}`,
        de: (a) => `Traditionelles Siddu mit Desi-Ghee und Minz-Chutney aus ${a}`,
        it: (a) => `Siddu tradizionale con ghee puro e chutney alla menta di ${a}`,
        ja: (a) => `${a}の伝統的なシドゥ 澄ましバター（ギー）＆ミントチャツネ添え`
      }
    },
    {
      re: /^(.+) Traditional Cheese Fondue Moitié-Moitié$/,
      t: {
        es: (a) => `Fondue de queso tradicional Moitié-Moitié de ${a}`,
        fr: (a) => `Fondue au fromage traditionnelle Moitié-Moitié de ${a}`,
        de: (a) => `Traditionelles Käsefondue Moitié-Moitié aus ${a}`,
        it: (a) => `Fonduta di formaggio tradizionale Moitié-Moitié di ${a}`,
        ja: (a) => `${a}の伝統的なチーズフォンデュ（モワティエ・モワティエ）`
      }
    },
    {
      re: /^Pan-fried crispy grated potato cake topped with melted raclette cheese, caramelized onions, and fresh chives in (.+)\.$/,
      t: {
        es: (a) => `Pastel de patata rallada frito y crujiente cubierto con queso raclette fundido, cebollas caramelizadas y cebollino fresco en ${a}.`,
        fr: (a) => `Galette de pommes de terre râpées poêlée et croustillante garnie de fromage à raclette fondu, d'oignons caramélisés et de ciboulette fraîche à ${a}.`,
        de: (a) => `Knusprig gebratener Rösti-Kartoffelkuchen mit geschmolzenem Raclette-Käse, karamellisierten Zwiebeln und frischem Schnittlauch in ${a}.`,
        it: (a) => `Tortino croccante di patate grattugiate in padella con formaggio raclette fuso, cipolle caramellate ed erba cipollina fresca a ${a}.`,
        ja: (a) => `${a}で味わう、外はカリッと焼き上げたじゃがいもガレット（ロスティ）にとろけるラクレットチーズ、飴色玉ねぎ、新鮮なチャイブを添えて。`
      }
    },
    {
      re: /^(.+) Älplermagronen Alpine Macaroni with Applesauce$/,
      t: {
        es: (a) => `Macarrones alpinos Älplermagronen con compota de manzana de ${a}`,
        fr: (a) => `Macaronis alpins Älplermagronen et compote de pommes de ${a}`,
        de: (a) => `Älplermagronen Alpen-Makkaroni mit Apfelmus aus ${a}`,
        it: (a) => `Maccheroni alpini Älplermagronen con salsa di mele di ${a}`,
        ja: (a) => `${a}のアルプス風チーズマカロニ（エルプラーマグローネン）アップルソース添え`
      }
    },
    {
      re: /^(.+) Royal Lamb Machboos with Saffron$/,
      t: {
        es: (a) => `Machboos real de cordero con azafrán de ${a}`,
        fr: (a) => `Machboos royal d'agneau au safran de ${a}`,
        de: (a) => `Königliches Lamm-Machboos mit Safran aus ${a}`,
        it: (a) => `Machboos reale di agnello allo zafferano di ${a}`,
        ja: (a) => `${a}のサフラン香るロイヤル・ラム・マクブース`
      }
    },
    {
      re: /^(.+) Crispy Golden Falafel with Tahini Dip$/,
      t: {
        es: (a) => `Falafel dorado y crujiente con salsa tahini de ${a}`,
        fr: (a) => `Falafels dorés et croustillants avec sauce tahini de ${a}`,
        de: (a) => `Goldbraun frittierter knuspriger Falafel mit Tahini-Dip in ${a}`,
        it: (a) => `Falafel dorati e croccanti con salsa tahina di ${a}`,
        ja: (a) => `${a}のサクサク黄金ファラフェル タヒニディップ添え`
      }
    },
    {
      re: /^(.+) Signature Butter Chicken & Garlic Naan$/,
      t: {
        es: (a) => `Butter Chicken de autor y pan naan de ajo de ${a}`,
        fr: (a) => `Butter Chicken signature et naan à l'ail de ${a}`,
        de: (a) => `Hausgemachtes Butter Chicken mit Knoblauch-Naan in ${a}`,
        it: (a) => `Butter Chicken d'autore e naan all'aglio di ${a}`,
        ja: (a) => `${a}特製バターチキン＆ガーリックナン`
      }
    },
    {
      re: /^Charred tandoori chicken cooked in a rich tomato satin gravy with butter, cream, and sun-dried fenugreek leaves in (.+)\.$/,
      t: {
        es: (a) => `Pollo tandoori asado cocinado en una rica salsa cremosa de tomate con mantequilla, nata y hojas de fenogreco secadas al sol en ${a}.`,
        fr: (a) => `Poulet tandoori grillé mijoté dans une riche sauce tomate veloutée au beurre, à la crème et aux feuilles de fenugrec séchées au soleil à ${a}.`,
        de: (a) => `Gegrilltes Tandoori-Hähnchen in einer samtigen Tomaten-Butter-Sahnesauce mit sonnengetrockneten Bockshornkleeblättern in ${a}.`,
        it: (a) => `Pollo tandoori arrostito cotto in una ricca salsa vellutata al pomodoro con burro, panna e foglie di fieno greco essiccate al sole a ${a}.`,
        ja: (a) => `${a}で味わう、香ばしく焼いたタンドリーチキンをバター・生クリーム・天日干しフェヌグリーク入りの濃厚なトマトソースで煮込んだ一皿。`
      }
    },
    {
      re: /^(.+) Crispy Chaat Platter \(Aloo Tikki & Papdi\)$/,
      t: {
        es: (a) => `Plato crujiente de Chaat (Aloo Tikki y Papdi) de ${a}`,
        fr: (a) => `Assiette croquante de Chaat (Aloo Tikki et Papdi) de ${a}`,
        de: (a) => `Knusprige Chaat-Platte (Aloo Tikki & Papdi) aus ${a}`,
        it: (a) => `Piatto croccante di Chaat (Aloo Tikki e Papdi) di ${a}`,
        ja: (a) => `${a}のサクサク・チャート盛り合わせ（アルーティッキ＆パプディ）`
      }
    },
    {
      re: /^(.+) Charcoal Grilled Paneer & Chicken Tikka$/,
      t: {
        es: (a) => `Paneer y pollo tikka a la parrilla de carbón de ${a}`,
        fr: (a) => `Paneer et poulet tikka grillés au charbon de bois de ${a}`,
        de: (a) => `Über Holzkohle gegrillter Paneer & Chicken Tikka in ${a}`,
        it: (a) => `Paneer e pollo tikka grigliati alla brace di ${a}`,
        ja: (a) => `${a}の炭火焼きパニール＆チキンティッカ`
      }
    },
    {
      re: /^Main Promenade, (.+?), ([^,]+)$/,
      t: {
        es: (dest, country) => `Paseo Principal, ${dest}, ${country}`,
        fr: (dest, country) => `Promenade Principale, ${dest}, ${country}`,
        de: (dest, country) => `Hauptpromenade, ${dest}, ${country}`,
        it: (dest, country) => `Passeggiata Principale, ${dest}, ${country}`,
        ja: (dest, country) => `${country} ${dest} メインプロムナード`
      }
    },
    {
      re: /^Historic Market Square, (.+)$/,
      t: {
        es: (dest) => `Plaza del Mercado Histórico, ${dest}`,
        fr: (dest) => `Place du Marché Historique, ${dest}`,
        de: (dest) => `Historischer Marktplatz, ${dest}`,
        it: (dest) => `Piazza del Mercato Storico, ${dest}`,
        ja: (dest) => `${dest} 歴史的マーケット広場`
      }
    },
    {
      re: /^(.+)\s+Marine Bay$/,
      t: {
        es: (dest) => `Bahía Marina de ${dest}`,
        fr: (dest) => `Baie Marine de ${dest}`,
        de: (dest) => `Meeresbucht von ${dest}`,
        it: (dest) => `Baia Marina di ${dest}`,
        ja: (dest) => `${dest}・マリンベイ`
      }
    },
    {
      re: /^(.+)\s+Marina$/,
      t: {
        es: (dest) => `Marina de ${dest}`,
        fr: (dest) => `Marina de ${dest}`,
        de: (dest) => `Yachthafen ${dest}`,
        it: (dest) => `Porto Turistico di ${dest}`,
        ja: (dest) => `${dest}・マリーナ`
      }
    },
    {
      re: /^(.+)\s+High Peak$/,
      t: {
        es: (dest) => `Pico Alto de ${dest}`,
        fr: (dest) => `Haut Sommet de ${dest}`,
        de: (dest) => `Hochgipfel ${dest}`,
        it: (dest) => `Alta Vetta di ${dest}`,
        ja: (dest) => `${dest}・ハイピーク`
      }
    },
    {
      re: /^(.+)\s+High Ridge$/,
      t: {
        es: (dest) => `Cresta Alta de ${dest}`,
        fr: (dest) => `Haute Crête de ${dest}`,
        de: (dest) => `Hochgrat ${dest}`,
        it: (dest) => `Alta Cresta di ${dest}`,
        ja: (dest) => `${dest}・ハイリッジ`
      }
    },
    {
      re: /^(.+)\s+Ridge$/,
      t: {
        es: (dest) => `Cresta de ${dest}`,
        fr: (dest) => `Crête de ${dest}`,
        de: (dest) => `Bergkamm ${dest}`,
        it: (dest) => `Cresta di ${dest}`,
        ja: (dest) => `${dest}・リッジ`
      }
    },
    {
      re: /^(.+)\s+Downtown$/,
      t: {
        es: (dest) => `Centro de ${dest}`,
        fr: (dest) => `Centre-ville de ${dest}`,
        de: (dest) => `Stadtzentrum ${dest}`,
        it: (dest) => `Centro di ${dest}`,
        ja: (dest) => `${dest}中心街`
      }
    },
    {
      re: /^(.+)\s+Food Quarter$/,
      t: {
        es: (dest) => `Barrio Gastronómico de ${dest}`,
        fr: (dest) => `Quartier Gastronomique de ${dest}`,
        de: (dest) => `Genussviertel ${dest}`,
        it: (dest) => `Quartiere Gastronomico di ${dest}`,
        ja: (dest) => `${dest}・グルメ街`
      }
    },
    {
      re: /^(.+)\s+Monument Complex$/,
      t: {
        es: (dest) => `Complejo Monumental de ${dest}`,
        fr: (dest) => `Complexe Monumental de ${dest}`,
        de: (dest) => `Monumentkomplex ${dest}`,
        it: (dest) => `Complesso Monumentale di ${dest}`,
        ja: (dest) => `${dest}歴史記念群`
      }
    },
    {
      re: /^(.+)\s+Royal Bastion$/,
      t: {
        es: (dest) => `Bastión Real de ${dest}`,
        fr: (dest) => `Bastion Royal de ${dest}`,
        de: (dest) => `Königliche Bastion ${dest}`,
        it: (dest) => `Bastione Reale di ${dest}`,
        ja: (dest) => `${dest}王立要塞`
      }
    },
    {
      re: /^(.+)\s+National Sanctuary$/,
      t: {
        es: (dest) => `Santuario Nacional de ${dest}`,
        fr: (dest) => `Sanctuaire National de ${dest}`,
        de: (dest) => `Nationales Schutzgebiet ${dest}`,
        it: (dest) => `Santuario Nazionale di ${dest}`,
        ja: (dest) => `${dest}国立保護区`
      }
    },
    {
      re: /^(.+)\s+River Gorge$/,
      t: {
        es: (dest) => `Desfiladero del Río de ${dest}`,
        fr: (dest) => `Gorges de la Rivière de ${dest}`,
        de: (dest) => `Flussschlucht ${dest}`,
        it: (dest) => `Gola del Fiume di ${dest}`,
        ja: (dest) => `${dest}渓谷`
      }
    },
    {
      re: /^(.+)\s+River Canyon$/,
      t: {
        es: (dest) => `Cañón del Río de ${dest}`,
        fr: (dest) => `Canyon de la Rivière de ${dest}`,
        de: (dest) => `Flusscanyon ${dest}`,
        it: (dest) => `Canyon del Fiume di ${dest}`,
        ja: (dest) => `${dest}・リバーキャニオン`
      }
    }
  ];

  for (const rule of TEMPLATE_RULES) {
    const match = text.match(rule.re);
    if (match && rule.t[language]) {
      const resolvedArgs = match.slice(1).map((arg) => (arg ? resolvePart(arg) : ''));
      return rule.t[language](...resolvedArgs);
    }
  }

  // 9. Compound "A, B" (e.g., "Tokyo, Japan" -> translate parts if known in glossary)
  if (text.includes(', ') && !text.includes('.')) {
    const parts = text.split(', ');
    if (parts.length <= 3) {
      const translatedParts = parts.map((p) => lookupPhrase?.(p) || p);
      if (translatedParts.some((p, idx) => p !== parts[idx])) {
        return translatedParts.join(', ');
      }
    }
  }

  return null;
}

export function interpolateTemplate(text, vars) {
  if (!vars || typeof vars !== 'object' || typeof text !== 'string') return text;
  return text.replace(/\{(\w+)\}/g, (match, key) => (
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
  ));
}
