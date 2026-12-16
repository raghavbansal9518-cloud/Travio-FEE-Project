import { useState, useMemo, useEffect, useRef } from 'react';
import Header from '../components/common/Header';
import { Link, useNavigate } from 'react-router-dom';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { printTicketVoucher, downloadTicketVoucher } from '../utils/ticketExportUtils';
import BookingTicketModal from '../components/booking/BookingTicketModal';
import CancelBookingModal from '../components/booking/CancelBookingModal';
import { calculateGstBreakdown, getBookingTotal } from '../utils/bookingUtils';
import { getOptimizedCardImage } from '../utils/imageUtils';
import '../styles/BookingsPage.css';

// Resolve the visual and ticket labels shared by each transport category.
const getCategoryMeta = (rawType = '') => {
  const type = String(rawType).toUpperCase();
  switch (type) {
    case 'FLIGHT':
      return {
        label: 'Flight',
        icon: 'flight_takeoff',
        badgeClass: 'badge-flight',
        headerClass: 'ticket-header-flight',
        brandTitle: 'TRAVIO AIRWAYS • BOARDING PASS',
        serviceLabel: 'FLIGHT / AIRLINE',
        allocationLabel: 'SEAT / CLASS'
      };
    case 'TRAIN':
      return {
        label: 'Train',
        icon: 'directions_subway',
        badgeClass: 'badge-train',
        headerClass: 'ticket-header-train',
        brandTitle: 'IRCTC / TRAVIO • E-RESERVATION SLIP',
        serviceLabel: 'TRAIN NAME & NUMBER',
        allocationLabel: 'COACH & BERTH'
      };
    case 'HOTEL':
    case 'STAY':
      return {
        label: 'Luxury Stay',
        icon: 'hotel',
        badgeClass: 'badge-hotel',
        headerClass: 'ticket-header-hotel',
        brandTitle: 'TRAVIO LUXURY RETREATS • STAY VOUCHER',
        serviceLabel: 'PROPERTY / RESORT',
        allocationLabel: 'ROOM & GUESTS'
      };
    case 'BUS':
      return {
        label: 'Intercity Bus',
        icon: 'directions_bus',
        badgeClass: 'badge-bus',
        headerClass: 'ticket-header-bus',
        brandTitle: 'TRAVIO EXPRESS COACH • BOARDING PASS',
        serviceLabel: 'OPERATOR & COACH',
        allocationLabel: 'SEAT ALLOCATION'
      };
    case 'CAB':
      return {
        label: 'Chauffeur Cab',
        icon: 'local_taxi',
        badgeClass: 'badge-cab',
        headerClass: 'ticket-header-cab',
        brandTitle: 'TRAVIO CHAUFFEUR • TRIP RECEIPT',
        serviceLabel: 'VEHICLE MODEL',
        allocationLabel: 'CAPACITY / SEATING'
      };
    case 'EXPERIENCE':
      return {
        label: 'Experience Pass',
        icon: 'confirmation_number',
        badgeClass: 'badge-experience',
        headerClass: 'ticket-header-experience',
        brandTitle: 'TRAVIO VIP EXPERIENCES • ACTIVITY PASS',
        serviceLabel: 'ATTRACTION / TOUR',
        allocationLabel: 'PASS ALLOCATION'
      };
    default:
      return {
        label: 'Travel Package',
        icon: 'luggage',
        badgeClass: 'badge-trip',
        headerClass: 'ticket-header-trip',
        brandTitle: 'TRAVIO VERIFIED TRAVEL PASS',
        serviceLabel: 'PACKAGE TITLE',
        allocationLabel: 'TRAVELERS ALLOCATION'
      };
  }
};

