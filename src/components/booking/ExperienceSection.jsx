import { useLanguage } from '../../context/LanguageContext';
import { useState, useMemo, useEffect, useRef } from 'react';
import { ACTIVITIES_DATA } from '../../data/bookingData';
import { getInstantExperiences, searchLiveExperiences } from '../../services/bookingService';
import { getTodayDate } from '../../utils/dateUtils';
import { getOptimizedCardImage } from '../../utils/imageUtils';
import { useTravel } from '../../context/TravelContext';

const POPULAR_EXPERIENCE_DESTINATIONS = [
  'Singapore',
  'Dubai',
  'Paris',
  'Bangkok',
  'London',
  'Tokyo',
  'Phuket',
  'Kuala Lumpur',
  'Goa',
];

const ACTIVITY_CATEGORIES = [
  'All',
  'Sightseeing',
  'Theme Parks',
  'Adventure',
  'Cultural Tours',
  'Water Sports',
];

export default function ExperienceSection({ onSelectBookingItem }) {
  const { t } = useLanguage();
  const { isWishlisted, toggleWishlist, addToTripPlan, isInTripPlan } = useTravel();
  const [searchDestination, setSearchDestination] = useState('');
  const [activityDate, setActivityDate] = useState(getTodayDate());
  const [selectedDestinationFilter, setSelectedDestinationFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isSearching, setIsSearching] = useState(false);
  const [allActivities, setAllActivities] = useState(ACTIVITIES_DATA);
  const [isLiveInventory, setIsLiveInventory] = useState(false);
  const latestSearchIdRef = useRef(0);

  useEffect(() => {
    return () => {
      latestSearchIdRef.current += 1;
    };
  }, []);

  const handleSearchSubmit = async (e) => {
    e?.preventDefault();
    const dest = selectedDestinationFilter || searchDestination.trim();
    if (!dest) return;
    const reqId = ++latestSearchIdRef.current;

    const instant = getInstantExperiences({ destination: dest, category: selectedCategory });
    if (instant.length > 0) {
      setAllActivities(instant);
      setIsLiveInventory(instant.some((a) => a.isLive));
    }

    setIsSearching(true);
    try {
      const liveData = await searchLiveExperiences({
        destination: dest,
        category: selectedCategory
      });
      if (reqId !== latestSearchIdRef.current) return;
      if (liveData && liveData.length > 0) {
        setAllActivities(liveData);
        setIsLiveInventory(liveData.some((a) => a.isLive));
      }
    } catch (err) {
      console.warn('Experience search error:', err);
    } finally {
      if (reqId === latestSearchIdRef.current) {
        setIsSearching(false);
      }
    }
  };

  // Synchronous 0ms filtering & destination fallback on input/pill/category change
  useEffect(() => {
    latestSearchIdRef.current += 1;
    setIsSearching(false);
    const dest = selectedDestinationFilter || searchDestination.trim();
    if (!dest) {
      setAllActivities(ACTIVITIES_DATA);
      setIsLiveInventory(false);
      return;
    }
    const instant = getInstantExperiences({ destination: dest, category: selectedCategory });
    setAllActivities(instant);
    setIsLiveInventory(instant.some((a) => a.isLive));
  }, [selectedDestinationFilter, searchDestination, selectedCategory, activityDate]);

  // Filter activities dynamically
  const filteredActivities = useMemo(() => {
    return allActivities.filter((act) => {
      // 1. Destination Filter Match (Primary)
      if (selectedDestinationFilter) {
        if (act.destination.toLowerCase() !== selectedDestinationFilter.toLowerCase()) {
          return false;
        }
      }

      // 2. Text Search Match (Secondary - only if searchDestination differs from selected pill)
      if (searchDestination.trim()) {
        const query = searchDestination.toLowerCase().trim();
        if (!selectedDestinationFilter || query !== selectedDestinationFilter.toLowerCase()) {
          const matchesDest = act.destination.toLowerCase().includes(query);
          const matchesName = act.name.toLowerCase().includes(query);
          const matchesCat = act.category.toLowerCase().includes(query);
          if (!matchesDest && !matchesName && !matchesCat) return false;
        }
      }

      // 3. Category Match
      if (selectedCategory !== 'All' && act.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [allActivities, searchDestination, selectedDestinationFilter, selectedCategory]);

  const handleDestinationPill = (dest) => {
    if (selectedDestinationFilter.toLowerCase() === dest.toLowerCase()) {
      setSelectedDestinationFilter('');
      setSearchDestination('');
    } else {
      setSelectedDestinationFilter(dest);
      setSearchDestination(dest);
    }
  };

  const handleSearchChange = (value) => {
    setSearchDestination(value);
    const match = POPULAR_EXPERIENCE_DESTINATIONS.find(
      (d) => d.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) {
      setSelectedDestinationFilter(match);
    } else if (selectedDestinationFilter && !value.toLowerCase().includes(selectedDestinationFilter.toLowerCase())) {
      setSelectedDestinationFilter('');
    }
  };

  return (
    <div className="experience-section-container">
      {/* Search Destination & Activity Glass Card */}
      <div className="booking-engine-card experience-engine-card">
        <div className="stay-sub-header">
          <div className="stay-title-tag">
            <span className="material-symbols-rounded">attractions</span>
            <span>{t('Tours, Attractions & Unforgettable Experiences')}</span>
          </div>
          <span className="stay-verified-badge">
            <span className="material-symbols-rounded">bolt</span>
            <span>{t('Instant Confirmation Tickets')}</span>
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="booking-unified-form">
          <div className="experience-fields-grid">
            {/* SEARCH DESTINATION */}
            <div className="flight-field-block experience-dest-block">
              <span className="field-subhead">{t('SEARCH DESTINATION')}</span>
              <div className="field-city-row">
                <span className="material-symbols-rounded" style={{ color: '#a855f7', fontSize: '22px' }}>explore</span>
                <input
                  type="text"
                  className="glass-text-input"
                  value={searchDestination}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={
                    selectedDestinationFilter
                      ? t('Filter activities in {dest}...', { dest: t(selectedDestinationFilter) })
                      : t('Where do you want to explore? (e.g. Singapore, Dubai)')
                  }
                />
                {searchDestination && (
                  <button
                    type="button"
                    className="input-clear-btn"
                    onClick={() => setSearchDestination('')}
                    title={t('Clear search')}
                  >
                    <span className="material-symbols-rounded">close</span>
                  </button>
                )}
              </div>
              <span className="field-airport-desc">{t('Tours, Theme Parks, Museums, Water Sports')}</span>
            </div>

            {/* DATE OF ACTIVITY (OPTIONAL) */}
            <div className="flight-field-block date-field-block experience-date-block">
              <div className="field-header-split">
                <span className="field-subhead">{t('DATE OF ACTIVITY')}</span>
                <span className="mini-note">{t('Optional')}</span>
              </div>
              <div className="date-box single-date-box">
                <span className="date-label-tiny">{t('EXPERIENCE DATE')}</span>
                <input
                  type="date"
                  className="glass-date-input"
                  value={activityDate}
                  min={getTodayDate()}
                  onChange={(e) => setActivityDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Dedicated Next-Line Action Row */}
          <div className="booking-action-next-row">
            <div className="form-perks-info">
              <span className="material-symbols-rounded">bolt</span>
              <span>{t('Instant QR Mobile Pass • Priority Skip-the-Line Admission Included')}</span>
            </div>

            <div className="flight-submit-container">
              <button
                type="submit"
                className="btn-glowing-cyan search-main-action-btn"
                disabled={isSearching}
              >
                <span className="material-symbols-rounded">
                  {isSearching ? 'sync' : 'search'}
                </span>
                <span>{isSearching ? t('Finding Tours...') : t('SEARCH ACTIVITIES')}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* POPULAR DESTINATIONS PILLS */}
      <div className="popular-destinations-bar">
        <div className="destinations-bar-label">
          <span className="material-symbols-rounded">travel_explore</span>
          <span>{t('Popular Destinations:')}</span>
        </div>
        <div className="destinations-pill-scroll">
          {POPULAR_EXPERIENCE_DESTINATIONS.map((dest) => (
            <button
              key={dest}
              type="button"
              className={`dest-filter-pill ${selectedDestinationFilter === dest ? 'active' : ''}`}
              onClick={() => handleDestinationPill(dest)}
            >
              <span className="material-symbols-rounded pill-dot-icon">location_on</span>
              <span>{t(dest)}</span>
            </button>
          ))}
          {selectedDestinationFilter && (
            <button
              type="button"
              className="dest-filter-pill clear-pill"
              onClick={() => {
                setSelectedDestinationFilter('');
                setSearchDestination('');
              }}
            >
              <span className="material-symbols-rounded">close</span>
              <span>{t('Clear Filter')}</span>
            </button>
          )}
        </div>
      </div>

      {/* CATEGORY FILTER TABS */}
      <div className="activity-categories-row">
        {ACTIVITY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`activity-cat-chip ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {t(cat)}
          </button>
        ))}
      </div>

      {/* TRENDING ACTIVITIES GRID */}
      <div className="experience-cards-section">
        <div className="section-title-row">
          <div>
            <h3 className="section-heading">
              {t('Trending Activities & Attractions')} {selectedDestinationFilter ? `${t('in')} ${t(selectedDestinationFilter)}` : ''}
            </h3>
            <p className="section-subtext">
              {t('Showing {count} top-rated experiences with skip-the-line QR vouchers', { count: filteredActivities.length })}
            </p>
          </div>
          <div className="hotel-guarantee-pill">
            <span className="material-symbols-rounded">{isLiveInventory ? 'sensors' : 'qr_code_scanner'}</span>
            <span>{isLiveInventory ? t('● LIVE AI • Direct Mobile Gate Entry') : t('Sample Passes • Direct Mobile Gate Entry')}</span>
          </div>
        </div>

        {isSearching && filteredActivities.length === 0 ? (
          <div className="no-activities-found-box" style={{ padding: '60px 20px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
            <div className="empty-state-icon-wrap" style={{ animation: 'spin 1.5s linear infinite' }}>
              <span className="material-symbols-rounded" style={{ color: '#38bdf8' }}>sync</span>
            </div>
            <h4 className="empty-state-title" style={{ marginTop: '16px' }}>{t('Fetching Real-Time Dynamic Experiences...')}</h4>
            <p className="empty-state-desc">{t('Connecting to verified tour providers and QR ticket inventory')}</p>
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="no-activities-found-box">
            <div className="empty-state-icon-wrap">
              <span className="material-symbols-rounded">travel_explore</span>
            </div>
            <h4 className="empty-state-title">{t('No experiences found matching your criteria')}</h4>
            <p className="empty-state-desc">
              {t('We couldn\'t find any activities for your selection under "{category}".', { category: t(selectedCategory) })}
            </p>
            <div className="empty-state-actions">
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  className="btn-empty-action btn-empty-primary"
                  onClick={() => setSelectedCategory('All')}
                >
                  <span className="material-symbols-rounded">category</span>
                  <span>{t('View All Activities')}</span>
                </button>
              )}
              <button
                type="button"
                className="btn-empty-action btn-empty-secondary"
                onClick={() => {
                  setSelectedDestinationFilter('');
                  setSelectedCategory('All');
                  setSearchDestination('');
                }}
              >
                <span className="material-symbols-rounded">refresh</span>
                <span>{t('Reset All Filters')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="activity-cards-grid">
            {filteredActivities.map((act) => (
              <div key={act.id} className="activity-card-item">
                {/* Image & Badge */}
                <div className="activity-image-box">
                  <img
                    src={getOptimizedCardImage(act.image, 520)}
                    alt={t(act.name)}
                    className="activity-card-img"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&auto=format&fit=crop&q=80';
                    }}
                  />
                  <div className="activity-image-overlay" />
                  <span className="activity-badge-pill">{t(act.badge)}</span>
                  <button
                    type="button"
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      background: isWishlisted(`act-${act.id}`) ? '#f43f5e' : 'rgba(8, 12, 22, 0.75)',
                      border: '1px solid rgba(255, 255, 255, 0.25)',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      zIndex: 3
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist({
                        id: `act-${act.id}`,
                        name: act.name,
                        country: act.destination,
                        flag: '🎟️',
                        rating: act.rating,
                        reviews: `${act.reviewsCount} reviews`,
                        budgetStarting: `₹${act.price?.toLocaleString('en-IN')}`,
                        budgetNum: act.price,
                        cardImage: act.image,
                        heroImage: act.image,
                        tagline: `${act.duration} • ${act.category}`,
                        category: 'activities',
                        itemType: 'activity',
                        tags: ['Activity', act.category.toUpperCase()],
                        status: 'saved'
                      });
                    }}
                    title={isWishlisted(`act-${act.id}`) ? t('Remove from Wishlist') : t('Save to Wishlist')}
                    aria-label={t('Save to Wishlist')}
                  >
                    <i className={isWishlisted(`act-${act.id}`) ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}></i>
                  </button>
                  <span className="activity-duration-pill">
                    <span className="material-symbols-rounded">schedule</span>
                    <span>{t(act.duration)}</span>
                  </span>
                </div>

                {/* Body */}
                <div className="activity-card-body">
                  <div className="activity-location-tag">
                    <span className="material-symbols-rounded">location_on</span>
                    <span>{t(act.destination)} • {t(act.category)}</span>
                  </div>

                  <h4 className="activity-title" title={t(act.name)}>
                    {t(act.name)}
                  </h4>

                  <div className="activity-rating-row">
                    <span className="material-symbols-rounded star-icon">star</span>
                    <span className="rating-bold">{act.rating}</span>
                    <span className="reviews-sub">({act.reviewsCount.toLocaleString()} {t('reviews')})</span>
                  </div>

                  {/* Highlights */}
                  <div className="activity-highlights-list">
                    {act.highlights.slice(0, 2).map((h, idx) => (
                      <div key={idx} className="activity-hl-item">
                        <span className="material-symbols-rounded">check</span>
                        <span>{t(h)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Footer with Price and Explore Button */}
                  <div className="activity-card-footer">
                    <div className="activity-price-box">
                      <span className="price-strike">₹{act.originalPrice.toLocaleString('en-IN')}</span>
                      <div className="price-active-row">
                        <span className="curr">₹</span>
                        <span className="amt">{act.price.toLocaleString('en-IN')}</span>
                        <span className="unit">{t('/ person')}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                        onClick={() => addToTripPlan({
                          id: `exp-${act.id}`,
                          category: 'EXPERIENCE',
                          title: act.name,
                          provider: act.destination,
                          location: act.destination,
                          destinationName: act.destination,
                          unitPrice: act.price,
                          duration: act.duration,
                          image: act.image
                        }, { name: act.destination, heroImage: act.image })}
                      >
                        <span>{isInTripPlan('EXPERIENCE', `exp-${act.id}`) ? t('✓ In Trip') : t('+ Add to Trip')}</span>
                      </button>

                      <button
                        type="button"
                        className="btn-explore-activity"
                        onClick={() => onSelectBookingItem({
                          type: 'EXPERIENCE',
                          title: act.name,
                          carrier: act.destination,
                          from: `Destination: ${act.destination}`,
                          to: act.category,
                          fromCity: act.destination,
                          toCity: act.category,
                          destinationName: act.destination,
                          rating: act.rating,
                          date: activityDate || 'Open Flexible Date (Valid 90 Days)',
                          time: `Duration: ${act.duration}`,
                          duration: act.duration,
                          price: act.price,
                          seats: '1 Guest Pass',
                          extra: `${act.badge} • Instant Mobile Voucher`,
                          bookingRef: `TRV-EXP-${Math.floor(100000 + Math.random() * 900000)}`,
                          image: act.image || 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&auto=format&fit=crop&q=80',
                        })}
                      >
                        <span>{t('Explore')}</span>
                        <span className="material-symbols-rounded">arrow_forward</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
