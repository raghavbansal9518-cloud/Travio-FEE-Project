import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Header from '../components/common/Header';
import { getDestinationDetails } from '../data/destinationDetailsHelper';
import { getDestinationById, findLocalDestination } from '../services/destinationService';
import TripPlannerModal from '../components/explore/TripPlannerModal';
import BookingCheckoutModal from '../components/booking/BookingCheckoutModal';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { getOptimizedCardImage } from '../utils/imageUtils';
import '../styles/DestinationDetails.css';

const DEFAULT_FALLBACK_IMG = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&auto=format&fit=crop&q=85';

export default function DestinationDetails() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const { isWishlisted, toggleWishlist, addBooking, addToTripPlan, isInTripPlan, tripItemsCount } = useTravel();

  const handleReserveStay = (stay) => {
    const parsedPrice = parseInt(String(stay.price || '').replace(/[^0-9]/g, ''), 10) || 14500;
    setCheckoutItem({
      id: `stay-${destination.id}-${Date.now()}`,
      type: 'HOTEL',
      title: `${stay.name} - ${destination.name}`,
      carrier: stay.type || 'Luxury Resort & Villa',
      from: '02:00 PM Check-in',
      to: `${destination.name}, ${destination.country}`,
      fromCity: 'Direct Booking',
      toCity: destination.name,
      destinationId: destination.id,
      destinationName: destination.name,
      destinationCountry: destination.country,
      category: destination.category,
      rating: Number(stay.rating || destination.rating) || undefined,
      date: new Date().toISOString().split('T')[0],
      time: '02:00 PM Check-in',
      duration: '3 Nights / 4 Days',
      seats: 'Deluxe Balcony Suite (2 Guests)',
      seatSummary: `${stay.name} • Deluxe Suite (2 Guests)`,
      price: parsedPrice,
      totalCost: parsedPrice,
      amountPaid: parsedPrice,
      travelersCount: 2,
      image: stay.image || destination.heroImage || DEFAULT_FALLBACK_IMG,
      destination: destination,
      bookingRef: `TRV-${Math.floor(100000 + Math.random() * 900000)}`
    });
  };

  const handleBookExperience = (act) => {
    const activityTitle = act.title || act.name || 'Guided Activity';
    const rawPrice = String(act.price || '').replace(/[^0-9]/g, '');
    const parsedPrice = Number.parseInt(rawPrice, 10) || 1500;

    setCheckoutItem({
      id: `exp-${destination.id}-${Date.now()}`,
      type: 'EXPERIENCE',
      title: `${activityTitle} in ${destination.name}`,
      carrier: act.difficulty ? `${destination.name} • ${act.difficulty}` : 'Travio Guided Experience',
      from: destination.name,
      to: activityTitle,
      fromCity: destination.name,
      toCity: activityTitle,
      destinationId: destination.id,
      destinationName: destination.name,
      destinationCountry: destination.country,
      category: destination.category,
      rating: Number(act.rating || destination.rating) || undefined,
      date: new Date().toISOString().split('T')[0],
      time: '09:00 AM (Morning Batch)',
      duration: act.duration || 'Half-Day Adventure',
      seats: '2 Activity Passes',
      seatSummary: `${activityTitle} • 2 Passes`,
      price: parsedPrice,
      totalCost: parsedPrice,
      amountPaid: parsedPrice,
      travelersCount: 2,
      image: act.image || destination.heroImage || DEFAULT_FALLBACK_IMG,
      destination: destination,
      bookingRef: `TRV-${Math.floor(100000 + Math.random() * 900000)}`
    });
  };
  const { t } = useLanguage();

  // Synchronously initialize if local destination exists
  const [destination, setDestination] = useState(() => {
    const local = findLocalDestination(id);
    return local ? getDestinationDetails(local) : null;
  });
  const [isLoading, setIsLoading] = useState(() => {
    const local = findLocalDestination(id);
    return !local;
  });

  const handleImgFallback = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = DEFAULT_FALLBACK_IMG;
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setActiveTab('overview');

    // If local match exists, use it immediately
    const local = findLocalDestination(id);
    if (local) {
      setDestination(getDestinationDetails(local));
      setIsLoading(false);
      return;
    }

    // Otherwise, fetch asynchronously via Google Places & Gemini service
    let isCancelled = false;
    setIsLoading(true);

    getDestinationById(id)
      .then((result) => {
        if (!isCancelled) {
          setDestination(result ? getDestinationDetails(result) : null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error fetching destination:', err);
        if (!isCancelled) {
          setDestination(null);
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [id]);

  const highlights = destination?.highlights || [
    {
      label: t('Visa'),
      value: destination?.country === 'India' ? t('Domestic / No Visa') : t('e-Visa / Visa on Arrival')
    },
    {
      label: t('Language'),
      value: t('{country} local languages, English', { country: t(destination?.country) })
    },
    {
      label: t('Currency'),
      value: destination?.country === 'India' ? t('Indian Rupee (INR)') : t('Local currency / Cards')
    },
    {
      label: t('Ideal For'),
      value: t('{type} Travelers', { type: t(destination?.travelType || 'All') })
    }
  ];

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="dest-details-container" style={{ textAlign: 'center', padding: '120px 20px' }}>
          <i className="fa-solid fa-compass fa-spin" style={{ fontSize: '46px', color: '#a855f7', marginBottom: '20px' }}></i>
          <h2 style={{ color: '#ffffff', fontFamily: 'var(--font-heading, inherit)', fontSize: '24px' }}>
            {t('Loading Destination Details...')}
          </h2>
          <p style={{ color: '#8E93A1', fontSize: '14px', marginTop: '8px' }}>
            {t('Fetching verified attractions, authentic photography, and local insights')}
          </p>
        </div>
      </>
    );
  }

  if (!destination) {
    return (
      <>
        <Header />
        <div className="dest-details-container" style={{ textAlign: 'center', padding: '100px 20px' }}>
          <i className="fa-solid fa-map-location-dot" style={{ fontSize: '46px', color: '#a855f7', marginBottom: '16px' }}></i>
          <h2 style={{ color: '#ffffff', fontFamily: 'var(--font-heading, inherit)', fontSize: '26px' }}>
            {t('explore.noDestinationsFound', 'Destination Not Found')}
          </h2>
          <p style={{ color: '#8E93A1', fontSize: '14px', maxWidth: '420px', margin: '12px auto 24px' }}>
            {t('We couldn\'t find verified travel details for "{id}". Try searching for another city, country, or landmark.', { id })}
          </p>
          <Link to="/explore" className="btn-primary" style={{ display: 'inline-flex' }}>
            {t('common.back', 'Back to Explore')}
          </Link>
        </div>
      </>
    );
  }

  const tabs = [
    { id: 'overview', label: t('details.overview', 'Overview'), icon: 'fa-circle-info' },
    { id: 'places', label: t('details.placesToVisit', 'Places to Visit'), icon: 'fa-landmark' },
    { id: 'activities', label: t('nav.activities', 'Activities & Sports'), icon: 'fa-person-hiking' },
    { id: 'stay', label: t('booking.stays', 'Where to Stay'), icon: 'fa-hotel' },
    { id: 'itinerary', label: t('details.itinerary', 'Itinerary'), icon: 'fa-calendar-days' }
  ];

  return (
    <>
      {/* Shared Header (Sun, Notifications, Profile) */}
      <Header />

      <div className="dest-details-container">
        {/* Breadcrumb Navigation */}
        <nav className="dest-breadcrumb" aria-label={t('Breadcrumb')}>
          <Link to="/dashboard"><i className="fa-solid fa-house"></i> {t('nav.home', 'Home')}</Link>
          <span>/</span>
          <Link to="/explore">{t('nav.explore', 'Explore')}</Link>
          <span>/</span>
          <span className="current">{t(destination.name)}</span>
        </nav>

        {/* 1. CINEMATIC HERO BANNER */}
        <section className="dest-hero-banner">
          <img 
            src={destination.heroImage || destination.cardImage || DEFAULT_FALLBACK_IMG} 
            alt={`${t(destination.name)}, ${t(destination.country)}`}
            className="dest-hero-bg-img"
            fetchPriority="high"
            decoding="async"
            onError={handleImgFallback}
          />
          <div className="dest-hero-overlay">
            <div className="dest-hero-content">
              <div className="dest-hero-titles">
                <div className="dest-country-badge">
                  <span>{destination.flag}</span>
                  <span>{t(destination.country)}</span>
                </div>
                <h1 className="dest-main-name">
                  {t(destination.name)} {destination.flag}
                </h1>
                <p className="dest-tagline-text">{t(destination.tagline)}</p>
                {destination.photoAttribution && (
                  <div style={{ marginTop: '4px', fontSize: '11px', color: 'rgba(255,255,255,0.75)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <i className="fa-solid fa-camera"></i>
                    <span>{t('Photo by')} {destination.photoAttribution.name}</span>
                  </div>
                )}

                {/* Quick Hero Stat Badges */}
                <div className="dest-hero-stats-row">
                  <div className="dest-stat-pill" style={{ color: '#fbbf24' }}>
                    <i className="fa-solid fa-star"></i>
                    <span>{destination.rating} ({destination.reviews || 1200}+ {t('reviews')})</span>
                  </div>

                  <div className="dest-stat-pill">
                    <i className={`fa-solid ${destination.weather.icon || 'fa-sun'}`}></i>
                    <span>{destination.weather.temp} • {t(destination.weather.condition)}</span>
                  </div>

                  <div className="dest-stat-pill" style={{ color: '#38bdf8' }}>
                    <i className="fa-solid fa-wallet"></i>
                    <span>{t('details.from', 'From')} {t(destination.budgetStarting)}</span>
                  </div>

                  <div className="dest-stat-pill">
                    <i className="fa-solid fa-calendar"></i>
                    <span>{t('details.bestSeason', 'Best')}: {t(destination.weather.bestSeason)}</span>
                  </div>
                </div>
              </div>

              <div className="dest-hero-actions">
                <button 
                  type="button"
                  className={`bookmark-toggle-btn ${isWishlisted(destination.id) ? 'saved' : ''}`}
                  style={{ width: '48px', height: '48px', fontSize: '18px', background: isWishlisted(destination.id) ? '#f43f5e' : 'rgba(8,12,22,0.7)', border: '1px solid rgba(255,255,255,0.15)' }}
                  onClick={() => toggleWishlist(destination)}
                  title={isWishlisted(destination.id) ? t('details.savedInWishlist', 'Saved in Wishlist') : t('details.saveToWishlist', 'Save to Wishlist')}
                >
                  <i className={isWishlisted(destination.id) ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}></i>
                </button>

                <button 
                  type="button"
                  className="btn-primary" 
                  style={{ padding: '14px 30px', fontSize: '15px' }}
                  onClick={() => setIsPlannerOpen(true)}
                >
                  <i className="fa-solid fa-paper-plane"></i>
                  <span>{t('details.planMyTrip', 'Plan My Trip')}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* UNIFIED TRIP PLANNER BAR */}
        {tripItemsCount > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '14px 20px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2), rgba(56, 189, 248, 0.14))',
              border: '1px solid rgba(168, 85, 247, 0.4)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f8fafc', fontWeight: 600 }}>
              <span className="material-symbols-rounded" style={{ color: '#a855f7' }}>luggage</span>
              <span>{t('Your Unified Trip Itinerary has {count} selected services.', { count: tripItemsCount })}</span>
            </div>
            <Link to="/trip-planner" className="btn-primary" style={{ textDecoration: 'none' }}>
              <span>{t('Review Trip & Checkout')}</span>
              <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </div>
        )}

        {/* 2. TAB NAVIGATION BAR */}
        <div className="dest-tab-bar" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`dest-tab-${tab.id}`}
              type="button"
              className={`dest-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`dest-tabpanel-${tab.id}`}
            >
              <i className={`fa-solid ${tab.icon}`}></i>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* 3. TAB CONTENT PANES */}

        {/* TAB A: OVERVIEW */}
        {activeTab === 'overview' && (
          <div
            id="dest-tabpanel-overview"
            role="tabpanel"
            aria-labelledby="dest-tab-overview"
            className="dest-tab-pane"
          >
            <div className="overview-grid-layout">
              <div className="overview-main-col">
                {/* About Box */}
                <div className="about-card-box">
                  <div className="hero-tag" style={{ marginBottom: '8px' }}>
                    <i className="fa-solid fa-earth-americas"></i> {t('DESTINATION PROFILE')}
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '26px', fontWeight: 800, color: 'white' }}>
                    {t('About')} {t(destination.name)}
                  </h2>
                  <p className="about-paragraph">
                    {t(destination.about || destination.description || destination.tagline)}
                  </p>

                  {/* Highlights Specs Matrix */}
                  <div className="highlights-spec-matrix">
                    {highlights.map((h, i) => (
                      <div key={i} className="highlight-spec-item">
                        <span className="spec-lbl">{t(h.label)}</span>
                        <span className="spec-val">{t(h.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Traveler Ratings & Highlights (Preserved Review Context) */}
                <div className="about-card-box" style={{ marginTop: '20px' }}>
                  <div className="hero-tag" style={{ marginBottom: '8px' }}>
                    <i className="fa-solid fa-star" style={{ color: '#fbbf24' }}></i> {t('TRAVELER RATINGS & REVIEWS')}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: '#fbbf24' }}>★ {destination.rating}</span>
                    <span style={{ color: '#cbd5e1', fontSize: '14px' }}>
                      {t('Based on {count} verified traveler ratings', { count: destination.reviews || '1,200+' })}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                    <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <strong style={{ color: '#fff', display: 'block', marginBottom: '4px', fontSize: '13px' }}>{t('Scenic & Sightseeing')}</strong>
                      <span style={{ color: '#94a3b8', fontSize: '12.5px' }}>{t('Rated {rating}/5 by visitors exploring {name}.', { rating: destination.rating, name: t(destination.name) })}</span>
                    </div>
                    <div style={{ padding: '12px 14px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <strong style={{ color: '#fff', display: 'block', marginBottom: '4px', fontSize: '13px' }}>{t('Stays & Hospitality')}</strong>
                      <span style={{ color: '#94a3b8', fontSize: '12.5px' }}>{t('Top stays average {rating}/5 guest comfort score.', { rating: destination.stays?.[0]?.rating || destination.rating })}</span>
                    </div>
                  </div>
                </div>

                {/* Food & Culture Showcase */}
                {destination.foodCulture && (
                  <div className="about-card-box food-culture-section">
                    <div className="hero-tag" style={{ marginBottom: '8px' }}>
                      <i className="fa-solid fa-utensils"></i> {t('TASTE & TRADITIONS')}
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '22px', fontWeight: 800, color: 'white' }}>
                      {t(destination.foodCulture.title)}
                    </h3>
                    <div className="food-dishes-grid">
                      {destination.foodCulture.items.map((item, idx) => (
                        <div key={idx} className="dish-card">
                          <h4 className="dish-name">{t(item.name)}</h4>
                          <p className="dish-desc">{t(item.desc)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Side Column: Weather & Budget Breakdown */}
              <div className="overview-side-col">
                {/* Weather Matrix Widget */}
                <div className="side-widget-card">
                  <h3 className="side-widget-title">
                    <i className="fa-solid fa-cloud-sun" style={{ color: '#a855f7' }}></i>
                    <span>{t('Weather & Best Time')}</span>
                  </h3>
                  <div className="weather-matrix-list">
                    {(destination.weatherDetails || []).map((w, index) => (
                      <div key={index} className="weather-month-row">
                        <div>
                          <span className="month-name">{t(w.month)}</span>
                          <div style={{ fontSize: '11px', color: '#8E93A1' }}>{t(w.desc)}</div>
                        </div>
                        <span className="month-temp">{w.temp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Estimated Budget Widget */}
                <div className="side-widget-card">
                  <h3 className="side-widget-title">
                    <i className="fa-solid fa-wallet" style={{ color: '#38bdf8' }}></i>
                    <span>{t('Estimated Budget')}</span>
                  </h3>
                  <div className="budget-items-list">
                    {(destination.budgetBreakdown || []).map((b, idx) => (
                      <div key={idx} className="budget-item-row">
                        <span className="budget-item-name">
                          <i className={`fa-solid ${b.icon || 'fa-tag'}`}></i>
                          <span>{t(b.category)}</span>
                        </span>
                        <span className="budget-item-cost">{t(b.cost)}</span>
                      </div>
                    ))}
                  </div>
                  <button 
                    type="button"
                    className="btn-primary" 
                    style={{ width: '100%', marginTop: '16px', justifyContent: 'center' }}
                    onClick={() => setIsPlannerOpen(true)}
                  >
                    <span>{t('Customize My Budget')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB B: TOP PLACES TO VISIT */}
        {activeTab === 'places' && (
          <div
            id="dest-tabpanel-places"
            role="tabpanel"
            aria-labelledby="dest-tab-places"
            className="dest-tab-pane"
          >
            <div className="section-header">
              <div className="hero-tag" style={{ marginBottom: '8px' }}>
                <i className="fa-solid fa-map-pin"></i> {t('MUST-SEE ATTRACTIONS')}
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '28px', fontWeight: 800, color: 'white' }}>
                {t('Top Places to Visit in {name}', { name: t(destination.name) })}
              </h2>
              <p style={{ color: '#8E93A1', fontSize: '14px' }}>
                {t('Iconic landmarks, scenic vistas, and cultural shrines to include in your trip.')}
              </p>
            </div>

            <div className="places-grid-layout">
              {(destination.topPlaces || []).map((place, idx) => (
                <div key={idx} className="place-detail-card">
                  <div className="place-img-box">
                    <img
                      src={getOptimizedCardImage(place.image || DEFAULT_FALLBACK_IMG, 520)}
                      alt={t(place.name)}
                      className="place-img"
                      decoding="async"
                      onError={handleImgFallback}
                    />
                    <div className="card-top-badges">
                      <span className="rating-pill" style={{ color: 'white' }}>
                        <i className="fa-solid fa-clock"></i> {t(place.time)}
                      </span>
                    </div>
                  </div>
                  <div className="place-content-box">
                    <h3 className="place-name">{t(place.name)}</h3>
                    <p className="place-desc">{t(place.desc)}</p>
                    <div className="place-meta-footer">
                      <span><i className="fa-solid fa-ticket"></i> {t('Entry:')} {t(place.ticket)}</span>
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '5px 12px', fontSize: '12px' }}
                        onClick={() => addToTripPlan({
                          id: `${destination.id}-place-${place.name}`,
                          category: 'ACTIVITY',
                          title: place.name,
                          provider: `${destination.name} Sightseeing`,
                          location: destination.name,
                          unitPrice: Number.parseInt(String(place.ticket || '').replace(/[^0-9]/g, ''), 10) || 500,
                          duration: place.time || '2-3 Hours',
                          image: place.image || destination.heroImage
                        }, destination)}
                      >
                        <i className={`fa-solid ${isInTripPlan('ACTIVITY', `${destination.id}-place-${place.name}`) ? 'fa-check' : 'fa-plus'}`}></i>
                        <span>{isInTripPlan('ACTIVITY', `${destination.id}-place-${place.name}`) ? t('In Trip') : t('Add Stop')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB C: ACTIVITIES & SPORTS */}
        {activeTab === 'activities' && (
          <div
            id="dest-tabpanel-activities"
            role="tabpanel"
            aria-labelledby="dest-tab-activities"
            className="dest-tab-pane"
          >
            <div className="section-header">
              <div className="hero-tag" style={{ marginBottom: '8px' }}>
                <i className="fa-solid fa-bolt" style={{ color: '#f59e0b' }}></i> {t('ADVENTURE & SPORTS')}
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '28px', fontWeight: 800, color: 'white' }}>
                {t('Things to Do in {name}', { name: t(destination.name) })}
              </h2>
              <p style={{ color: '#8E93A1', fontSize: '14px' }}>
                {t('High-octane water sports, mountain trails, and immersive local adventures.')}
              </p>
            </div>

            <div className="activities-grid-layout">
              {(destination.activities || []).map((act) => (
                <div key={act.id} className="activity-detail-card">
                  <div className="act-img-box">
                    <img
                      src={getOptimizedCardImage(act.image || DEFAULT_FALLBACK_IMG, 520)}
                      alt={t(act.title)}
                      className="act-img"
                      decoding="async"
                      onError={handleImgFallback}
                    />
                    <div className="act-emoji-badge">{act.icon || '🏄'}</div>
                    <div className="act-price-pill">{t('details.from', 'From')} {t(act.price)}</div>
                  </div>
                  <div className="act-body">
                    <h3 className="act-title">{t(act.title)}</h3>
                    <div className="act-loc">
                      <i className="fa-solid fa-location-dot"></i>
                      <span>{t(act.location)}</span>
                    </div>
                    <p className="act-desc">{t(act.desc)}</p>
                    <div className="act-tags-row">
                      <span className="act-tag-item"><i className="fa-solid fa-star" style={{ color: '#fbbf24' }}></i> {act.rating || 4.8}</span>
                      <span className="act-tag-item"><i className="fa-solid fa-stopwatch"></i> {t(act.duration)}</span>
                      <span className="act-tag-item"><i className="fa-solid fa-gauge-high"></i> {t(act.difficulty)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => handleBookExperience(act)}
                      >
                        <i className="fa-solid fa-credit-card" style={{ marginRight: '6px' }}></i>
                        <span>{t('Book Experience')}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ flex: 1, justifyContent: 'center', padding: '10px 14px', fontSize: '13px' }}
                        onClick={() => addToTripPlan({
                          id: act.id || `${destination.id}-act-${act.title}`,
                          category: 'EXPERIENCE',
                          title: act.title || act.name,
                          provider: `${destination.name} Experiences`,
                          location: act.location || destination.name,
                          unitPrice: act.price,
                          duration: act.duration || 'Half-Day',
                          image: act.image || destination.heroImage
                        }, destination)}
                      >
                        <i className={`fa-solid ${isInTripPlan('EXPERIENCE', act.id || `${destination.id}-act-${act.title}`) ? 'fa-check' : 'fa-plus'}`}></i>
                        <span>{isInTripPlan('EXPERIENCE', act.id || `${destination.id}-act-${act.title}`) ? t('In Trip') : t('Add to Trip')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB D: WHERE TO STAY */}
        {activeTab === 'stay' && (
          <div
            id="dest-tabpanel-stay"
            role="tabpanel"
            aria-labelledby="dest-tab-stay"
            className="dest-tab-pane"
          >
            <div className="section-header">
              <div className="hero-tag" style={{ marginBottom: '8px' }}>
                <i className="fa-solid fa-bed"></i> {t('LUXURY STAYS & BOUTIQUE VILLAS')}
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '28px', fontWeight: 800, color: 'white' }}>
                {t('Where to Stay in {name}', { name: t(destination.name) })}
              </h2>
              <p style={{ color: '#8E93A1', fontSize: '14px' }}>
                {t('Curated luxury resorts, cliffside suites, and eco-lodges with world-class hospitality.')}
              </p>
            </div>

            <div className="stays-grid-layout">
              {(destination.stays || []).map((stay, idx) => (
                <div key={idx} className="stay-card">
                  <div className="stay-img-box">
                    <img
                      src={getOptimizedCardImage(stay.image || DEFAULT_FALLBACK_IMG, 520)}
                      alt={t(stay.name)}
                      className="stay-img"
                      decoding="async"
                      onError={handleImgFallback}
                    />
                    <div className="card-top-badges">
                      <div className="rating-pill">
                        <i className="fa-solid fa-star"></i> {stay.rating} ({stay.reviewsCount || '340+'} {t('reviews')})
                      </div>
                    </div>
                  </div>
                  <div className="stay-body">
                    <div className="stay-title-row">
                      <h3 className="stay-name">{t(stay.name)}</h3>
                    </div>
                    <span className="stay-type">{t(stay.type)}</span>
                    <div className="stay-amenities-wrap">
                      {stay.amenities.map((amenity, i) => (
                        <span key={i} className="amenity-chip">{t(amenity)}</span>
                      ))}
                    </div>
                    <div className="stay-rate-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
                      <span className="stay-price">{t(stay.price)}</span>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-glass"
                          style={{ padding: '9px 14px', fontSize: '12.5px' }}
                          onClick={() => addToTripPlan({
                            id: `${destination.id}-stay-${stay.name}`,
                            category: 'HOTEL',
                            title: stay.name,
                            provider: stay.type || 'Curated Stay',
                            location: destination.name,
                            unitPrice: stay.price,
                            unitLabel: 'per night',
                            image: stay.image || destination.heroImage
                          }, destination)}
                        >
                          <i className={`fa-solid ${isInTripPlan('HOTEL', `${destination.id}-stay-${stay.name}`) ? 'fa-check' : 'fa-plus'}`}></i>
                          <span>{isInTripPlan('HOTEL', `${destination.id}-stay-${stay.name}`) ? t('In Trip') : t('Add to Trip')}</span>
                        </button>
                        <button type="button" className="btn-primary" onClick={() => handleReserveStay(stay)}>
                          <i className="fa-solid fa-credit-card" style={{ marginRight: '6px' }}></i>
                          {t('Reserve')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB E: ITINERARY */}
        {activeTab === 'itinerary' && (
          <div
            id="dest-tabpanel-itinerary"
            role="tabpanel"
            aria-labelledby="dest-tab-itinerary"
            className="dest-tab-pane"
          >
            <div className="section-header" style={{ textAlign: 'center' }}>
              <div className="hero-tag" style={{ marginBottom: '8px' }}>
                <i className="fa-solid fa-route"></i> {t('CURATED TRIP BLUEPRINT')}
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading, inherit)', fontSize: '28px', fontWeight: 800, color: 'white' }}>
                {t('Suggested Itinerary for {name}', { name: t(destination.name) })}
              </h2>
              <p style={{ color: '#8E93A1', fontSize: '14px' }}>
                {t('A perfectly balanced 4-day exploration of highlights, meals, and adventures.')}
              </p>
            </div>

            <div className="itinerary-timeline-wrap">
              {(destination.itinerary || []).map((itin, index) => (
                <div key={index} className="itinerary-day-card">
                  <div className="itinerary-day-circle">{index + 1}</div>
                  <h3 className="itin-day-title">{t(itin.day)}: {t(itin.title)}</h3>
                  <ul className="itin-activities-list">
                    {itin.activities.map((act, aIdx) => (
                      <li key={aIdx}>
                        <i className="fa-solid fa-check"></i>
                        <span>{t(act)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <button 
                type="button"
                className="btn-primary" 
                style={{ padding: '14px 36px', fontSize: '15px' }}
                onClick={() => setIsPlannerOpen(true)}
              >
                <span>{t('Adopt This Itinerary with Travio AI')}</span>
                <i className="fa-solid fa-wand-magic-sparkles"></i>
              </button>
            </div>
          </div>
        )}

        {/* INTERACTIVE PLANNER MODAL */}
        <TripPlannerModal
          destination={destination}
          isOpen={isPlannerOpen}
          onClose={() => setIsPlannerOpen(false)}
        />

        {/* DIRECT CHECKOUT MODAL WITH PAYMENT GATEWAY FOR STAYS & EXPERIENCES */}
        {checkoutItem && (
          <BookingCheckoutModal
            item={checkoutItem}
            initialStep="PASSENGER"
            onClose={() => setCheckoutItem(null)}
            onBookingComplete={(newBooking) => {
              if (typeof addBooking === 'function') {
                addBooking({
                  ...newBooking,
                  destination,
                  departureDate: newBooking.date,
                  origin: newBooking.from,
                  destinationName: newBooking.to,
                  totalCost: newBooking.amountPaid,
                  status: 'confirmed'
                });
              }
            }}
          />
        )}
      </div>
    </>
  );
}
