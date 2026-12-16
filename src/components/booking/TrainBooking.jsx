import { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTravel } from '../../context/TravelContext';
import { getInstantTrains, searchLiveTrains, checkLivePNR, checkLiveTrainTracking } from '../../services/bookingService';
import { getTodayDate, getCurrentTime12, isToday, getTimeStatusBadge } from '../../utils/dateUtils';

const TRAIN_STATIONS = [
  { city: 'New Delhi', code: 'NDLS', name: 'New Delhi Railway Station' },
  { city: 'Kanpur', code: 'CNB', name: 'Kanpur Central Railway Station' },
  { city: 'Mumbai Central', code: 'MMCT', name: 'Mumbai Central Terminal' },
  { city: 'Howrah', code: 'HWH', name: 'Howrah Junction Kolkata' },
  { city: 'Bengaluru', code: 'SBC', name: 'KSR Bengaluru City Junction' },
  { city: 'Varanasi', code: 'BSB', name: 'Varanasi Junction' },
  { city: 'Lucknow', code: 'LKO', name: 'Lucknow Charbagh Junction' },
  { city: 'Jaipur', code: 'JP', name: 'Jaipur Junction Railway Station' },
  { city: 'Chennai', code: 'MAS', name: 'Puratchi Thalaivar Dr. MGR Central' },
  { city: 'Ahmedabad', code: 'ADI', name: 'Ahmedabad Junction Railway Station' },
  { city: 'Goa', code: 'MAO', name: 'Madgaon Junction Terminal' },
  { city: 'Chandigarh', code: 'CDG', name: 'Chandigarh Junction Railway Station' },
];

