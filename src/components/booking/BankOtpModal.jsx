import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export default function BankOtpModal({ paymentDetails, passengerPhone = '', onSuccess, onCancel }) {
  const { t } = useLanguage();
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(30);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [txnRef] = useState(() => `TXN-${Math.floor(100000000 + Math.random() * 900000000)}`);
  const authTimerRef = useRef(null);

  const digitsOnly = String(passengerPhone || paymentDetails?.phone || '').replace(/\D/g, '');
  const maskedLast4 = digitsOnly.length >= 4 ? digitsOnly.slice(-4) : 'XXXX';

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => () => clearTimeout(authTimerRef.current), []);

  const handleAutoFill = () => {
    setOtp('849201');
    setErrorMsg('');
  };

  const handleAuthorize = (e) => {
    e.preventDefault();
    if (!otp.trim() || otp.trim().length < 4) {
      setErrorMsg(t('Please enter the 6-digit OTP received on your mobile'));
      return;
    }

    setIsProcessing(true);
    clearTimeout(authTimerRef.current);
    authTimerRef.current = setTimeout(() => {
      setIsProcessing(false);
      onSuccess();
    }, 1800);
  };

  return (
    <div className="bank-otp-overlay">
      <div className="bank-otp-card" role="dialog" aria-modal="true" aria-label={t('Demo 3D-Secure Bank Verification')}>
        <div className="bank-header-row">
          <div className="bank-brand">
            <span className="material-symbols-rounded bank-logo-icon">account_balance</span>
            <div>
              <h5>{t('TRAVIO DEMO 3D-SECURE CHECK')}</h5>
              <span>{t('Simulated OTP Verification (No real bank charge)')}</span>
            </div>
          </div>
          <button type="button" className="bank-close-btn" onClick={onCancel} disabled={isProcessing} aria-label={t('Cancel verification')}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="txn-summary-box">
          <div className="txn-row">
            <span>{t('Merchant')}</span>
            <strong>{t('TRAVIO TRAVELS DEMO')}</strong>
          </div>
          <div className="txn-row">
            <span>{t('Payment Mode')}</span>
            <strong>{t(paymentDetails?.details || 'Online Payment Gateway')}</strong>
          </div>
          <div className="txn-row">
            <span>{t('Transaction Ref')}</span>
            <code>{txnRef}</code>
          </div>
          <div className="txn-row total-highlight">
            <span>{t('Amount to Authorize')}</span>
            <strong className="amt-val">₹{paymentDetails?.amountPaid?.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        <form onSubmit={handleAuthorize} className="otp-form-content">
          <p className="otp-sent-notice">
            {t('Simulated OTP check for mobile ending in')} <strong>••••••{maskedLast4}</strong>
          </p>

          <div className="reusable-form-group">
            <label htmlFor="demo-bank-otp-input">{t('Enter 6-Digit Demo OTP')}</label>
            <div className="otp-input-wrap">
              <input
                id="demo-bank-otp-input"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ''));
                  setErrorMsg('');
                }}
                placeholder="• • • • • •"
                className="otp-digit-input"
                autoFocus
                disabled={isProcessing}
              />
              <button
                type="button"
                className="btn-autofill-otp"
                onClick={handleAutoFill}
                disabled={isProcessing}
              >
                {t('Auto-fill Demo OTP (849201)')}
              </button>
            </div>
            {errorMsg && <p className="form-error-msg">{errorMsg}</p>}
          </div>

          <div className="otp-actions-row">
            <span className="otp-timer-lbl">
              {timer > 0 ? (
                <>{t('Resend code in')} <strong>{timer}s</strong></>
              ) : (
                <button
                  type="button"
                  className="btn-resend-link"
                  onClick={() => {
                    setTimer(30);
                    handleAutoFill();
                  }}
                >
                  {t('Resend OTP Now')}
                </button>
              )}
            </span>
          </div>

          <div className="otp-buttons-footer">
            <button
              type="button"
              className="btn-glass btn-cancel-pay"
              onClick={onCancel}
              disabled={isProcessing}
            >
              {t('Cancel Payment')}
            </button>

            <button
              type="submit"
              className="btn-primary btn-authorize-pay"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                  <span>{t('Authorizing Demo Payment...')}</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-shield-check"></i>
                  <span>{t('Authorize')} ₹{paymentDetails?.amountPaid?.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
