import '../../styles/BookingCheckout.css';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import SeatSelection from './SeatSelection';
import PassengerForm from './PassengerForm';
import PaymentGateway from './PaymentGateway';
import BankOtpModal from './BankOtpModal';
import QrCodeSvg from '../common/QrCodeSvg';
import { downloadTicketVoucher, printTicketVoucher } from '../../utils/ticketExportUtils';
import { getTodayDate, formatDisplayDate } from '../../utils/dateUtils';
import { getCurrentUser } from '../../services/userProfileService';

// Drive the seat, passenger, payment, and persisted-ticket checkout steps.
export default function BookingCheckoutModal({ item, onClose, onBookingComplete, initialTicket, initialStep }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  // Stepper state: 'SEAT' | 'PASSENGER' | 'PAYMENT' | 'TICKET'
  const [currentStep, setCurrentStep] = useState(
    initialTicket ? 'TICKET' : (initialStep || (item?.type === 'PACKAGE' ? 'PASSENGER' : 'SEAT'))
  );

  // Step 1: Seat & Customization State (Dynamic per transport mode)
  const travelersCount = item?.travelersCount || 1;
  const [seatDetails, setSeatDetails] = useState(() => {
    if (item?.type === 'TRAIN') {
      const summary = travelersCount > 1
        ? `Coach B2 (3A) • Lower & Middle Berths (${travelersCount} Travelers)`
        : (item.seats || 'Coach B2 (3A) • Lower Berth');
      return { seat: 'Berths', seatPrice: 0, summary };
    }
    if (item?.type === 'BUS') {
      const summary = travelersCount > 1
        ? `Berths L4, L5 (${travelersCount} Travelers)`
        : (item.seats || 'Berth L4 (Window Sleeper)');
      return { seat: 'L4, L5', seatPrice: 0, summary };
    }
    if (item?.type === 'CAB') {
      return { seat: 'Sedan', seatPrice: 0, summary: item.seats || `4 Seater Sedan • ${travelersCount} Passenger(s)` };
    }
    if (item?.type === 'HOTEL') {
      return { seat: 'Suite', seatPrice: 0, summary: item.seats || `Deluxe Balcony Suite (${travelersCount} Guest(s))` };
    }
    if (item?.type === 'EXPERIENCE') {
      return { seat: 'Pass', seatPrice: 0, summary: item.seats || `09:00 AM Batch (${travelersCount} Pass(es))` };
    }
    if (item?.type === 'PACKAGE') {
      return {
        seat: item.seats || `${travelersCount} Travelers`,
        seatPrice: 0,
        summary: item.seatSummary || item.seats || `${travelersCount} Travelers Package`
      };
    }
    const defaultSeats = travelersCount === 2 ? 'Seats 12A, 12B' 
      : travelersCount === 3 ? 'Seats 12A, 12B, 12C'
      : travelersCount > 3 ? `${travelersCount} Seats (Row 12)`
      : 'Seat 12A';
    return {
      seat: defaultSeats,
      seatPrice: 0,
      summary: `${defaultSeats} (${travelersCount} Traveler${travelersCount > 1 ? 's' : ''})`
    };
  });

  // Step 2: Passenger Form State & Validation (initialized from active user profile)
  const [formData, setFormData] = useState(() => {
    const activeUser = getCurrentUser();
    const rawDigits = String(activeUser?.phone || '').replace(/\D/g, '').slice(-10);
    return {
      fullName: activeUser?.name || '',
      email: activeUser?.email || '',
      phone: rawDigits,
      age: '26',
      gender: 'Male',
      hasInsurance: true,
      hasCarbonOffset: false
    };
  });
  const [formErrors, setFormErrors] = useState({});
  const [appliedPromo, setAppliedPromo] = useState('TRAVIO500');
  const [promoDiscount, setPromoDiscount] = useState(500);

  // Step 3: Payment State
  const [pendingPayment, setPendingPayment] = useState(null);
  const [showOtpModal, setShowOtpModal] = useState(false);

  // Step 4: Final Confirmed Ticket Data
  const [confirmedTicket, setConfirmedTicket] = useState(initialTicket || null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const downloadTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(downloadTimerRef.current), []);

  // Validate Passenger Form before advancing to Payment
  // Validate required passenger fields before allowing checkout to continue.
  const validatePassengerStep = () => {
    const errors = {};
    if (!formData.fullName.trim() || formData.fullName.trim().length < 3) {
      errors.fullName = t('Full name must be at least 3 characters');
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = t('Valid email is required');
    }
    if (!formData.phone.trim() || !/^\d{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      errors.phone = t('Valid 10-digit phone number is required');
    }
    if (!formData.age || parseInt(formData.age, 10) < 1) {
      errors.age = t('Valid age is required');
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Advance only when the current checkout step is valid.
  const handleNextStep = () => {
    if (currentStep === 'SEAT') {
      setCurrentStep('PASSENGER');
    } else if (currentStep === 'PASSENGER') {
      if (validatePassengerStep()) {
        setCurrentStep('PAYMENT');
      }
    }
  };

  // Return to the previous editable checkout step.
  const handlePrevStep = () => {
    if (currentStep === 'PAYMENT') {
      setCurrentStep('PASSENGER');
    } else if (currentStep === 'PASSENGER') {
      setCurrentStep('SEAT');
    }
  };

  // Triggered from PaymentGateway
  // Hold payment details until the OTP verification succeeds.
  const handleInitiatePayment = (paymentData) => {
    setPendingPayment(paymentData);
    setShowOtpModal(true);
  };

  // Triggered when Bank 3D OTP is verified successfully
  // Build the ticket and show it only after the parent persists the booking.
  const handleOtpSuccess = () => {
    setShowOtpModal(false);

    const generatedPnr = item.bookingRef || `TRV-${Math.floor(100000 + Math.random() * 900000)}`;
    const newBooking = {
      id: `booking-${Date.now()}`,
      pnr: generatedPnr,
      type: item.type,
      title: item.title,
      carrier: item.carrier || item.title,
      from: item.from,
      to: item.to,
      fromCity: item.fromCity || item.from,
      toCity: item.toCity || item.to,
      destinationId: item.destinationId,
      destinationName: item.destinationName || item.destination || item.toCity || item.to,
      destinationCountry: item.destinationCountry || item.country,
      category: item.category,
      rating: Number.isFinite(Number(item.rating)) && Number(item.rating) > 0 ? Number(item.rating) : undefined,
      date: item.date,
      returnDate: item.returnDate,
      time: item.time || '10:30 AM',
      duration: item.duration || '',
      seats: seatDetails?.summary || item.seats,
      seatSummary: seatDetails?.summary || item.seats,
      extra: item.extra || '',
      image: item.image || '',
      bookingRef: generatedPnr,
      passenger: formData,
      amountPaid: pendingPayment?.amountPaid || pendingPayment?.grandTotal || item.price || 4500,
      paymentMethod: pendingPayment?.details || 'Online Gateway',
      status: 'CONFIRMED',
      bookingDate: formatDisplayDate(getTodayDate())
    };

    // The parent persists the booking through the shared travel context.
    if (onBookingComplete) {
      const saved = onBookingComplete(newBooking);
      if (saved === false) return;
    }

    setConfirmedTicket(newBooking);
    setCurrentStep('TICKET');
  };

  // Download simulation
  // Download the currently confirmed ticket.
  const handleDownloadTicket = () => {
    if (confirmedTicket) {
      downloadTicketVoucher(confirmedTicket);
      setDownloadSuccess(true);
      clearTimeout(downloadTimerRef.current);
      downloadTimerRef.current = setTimeout(() => setDownloadSuccess(false), 3500);
    }
  };

  // Print the ticket when available, otherwise print the current page.
  const handlePrintTicket = () => {
    if (confirmedTicket) {
      printTicketVoucher(confirmedTicket);
    } else {
      window.print();
    }
  };

  

  return (
    <>
      <div className="booking-modal-backdrop" onClick={onClose}>
        <div className="checkout-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Top Header */}
        <div className="modal-header-bar">
          <div className="modal-brand-badge">
            <span className="material-symbols-rounded">rocket_launch</span>
            <span>{t('TRAVIO FAST-TRACK CHECKOUT & RESERVATION')}</span>
          </div>

          <button type="button" className="modal-close-btn" onClick={onClose} aria-label={t('Close modal')}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </div>

        {/* Multi-Step Funnel Stepper (Except when viewing already confirmed ticket) */}
        {currentStep !== 'TICKET' && (
          <div className="checkout-stepper-bar">
            {[
              { id: 'SEAT', num: 1, label: t('Seat & Options'), icon: 'fa-couch' },
              { id: 'PASSENGER', num: 2, label: t('Guest Details'), icon: 'fa-user' },
              { id: 'PAYMENT', num: 3, label: t('Payment Gateway'), icon: 'fa-credit-card' },
              { id: 'TICKET', num: 4, label: t('Confirmed Ticket'), icon: 'fa-ticket' }
            ].map((step, idx) => {
              const isPast = (step.id === 'SEAT' && (currentStep === 'PASSENGER' || currentStep === 'PAYMENT')) ||
                             (step.id === 'PASSENGER' && currentStep === 'PAYMENT');
              const isCurrent = currentStep === step.id;

              return (
                <div key={step.id} className={`step-node ${isCurrent ? 'active' : ''} ${isPast ? 'completed' : ''}`}>
                  <div className="step-circle">
                    {isPast ? <i className="fa-solid fa-check"></i> : step.num}
                  </div>
                  <div className="step-label-group">
                    <span className="step-num-text">{t('Step')} 0{step.num}</span>
                    <strong className="step-title-text">{step.label}</strong>
                  </div>
                  {idx < 3 && <div className="step-connector-line" />}
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 1: SEAT SELECTION & CUSTOMIZATION */}
        {currentStep === 'SEAT' && (
          <div className="checkout-step-pane">
            <SeatSelection
              item={item}
              onSelectionChange={(details) => setSeatDetails(details)}
              selectedDetails={seatDetails}
            />

            <div className="checkout-nav-footer">
              <button type="button" className="btn-glass" onClick={onClose}>
                {t('common.cancel', 'Cancel')}
              </button>
              <button type="button" className="btn-primary" onClick={handleNextStep}>
                <span>{t('Next: Passenger Details')}</span>
                <i className="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PASSENGER & GUEST DETAILS */}
        {currentStep === 'PASSENGER' && (
          <div className="checkout-step-pane">
            <PassengerForm
              formData={formData}
              setFormData={setFormData}
              errors={formErrors}
              setErrors={setFormErrors}
              appliedPromo={appliedPromo}
              setAppliedPromo={setAppliedPromo}
              promoDiscount={promoDiscount}
              setPromoDiscount={setPromoDiscount}
            />

            <div className="checkout-nav-footer">
              <button type="button" className="btn-glass" onClick={handlePrevStep}>
                <i className="fa-solid fa-arrow-left"></i>
                <span>{t('Back to Seat Selection')}</span>
              </button>
              <button type="button" className="btn-primary" onClick={handleNextStep}>
                <span>{t('Proceed to Payment Gateway')}</span>
                <i className="fa-solid fa-lock"></i>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PROPER PAYMENT GATEWAY */}
        {currentStep === 'PAYMENT' && (
          <div className="checkout-step-pane">
            <PaymentGateway
              item={item}
              passengerData={formData}
              seatSelection={seatDetails}
              promoDiscount={promoDiscount}
              appliedPromo={appliedPromo}
              onInitiatePayment={handleInitiatePayment}
            />

            <div className="checkout-nav-footer" style={{ marginTop: '20px' }}>
              <button type="button" className="btn-glass" onClick={handlePrevStep}>
                <i className="fa-solid fa-arrow-left"></i>
                <span>{t('Back to Passenger Details')}</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4 / FINAL: OFFICIAL CONFIRMED E-TICKET (Boarding Pass) */}
        {currentStep === 'TICKET' && confirmedTicket && (
          <div className="checkout-step-pane confirmed-ticket-pane">
            {/* Success Celebration Banner */}
            {!initialTicket && (
              <div className="ticket-success-celebration">
                <div className="success-badge-circle">
                  <i className="fa-solid fa-circle-check"></i>
                </div>
                <h3>{t('Reservation Confirmed! Safe Travels!')}</h3>
                <p>{t('Your payment of ₹{amount} was authorized. E-ticket has been issued with confirmed seats.', { amount: confirmedTicket.amountPaid?.toLocaleString() })}</p>
              </div>
            )}

            {/* Official Boarding Pass Ticket Card */}
            <div className="official-e-ticket" id="travio-printable-ticket">
              <div className="ticket-cut-notch left" />
              <div className="ticket-cut-notch right" />

              <div className="ticket-head">
                <div className="th-left">
                  <span className="th-brand">
                    <span className="material-symbols-rounded">
                      {confirmedTicket.type === 'FLIGHT' ? 'flight_takeoff' 
                        : confirmedTicket.type === 'TRAIN' ? 'directions_subway' 
                        : confirmedTicket.type === 'BUS' ? 'directions_bus' 
                        : confirmedTicket.type === 'CAB' ? 'local_taxi' 
                        : confirmedTicket.type === 'HOTEL' ? 'hotel' 
                        : confirmedTicket.type === 'PACKAGE' ? 'explore'
                        : 'attractions'}
                    </span>
                    <span>
                      {t(confirmedTicket.type === 'FLIGHT' ? 'TRAVIO AIRWAYS • BOARDING PASS'
                        : confirmedTicket.type === 'TRAIN' ? 'IRCTC / TRAVIO • E-RESERVATION SLIP'
                        : confirmedTicket.type === 'HOTEL' ? 'TRAVIO LUXURY RETREATS • STAY VOUCHER'
                        : confirmedTicket.type === 'BUS' ? 'TRAVIO EXPRESS COACH • BOARDING PASS'
                        : confirmedTicket.type === 'CAB' ? 'TRAVIO CHAUFFEUR • TRIP RECEIPT'
                        : confirmedTicket.type === 'PACKAGE' ? 'TRAVIO EXPEDITIONS • OFFICIAL TRIP PASS'
                        : 'TRAVIO VIP EXPERIENCES • ACTIVITY PASS')}
                    </span>
                  </span>
                  <span className="th-type-pill">{t(confirmedTicket.type)}</span>
                </div>
                <div className="th-right">
                  <span className="pnr-label">{t('OFFICIAL PNR / BOOKING REF')}</span>
                  <strong className="pnr-code">{confirmedTicket.pnr}</strong>
                </div>
              </div>

              <div className="ticket-body">
                <h3 className="tb-title">{t(confirmedTicket.title)}</h3>

                <div className="tb-route-display">
                  <div className="route-endpoint">
                    <span className="ep-lbl">{t('ORIGIN / FROM')}</span>
                    <strong className="ep-val">{t(confirmedTicket.from)}</strong>
                  </div>

                  <div className="route-arrow-flow">
                    <span className="flow-dash" />
                    <span className="material-symbols-rounded flow-icon">
                      {confirmedTicket.type === 'FLIGHT' ? 'flight' 
                        : confirmedTicket.type === 'TRAIN' ? 'train' 
                        : confirmedTicket.type === 'BUS' ? 'directions_bus' 
                        : confirmedTicket.type === 'CAB' ? 'local_taxi' 
                        : confirmedTicket.type === 'HOTEL' ? 'hotel' 
                        : confirmedTicket.type === 'PACKAGE' ? 'explore'
                        : 'attractions'}
                    </span>
                    <span className="flow-dash" />
                  </div>

                  <div className="route-endpoint right">
                    <span className="ep-lbl">{t('DESTINATION / TO')}</span>
                    <strong className="ep-val">{t(confirmedTicket.to)}</strong>
                  </div>
                </div>

                <div className="tb-specs-grid">
                  <div className="spec-block">
                    <span className="sp-lbl">{t('PASSENGER NAME')}</span>
                    <strong className="sp-val">{confirmedTicket.passenger?.fullName || t('Lead Traveler')}</strong>
                  </div>
                  <div className="spec-block">
                    <span className="sp-lbl">
                      {t(confirmedTicket.type === 'HOTEL' ? 'ROOM & ALLOCATION' : confirmedTicket.type === 'CAB' ? 'SEATING & FLEET' : 'SEAT / BERTH')}
                    </span>
                    <strong className="sp-val">{t(confirmedTicket.seatSummary || confirmedTicket.seats)}</strong>
                  </div>
                  <div className="spec-block">
                    <span className="sp-lbl">{t('TRAVEL DATE')}</span>
                    <strong className="sp-val">{confirmedTicket.date}</strong>
                  </div>
                  <div className="spec-block">
                    <span className="sp-lbl">{t('SCHEDULED TIME')}</span>
                    <strong className="sp-val">{t(confirmedTicket.time)}</strong>
                  </div>
                  <div className="spec-block">
                    <span className="sp-lbl">
                      {t(confirmedTicket.type === 'FLIGHT' ? 'GATE / TERMINAL'
                        : confirmedTicket.type === 'TRAIN' ? 'PLATFORM'
                        : confirmedTicket.type === 'HOTEL' ? 'CHECK-IN TIME'
                        : confirmedTicket.type === 'BUS' ? 'BOARDING POINT'
                        : confirmedTicket.type === 'CAB' ? 'VEHICLE MODEL'
                        : 'VOUCHER ACCESS')}
                    </span>
                    <strong className="sp-val">
                      {t(confirmedTicket.type === 'FLIGHT' ? 'T3 • Gate 14B'
                        : confirmedTicket.type === 'TRAIN' ? 'Platform #1'
                        : confirmedTicket.type === 'HOTEL' ? '02:00 PM Check-in'
                        : confirmedTicket.type === 'BUS' ? (confirmedTicket.from || 'Terminal Bay #4')
                        : confirmedTicket.type === 'CAB' ? (confirmedTicket.carrier || 'Prime Sedan')
                        : confirmedTicket.type === 'PACKAGE' ? '09:00 AM • Main Resort Lobby'
                        : 'Instant Mobile Pass')}
                    </strong>
                  </div>
                  <div className="spec-block">
                    <span className="sp-lbl">{t('PAYMENT STATUS')}</span>
                    <strong className="sp-val text-success">{t('PAID')} (₹{confirmedTicket.amountPaid?.toLocaleString()})</strong>
                  </div>
                </div>

                {/* Barcode & Security Stamp */}
                <div className="ticket-barcode-footer">
                  <div className="barcode-bars-graphic">
                    <div className="simulated-barcode" />
                    <span className="barcode-number">*{confirmedTicket.pnr}-TRAVIO-2026*</span>
                  </div>

                  <div className="qr-mini-stamp" style={{ flexDirection: 'column', gap: '4px', background: 'transparent' }}>
                    <QrCodeSvg
                      value={`TRAVIO-${confirmedTicket.pnr}-${confirmedTicket.type}`}
                      size={56}
                    />
                    <span>{t('LOCAL QR PASS')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Ticket Action Buttons */}
            <div className="ticket-actions-row">
              <button type="button" className="btn-glass" onClick={handlePrintTicket}>
                <i className="fa-solid fa-print"></i>
                <span>{t('Print Ticket')}</span>
              </button>

              <button type="button" className="btn-primary" onClick={handleDownloadTicket}>
                <i className="fa-solid fa-file-arrow-down"></i>
                <span>{downloadSuccess ? t('✓ Voucher Downloaded!') : t('Download PDF Voucher')}</span>
              </button>

              <button
                type="button"
                className="btn-glass"
                onClick={() => {
                  onClose();
                  if (location.pathname !== '/bookings') {
                    navigate('/bookings');
                  }
                }}
              >
                <i className="fa-solid fa-house"></i>
                <span>{t('Back to Bookings')}</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Bank 3D OTP Authentication Modal Simulation */}
      {showOtpModal && (
        <BankOtpModal
          paymentDetails={pendingPayment}
          passengerPhone={formData.phone}
          onSuccess={handleOtpSuccess}
          onCancel={() => setShowOtpModal(false)}
        />
      )}
    </>
  );
}
