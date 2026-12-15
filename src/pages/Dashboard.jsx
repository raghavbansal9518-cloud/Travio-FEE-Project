import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Header from '../components/common/Header';
import TravelCalendar from '../components/dashboard/TravelCalendar';
import WeatherCard from '../components/dashboard/WeatherCard';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { getCurrentUser } from '../services/userProfileService';
import '../styles/Dashboard.css';

// Slideshow items for the Travel Highlights hero card
const HIGHLIGHT_SLIDES = [
  {
    id: 'switzerland',
    name: 'Switzerland',
    image: '/images/swiss_alps_bg.webp',
    description: "Snowy peaks, crystal lakes and a journey you'll never forget.",
    route: '/destination/switzerland'
  },
  {
    id: 'cappadocia',
    name: 'Cappadocia',
    image: '/images/cappadocia_bg.webp',
    description: 'Golden sunrises and hot air balloons drifting over fairy valleys.',
    route: '/explore?search=Cappadocia'
  },
  {
    id: 'maldives',
    name: 'Maldives',
    image: '/images/maldives_bg.webp',
    description: 'Turquoise lagoons, coral reefs and serene overwater villas.',
    route: '/destination/maldives'
  },
  {
    id: 'santorini',
    name: 'Santorini',
    image: '/images/santorini_bg.webp',
    description: 'Iconic whitewashed cliffs overlooking sparkling Aegean sunsets.',
    route: '/destination/santorini'
  },
  {
    id: 'bali',
    name: 'Bali',
    image: '/images/bali_bg.webp',
    description: 'Emerald rice terraces, sacred temples and ocean cliffs.',
    route: '/destination/bali'
  },
  {
    id: 'iceland',
    name: 'Iceland',
    image: '/images/iceland_bg.webp',
    description: 'Northern lights, volcanic glaciers and thundering waterfalls.',
    route: '/explore?search=Iceland'
  },
  {
    id: 'dubai',
    name: 'Dubai',
    image: '/images/dubai_bg.webp',
    description: 'Futuristic skylines, golden desert dunes and luxury retreats.',
    route: '/destination/dubai'
  },
  {
    id: 'paris',
    name: 'Paris',
    image: '/images/paris_bg.webp',
    description: 'Timeless boulevards, riverside cafés and iconic landmarks.',
    route: '/destination/paris'
  },
  {
    id: 'norway',
    name: 'Norway',
    image: '/images/norway_bg.webp',
    description: 'Dramatic deep fjords and serene Nordic mountain horizons.',
    route: '/explore?search=Norway'
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    image: '/images/new_zealand_bg.webp',
    description: 'Mirror alpine lakes, lush valleys and pure outdoor adventure.',
    route: '/explore?search=New%20Zealand'
  }
];

const QUICK_ACTIONS = [
  {
    id: 'explore',
    label: 'Explore Destinations',
    icon: 'search',
    route: '/explore'
  },
  {
    id: 'bookings',
    label: 'View Bookings',
    icon: 'event_note',
    route: '/bookings'
  },
  {
    id: 'wishlist',
    label: 'Manage Wishlist',
    icon: 'favorite_border',
    route: '/wishlist'
  },
  {
    id: 'journal',
    label: 'Write Journal',
    icon: 'menu_book',
    route: '/journal'
  }
];

const DESTINATION_IMAGE_FALLBACKS = {
  paris: '/images/paris_bg.webp',
  switzerland: '/images/swiss_alps_bg.webp',
  bali: '/images/bali_bg.webp',
  maldives: '/images/maldives_bg.webp',
  santorini: '/images/santorini_bg.webp',
  dubai: '/images/dubai_bg.webp',
  iceland: '/images/iceland_bg.webp',
  norway: '/images/norway_bg.webp',
  japan: '/images/japan.webp',
  tokyo: '/images/japan.webp'
};

