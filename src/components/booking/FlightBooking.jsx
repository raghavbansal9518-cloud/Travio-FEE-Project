import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTravel } from '../../context/TravelContext';
import { getInstantFlights, searchLiveFlights } from '../../services/bookingService';
import { getTodayDate, getFutureDate, getCurrentTime12, isToday, getTimeStatusBadge } from '../../utils/dateUtils';

const AIRPORTS_LIST = [
  { city: 'Delhi', code: 'DEL', name: 'Indira Gandhi International Airport' },
  { city: 'Mumbai', code: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport' },
  { city: 'Bengaluru', code: 'BLR', name: 'Kempegowda International Airport' },
  { city: 'Goa', code: 'GOI', name: 'Dabolim / Manohar International Airport' },
  { city: 'Jaipur', code: 'JAI', name: 'Jaipur International Airport' },
  { city: 'Kolkata', code: 'CCU', name: 'Netaji Subhash Chandra Bose Intl' },
  { city: 'Chennai', code: 'MAA', name: 'Chennai International Airport' },
  { city: 'Hyderabad', code: 'HYD', name: 'Rajiv Gandhi International Airport' },
  { city: 'Dubai', code: 'DXB', name: 'Dubai International Airport' },
  { city: 'Singapore', code: 'SIN', name: 'Singapore Changi Airport' },
  { city: 'London', code: 'LHR', name: 'London Heathrow Airport' },
  { city: 'Paris', code: 'CDG', name: 'Paris Charles de Gaulle' },
  { city: 'Bangkok', code: 'BKK', name: 'Suvarnabhumi Airport' },
  { city: 'Tokyo', code: 'HND', name: 'Tokyo Haneda International Airport' },
  { city: 'Bali', code: 'DPS', name: 'Ngurah Rai International Airport' },
];

export default function FlightBooking({ onSelectBookingItem }) {
  const { t } = useLanguage();
  const { addToTripPlan, isInTripPlan } = useTravel();
  const [tripType, setTripType] = useState('round'); // 'round' | 'oneway'
  const [cabinClass, setCabinClass] = useState('Economy');
  const [directOnly, setDirectOnly] = useState(true);

  // Form Fields
  const [fromAirport, setFromAirport] = useState(AIRPORTS_LIST[0]); // Delhi
  const [toAirport, setToAirport] = useState(AIRPORTS_LIST[1]); // Mumbai
  const [departDate, setDepartDate] = useState(getTodayDate());
  const [returnDate, setReturnDate] = useState(getFutureDate(6));

  // Travelers state
  const [showTravelersDropdown, setShowTravelersDropdown] = useState(false);
  const [travelers, setTravelers] = useState({ adults: 1, children: 0 });
  const travelersRef = useRef(null);

  // Swap Animation & Search Request Tracking
  const [isSwapping, setIsSwapping] = useState(false);
  const swapTimerRef = useRef(null);
  const latestSearchIdRef = useRef(0);

  // Search Results State (instant initial list — zero blocking Gemini call on mount)
  const [isSearched, setIsSearched] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState(() => getInstantFlights({
    fromCity: AIRPORTS_LIST[0].city,
    fromCode: AIRPORTS_LIST[0].code,
    toCity: AIRPORTS_LIST[1].city,
    toCode: AIRPORTS_LIST[1].code,
    departDate: getTodayDate(),
    cabinClass: 'Economy',
    directOnly: true
  }));
  const [isLiveInventory, setIsLiveInventory] = useState(false);

  const totalTravelers = travelers.adults + travelers.children;
  const isSameAirport = fromAirport.code === toAirport.code;
  const tripMultiplier = tripType === 'round' ? 2 : 1;

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      latestSearchIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!showTravelersDropdown) return undefined;
    const handleOutsideClick = (event) => {
      if (travelersRef.current && !travelersRef.current.contains(event.target)) {
        setShowTravelersDropdown(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowTravelersDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showTravelersDropdown]);

  const handleSwapAirports = () => {
    setIsSwapping(true);
    if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    swapTimerRef.current = setTimeout(() => {
      setFromAirport(toAirport);
      setToAirport(fromAirport);
      setIsSwapping(false);
    }, 200);
  };

  // Synchronous instant route / option update (0ms, no stale cards or spinner hang)
  useEffect(() => {
    latestSearchIdRef.current += 1;
    setSearchLoading(false);
    const instant = getInstantFlights({
      fromCity: fromAirport.city,
      fromCode: fromAirport.code,
      toCity: toAirport.city,
      toCode: toAirport.code,
      departDate,
      cabinClass,
      directOnly
    });
    setSearchResults(instant);
    setIsLiveInventory(instant.some((f) => f.isLive));
    setIsSearched(true);
  }, [fromAirport.city, fromAirport.code, toAirport.city, toAirport.code, departDate, cabinClass, directOnly]);

  const handleSearch = useCallback(async (e) => {
    e?.preventDefault();
    if (fromAirport.code === toAirport.code) {
      setSearchResults([]);
      setIsLiveInventory(false);
      setIsSearched(true);
      return;
    }
    const reqId = ++latestSearchIdRef.current;
    const instant = getInstantFlights({
      fromCity: fromAirport.city,
      fromCode: fromAirport.code,
      toCity: toAirport.city,
      toCode: toAirport.code,
      departDate,
      cabinClass,
      directOnly
    });
    setSearchResults(instant);
    setIsLiveInventory(instant.some((f) => f.isLive));
    setIsSearched(true);
    setSearchLoading(true);
    try {
      const liveData = await searchLiveFlights({
        fromCity: fromAirport.city,
        fromCode: fromAirport.code,
        toCity: toAirport.city,
        toCode: toAirport.code,
        departDate,
        cabinClass,
        directOnly
      });
      if (reqId !== latestSearchIdRef.current) return;
      if (liveData && liveData.length > 0) {
        setSearchResults(liveData);
        setIsLiveInventory(liveData.some((f) => f.isLive));
      }
    } catch (err) {
      console.warn('Flight search error:', err);
    } finally {
      if (reqId === latestSearchIdRef.current) {
        setSearchLoading(false);
      }
    }
  }, [fromAirport.city, fromAirport.code, toAirport.city, toAirport.code, departDate, cabinClass, directOnly]);

  return (
    <div className="booking-engine-card">
      {/* Top Filter Bar: Trip Type, Class, Direct Only */}
      <div className="flight-sub-header">
        <div className="trip-type-pill-group">
          <button
            type="button"
            className={`trip-type-pill ${tripType === 'round' ? 'active' : ''}`}
            onClick={() => setTripType('round')}
          >
            <span className="material-symbols-rounded">sync_alt</span>
            <span>{t('Round Trip')}</span>
          </button>
          <button
            type="button"
            className={`trip-type-pill ${tripType === 'oneway' ? 'active' : ''}`}
            onClick={() => setTripType('oneway')}
          >
            <span className="material-symbols-rounded">arrow_right_alt</span>
            <span>{t('One Way')}</span>
          </button>
        </div>

        <div className="flight-options-row">
          <div className="dropdown-field-wrapper">
            <span className="dropdown-label">{t('Cabin Class')}</span>
            <select
              className="glass-select"
              value={cabinClass}
              onChange={(e) => setCabinClass(e.target.value)}
            >
              <option value="Economy">{t('Economy')}</option>
              <option value="Premium Economy">{t('Premium Economy')}</option>
              <option value="Business">{t('Business Class')}</option>
              <option value="First">{t('First Class')}</option>
            </select>
          </div>

          <label className="glass-checkbox-label">
            <input
              type="checkbox"
              checked={directOnly}
              onChange={(e) => setDirectOnly(e.target.checked)}
            />
            <span className="custom-checkbox-indicator">
              <span className="material-symbols-rounded">check</span>
            </span>
            <span>{t('Direct Flights Only')}</span>
          </label>
        </div>
      </div>

      {/* Main Glass Booking Form Grid */}
      <form onSubmit={handleSearch} className="booking-unified-form">
        <div className="flight-fields-grid">
          {/* FROM Field */}
          <div className="flight-field-block">
            <span className="field-subhead">{t('FROM')}</span>
            <div className="field-city-row">
              <span className="field-city-name">{t(fromAirport.city)}</span>
              <span className="field-code-badge">{fromAirport.code}</span>
            </div>
            <span className="field-airport-desc" title={t(fromAirport.name)}>
              {t(fromAirport.name)}
            </span>
            <select 
              className="hidden-native-select"
              value={fromAirport.code}
              onChange={(e) => {
                const selected = AIRPORTS_LIST.find(a => a.code === e.target.value);
                if (selected) setFromAirport(selected);
              }}
            >
              {AIRPORTS_LIST.map(a => (
                <option key={`from-${a.code}`} value={a.code}>{t(a.city)} ({a.code}) - {t(a.name)}</option>
              ))}
            </select>
          </div>

          {/* SWAP BUTTON */}
          <div className="swap-btn-container">
            <button
              type="button"
              className={`swap-btn ${isSwapping ? 'rotating' : ''}`}
              onClick={handleSwapAirports}
              title={t('Swap Origin and Destination')}
              aria-label={t('Swap Origin and Destination')}
            >
              <span className="material-symbols-rounded">swap_horiz</span>
            </button>
          </div>

          {/* TO Field */}
          <div className="flight-field-block">
            <span className="field-subhead">{t('TO')}</span>
            <div className="field-city-row">
              <span className="field-city-name">{t(toAirport.city)}</span>
              <span className="field-code-badge">{toAirport.code}</span>
            </div>
            <span className="field-airport-desc" title={t(toAirport.name)}>
              {t(toAirport.name)}
            </span>
            <select 
              className="hidden-native-select"
              value={toAirport.code}
              onChange={(e) => {
                const selected = AIRPORTS_LIST.find(a => a.code === e.target.value);
                if (selected) setToAirport(selected);
              }}
            >
              {AIRPORTS_LIST.map(a => (
                <option key={`to-${a.code}`} value={a.code}>{t(a.city)} ({a.code}) - {t(a.name)}</option>
              ))}
            </select>
          </div>

          {/* DATES Field */}
          <div className="flight-field-block date-field-block">
            <div className="field-header-split">
              <span className="field-subhead">{t('TRAVEL DATES')}</span>
              <span className="mini-note">{tripType === 'round' ? t('Round Trip') : t('One Way')}</span>
            </div>
            <div className="dates-display-row">
              <div className="date-box">
                <span className="date-label-tiny">{t('DEPART')}</span>
                <input 
                  type="date" 
                  className="glass-date-input" 
                  value={departDate} 
                  min={getTodayDate()}
                  onChange={(e) => setDepartDate(e.target.value)}
                />
              </div>
              {tripType === 'round' && (
                <div className="date-box">
                  <span className="date-label-tiny">{t('RETURN')}</span>
                  <input 
                    type="date" 
                    className="glass-date-input" 
                    value={returnDate} 
                    min={departDate || getTodayDate()}
                    onChange={(e) => setReturnDate(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* TRAVELERS Field */}
          <div
            ref={travelersRef}
            className="flight-field-block travelers-field-block"
            onClick={(e) => {
              if (e.target.closest('.glass-travelers-popover') || e.target.closest('.traveler-selector-btn')) {
                return;
              }
              setShowTravelersDropdown(prev => !prev);
            }}
          >
            <span className="field-subhead">{t('TRAVELERS')}</span>
            <button
              type="button"
              className="traveler-selector-btn"
              aria-label={t('Select travelers')}
              aria-expanded={showTravelersDropdown}
              onClick={() => setShowTravelersDropdown(prev => !prev)}
            >
              <div className="traveler-val-wrap">
                <span className="traveler-count-big">{totalTravelers}</span>
                <span className="traveler-label-text">
                  {totalTravelers === 1 ? t('Traveler') : t('Travelers')}
                </span>
              </div>
              <span className="material-symbols-rounded">expand_more</span>
            </button>

            {showTravelersDropdown && (
              <div
                className="glass-travelers-popover"
                role="dialog"
                aria-label={t('TRAVELERS')}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="traveler-counter-row">
                  <div>
                    <div className="traveler-type-title">{t('Adults')}</div>
                    <div className="traveler-type-hint">{t('12+ years')}</div>
                  </div>
                  <div className="counter-controls">
                    <button
                      type="button"
                      className="counter-btn"
                      aria-label={t('Decrease adults')}
                      disabled={travelers.adults <= 1}
                      onClick={() => setTravelers(prev => ({ ...prev, adults: Math.max(1, prev.adults - 1) }))}
                    >
                      -
                    </button>
                    <span className="counter-number">{travelers.adults}</span>
                    <button
                      type="button"
                      className="counter-btn"
                      aria-label={t('Increase adults')}
                      onClick={() => setTravelers(prev => ({ ...prev, adults: prev.adults + 1 }))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="traveler-counter-row">
                  <div>
                    <div className="traveler-type-title">{t('Children')}</div>
                    <div className="traveler-type-hint">{t('2-11 years')}</div>
                  </div>
                  <div className="counter-controls">
                    <button
                      type="button"
                      className="counter-btn"
                      aria-label={t('Decrease children')}
                      disabled={travelers.children <= 0}
                      onClick={() => setTravelers(prev => ({ ...prev, children: Math.max(0, prev.children - 1) }))}
                    >
                      -
                    </button>
                    <span className="counter-number">{travelers.children}</span>
                    <button
                      type="button"
                      className="counter-btn"
                      aria-label={t('Increase children')}
                      onClick={() => setTravelers(prev => ({ ...prev, children: prev.children + 1 }))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="popover-done-btn"
                  onClick={() => setShowTravelersDropdown(false)}
                >
                  {t('Apply')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dedicated Next-Line Action Row */}
        <div className="booking-action-next-row">
          <div className="form-perks-info">
            <span className="material-symbols-rounded">verified</span>
            <span>{t('Zero cancellation fee on select flights • Real-time lowest fare lock')}</span>
          </div>

          <div className="flight-submit-container">
            <button
              type="submit"
              className="btn-glowing-cyan search-main-action-btn"
              disabled={searchLoading}
            >
              <span className="material-symbols-rounded">
                {searchLoading ? 'sync' : 'search'}
              </span>
              <span>{searchLoading ? t('Searching Flights...') : t('SEARCH FLIGHTS')}</span>
            </button>
          </div>
        </div>
      </form>

      {/* SEARCH RESULTS VIEW */}
      {isSearched && (
        <div className="flight-results-container">
          {isSameAirport ? (
            <div className="same-station-warning" style={{ padding: '1.5rem', textAlign: 'center', border: '1px dashed rgba(248, 113, 113, 0.4)', borderRadius: '16px', color: '#fca5a5' }}>
              <strong>{t('Origin and destination airports cannot be the same ({code}).', { code: fromAirport.code })}</strong>
              <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#94a3b8' }}>{t('Select a different destination airport to view available flights.')}</p>
            </div>
          ) : (
          <>
          {/* Current Time & Data Source Banner */}
          {isToday(departDate) && (
            <div className="live-current-time-banner">
              <div className="banner-left-info">
                <span className="material-symbols-rounded live-clock-icon">schedule</span>
                <span>
                  {t('Showing flights departing from')} <strong>{getCurrentTime12()}</strong> ({isLiveInventory ? t('AI-generated live schedule') : t('Sample demo schedule')})
                </span>
              </div>
              <span className="live-status-pill">
                <span className="live-pulse-dot"></span>
                <span>{isLiveInventory ? t('LIVE AI SCHEDULE') : t('Sample Schedule')}</span>
              </span>
            </div>
          )}

          <div className="results-header-bar">
            <div className="results-badge-info">
              <span className="material-symbols-rounded">flight_takeoff</span>
              <span>
                {t('Available Flights from')} <strong>{t(fromAirport.city)}</strong> {t('to')} <strong>{t(toAirport.city)}</strong> ({searchResults.length} {t('Options')})
              </span>
              <span className="live-pulse-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: isLiveInventory ? 'rgba(56, 189, 248, 0.15)' : 'rgba(148, 163, 184, 0.15)', border: `1px solid ${isLiveInventory ? '#38bdf8' : '#64748b'}`, padding: '2px 8px', borderRadius: '12px', fontSize: '11px', color: isLiveInventory ? '#38bdf8' : '#cbd5e1', fontWeight: 600, marginLeft: '8px' }}>
                {isLiveInventory ? t('● LIVE AI') : t('Sample Data')}
              </span>
            </div>
            <span className="results-date-tag">
              {tripType === 'round' ? `${t('Depart')}: ${departDate} • ${t('Return')}: ${returnDate}` : `${t('Date')}: ${departDate}`}
            </span>
          </div>

          <div className="flight-cards-list">
            {searchResults.map((flight) => {
              const timeBadge = getTimeStatusBadge(flight.departureTime, departDate);
              const perTravelerFare = flight.price * tripMultiplier;
              const totalBookingPrice = perTravelerFare * totalTravelers;

              return (
                <div key={flight.id} className="flight-item-card">
                  <div className="flight-airline-col">
                    <div className="airline-avatar">
                      <span className="material-symbols-rounded">flight</span>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 className="airline-name">{flight.airline}</h4>
                        {isToday(departDate) && (
                          <span className={`flight-departure-badge ${timeBadge.isUrgent ? 'urgent' : ''}`}>
                            <span className="material-symbols-rounded" style={{ fontSize: '12px' }}>
                              {timeBadge.isUrgent ? 'timer' : 'bolt'}
                            </span>
                            <span>{t(timeBadge.label)}</span>
                          </span>
                        )}
                      </div>
                      <span className="flight-code-label">{flight.airlineCode} • {flight.aircraft}</span>
                    </div>
                  </div>

                  <div className="flight-timing-col">
                    <div className="time-point">
                      <span className="time-val">{flight.departureTime}</span>
                      <span className="airport-code-sub">{flight.fromCode}</span>
                    </div>

                    <div className="flight-duration-diagram">
                      <span className="duration-label">{t(flight.duration)}</span>
                      <div className="flight-line">
                        <span className="line-dot start" />
                        <span className="line-track" />
                        <span className="material-symbols-rounded flight-glyph">flight</span>
                        <span className="line-dot end" />
                      </div>
                      <span className="flight-stop-label">{t(flight.stops)}</span>
                    </div>

                    <div className="time-point">
                      <span className="time-val">{flight.arrivalTime}</span>
                      <span className="airport-code-sub">{flight.toCode}</span>
                    </div>
                  </div>

                  <div className="flight-price-col">
                    <div className="price-tag-wrap">
                      <span className="currency-symbol">₹</span>
                      <span className="price-amount">{perTravelerFare.toLocaleString('en-IN')}</span>
                      <span className="price-sub">{tripType === 'round' ? t('round-trip / traveler') : t('per adult')}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                        onClick={() => addToTripPlan({
                          id: `flight-${flight.id || flight.airlineCode}-${flight.fromCode}-${flight.toCode}`,
                          category: 'TRANSPORT',
                          title: `${flight.airline} (${flight.fromCode} -> ${flight.toCode})`,
                          provider: flight.airline,
                          location: `${flight.fromCity} → ${flight.toCity}`,
                          destinationName: flight.toCity,
                          unitPrice: perTravelerFare,
                          duration: flight.duration,
                          image: flight.logo || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop&q=80'
                        }, { name: flight.toCity })}
                      >
                        <span>{isInTripPlan('TRANSPORT', `flight-${flight.id || flight.airlineCode}-${flight.fromCode}-${flight.toCode}`) ? t('✓ In Trip') : t('+ Add to Trip')}</span>
                      </button>

                      <button
                        type="button"
                        className="btn-select-action"
                        onClick={() => onSelectBookingItem({
                          type: 'FLIGHT',
                          title: `${flight.airline} (${flight.airlineCode})${tripType === 'round' ? ' • Round Trip' : ''}`,
                          carrier: flight.airline,
                          from: `${flight.fromCity} (${flight.fromCode})`,
                          to: `${flight.toCity} (${flight.toCode})`,
                          fromCity: flight.fromCity,
                          toCity: flight.toCity,
                          destinationName: flight.toCity,
                          date: departDate,
                          returnDate: tripType === 'round' ? returnDate : undefined,
                          time: `${flight.departureTime} - ${flight.arrivalTime}`,
                          duration: flight.duration,
                          price: totalBookingPrice,
                          travelersCount: totalTravelers,
                          seats: `${totalTravelers} Traveler(s) • ${cabinClass}`,
                          extra: `${flight.aircraft} • ${flight.stops}${tripType === 'round' ? ` • Return ${returnDate}` : ''}`,
                          bookingRef: flight.airlineCode ? `TRV-${flight.airlineCode.replace(/[^a-zA-Z0-9]/g, '')}-${Math.floor(1000 + Math.random() * 9000)}` : `TRV-FL-${Math.floor(100000 + Math.random() * 900000)}`,
                          image: flight.logo || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop&q=80',
                        })}
                      >
                        <span>{t('Select Flight')}</span>
                        <span className="material-symbols-rounded">chevron_right</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          </>
          )}
        </div>
      )}
    </div>
  );
}