// Render confirmed bookings by default with separate history and filter views.
export default function BookingsPage({ embedded = false, onBookNewTrip }) {
  const navigate = useNavigate();
  const {
    bookings: rawBookings,
    bookingStorageError,
    refreshBookings,
    cancelBooking,
    deleteBooking,
    showToast
  } = useTravel();
  const { t, formatDate } = useLanguage();
  const bookings = useMemo(() => (Array.isArray(rawBookings) ? rawBookings : []), [rawBookings]);

  const [activeTab, setActiveTab] = useState('confirmed'); // 'all' | 'confirmed' | 'cancelled'
  const [selectedCategory, setSelectedCategory] = useState('all'); // 'all' | 'FLIGHT' | 'TRAIN' | 'HOTEL' | 'BUS' | 'CAB' | 'EXPERIENCE'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [cancellationTarget, setCancellationTarget] = useState(null);
  const downloadTimerRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current) clearTimeout(downloadTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleDownloadTicket = (ticket) => {
    try {
      downloadTicketVoucher(ticket);
      setDownloadSuccess(true);
      if (downloadTimerRef.current) clearTimeout(downloadTimerRef.current);
      downloadTimerRef.current = setTimeout(() => setDownloadSuccess(false), 2500);
    } catch (e) {
      console.error('Download ticket error:', e);
    }
  };

  // Refresh on route entry and focus so persisted changes from other tabs are visible.
  useEffect(() => {
    if (!refreshBookings) return undefined;
    try {
      refreshBookings();
    } catch (error) {
      showToast(t('Could not refresh bookings: {message}', { message: error.message || t('storage is unavailable') }), 'error');
    }
    // Re-read persisted records when the user returns to this browser tab.
    const refreshOnFocus = () => {
      try {
        refreshBookings();
      } catch (error) {
        showToast(t('Could not refresh bookings: {message}', { message: error.message || t('storage is unavailable') }), 'error');
      }
    };
    window.addEventListener('focus', refreshOnFocus);
    return () => window.removeEventListener('focus', refreshOnFocus);
  }, [refreshBookings, showToast, t]);

  // Apply status, category, and search filters to the latest shared booking list.
  const filteredBookings = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();
    return (bookings || []).filter((b) => {
      if (!b) return false;
      // 1. Status Filter
      const isConfirmed = String(b.status || '').toLowerCase() === 'confirmed';
      const isCancelled = String(b.status || '').toLowerCase() === 'cancelled';
      if (activeTab === 'confirmed' && !isConfirmed) return false;
      if (activeTab === 'cancelled' && !isCancelled) return false;

      // 2. Category Filter
      if (selectedCategory !== 'all') {
        const itemType = String(b.type || '').toUpperCase();
        if (selectedCategory === 'HOTEL' && (itemType === 'HOTEL' || itemType === 'STAY')) {
          // match
        } else if (itemType !== selectedCategory) {
          return false;
        }
      }

      // 3. Search Query Filter
      if (search) {
        const matchesTitle = String(b.title || '').toLowerCase().includes(search);
        const matchesDest = String(b.destinationName || '').toLowerCase().includes(search);
        const matchesOrigin = String(b.origin || '').toLowerCase().includes(search);
        const matchesCarrier = String(b.carrier || '').toLowerCase().includes(search);
        const matchesRef = String(b.id || '').toLowerCase().includes(search);
        const matchesSeats = String(b.seats || '').toLowerCase().includes(search);
        if (!matchesTitle && !matchesDest && !matchesOrigin && !matchesCarrier && !matchesRef && !matchesSeats) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, activeTab, selectedCategory, searchQuery]);

  // Calculate dashboard totals together to avoid repeated list scans.
  const { confirmedCount, cancelledCount, totalInvestment } = bookings.reduce((summary, booking) => {
    if (!booking) return summary;
    const status = String(booking.status || '').toLowerCase();
    if (status === 'confirmed') {
      summary.confirmedCount += 1;
      summary.totalInvestment += Number(booking.totalCost) || Number(booking.amountPaid) || Number(booking.price) || 0;
    } else if (status === 'cancelled' || status === 'canceled') {
      summary.cancelledCount += 1;
    }
    return summary;
  }, { confirmedCount: 0, cancelledCount: 0, totalInvestment: 0 });
  const { baseFare: baseFareTotal, gstAmount: gstTotal } = calculateGstBreakdown(totalInvestment);

  // Copy a booking reference to the clipboard and notify the user.
  const handleCopyRef = (refId) => {
    if (!refId) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(refId);
      setCopiedRef(true);
      showToast?.(t('Reference #{id} copied to clipboard! 📋', { id: refId }), 'info');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedRef(false), 2400);
    }
  };

  return (
    <div className={`bookings-page-root ${embedded ? "embedded-bookings-view" : ""}`}>
      {!embedded && <Header />}

      {bookingStorageError && (
        <div
          role="alert"
          style={{
            margin: '16px 5%',
            padding: '12px 16px',
            border: '1px solid rgba(248, 113, 113, 0.45)',
            borderRadius: '12px',
            background: 'rgba(127, 29, 29, 0.22)',
            color: '#fecaca',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <span>{t('Booking data could not be synchronized: {error}', { error: bookingStorageError })}</span>
          <button
            type="button"
            onClick={() => {
              try {
                refreshBookings?.();
              } catch (error) {
                showToast(t('Could not refresh bookings: {message}', { message: error.message || t('storage is unavailable') }), 'error');
              }
            }}
            style={{
              border: '1px solid rgba(248, 113, 113, 0.5)',
              borderRadius: '8px',
              padding: '6px 10px',
              color: '#fff',
              background: 'rgba(127, 29, 29, 0.4)',
              cursor: 'pointer'
            }}
          >
            {t('Retry')}
          </button>
        </div>
      )}

      {/* Cinematic Hero Section */}
      <div className="bookings-hero-banner">
        <div className="bookings-hero-left">
          <div className="bookings-hero-avatar">
            <span className="material-symbols-rounded">luggage</span>
          </div>
          <div>
            <div className="bookings-title-row">
              <h1 className="bookings-main-title">{t('booking.myBookings', 'My Booked Journeys')}</h1>
              <span className="bookings-active-counter">
                {confirmedCount === 1
                  ? t('{count} Confirmed Trip', { count: confirmedCount })
                  : t('{count} Confirmed Trips', { count: confirmedCount })}
              </span>
            </div>
            <p className="bookings-hero-desc">
              {t('Track live airline boarding passes, IRCTC rail reservations, luxury villa vouchers, and verified activities in real-time.')}
            </p>
          </div>
        </div>

        <div>
          {onBookNewTrip ? (
            <button
              type="button"
              onClick={onBookNewTrip}
              className="btn-book-new-trip"
              style={{ cursor: 'pointer', border: 'none' }}
            >
              <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>
                airplane_ticket
              </span>
              <span>{t('phrases.Book New Trip', 'Book New Trip')}</span>
            </button>
          ) : (
            <Link to="/booking" className="btn-book-new-trip">
              <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>
                airplane_ticket
              </span>
              <span>{t('phrases.Book New Trip', 'Book New Trip')}</span>
            </Link>
          )}
        </div>
      </div>

      <div style={{ padding: embedded ? '0' : '0 5%' }}>
        {/* KPI Summary Cards */}
        <div className="bookings-kpi-grid">
          <div className="bookings-kpi-card">
            <div className="kpi-icon-wrap" style={{ background: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8' }}>
              <i className="fa-solid fa-plane-departure"></i>
            </div>
            <div>
              <span className="kpi-label">{t('Total Bookings', 'Total Bookings')}</span>
              <div className="kpi-value" style={{ color: 'var(--text-dark, #fff)' }}>
                {bookings.length}
              </div>
            </div>
          </div>

          <div className="bookings-kpi-card">
            <div className="kpi-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <span className="kpi-label">{t('Active / Confirmed', 'Active / Confirmed')}</span>
              <div className="kpi-value" style={{ color: '#10b981' }}>
                {confirmedCount}
              </div>
            </div>
          </div>

          <div className="bookings-kpi-card">
            <div className="kpi-icon-wrap" style={{ background: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' }}>
              <i className="fa-solid fa-receipt"></i>
            </div>
            <div>
              <span className="kpi-label">{t('Total Package Value', 'Total Package Value')}</span>
              <div className="kpi-value" style={{ color: 'var(--text-dark, #fff)' }}>
                ₹{totalInvestment.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="bookings-kpi-card">
            <div className="kpi-icon-wrap" style={{ background: 'rgba(244, 63, 94, 0.12)', color: '#f43f5e' }}>
              <i className="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <span className="kpi-label">{t('Travio Guarantee')}</span>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f43f5e', marginTop: '4px' }}>
                {t('100% Verified Passes', '100% Verified Passes')}
              </div>
            </div>
          </div>
        </div>

        {/* Total Bill & Financial Breakdown Bar */}
        <div className="bookings-financial-summary">
          <div className="financial-summary-info">
            <div className="financial-summary-icon">
              <i className="fa-solid fa-file-invoice-dollar"></i>
            </div>
            <div>
              <span className="financial-summary-sublabel">
                {t('phrases.Total Expense Summary', 'Total Expense & Invoice Summary')}
              </span>
              <div className="financial-summary-stats-row">
                <span className="financial-stat-pill">
                  {t('phrases.Total Bill', 'Total Bill')}: <strong>₹{totalInvestment.toLocaleString('en-IN')}</strong>
                </span>
                <span className="financial-stat-pill sub">
                  {t('Base Fares')}: <strong>₹{baseFareTotal.toLocaleString('en-IN')}</strong>
                </span>
                <span className="financial-stat-pill sub">
                  {t('GST (18%):')} <strong style={{ color: '#10b981' }}>₹{gstTotal.toLocaleString('en-IN')}</strong>
                </span>
              </div>
            </div>
          </div>
          <div className="financial-summary-badge">
            <i className="fa-solid fa-circle-check"></i>
            <span>{t('100% Tax Invoiced', '100% Tax Invoiced')}</span>
          </div>
        </div>

        {/* Filter Navigation Panel */}
        <div className="bookings-controls-panel">
          <div className="bookings-filter-tabs-row">
            {/* Status Tabs */}
            <div className="status-tabs-group">
              <button
                type="button"
                className={`status-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                {t('phrases.All Trips', 'All Trips')} ({bookings.length})
              </button>
              <button
                type="button"
                className={`status-tab-btn ${activeTab === 'confirmed' ? 'confirmed-active' : ''}`}
                onClick={() => setActiveTab('confirmed')}
              >
                {t('phrases.Confirmed', 'Confirmed')} ({confirmedCount})
              </button>
              <button
                type="button"
                className={`status-tab-btn ${activeTab === 'cancelled' ? 'cancelled-active' : ''}`}
                onClick={() => setActiveTab('cancelled')}
              >
                {t('phrases.Cancelled', 'Cancelled')} ({cancelledCount})
              </button>
            </div>

            {/* Quick Search */}
            <div className="search-bookings-box">
              <span className="material-symbols-rounded">search</span>
              <input
                type="text"
                placeholder={t('phrases.Search by city, airline, PNR...', 'Search by city, airline, PNR...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>
                    close
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Category Chips Bar */}
          <div className="category-pills-row">
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              <span>🌐 {t('phrases.All Modes', 'All Modes')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'FLIGHT' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('FLIGHT')}
            >
              <span>✈️ {t('transport.flights', 'Flights')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'TRAIN' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('TRAIN')}
            >
              <span>🚆 {t('transport.trains', 'Trains')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'HOTEL' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('HOTEL')}
            >
              <span>🏨 {t('booking.stays', 'Stays & Villas')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'BUS' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('BUS')}
            >
              <span>🚌 {t('transport.buses', 'Intercity Buses')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'CAB' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('CAB')}
            >
              <span>🚕 {t('phrases.Cabs', 'Cabs & Taxis')}</span>
            </button>
            <button
              type="button"
              className={`category-filter-chip ${selectedCategory === 'EXPERIENCE' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('EXPERIENCE')}
            >
              <span>🎟️ {t('booking.activities', 'Experiences')}</span>
            </button>
          </div>
        </div>

        {/* Bookings List */}
        {bookings.length === 0 ? (
          <div className="bookings-empty-state">
            <div className="empty-state-icon-bubble">
              <span className="material-symbols-rounded">travel_explore</span>
            </div>
            <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-dark, #fff)', fontSize: '1.6rem', fontWeight: 800 }}>
              {t('phrases.No Trips Booked Yet', 'No Trips Booked Yet')}
            </h3>
            <p style={{ color: 'var(--text-muted, #94a3b8)', marginBottom: '2rem', fontSize: '1rem', lineHeight: '1.6' }}>
              {t("You haven't locked any itineraries yet. Compare live flights, high-speed rail, or boutique villas across India & the globe!")}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {onBookNewTrip ? (
                <button
                  type="button"
                  onClick={onBookNewTrip}
                  className="btn-book-new-trip"
                  style={{ cursor: 'pointer', border: 'none' }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>
                    airplane_ticket
                  </span>
                  <span>{t('Book Flight, Train or Villa')}</span>
                </button>
              ) : (
                <Link to="/booking" className="btn-book-new-trip">
                  <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>
                    airplane_ticket
                  </span>
                  <span>{t('Book Flight, Train or Villa')}</span>
                </Link>
              )}
              <Link
                to="/wishlist"
                style={{
                  padding: '10px 20px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-dark, #fff)',
                  borderRadius: '24px',
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '13px',
                  border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <i className="fa-solid fa-heart" style={{ color: '#f43f5e' }}></i>
                <span>{t('View Wishlist')}</span>
              </Link>
            </div>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted, #94a3b8)' }}>
            <span className="material-symbols-rounded" style={{ fontSize: '3rem', opacity: 0.5 }}>
              filter_alt_off
            </span>
            <p style={{ fontSize: '1.1rem', marginTop: '1rem' }}>{t('No trips match this filter or search query.')}</p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              style={{
                marginTop: '0.5rem',
                background: 'rgba(56, 189, 248, 0.1)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                padding: '6px 16px',
                borderRadius: '16px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600
              }}
            >
              {t('Reset Filters')}
            </button>
          </div>
        ) : (
          <div className="bookings-list-container">
            {filteredBookings.map((b) => {
              const meta = getCategoryMeta(b.type);
              const isConfirmed = String(b.status || '').toLowerCase() === 'confirmed';
              const isStay = b.type === 'HOTEL' || b.type === 'STAY';

              return (
                <div key={b.id} className="booking-item-card">
                  {/* Media Thumbnail */}
                  <div className="booking-card-media">
                    <img
                      src={getOptimizedCardImage(
                        b.destinationImage ||
                        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
                        520
                      )}
                      alt={b.destinationName || b.title}
                      className="booking-card-img"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80';
                      }}
                    />
                    {/* Category Badge Overlay */}
                    <div className={`booking-type-badge-overlay ${meta.badgeClass}`}>
                      <span className="material-symbols-rounded" style={{ fontSize: '14px' }}>
                        {meta.icon}
                      </span>
                      <span>{t(meta.label)}</span>
                    </div>

                    <div className="booking-flag-overlay">
                      {b.destinationFlag || '🌍'} {t(b.destinationName || 'India')}
                    </div>
                  </div>

                  {/* Information Body */}
                  <div className="booking-card-info-col">
                    <div className="booking-title-bar">
                      <h3 className="booking-title-text">{t(b.title || b.destinationName)}</h3>
                      <span
                        className={`booking-status-tag ${
                          isConfirmed
                            ? 'status-tag-confirmed'
                            : ['cancelled', 'canceled'].includes(String(b.status || '').toLowerCase())
                              ? 'status-tag-cancelled'
                              : ''
                        }`}
                      >
                        {t(b.status)}
                      </span>
                      <span className="booking-ref-code">{t('REF:')} {b.pnr || b.bookingRef || b.id}</span>
                    </div>

                    {/* Route Line */}
                    <div className="booking-route-line">
                      {isStay ? (
                        <>
                          <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>
                            location_on
                          </span>
                          <span>{t(b.origin || b.destinationName)}</span>
                        </>
                      ) : (
                        <>
                          <span>{t(b.origin)}</span>
                          <span className="booking-route-arrow">&rarr;</span>
                          <span>{t(b.destinationName)}</span>
                        </>
                      )}
                    </div>

                    {/* Attributes Grid */}
                    <div className="booking-attrs-row">
                      {/* Dates */}
                      <div className="booking-attr-item">
                        <i className="fa-regular fa-calendar" style={{ color: '#38bdf8' }}></i>
                        <span>
                          <strong>{formatDate(b.departureDate) || b.departureDate}</strong>
                          {b.returnDate && b.returnDate !== b.departureDate ? ` ➔ ${formatDate(b.returnDate) || b.returnDate}` : ''}
                          {b.durationDays > 1 ? ` (${b.durationDays} ${t('Days')})` : ''}
                        </span>
                      </div>

                      {/* Timings */}
                      {b.time && (
                        <div className="booking-attr-item">
                          <span className="material-symbols-rounded" style={{ color: '#10b981' }}>
                            schedule
                          </span>
                          <span>
                            <strong>{t(b.time)}</strong>
                          </span>
                        </div>
                      )}

                      {/* Seat Allocation */}
                      {b.seats && (
                        <div className="booking-attr-item">
                          <span className="material-symbols-rounded" style={{ color: '#fbbf24' }}>
                            airline_seat_recline_extra
                          </span>
                          <span>{t(b.seats)}</span>
                        </div>
                      )}

                      {/* Travelers */}
                      {b.travelers > 0 && (
                        <div className="booking-attr-item">
                          <i className="fa-solid fa-user-group" style={{ color: '#a855f7' }}></i>
                          <span>
                            {b.travelers} {b.travelers === 1 ? t('Traveler') : t('Travelers')}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Notes & Amenities Callout */}
                    {b.specialNotes && (
                      <div className="booking-notes-callout">
                        <span>{t(b.specialNotes)}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions & Price Column */}
                  <div className="booking-card-action-col">
                    <div className="booking-pricing-box">
                      <span className="pricing-label-tiny">{t('Total Bill (Incl. GST)')}</span>
                      <div className="pricing-grand-total">₹{getBookingTotal(b).toLocaleString('en-IN')}</div>
                      <span style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '2px', display: 'block' }}>
                        {t('Base:')} ₹{calculateGstBreakdown(getBookingTotal(b)).baseFare.toLocaleString('en-IN')} + {t('GST 18%')}
                      </span>
                    </div>

                    <div className="booking-action-btns-row">
                      {/* Digital E-Ticket Pass Modal Trigger */}
                      <button
                        type="button"
                        className="btn-open-ticket"
                        onClick={() => setSelectedTicket(b)}
                        disabled={!isConfirmed}
                        title={t('View & Print Official E-Ticket Pass')}
                      >
                        <i className="fa-solid fa-ticket"></i>
                        <span>{t('E-Ticket')}</span>
                      </button>

                      {/* Journal Memory Link */}
                      <button
                        type="button"
                        className="btn-dest-explore"
                        style={{
                          background: 'rgba(192, 132, 252, 0.12)',
                          color: '#c084fc',
                          borderColor: 'rgba(192, 132, 252, 0.3)'
                        }}
                        onClick={() => navigate(`/journal?new=true&tripId=${encodeURIComponent(b.id)}&destination=${encodeURIComponent(b.destinationName || b.title)}`)}
                        title={t('Write a travel story for this trip in your Journal')}
                      >
                        <span className="material-symbols-rounded" style={{ fontSize: '15px' }}>menu_book</span>
                        <span>{t('Journal')}</span>
                      </button>

                      {/* Destination Explore Link */}
                      {b.destinationId && (
                        <button
                          type="button"
                          className="btn-dest-explore"
                          onClick={() => navigate(`/destination/${b.destinationId}`)}
                          title={t('Explore destination guide & highlights')}
                        >
                          {t('Guide')}
                        </button>
                      )}

                      {/* Cancel / Delete Record */}
                      {isConfirmed ? (
                        <button
                          type="button"
                          className="btn-cancel-trip"
                          onClick={() => setCancellationTarget(b)}
                          title={t('Cancel Trip Reservation & View Refund Policy')}
                        >
                          {t('Cancel')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-remove-record"
                          onClick={() => deleteBooking(b.id)}
                          title={t('Remove Archived Record')}
                        >
                          {t('Delete')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BookingTicketModal
        ticket={selectedTicket}
        meta={selectedTicket ? getCategoryMeta(selectedTicket.type) : null}
        onClose={() => setSelectedTicket(null)}
        onPrint={printTicketVoucher}
        onDownload={handleDownloadTicket}
        onOpenJournal={(ticket) => {
          const tripId = ticket.id;
          const dest = ticket.destinationName || ticket.title;
          setSelectedTicket(null);
          navigate(`/journal?new=true&tripId=${encodeURIComponent(tripId)}&destination=${encodeURIComponent(dest)}`);
        }}
        onCopyRef={handleCopyRef}
        copiedRef={copiedRef}
        downloadSuccess={downloadSuccess}
      />

      <CancelBookingModal
        booking={cancellationTarget}
        onClose={() => setCancellationTarget(null)}
        onConfirm={cancelBooking}
        showToast={showToast}
      />
    </div>
  );
}
