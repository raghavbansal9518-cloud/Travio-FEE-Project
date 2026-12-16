import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Header from '../components/common/Header';
import CategoryNav from '../components/booking/CategoryNav';
import MoveSection from '../components/booking/MoveSection';
import StaySection from '../components/booking/StaySection';
import ExperienceSection from '../components/booking/ExperienceSection';
import BookingCheckoutModal from '../components/booking/BookingCheckoutModal';
import ToastNotification from '../components/booking/ToastNotification';
import { useTravel } from '../context/TravelContext';
import { useLanguage } from '../context/LanguageContext';
import { setSelectedBookingCategory } from '../store/uiSlice';
import '../styles/Booking.css';

// Coordinate booking category selection, reservation creation, and checkout modals.
export default function Booking({ initialCategory = 'MOVE', initialTransport = 'flights' }) {
  const travelContext = useTravel();
  const { t } = useLanguage();
  const dispatch = useDispatch();
  const activeCategory = useSelector((state) => state.ui.selectedBookingCategory);
  const [selectedBookingItem, setSelectedBookingItem] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef([]);

  useEffect(() => {
    dispatch(setSelectedBookingCategory(initialCategory));
  }, [initialCategory, dispatch]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeCategory]);

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      toastTimersRef.current = [];
    };
  }, []);

  const addToast = (title, message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, title, message, type }]);
    const timerId = setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
    toastTimersRef.current.push(timerId);
  };

  const handleDismissToast = (id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleBookingComplete = (newBooking) => {
    try {
      if (typeof travelContext?.addBooking !== 'function') {
        throw new Error('Booking storage is unavailable.');
      }
      travelContext.addBooking({
        ...newBooking,
        departureDate: newBooking.date,
        origin: newBooking.from,
        destinationName: newBooking.destinationName || newBooking.to,
        destinationId: newBooking.destinationId || undefined,
        destinationCountry: newBooking.destinationCountry || undefined,
        category: newBooking.category || undefined,
        rating: newBooking.rating || undefined,
        totalCost: newBooking.amountPaid
      });
      addToast(t('Reservation Confirmed! 🎉'), t('PNR {pnr} issued. E-ticket ready!', { pnr: newBooking.pnr }), 'success');
      return true;
    } catch (error) {
      addToast(t('Booking could not be saved'), t(error.message || 'Please try again.'), 'error');
      return false;
    }
  };

  return (
    <div className="booking-page-root">
      <ToastNotification toasts={toasts} onDismiss={handleDismissToast} />
      <Header />

      <div className="booking-content-container">
        <div className="booking-hero-header">
          <div className="booking-hero-top-row">
            <div className="booking-hero-pill">
              <span className="material-symbols-rounded">rocket_launch</span>
              <span>{t('phrases.TRAVIO FAST-TRACK RESERVATION ENGINE', 'TRAVIO FAST-TRACK RESERVATION ENGINE')}</span>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Link
                to="/trip-planner"
                className="btn-my-bookings-trigger"
                title={t('Open Unified Trip Planner')}
              >
                <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>luggage</span>
                <span>{t('Trip Plan')}{travelContext?.tripItemsCount > 0 ? ` (${travelContext.tripItemsCount})` : ''}</span>
              </Link>

              <Link
                to="/bookings"
                className="btn-my-bookings-trigger"
                title={t('Open My Bookings')}
              >
                <i className="fa-solid fa-suitcase-rolling"></i>
                <span>{t('nav.myBookings', 'My Bookings')}</span>
              </Link>
            </div>
          </div>

          <h1 className="booking-hero-title">{t('phrases.Your Next Journey, Seamlessly Booked', 'Your Next Journey, Seamlessly Booked')}</h1>
          <p className="booking-hero-subtitle">
            {t('booking.subtitle', 'Instant reservations for flights, luxury stays, scenic trains, intercity coaches, and chauffeur cabs.')}
          </p>
        </div>

        <CategoryNav
          activeCategory={activeCategory}
          onSelectCategory={(catId) => dispatch(setSelectedBookingCategory(catId))}
        />

        <div className="booking-active-category-viewport">
          {activeCategory === 'MOVE' && (
            <MoveSection
              initialTransport={initialTransport}
              onSelectBookingItem={(item) => setSelectedBookingItem(item)}
            />
          )}

          {activeCategory === 'STAY' && (
            <StaySection onSelectBookingItem={(item) => setSelectedBookingItem(item)} />
          )}

          {activeCategory === 'EXPERIENCE' && (
            <ExperienceSection onSelectBookingItem={(item) => setSelectedBookingItem(item)} />
          )}
        </div>
      </div>

      {selectedBookingItem && (
        <BookingCheckoutModal
          item={selectedBookingItem}
          onClose={() => setSelectedBookingItem(null)}
          onBookingComplete={handleBookingComplete}
        />
      )}
    </div>
  );
}
