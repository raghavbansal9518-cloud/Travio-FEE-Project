import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { calculateCancellationRefund, getBookingTotal } from '../../utils/bookingUtils';

export default function CancelBookingModal({
  booking,
  onClose,
  onConfirm,
  showToast
}) {
  const { t, formatDate } = useLanguage();
  const [isProcessing, setIsProcessing] = useState(false);
  const [reason, setReason] = useState('Change of travel schedule');
  const [refundArn] = useState(() => `TRV-ARN-${Math.floor(100000 + Math.random() * 900000)}`);

  if (!booking) return null;

  const { grossFare, cancellationCharge, netRefund } = calculateCancellationRefund(getBookingTotal(booking));

  const handleConfirm = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      if (typeof onConfirm !== 'function') {
        throw new Error(t('Booking cancellation is unavailable.'));
      }
      await onConfirm(booking.id);
      onClose();
      showToast?.(
        t('Cancellation confirmed for #{id}. Refund of ₹{amount} initiated to original payment method (ARN: {arn}).', {
          id: booking.id,
          amount: netRefund.toLocaleString('en-IN'),
          arn: refundArn
        }),
        'success'
      );
    } catch (error) {
      showToast?.(t('Cancellation failed: {message}', { message: error.message || t('Please try again.') }), 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="ticket-modal-overlay"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="ticket-modal-container"
        role="dialog"
        aria-modal="true"
        aria-label={t('Cancel Reservation')}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '540px',
          padding: '32px 28px',
          background: 'linear-gradient(145deg, #181b24, #0f1218)',
          borderRadius: '24px',
          border: '1px solid rgba(244, 63, 94, 0.35)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), 0 0 40px rgba(244, 63, 94, 0.15)',
          color: '#ffffff'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(244, 63, 94, 0.15)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f43f5e'
              }}
            >
              <span className="material-symbols-rounded">cancel</span>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{t('Cancel Reservation')}</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.6)' }}>
                {t('Cancellation Policy & Refund Breakdown')}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t('Close cancellation dialog')}
            onClick={() => !isProcessing && onClose()}
            disabled={isProcessing}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>close</span>
          </button>
        </div>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '20px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
            <strong style={{ fontSize: '1.05rem', color: '#fff' }}>
              {t(booking.title || booking.destinationName)}
            </strong>
            <span
              style={{
                background: 'rgba(56, 189, 248, 0.15)',
                color: '#38bdf8',
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '6px'
              }}
            >
              {t('REF:')} {booking.id}
            </span>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.7)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span><i className="fa-regular fa-calendar" style={{ marginRight: '6px', color: '#38bdf8' }}></i> {formatDate(booking.departureDate) || booking.departureDate}</span>
            {booking.seats && <span><i className="fa-solid fa-couch" style={{ marginRight: '6px', color: '#a78bfa' }}></i> {t(booking.seats)}</span>}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '14px',
            padding: '18px',
            marginBottom: '20px'
          }}
        >
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'rgba(255, 255, 255, 0.5)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
            {t('Statutory Fare & Refund Computation')}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.9rem' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{t('Total Ticket Fare Paid')}</span>
            <span style={{ fontWeight: 600 }}>₹{grossFare.toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.9rem' }}>
            <span style={{ color: '#f87171' }}>{t('Cancellation Fee (15% Deduction)')}</span>
            <span style={{ fontWeight: 600, color: '#f87171' }}>- ₹{cancellationCharge.toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.9rem' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{t('Convenience Fee & Taxes')}</span>
            <span style={{ fontWeight: 600, color: '#34d399' }}>{t('Waived (₹0)')}</span>
          </div>

          <div
            style={{
              borderTop: '1px dashed rgba(255, 255, 255, 0.15)',
              paddingTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline'
            }}
          >
            <div>
              <strong style={{ fontSize: '1rem', color: '#38bdf8' }}>{t('Net Refund Amount')}</strong>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255, 255, 255, 0.5)' }}>{t('85% of Gross Value Credited')}</div>
            </div>
            <strong style={{ fontSize: '1.4rem', color: '#38bdf8', fontWeight: 800 }}>
              ₹{netRefund.toLocaleString('en-IN')}
            </strong>
          </div>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label htmlFor="cancel-reason-select" style={{ display: 'block', fontSize: '0.8rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '6px' }}>
            {t('Reason for Cancellation')}
          </label>
          <select
            id="cancel-reason-select"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#fff',
              fontSize: '0.88rem',
              outline: 'none'
            }}
          >
            <option value="Change of travel schedule" style={{ background: '#1e293b', color: '#fff' }}>{t('Change of travel schedule')}</option>
            <option value="Personal or medical emergency" style={{ background: '#1e293b', color: '#fff' }}>{t('Personal or medical emergency')}</option>
            <option value="Flight rescheduled or delayed by operator" style={{ background: '#1e293b', color: '#fff' }}>{t('Operator reschedule or delay')}</option>
            <option value="Booked alternate flight / transport" style={{ background: '#1e293b', color: '#fff' }}>{t('Booked alternate transport')}</option>
            <option value="Other reason" style={{ background: '#1e293b', color: '#fff' }}>{t('Other reason')}</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            onClick={() => !isProcessing && onClose()}
            disabled={isProcessing}
            style={{
              flex: 1,
              padding: '12px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {t('Keep Reservation')}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isProcessing}
            style={{
              flex: 1.4,
              padding: '12px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              border: 'none',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(239, 68, 68, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>check_circle</span>
            <span>
              {isProcessing
                ? t('Processing Cancellation...')
                : t('Confirm & Refund ₹{amount}', { amount: netRefund.toLocaleString('en-IN') })}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