export default function TrainBooking({ onSelectBookingItem }) {
  const { t } = useLanguage();
  const { addToTripPlan } = useTravel();
  const [trainMode, setTrainMode] = useState('book'); // 'book', 'pnr', 'live'
  
  // Booking fields
  const [fromStation, setFromStation] = useState(TRAIN_STATIONS[0]); // NDLS
  const [toStation, setToStation] = useState(TRAIN_STATIONS[1]); // CNB
  const [travelDate, setTravelDate] = useState(getTodayDate());
  const [trainClass, setTrainClass] = useState('All Classes');
  const [isSwapping, setIsSwapping] = useState(false);
  
  // PNR state
  const [pnrInput, setPnrInput] = useState('2849104829');
  const [pnrResult, setPnrResult] = useState(null);
  const [isCheckingPnr, setIsCheckingPnr] = useState(false);

  // Live status state
  const [trainNoInput, setTrainNoInput] = useState('22436');
  const [liveResult, setLiveResult] = useState(null);
  const [isTrackingLive, setIsTrackingLive] = useState(false);

  // Search results (instant route computation — zero blocking Gemini call on mount)
  const [searchResults, setSearchResults] = useState(() => getInstantTrains({
    fromStation: TRAIN_STATIONS[0],
    toStation: TRAIN_STATIONS[1],
    travelDate: getTodayDate(),
    trainClass: 'All Classes'
  }));
  const [isSearching, setIsSearching] = useState(false);
  const [isLiveInventory, setIsLiveInventory] = useState(false);
  const swapTimerRef = useRef(null);
  const latestSearchIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      latestSearchIdRef.current += 1;
    };
  }, []);

  const handleSwapStations = () => {
    setIsSwapping(true);
    if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    swapTimerRef.current = setTimeout(() => {
      setFromStation(toStation);
      setToStation(fromStation);
      setIsSwapping(false);
    }, 200);
  };

  const isSameStation = fromStation.code === toStation.code;

  // Synchronous instant update when stations, date, or class changes
  useEffect(() => {
    latestSearchIdRef.current += 1;
    setIsSearching(false);
    const instant = getInstantTrains({ fromStation, toStation, travelDate, trainClass });
    setSearchResults(instant);
    setIsLiveInventory(instant.some((t) => t.isLive));
  }, [fromStation, toStation, travelDate, trainClass]);

  const handleSearchTrains = useCallback(async (e) => {
    e?.preventDefault();
    if (fromStation.code === toStation.code) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    const reqId = ++latestSearchIdRef.current;
    const instant = getInstantTrains({ fromStation, toStation, travelDate, trainClass });
    setSearchResults(instant);
    setIsLiveInventory(instant.some((t) => t.isLive));
    setIsSearching(true);
    try {
      const liveData = await searchLiveTrains({
        fromStation,
        toStation,
        travelDate,
        trainClass
      });
      if (reqId !== latestSearchIdRef.current) return;
      if (liveData && liveData.length > 0) {
        setSearchResults(liveData);
        setIsLiveInventory(liveData.some((t) => t.isLive));
      }
    } catch (err) {
      console.warn('Train search error:', err);
    } finally {
      if (reqId === latestSearchIdRef.current) {
        setIsSearching(false);
      }
    }
  }, [fromStation, toStation, travelDate, trainClass]);

  const handleCheckPNR = async (e) => {
    e?.preventDefault();
    setIsCheckingPnr(true);
    try {
      const result = await checkLivePNR(pnrInput);
      setPnrResult(result);
    } catch (err) {
      console.warn('PNR error:', err);
    } finally {
      setIsCheckingPnr(false);
    }
  };

  const handleCheckLiveStatus = async (e) => {
    e?.preventDefault();
    setIsTrackingLive(true);
    try {
      const result = await checkLiveTrainTracking(trainNoInput);
      setLiveResult(result);
    } catch (err) {
      console.warn('Live track error:', err);
    } finally {
      setIsTrackingLive(false);
    }
  };

  return (
    <div className="booking-engine-card">
      {/* Train Mode Switcher: Book / PNR / Live */}
      <div className="train-sub-header">
        <div className="train-mode-pill-group">
          <button
            type="button"
            className={`trip-type-pill ${trainMode === 'book' ? 'active' : ''}`}
            onClick={() => setTrainMode('book')}
          >
            <span className="material-symbols-rounded">train</span>
            <span>{t('Book Train Tickets')}</span>
          </button>
          <button
            type="button"
            className={`trip-type-pill ${trainMode === 'pnr' ? 'active' : ''}`}
            onClick={() => setTrainMode('pnr')}
          >
            <span className="material-symbols-rounded">confirmation_number</span>
            <span>{t('Check PNR Status')}</span>
          </button>
          <button
            type="button"
            className={`trip-type-pill ${trainMode === 'live' ? 'active' : ''}`}
            onClick={() => setTrainMode('live')}
          >
            <span className="material-symbols-rounded">my_location</span>
            <span>{t('Live Train Status')}</span>
          </button>
        </div>
      </div>

      {/* MODE 1: BOOK TRAIN TICKETS */}
      {trainMode === 'book' && (
        <>
          <form onSubmit={handleSearchTrains} className="booking-unified-form">
            <div className="train-fields-grid">
              {/* FROM Field */}
              <div className="flight-field-block">
                <span className="field-subhead">{t('FROM')}</span>
                <div className="field-city-row">
                  <span className="field-city-name">{t(fromStation.city)}</span>
                  <span className="field-code-badge">{fromStation.code}</span>
                </div>
                <span className="field-airport-desc" title={t(fromStation.name)}>
                  {t(fromStation.name)}
                </span>
                <select 
                  className="hidden-native-select"
                  value={fromStation.code}
                  onChange={(e) => {
                    const s = TRAIN_STATIONS.find(x => x.code === e.target.value);
                    if (s) setFromStation(s);
                  }}
                >
                  {TRAIN_STATIONS.map(s => (
                    <option key={`tr-from-${s.code}`} value={s.code}>{t(s.city)} ({s.code}) - {t(s.name)}</option>
                  ))}
                </select>
              </div>

              {/* SWAP BUTTON */}
              <div className="swap-btn-container">
                <button
                  type="button"
                  className={`swap-btn ${isSwapping ? 'rotating' : ''}`}
                  onClick={handleSwapStations}
                  title={t('Swap Train Stations')}
                  aria-label={t('Swap Stations')}
                >
                  <span className="material-symbols-rounded">swap_horiz</span>
                </button>
              </div>

              {/* TO Field */}
              <div className="flight-field-block">
                <span className="field-subhead">{t('TO')}</span>
                <div className="field-city-row">
                  <span className="field-city-name">{t(toStation.city)}</span>
                  <span className="field-code-badge">{toStation.code}</span>
                </div>
                <span className="field-airport-desc" title={t(toStation.name)}>
                  {t(toStation.name)}
                </span>
                <select 
                  className="hidden-native-select"
                  value={toStation.code}
                  onChange={(e) => {
                    const s = TRAIN_STATIONS.find(x => x.code === e.target.value);
                    if (s) setToStation(s);
                  }}
                >
                  {TRAIN_STATIONS.map(s => (
                    <option key={`tr-to-${s.code}`} value={s.code}>{t(s.city)} ({s.code}) - {t(s.name)}</option>
                  ))}
                </select>
              </div>

              {/* TRAVEL DATE */}
              <div className="flight-field-block date-field-block">
                <span className="field-subhead">{t('TRAVEL DATE')}</span>
                <div className="date-box single-date-box">
                  <span className="date-label-tiny">{t('DEPARTURE')}</span>
                  <input
                    type="date"
                    className="glass-date-input"
                    value={travelDate}
                    min={getTodayDate()}
                    onChange={(e) => setTravelDate(e.target.value)}
                  />
                </div>
              </div>

              {/* CLASS DROPDOWN */}
              <div className="flight-field-block class-field-block">
                <span className="field-subhead">{t('CLASS')}</span>
                <div className="dropdown-field-wrapper" style={{ marginTop: '6px' }}>
                  <select
                    className="glass-select full-width"
                    value={trainClass}
                    onChange={(e) => setTrainClass(e.target.value)}
                  >
                    <option value="All Classes">{t('All Classes')}</option>
                    <option value="EC">{t('Executive Chair Car (EC)')}</option>
                    <option value="CC">{t('AC Chair Car (CC)')}</option>
                    <option value="1A">{t('AC 1st Class (1A)')}</option>
                    <option value="2A">{t('AC 2 Tier (2A)')}</option>
                    <option value="3A">{t('AC 3 Tier (3A)')}</option>
                    <option value="SL">{t('Sleeper (SL)')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Same Station Warning Banner */}
            {isSameStation && (
              <div className="train-same-station-banner">
                <span className="material-symbols-rounded">error_outline</span>
                <span>
                  {t('Departure and Arrival stations are both set to')} <strong>{t(fromStation.city)} ({fromStation.code})</strong>.{' '}
                  {t('Please select a different destination station to view trains.')}
                </span>
              </div>
            )}

            {/* Dedicated Next-Line Action Row */}
            <div className="booking-action-next-row">
              <div className="form-perks-info">
                <span className="material-symbols-rounded">verified</span>
                <span>{t('Direct IRCTC Gateway Sync • Live Seat Confirmation Guarantee')}</span>
              </div>

              <div className="flight-submit-container">
                <button
                  type="submit"
                  className={`btn-glowing-cyan search-main-action-btn ${isSameStation ? 'disabled' : ''}`}
                  disabled={isSearching || isSameStation}
                >
                  <span className="material-symbols-rounded">
                    {isSameStation ? 'warning' : isSearching ? 'sync' : 'search'}
                  </span>
                  <span>{isSameStation ? t('Select Different Station') : isSearching ? t('Checking Trains...') : t('SEARCH TRAINS')}</span>
                </button>
              </div>
            </div>
          </form>

          {/* TRAIN SEARCH RESULTS */}
          <div className="flight-results-container">
            {isSameStation ? (
              <div className="same-station-alert-card">
                <div className="same-station-icon-glow">
                  <span className="material-symbols-rounded">wrong_location</span>
                </div>
                <div className="same-station-text">
                  <span className="same-station-pill">{t('INVALID ROUTE DETECTED')}</span>
                  <h3 className="same-station-heading">{t('Departure & Destination Cannot Be The Same')}</h3>
                  <p className="same-station-desc">
                    {t('You have selected the same station for both departure and arrival. Please choose a different arrival station below to explore live train schedules, berth classes, and fares.')}
                  </p>
                  <div className="same-station-actions">
                    <span className="suggested-lbl">{t('Popular Destinations from')} {t(fromStation.city)}:</span>
                    <div className="suggested-pills-row">
                      {TRAIN_STATIONS.filter(s => s.code !== fromStation.code).slice(0, 5).map(s => (
                        <button
                          key={`quick-dest-${s.code}`}
                          type="button"
                          className="btn-suggested-dest"
                          onClick={() => setToStation(s)}
                        >
                          <span className="material-symbols-rounded">near_me</span>
                          <span>{t(s.city)} ({s.code})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
            {/* Current Time & Schedule Source Banner */}
            {isToday(travelDate) && (
              <div className="live-current-time-banner">
                <div className="banner-left-info">
                  <span className="material-symbols-rounded live-clock-icon">schedule</span>
                  <span>
                    {t('Showing trains departing from')} <strong>{getCurrentTime12()}</strong> ({isLiveInventory ? t('AI-generated schedule') : t('Sample demo schedule')})
                  </span>
                </div>
                <span className="live-status-pill">
                  <span className="live-pulse-dot"></span>
                  <span>{isLiveInventory ? t('● LIVE AI SCHEDULE') : t('Sample Schedule')}</span>
                </span>
              </div>
            )}

            <div className="results-header-bar">
              <div className="results-badge-info">
                <span className="material-symbols-rounded">directions_railway</span>
                <span>
                  {t('Trains between')} <strong>{t(fromStation.city)}</strong> {t('and')} <strong>{t(toStation.city)}</strong> ({searchResults.length} {t('Trains')})
                </span>
                <span className="live-pulse-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: isLiveInventory ? 'rgba(56, 189, 248, 0.15)' : 'rgba(148, 163, 184, 0.15)', border: `1px solid ${isLiveInventory ? '#38bdf8' : '#64748b'}`, padding: '2px 8px', borderRadius: '12px', fontSize: '11px', color: isLiveInventory ? '#38bdf8' : '#cbd5e1', fontWeight: 600, marginLeft: '8px' }}>
                  {isLiveInventory ? t('● LIVE AI') : t('Sample Schedule')}
                </span>
              </div>
              <span className="results-date-tag">{t('Date')}: {travelDate}</span>
            </div>

            <div className="train-cards-list">
              {searchResults.map((train) => {
                const timeBadge = getTimeStatusBadge(train.departureTime, travelDate);

                return (
                  <div key={train.id} className="train-item-card">
                    <div className="train-top-row">
                      <div className="train-title-block">
                        <div className="train-icon-badge">
                          <span className="material-symbols-rounded">train</span>
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h4 className="train-name">{t(train.trainName)}</h4>
                            {isToday(travelDate) && (
                              <span className={`flight-departure-badge ${timeBadge.isUrgent ? 'urgent' : ''}`}>
                                <span className="material-symbols-rounded" style={{ fontSize: '12px' }}>
                                  {timeBadge.isUrgent ? 'timer' : 'bolt'}
                                </span>
                                <span>{t(timeBadge.label)}</span>
                              </span>
                            )}
                          </div>
                          <span className="train-meta">#{train.trainNumber} • {t(train.speed)} • {t('Runs')} {t(train.days)}</span>
                        </div>
                      </div>
                      <div className="train-rating-badge">
                        <span className="material-symbols-rounded">star</span>
                        <span>{train.rating}</span>
                      </div>
                    </div>

                  <div className="train-schedule-row">
                    <div className="time-point">
                      <span className="time-val">{train.departureTime}</span>
                      <span className="airport-code-sub">{t(train.departureStation)} ({train.departureCode})</span>
                    </div>

                    <div className="train-track-graphic">
                      <span className="track-duration">{t(train.duration)}</span>
                      <div className="neon-track-line">
                        <span className="track-dot start" />
                        <span className="track-rail" />
                        <span className="track-pulse" />
                        <span className="track-dot end" />
                      </div>
                    </div>

                    <div className="time-point">
                      <span className="time-val">{train.arrivalTime}</span>
                      <span className="airport-code-sub">{t(train.arrivalStation)} ({train.arrivalCode})</span>
                    </div>
                  </div>

                  {/* Seat Class Options */}
                  <div className="train-classes-grid">
                    {train.classes.map((cls) => (
                      <div key={cls.type} className="train-class-card">
                        <div className="class-header">
                          <span className="class-code">{cls.type}</span>
                          <span className="class-name">{t(cls.name)}</span>
                        </div>
                        <div className="class-status-badge">
                          <span className="status-dot green" />
                          <span>{t(cls.status)}</span>
                        </div>
                        <div className="class-footer" style={{ gap: '6px', flexWrap: 'wrap' }}>
                          <span className="class-price">₹{cls.price}</span>
                          <button
                            type="button"
                            className="btn-glass"
                            style={{ padding: '6px 10px', fontSize: '11.5px' }}
                            onClick={() => addToTripPlan({
                              id: `train-${train.trainNumber}-${cls.type}`,
                              category: 'TRANSPORT',
                              title: `${train.trainName} (${cls.type})`,
                              provider: train.trainName,
                              location: `${fromStation.city} → ${toStation.city}`,
                              destinationName: toStation.city,
                              unitPrice: cls.price,
                              duration: train.duration,
                              image: 'https://images.unsplash.com/photo-1532105956626-9569c03602f6?w=800&auto=format&fit=crop&q=80'
                            }, { name: toStation.city })}
                          >
                            {t('+ Trip')}
                          </button>
                          <button
                            type="button"
                            className="btn-train-book"
                            onClick={() => onSelectBookingItem({
                              type: 'TRAIN',
                              title: `${train.trainName} (#${train.trainNumber})`,
                              carrier: train.trainName,
                              from: `${train.departureStation} (${train.departureCode})`,
                              to: `${train.arrivalStation} (${train.arrivalCode})`,
                              fromCity: fromStation.city,
                              toCity: toStation.city,
                              destinationName: toStation.city,
                              rating: train.rating,
                              date: travelDate,
                              time: `${train.departureTime} - ${train.arrivalTime}`,
                              duration: train.duration,
                              price: cls.price,
                              seats: `Coach ${cls.type === '1A' ? 'H1' : cls.type === '2A' ? 'A1' : cls.type === '3A' ? 'B2' : 'C2'} • Seat ${Math.floor(12 + Math.random() * 50)} (${cls.name})`,
                              extra: `Speed: ${train.speed || '130 km/h'} • ${cls.status}`,
                              bookingRef: `TRV-TR-${Math.floor(100000 + Math.random() * 900000)}`,
                              image: 'https://images.unsplash.com/photo-1532105956626-9569c03602f6?w=800&auto=format&fit=crop&q=80',
                            })}
                          >
                            {t('Book')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            </div>
              </>
            )}
          </div>
        </>
      )}

      {/* MODE 2: CHECK PNR STATUS */}
      {trainMode === 'pnr' && (
        <div className="pnr-lookup-panel">
          <form onSubmit={handleCheckPNR} className="pnr-input-row">
            <div className="pnr-input-wrapper">
              <span className="material-symbols-rounded">pin</span>
              <input
                type="text"
                maxLength="10"
                placeholder={t('Enter 10-digit PNR Number')}
                value={pnrInput}
                onChange={(e) => setPnrInput(e.target.value)}
                className="glass-pnr-input"
              />
            </div>
            <button type="submit" className="btn-glowing-cyan" disabled={isCheckingPnr}>
              <span>{isCheckingPnr ? t('CHECKING PNR...') : t('GET PNR STATUS')}</span>
            </button>
          </form>

          {pnrResult && (
            <div className="pnr-result-card">
              <div className="pnr-result-header">
                <span className="pnr-num">{t('PNR')}: {pnrResult.pnr}</span>
                <span className="pnr-status-confirmed">● {t(pnrResult.bookingStatus)} ({pnrResult.isLive ? t('AI Lookup') : t('Sample Demo Data')})</span>
              </div>
              <div className="pnr-info-grid">
                <div>
                  <span className="pnr-label">{t('Train')}</span>
                  <strong className="pnr-val">{t(pnrResult.train)}</strong>
                </div>
                <div>
                  <span className="pnr-label">{t('Route')}</span>
                  <strong className="pnr-val">{t(pnrResult.from)} → {t(pnrResult.to)}</strong>
                </div>
                <div>
                  <span className="pnr-label">{t('Date of Journey')}</span>
                  <strong className="pnr-val">{pnrResult.date}</strong>
                </div>
                <div>
                  <span className="pnr-label">{t('Seat Allocation')}</span>
                  <strong className="pnr-val" style={{ color: '#38bdf8' }}>{t('Coach')} {pnrResult.coach}, {t('Berth')} {pnrResult.berth}</strong>
                </div>
              </div>
              <div className="pnr-chart-note">
                <span className="material-symbols-rounded">info</span>
                <span>{t(pnrResult.chartStatus)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: LIVE TRAIN STATUS */}
      {trainMode === 'live' && (
        <div className="pnr-lookup-panel">
          <form onSubmit={handleCheckLiveStatus} className="pnr-input-row">
            <div className="pnr-input-wrapper">
              <span className="material-symbols-rounded">radar</span>
              <input
                type="text"
                placeholder={t('Enter Train Number (e.g. 22436)')}
                value={trainNoInput}
                onChange={(e) => setTrainNoInput(e.target.value)}
                className="glass-pnr-input"
              />
            </div>
            <button type="submit" className="btn-glowing-cyan" disabled={isTrackingLive}>
              <span>{isTrackingLive ? t('TRACKING LIVE...') : t('TRACK LIVE')}</span>
            </button>
          </form>

          {liveResult && (
            <div className="pnr-result-card live-track-card">
              <div className="pnr-result-header">
                <span className="pnr-num">{t(liveResult.train)}</span>
                <span className="pnr-status-confirmed" style={{ color: '#34d399' }}>● {t(liveResult.status)} ({liveResult.isLive ? t('AI Status') : t('Sample Demo Data')})</span>
              </div>
              <div className="live-route-indicator">
                <div className="live-track-node passed">
                  <span className="node-dot" />
                  <span>{t('NDLS (Departed 06:00 AM)')}</span>
                </div>
                <div className="live-track-node active">
                  <span className="node-dot ping" />
                  <span>{t(liveResult.currentStation)}</span>
                </div>
                <div className="live-track-node upcoming">
                  <span className="node-dot" />
                  <span>{t(liveResult.nextStation)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