function getTripImage(booking) {
  if (booking?.image) return booking.image;
  const text = `${booking?.destinationName || ''} ${booking?.toCity || ''} ${booking?.title || ''}`.toLowerCase();
  for (const [key, src] of Object.entries(DESTINATION_IMAGE_FALLBACKS)) {
    if (text.includes(key)) return src;
  }
  return '/images/featured-destination.webp';
}

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateRange(startStr, endStr) {
  const start = formatShortDate(startStr);
  const end = formatShortDate(endStr);
  if (!start) return 'Dates flexible';
  if (!end || start === end) return start;
  return `${start} – ${end}`;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { bookings, wishlist, journalCount } = useTravel();
  const { t } = useLanguage();

  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [slideIndex, setSlideIndex] = useState(0);
  const [tripIndex, setTripIndex] = useState(0);
  const [statsPeriod, setStatsPeriod] = useState('year');

  // Keep user name in sync with profile edits / login changes
  useEffect(() => {
    const syncUser = () => setCurrentUser(getCurrentUser());
    window.addEventListener('travio_profile_updated', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('travio_profile_updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  // Automatically cycle Travel Highlights slideshow every 4.5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setSlideIndex((prev) => (prev + 1) % HIGHLIGHT_SLIDES.length);
    }, 4500);
    return () => clearTimeout(timer);
  }, [slideIndex]);

  const upcomingTrips = useMemo(() => {
    return (bookings || []).filter(
      (b) => String(b?.status || '').toLowerCase() !== 'cancelled'
    );
  }, [bookings]);

  useEffect(() => {
    if (tripIndex >= upcomingTrips.length) {
      setTripIndex(0);
    }
  }, [upcomingTrips.length, tripIndex]);

  const firstName = (currentUser?.name || 'Traveler').trim().split(/\s+/)[0];
  const currentSlide = HIGHLIGHT_SLIDES[slideIndex] || HIGHLIGHT_SLIDES[0];
  const activeTrip = upcomingTrips[tripIndex] || null;

  // Travel stats calculation
  const isDemoAccount = currentUser?.email === 'aarav.sharma@example.com';
  const baseTrips = upcomingTrips.length > 0
    ? upcomingTrips.length
    : (isDemoAccount ? (currentUser?.tripsCount || 12) : 0);

  const uniqueDestinations = useMemo(() => {
    const places = new Set();
    upcomingTrips.forEach((b) => {
      const name = b?.destinationName || b?.toCity;
      if (name) places.add(String(name).trim().toLowerCase());
    });
    (wishlist || []).forEach((w) => {
      if (w?.status === 'visited' && w?.name) {
        places.add(String(w.name).trim().toLowerCase());
      }
    });
    return places.size;
  }, [upcomingTrips, wishlist]);

  const displayTrips = statsPeriod === 'all'
    ? baseTrips + (isDemoAccount ? 6 : journalCount || 0)
    : baseTrips;
  const displayCountries = statsPeriod === 'all'
    ? (isDemoAccount ? 11 : Math.max(uniqueDestinations, upcomingTrips.length > 0 ? 1 : 0))
    : (isDemoAccount ? 8 : Math.max(uniqueDestinations, upcomingTrips.length > 0 ? 1 : 0));
  const displayDestinations = statsPeriod === 'all'
    ? (isDemoAccount ? 32 : Math.max(uniqueDestinations, (wishlist || []).length))
    : (isDemoAccount ? 24 : Math.max(uniqueDestinations, (wishlist || []).filter((w) => w.status === 'visited').length));
  const displayRating = isDemoAccount || displayTrips > 0 ? '4.8' : '—';

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progressRatio = Math.min(Math.max(displayTrips / 18, displayTrips > 0 ? 0.25 : 0.04), 1);
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  const handlePrevSlide = () => {
    setSlideIndex((prev) => (prev - 1 + HIGHLIGHT_SLIDES.length) % HIGHLIGHT_SLIDES.length);
  };

  const handleNextSlide = () => {
    setSlideIndex((prev) => (prev + 1) % HIGHLIGHT_SLIDES.length);
  };

  return (
    <div className="dashboard-home">
      <Header />

      <div className="dashboard-container">
        {/* Welcome Greeting */}
        <section className="dashboard-welcome">
          <h1>
            {t('dashboard.welcomeGreeting', 'Welcome,')}{' '}
            <span className="welcome-name">{firstName}!</span>{' '}
            <span className="welcome-wave" aria-hidden="true">👋</span>
          </h1>
          <p>{t('dashboard.nextAdventureAwaits', 'Your next adventure awaits...')}</p>
        </section>

        {/* Top Row: Travel Highlights Slideshow + Calendar & Weather Stack */}
        <section className="dashboard-top-grid">
          {/* Travel Highlights Slideshow */}
          <article className="bento-card highlights-card">
            {/* Crossfade Background Slides */}
            <div className="highlights-slides" aria-hidden="true">
              {HIGHLIGHT_SLIDES.map((slide, idx) => {
                const nextIdx = (slideIndex + 1) % HIGHLIGHT_SLIDES.length;
                const prevIdx = (slideIndex - 1 + HIGHLIGHT_SLIDES.length) % HIGHLIGHT_SLIDES.length;
                const shouldRender = idx === slideIndex || idx === nextIdx || idx === prevIdx;
                if (!shouldRender) return null;
                return (
                  <img
                    key={slide.id}
                    src={slide.image}
                    alt={slide.name}
                    loading={idx === slideIndex ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={idx === slideIndex ? 'high' : 'low'}
                    className={`highlights-slide-img ${idx === slideIndex ? 'active' : ''}`}
                  />
                );
              })}
              <div className="highlights-overlay" />
            </div>

            {/* Card Header Overlay */}
            <header className="highlights-header">
              <div className="widget-heading">
                <span className="material-symbols-rounded highlights-star">star</span>
                <h2>{t('dashboard.travelHighlight', 'Travel Highlights')}</h2>
              </div>
              <Link to="/explore" className="widget-view-all">
                <span>{t('common.viewAll', 'View All')}</span>
                <span className="material-symbols-rounded">arrow_forward</span>
              </Link>
            </header>

            {/* Prev / Next Arrows */}
            <button
              type="button"
              className="slide-arrow slide-arrow--prev"
              onClick={handlePrevSlide}
              aria-label="Previous highlight"
            >
              <span className="material-symbols-rounded">chevron_left</span>
            </button>
            <button
              type="button"
              className="slide-arrow slide-arrow--next"
              onClick={handleNextSlide}
              aria-label="Next highlight"
            >
              <span className="material-symbols-rounded">chevron_right</span>
            </button>

            {/* Slide Foreground Content */}
            <div className="highlights-content">
              <h3 key={currentSlide.id} className="highlights-title">
                Discover the Magic of{' '}
                <span className="highlight-place">{currentSlide.name}</span>
              </h3>
              <p className="highlights-desc">{currentSlide.description}</p>
              <button
                type="button"
                className="highlights-cta-btn"
                onClick={() => navigate(currentSlide.route)}
              >
                <span>{t('dashboard.exploreNow', 'Explore Now')}</span>
                <span className="material-symbols-rounded">arrow_forward</span>
              </button>
            </div>

            {/* Slideshow Pagination Dots */}
            <div className="highlights-dots" role="tablist" aria-label="Travel highlights slides">
              {HIGHLIGHT_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === slideIndex}
                  aria-label={`Show ${slide.name}`}
                  className={`highlights-dot ${idx === slideIndex ? 'active' : ''}`}
                  onClick={() => setSlideIndex(idx)}
                />
              ))}
            </div>
          </article>

          {/* Right Column: Calendar + Weather */}
          <div className="dashboard-side-stack">
            <TravelCalendar />
            <WeatherCard />
          </div>
        </section>

        {/* Bottom Row: Upcoming Trips, Quick Actions (4 items), Your Travel Stats */}
        <section className="dashboard-bottom-grid">
          {/* 1. Upcoming Trips */}
          <article className="bento-card upcoming-trips-card">
            <header className="widget-header">
              <div className="widget-heading">
                <span className="material-symbols-rounded widget-title-icon">flight</span>
                <h2>{t('dashboard.upcomingTrips', 'Upcoming Trips')}</h2>
              </div>
              <Link to="/bookings" className="widget-view-all">
                <span>{t('common.viewAll', 'View All')}</span>
                <span className="material-symbols-rounded">arrow_forward</span>
              </Link>
            </header>

            {activeTrip ? (
              <div className="upcoming-trip-body">
                <div className="upcoming-trip-main">
                  <img
                    src={getTripImage(activeTrip)}
                    alt={activeTrip.destinationName || activeTrip.toCity || activeTrip.title}
                    className="upcoming-trip-thumb"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/hero-bg.webp';
                    }}
                  />
                  <div className="upcoming-trip-info">
                    <div className="upcoming-trip-title-row">
                      <h3>{activeTrip.destinationName || activeTrip.toCity || activeTrip.title}</h3>
                      <span className="trip-status-pill">Upcoming</span>
                    </div>
                    <p className="upcoming-trip-dates">
                      <span className="material-symbols-rounded">calendar_today</span>
                      <span>{formatDateRange(activeTrip.departureDate, activeTrip.returnDate)}</span>
                    </p>
                    <p className="upcoming-trip-meta">
                      <span className="material-symbols-rounded">group</span>
                      <span>
                        {activeTrip.travelers || 1}{' '}
                        {(activeTrip.travelers || 1) === 1 ? 'Traveler' : 'Travelers'}
                        {activeTrip.type ? ` • ${activeTrip.type}` : ''}
                      </span>
                    </p>
                    <button
                      type="button"
                      className="trip-details-btn"
                      onClick={() => navigate('/bookings')}
                    >
                      <span>{t('common.viewDetails', 'View Details')}</span>
                      <span className="material-symbols-rounded">arrow_forward</span>
                    </button>
                  </div>
                </div>

                {upcomingTrips.length > 1 && (
                  <div className="upcoming-trip-dots">
                    {upcomingTrips.slice(0, 5).map((trip, idx) => (
                      <button
                        key={trip.id || idx}
                        type="button"
                        aria-label={`View trip ${idx + 1}`}
                        className={`trip-dot ${idx === tripIndex ? 'active' : ''}`}
                        onClick={() => setTripIndex(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="upcoming-trip-empty">
                <div className="empty-trip-icon">
                  <span className="material-symbols-rounded">luggage</span>
                </div>
                <p className="empty-trip-title">No upcoming trips booked yet</p>
                <p className="empty-trip-sub">Plan your next getaway and view your itinerary here.</p>
                <button
                  type="button"
                  className="trip-details-btn"
                  onClick={() => navigate('/booking')}
                >
                  <span>{t('nav.bookTrip', 'Book a Trip')}</span>
                  <span className="material-symbols-rounded">arrow_forward</span>
                </button>
              </div>
            )}
          </article>

          {/* 2. Quick Actions (Plan with AI & Update Packing List removed) */}
          <article className="bento-card quick-actions-card">
            <header className="widget-header">
              <div className="widget-heading">
                <span className="material-symbols-rounded widget-title-icon">bolt</span>
                <h2>{t('dashboard.quickActions', 'Quick Actions')}</h2>
              </div>
            </header>

            <div className="quick-actions-grid">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="quick-action-tile"
                  onClick={() => navigate(action.route)}
                >
                  <span className="material-symbols-rounded quick-action-icon">{action.icon}</span>
                  <span className="quick-action-label">{action.label}</span>
                </button>
              ))}
            </div>
          </article>

          {/* 3. Your Travel Stats */}
          <article className="bento-card travel-stats-card">
            <header className="widget-header">
              <div className="widget-heading">
                <span className="material-symbols-rounded widget-title-icon">bar_chart</span>
                <h2>{t('dashboard.travelStats', 'Your Travel Stats')}</h2>
              </div>
              <select
                className="stats-period-select"
                value={statsPeriod}
                onChange={(e) => setStatsPeriod(e.target.value)}
                aria-label="Filter travel stats period"
              >
                <option value="year">This Year</option>
                <option value="all">All Time</option>
              </select>
            </header>

            <div className="travel-stats-body">
              <div className="stats-ring-wrap">
                <svg className="stats-ring-svg" viewBox="0 0 116 116" aria-hidden="true">
                  <defs>
                    <linearGradient id="travioStatsGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6A4CFF" />
                      <stop offset="100%" stopColor="#A855F7" />
                    </linearGradient>
                  </defs>
                  <circle
                    className="stats-ring-track"
                    cx="58"
                    cy="58"
                    r={ringRadius}
                    fill="none"
                    strokeWidth="10"
                  />
                  <circle
                    className="stats-ring-progress"
                    cx="58"
                    cy="58"
                    r={ringRadius}
                    fill="none"
                    strokeWidth="10"
                    stroke="url(#travioStatsGradient)"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 58 58)"
                  />
                </svg>
                <div className="stats-ring-center">
                  <span className="stats-ring-value">{displayTrips}</span>
                  <span className="stats-ring-label">Trips</span>
                </div>
              </div>

              <div className="stats-metrics-list">
                <div className="stats-metric-row">
                  <span className="material-symbols-rounded stats-metric-icon">flight</span>
                  <div>
                    <div className="stats-metric-num">{displayCountries}</div>
                    <div className="stats-metric-name">Countries</div>
                  </div>
                </div>
                <div className="stats-metric-row">
                  <span className="material-symbols-rounded stats-metric-icon">location_on</span>
                  <div>
                    <div className="stats-metric-num">{displayDestinations}</div>
                    <div className="stats-metric-name">Destinations</div>
                  </div>
                </div>
                <div className="stats-metric-row">
                  <span className="material-symbols-rounded stats-metric-icon stats-star-icon">star</span>
                  <div>
                    <div className="stats-metric-num">{displayRating}</div>
                    <div className="stats-metric-name">Avg Rating</div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
