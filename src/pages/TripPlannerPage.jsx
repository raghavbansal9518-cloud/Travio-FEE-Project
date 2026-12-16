import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/common/Header';
import BankOtpModal from '../components/booking/BankOtpModal';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { getCurrentUser, isAuthenticatedSession } from '../services/userProfileService';
import { getTodayDate } from '../utils/dateUtils';
import {
  TRIP_PROMO_CODES,
  calculateTripTotals,
  computeTripItemTotal
} from '../utils/tripPlanUtils';
import '../styles/TripPlanner.css';
import '../styles/BookingCheckout.css';

const FALLBACK_ITEM_IMG = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80';

export default function TripPlannerPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const {
    tripPlan,
    updateTripPlanDetails,
    updateTripItem,
    removeTripItem,
    clearTripPlan,
    addBooking,
    showToast
  } = useTravel();

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMsg, setPromoMsg] = useState('');

  const activeUser = getCurrentUser();
  const isSignedIn = isAuthenticatedSession() && Boolean(activeUser);

  const [passengerForm, setPassengerForm] = useState(() => ({
    fullName: activeUser?.name || '',
    email: activeUser?.email || '',
    phone: String(activeUser?.phone || '').replace(/\D/g, '').slice(-10)
  }));
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [checkoutError, setCheckoutError] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [confirmedTripRef, setConfirmedTripRef] = useState(null);

  const items = Array.isArray(tripPlan?.items) ? tripPlan.items : [];
  const totals = calculateTripTotals(tripPlan, appliedPromo);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoMsg('');
      return;
    }
    if (TRIP_PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoMsg(t('Applied {code} (-₹{amount})', { code, amount: TRIP_PROMO_CODES[code].toLocaleString('en-IN') }));
    } else {
      setPromoMsg(t('Invalid code. Try TRAVIO500 or SWISS1000.'));
    }
  };

  const handleStartCheckout = (e) => {
    e.preventDefault();
    setCheckoutError('');

    if (items.length === 0) {
      setCheckoutError(t('Add at least one hotel, activity, or transport item first.'));
      return;
    }
    if (!isSignedIn) {
      navigate('/auth', { state: { from: location } });
      return;
    }
    if (!passengerForm.fullName.trim() || passengerForm.fullName.trim().length < 3) {
      setCheckoutError(t('Please enter your full name (at least 3 characters).'));
      return;
    }
    if (!passengerForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passengerForm.email.trim())) {
      setCheckoutError(t('Please enter a valid email address.'));
      return;
    }
    if (!/^\d{10}$/.test(String(passengerForm.phone || '').replace(/\D/g, ''))) {
      setCheckoutError(t('Please enter a valid 10-digit phone number.'));
      return;
    }

    setShowOtpModal(true);
  };

  const handleOtpSuccess = () => {
    setShowOtpModal(false);
    const pnr = `TRV-TRIP-${Math.floor(100000 + Math.random() * 900000)}`;
    const destLabel = tripPlan.destinationName || items[0]?.destinationName || 'Custom Multi-City Trip';
    const itineraryItems = items.map((item) => ({
      uid: item.uid,
      category: item.category,
      title: item.title,
      provider: item.provider,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      nights: item.nights,
      rooms: item.rooms,
      lineTotal: computeTripItemTotal(item, tripPlan)
    }));

    const confirmed = addBooking({
      id: `booking-trip-${Date.now()}`,
      pnr,
      bookingRef: pnr,
      type: 'PACKAGE',
      title: `${destLabel} Unified Trip Itinerary`,
      carrier: `Travio Unified Planner • ${items.length} Service${items.length > 1 ? 's' : ''}`,
      origin: 'Confirmed Itinerary',
      destinationId: tripPlan.destinationId || undefined,
      destinationName: destLabel,
      destinationCountry: tripPlan.country || destLabel,
      destinationFlag: tripPlan.flag || '🗺️',
      destinationImage: tripPlan.heroImage || items[0]?.image || FALLBACK_ITEM_IMG,
      departureDate: tripPlan.startDate || getTodayDate(),
      durationDays: tripPlan.durationDays || 5,
      duration: `${tripPlan.durationDays || 5} Days / ${Math.max(1, (tripPlan.durationDays || 5) - 1)} Nights`,
      travelers: tripPlan.travelers || 2,
      seats: `${tripPlan.travelers || 2} Traveler(s) • ${items.length} Included Service(s)`,
      passenger: {
        fullName: passengerForm.fullName.trim(),
        email: passengerForm.email.trim(),
        phone: passengerForm.phone.trim()
      },
      paymentMethod: `Simulated ${paymentMode}`,
      simulatedPayment: true,
      subtotal: totals.subtotal,
      taxes: totals.taxes,
      promoDiscount: totals.discount,
      amountPaid: totals.grandTotal,
      totalCost: totals.grandTotal,
      itineraryItems,
      specialNotes: `Unified itinerary (${items.map((i) => i.title).join(' + ')}). Simulated checkout demo.`
    });

    clearTripPlan();
    setConfirmedTripRef({
      pnr: confirmed.pnr || pnr,
      title: confirmed.title,
      total: totals.grandTotal,
      count: itineraryItems.length
    });
    showToast(t('Combined trip confirmed! Ref: {ref}', { ref: confirmed.pnr || pnr }), 'success');
  };

  return (
    <div className="trip-planner-root">
      <Header />

      <div className="trip-planner-hero">
        <div className="trip-planner-hero-left">
          <span className="hero-tag" style={{ width: 'fit-content', marginBottom: 0 }}>
            <i className="fa-solid fa-layer-group"></i> {t('UNIFIED TRIP BUILDER')}
          </span>
          <h1 className="trip-planner-title">
            {tripPlan.destinationName
              ? t('{name} Trip Itinerary', { name: t(tripPlan.destinationName) })
              : t('Your Unified Trip Itinerary')}
          </h1>
          <p className="trip-planner-subtitle">
            {t('Combine hotels, activities, sightseeing experiences, and transport into one cohesive trip and review itemized pricing before confirming.')}
          </p>
        </div>

        <div className="trip-planner-actions">
          {tripPlan.destinationId && (
            <Link to={`/destination/${tripPlan.destinationId}`} className="trip-quick-link-chip">
              <i className="fa-solid fa-compass"></i>
              <span>{t('Back to')} {t(tripPlan.destinationName)}</span>
            </Link>
          )}
          <Link to="/bookings" className="btn-my-bookings-trigger" style={{ padding: '10px 18px', borderRadius: '999px', textDecoration: 'none' }}>
            <i className="fa-solid fa-suitcase-rolling"></i>
            <span>{t('nav.myBookings', 'My Bookings')}</span>
          </Link>
        </div>
      </div>

      {confirmedTripRef && (
        <div style={{ maxWidth: '1360px', margin: '1.5rem auto 0', padding: '0 5%' }}>
          <div
            role="status"
            style={{
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '18px',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div>
              <strong style={{ color: '#34d399', fontSize: '1.05rem', display: 'block' }}>
                {t('Combined Trip Confirmed')} ({confirmedTripRef.pnr})
              </strong>
              <span style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>
                {t(confirmedTripRef.title)} ({confirmedTripRef.count} {t('services')} • {t('Total')} ₹{confirmedTripRef.total.toLocaleString('en-IN')}) — {t('saved to My Bookings')}.
              </span>
            </div>
            <Link to="/bookings" className="btn-primary" style={{ textDecoration: 'none' }}>
              <span>{t('View E-Ticket in My Bookings')}</span>
              <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </div>
        </div>
      )}

      <div className="trip-planner-body">
        <section className="trip-glass-card" aria-label={t('Trip Configuration and Selected Services')}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
            {t('Trip Dates & Travelers')}
          </h2>

          <div className="trip-meta-bar">
            <div className="trip-meta-field">
              <label htmlFor="trip-start-date">{t('Start Date')}</label>
              <input
                id="trip-start-date"
                type="date"
                min={getTodayDate()}
                value={tripPlan.startDate || getTodayDate()}
                onChange={(e) => updateTripPlanDetails({ startDate: e.target.value })}
              />
            </div>

            <div className="trip-meta-field">
              <label htmlFor="trip-duration-days">{t('Duration (Days)')}</label>
              <select
                id="trip-duration-days"
                value={tripPlan.durationDays || 5}
                onChange={(e) => updateTripPlanDetails({ durationDays: Number(e.target.value) })}
              >
                <option value={3}>{t('3 Days / 2 Nights')}</option>
                <option value={5}>{t('5 Days / 4 Nights')}</option>
                <option value={7}>{t('7 Days / 6 Nights')}</option>
                <option value={10}>{t('10 Days / 9 Nights')}</option>
                <option value={14}>{t('14 Days / 13 Nights')}</option>
              </select>
            </div>

            <div className="trip-meta-field">
              <label htmlFor="trip-travelers">{t('Travelers')}</label>
              <select
                id="trip-travelers"
                value={tripPlan.travelers || 2}
                onChange={(e) => updateTripPlanDetails({ travelers: Number(e.target.value) })}
              >
                <option value={1}>{t('dashboard.oneTraveler', '1 Traveler')}</option>
                <option value={2}>{t('dashboard.twoTravelers', '2 Travelers')}</option>
                <option value={3}>{t('dashboard.threeTravelers', '3 Travelers')}</option>
                <option value={4}>{t('dashboard.fourTravelers', '4 Travelers')}</option>
                <option value={6}>{t('6 Travelers')}</option>
              </select>
            </div>
          </div>

          <div className="trip-quick-links">
            <Link to="/explore" className="trip-quick-link-chip">
              <i className="fa-solid fa-plus"></i> {t('Add Destination Highlights')}
            </Link>
            <Link to="/hotels" className="trip-quick-link-chip">
              <i className="fa-solid fa-hotel"></i> {t('Add Hotel Stay')}
            </Link>
            <Link to="/activities" className="trip-quick-link-chip">
              <i className="fa-solid fa-person-hiking"></i> {t('Add Activities')}
            </Link>
            <Link to="/flights" className="trip-quick-link-chip">
              <i className="fa-solid fa-plane"></i> {t('Add Transport')}
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="trip-empty-box">
              <span className="material-symbols-rounded" style={{ fontSize: '48px', color: '#8b5cf6', marginBottom: '12px' }}>
                luggage
              </span>
              <h3 style={{ margin: '0 0 8px', color: '#ffffff', fontSize: '1.2rem' }}>
                {t('Your Trip Itinerary Is Empty')}
              </h3>
              <p style={{ margin: '0 auto 1.25rem', maxWidth: '460px', color: '#94a3b8', fontSize: '0.92rem' }}>
                {t('Explore any destination (such as Switzerland or Bali) or browse Hotels, Activities, and Flights and click "Add to Trip" to assemble one unified itinerary.')}
              </p>
              <Link to="/explore" className="btn-primary" style={{ textDecoration: 'none' }}>
                <span>{t('dashboard.exploreDestinations', 'Explore Destinations')}</span>
                <i className="fa-solid fa-arrow-right"></i>
              </Link>
            </div>
          ) : (
            <div className="trip-items-list">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                <strong style={{ color: '#e2e8f0' }}>{t('{count} Selected Services', { count: items.length })}</strong>
                <button
                  type="button"
                  onClick={clearTripPlan}
                  className="trip-remove-btn"
                >
                  <i className="fa-solid fa-trash-can"></i>
                  <span>{t('common.clearAll', 'Clear All')}</span>
                </button>
              </div>

              {items.map((item) => {
                const isHotel = item.category === 'HOTEL';
                const lineTotal = computeTripItemTotal(item, tripPlan);
                return (
                  <article key={item.uid} className="trip-service-row">
                    <img
                      src={item.image || FALLBACK_ITEM_IMG}
                      alt={t(item.title)}
                      className="trip-service-thumb"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_ITEM_IMG;
                      }}
                    />

                    <div className="trip-service-info">
                      <span className="trip-service-cat">{t(item.category)}</span>
                      <h3 className="trip-service-title">{t(item.title)}</h3>
                      <p className="trip-service-meta">
                        {t(item.provider)}{item.location ? ` • ${t(item.location)}` : ''}{item.duration ? ` • ${t(item.duration)}` : ''}
                      </p>
                      <p className="trip-service-meta" style={{ color: '#cbd5e1' }}>
                        {t('Unit Rate')}: ₹{Number(item.unitPrice || 0).toLocaleString('en-IN')} ({t(item.unitLabel)})
                      </p>
                    </div>

                    <div className="trip-service-controls">
                      {isHotel ? (
                        <>
                          <div className="trip-qty-row">
                            <span>{t('Nights')}:</span>
                            <button type="button" className="trip-qty-btn" aria-label={t('Decrease nights')} onClick={() => updateTripItem(item.uid, { nights: Math.max(1, (item.nights || 1) - 1) })}>-</button>
                            <strong>{item.nights || 1}</strong>
                            <button type="button" className="trip-qty-btn" aria-label={t('Increase nights')} onClick={() => updateTripItem(item.uid, { nights: (item.nights || 1) + 1 })}>+</button>
                          </div>
                          <div className="trip-qty-row">
                            <span>{t('Rooms')}:</span>
                            <button type="button" className="trip-qty-btn" aria-label={t('Decrease rooms')} onClick={() => updateTripItem(item.uid, { rooms: Math.max(1, (item.rooms || 1) - 1) })}>-</button>
                            <strong>{item.rooms || 1}</strong>
                            <button type="button" className="trip-qty-btn" aria-label={t('Increase rooms')} onClick={() => updateTripItem(item.uid, { rooms: (item.rooms || 1) + 1 })}>+</button>
                          </div>
                        </>
                      ) : (
                        <div className="trip-qty-row">
                          <span>{t('Travelers')}:</span>
                          <button type="button" className="trip-qty-btn" aria-label={t('Decrease quantity')} onClick={() => updateTripItem(item.uid, { quantity: Math.max(1, (item.quantity || 1) - 1) })}>-</button>
                          <strong>{item.quantity || 1}</strong>
                          <button type="button" className="trip-qty-btn" aria-label={t('Increase quantity')} onClick={() => updateTripItem(item.uid, { quantity: (item.quantity || 1) + 1 })}>+</button>
                        </div>
                      )}

                      <div className="trip-line-price">₹{lineTotal.toLocaleString('en-IN')}</div>
                      <button
                        type="button"
                        className="trip-remove-btn"
                        onClick={() => removeTripItem(item.uid)}
                      >
                        <i className="fa-solid fa-xmark"></i>
                        <span>{t('Remove')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="trip-glass-card" aria-label={t('Combined Trip Checkout Summary')}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
            {t('Combined Price Breakdown')}
          </h2>

          <div className="trip-summary-list">
            {items.map((item) => (
              <div key={item.uid} className="trip-summary-row">
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '68%' }}>
                  {t(item.title)}
                </span>
                <strong>₹{computeTripItemTotal(item, tripPlan).toLocaleString('en-IN')}</strong>
              </div>
            ))}
            <div className="trip-summary-row">
              <span>{t('Subtotal ({count} items)', { count: items.length })}</span>
              <strong>₹{totals.subtotal.toLocaleString('en-IN')}</strong>
            </div>
            <div className="trip-summary-row">
              <span>{t('Taxes & Service Fees (12%)')}</span>
              <strong>₹{totals.taxes.toLocaleString('en-IN')}</strong>
            </div>
            {totals.discount > 0 && (
              <div className="trip-summary-row" style={{ color: '#34d399' }}>
                <span>{t('Promo')} ({totals.promoCode})</span>
                <strong>- ₹{totals.discount.toLocaleString('en-IN')}</strong>
              </div>
            )}
            <div className="trip-summary-row total">
              <span>{t('Final Trip Total')}</span>
              <span style={{ color: '#38bdf8' }}>₹{totals.grandTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="trip-promo-box">
            <input
              type="text"
              placeholder={t('Promo code (TRAVIO500 / SWISS1000)')}
              aria-label={t('Trip Promo Code')}
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
            />
            <button type="button" className="btn-glass" onClick={handleApplyPromo}>
              {t('Apply')}
            </button>
          </div>
          {promoMsg && (
            <p style={{ margin: '-6px 0 10px', fontSize: '12px', color: totals.discount > 0 ? '#34d399' : '#f87171' }}>
              {promoMsg}
            </p>
          )}

          <form className="trip-checkout-fields" onSubmit={handleStartCheckout} noValidate>
            <h3 style={{ margin: '4px 0 2px', fontSize: '0.98rem', color: '#ffffff' }}>
              {t('Lead Traveler Details')}
            </h3>
            <input
              type="text"
              placeholder={t('Full Name')}
              aria-label={t('Lead Traveler Full Name')}
              value={passengerForm.fullName}
              onChange={(e) => setPassengerForm((prev) => ({ ...prev, fullName: e.target.value }))}
            />
            <input
              type="email"
              placeholder={t('Email Address')}
              aria-label={t('Lead Traveler Email')}
              value={passengerForm.email}
              onChange={(e) => setPassengerForm((prev) => ({ ...prev, email: e.target.value }))}
            />
            <input
              type="tel"
              placeholder={t('10-Digit Mobile Number')}
              aria-label={t('Lead Traveler Phone')}
              value={passengerForm.phone}
              onChange={(e) => setPassengerForm((prev) => ({ ...prev, phone: e.target.value }))}
            />
            <select
              aria-label={t('Simulated Payment Method')}
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            >
              <option value="UPI">{t('UPI Instant Demo')}</option>
              <option value="Credit/Debit Card">{t('Credit / Debit Card Demo')}</option>
              <option value="NetBanking">{t('NetBanking Demo')}</option>
            </select>

            {checkoutError && (
              <p role="alert" style={{ margin: 0, fontSize: '12.5px', color: '#f87171' }}>
                {checkoutError}
              </p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={items.length === 0}
              style={{ width: '100%', marginTop: '6px', justifyContent: 'center', opacity: items.length === 0 ? 0.55 : 1 }}
            >
              <span>
                {isSignedIn
                  ? `${t('Confirm Combined Trip')} (₹${totals.grandTotal.toLocaleString('en-IN')})`
                  : t('Sign In to Confirm & Save Trip')}
              </span>
              <i className="fa-solid fa-shield-check"></i>
            </button>
          </form>

          <div className="trip-demo-banner">
            <strong>{t('Prototype Notice:')}</strong> {t('Payment verification uses simulated 3D-Secure OTP. External supplier APIs are not billed live; your unified itinerary pass is stored locally in My Bookings.')}
          </div>
        </aside>
      </div>

      {showOtpModal && (
        <BankOtpModal
          paymentDetails={{ amountPaid: totals.grandTotal, details: `Simulated ${paymentMode}`, phone: passengerForm.phone }}
          passengerPhone={passengerForm.phone}
          onSuccess={handleOtpSuccess}
          onCancel={() => setShowOtpModal(false)}
        />
      )}
    </div>
  );
}
