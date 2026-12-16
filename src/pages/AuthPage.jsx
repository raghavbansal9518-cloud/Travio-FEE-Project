import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { SLIDES, CAROUSEL_INTERVAL } from '../data/slides';
import {
  getCurrentUser,
  isAuthenticatedSession,
  loginUser,
  loginDemoAccount,
  registerUser,
  resetPassword
} from '../services/userProfileService';
import '../styles/AuthPage.css';

const CompassLogoIcon = () => (
  <span className="material-symbols-rounded" style={{ fontSize: '24px' }}>flight_takeoff</span>
);

const ArrowRightIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M2.333 7h9.334M8.167 4.667L10.5 7l-2.333 2.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
    <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EyeIcon = ({ open }) => open ? (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M1.5 9s3-5.25 7.5-5.25S16.5 9 16.5 9s-3 5.25-7.5 5.25S1.5 9 1.5 9z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9" cy="9" r="2.25" stroke="currentColor" strokeWidth="1.5" />
  </svg>
) : (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M2.25 2.25l13.5 13.5M7.575 7.575A2.25 2.25 0 0011.37 11.37M4.725 4.725C3.097 5.815 1.5 9 1.5 9s3 5.25 7.5 5.25c1.433 0 2.761-.382 3.909-1.045M8.1 3.81C8.39 3.77 8.69 3.75 9 3.75c4.5 0 7.5 5.25 7.5 5.25s-.66 1.154-1.815 2.31" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EmailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M1.5 5.5L8 9.5l6.5-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const LockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <rect x="2.5" y="7" width="11" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M4.5 7V5a3.5 3.5 0 017 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2 13.5c0-2.485 2.686-4.5 6-4.5s6 2.015 6 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const ErrorIcon = () => (
  <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
    <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.3" />
    <path d="M6 3.5v3M6 8h.005" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

function useCarousel(total, interval) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef(null);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % total);
  }, [total]);

  const go = useCallback((idx) => {
    setCurrent(((idx % total) + total) % total);
  }, [total]);

  useEffect(() => {
    timerRef.current = setInterval(next, interval);
    return () => clearInterval(timerRef.current);
  }, [next, interval]);

  const manualGo = useCallback((idx) => {
    clearInterval(timerRef.current);
    go(idx);
    timerRef.current = setInterval(next, interval);
  }, [go, next, interval]);

  return { current, manualGo };
}

function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth <= breakpoint : false
  ));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

function InputField({ label, type = 'text', placeholder, value, onChange, error, icon, hasPassword, id, autoComplete }) {
  const { t } = useLanguage();
  const [showPw, setShowPw] = useState(false);
  const inputType = hasPassword ? (showPw ? 'text' : 'password') : type;

  return (
    <div className="input-group">
      {label && <label className="input-label" htmlFor={id}>{label}</label>}
      <div className="input-wrapper">
        {icon && <span className="input-icon">{icon}</span>}
        <input
          id={id}
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className={`form-input${icon ? ' has-icon' : ''}${hasPassword ? ' has-action' : ''}${error ? ' error' : ''}`}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={!!error}
        />
        {hasPassword && (
          <button
            type="button"
            className="input-action"
            onClick={() => setShowPw((s) => !s)}
            aria-label={showPw ? t('Hide password') : t('Show password')}
          >
            <EyeIcon open={showPw} />
          </button>
        )}
      </div>
      {error && (
        <span className="input-error" id={`${id}-error`} role="alert">
          <ErrorIcon /> {error}
        </span>
      )}
    </div>
  );
}

function SignUpForm({ onSwitch, onSuccess, idPrefix = '' }) {
  const { t } = useLanguage();
  const [fields, setFields] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const shakeTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(shakeTimerRef.current), []);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const triggerShake = () => {
    clearTimeout(shakeTimerRef.current);
    setShake(true);
    shakeTimerRef.current = setTimeout(() => setShake(false), 500);
  };

  const validate = () => {
    const errs = {};
    if (!fields.firstName.trim()) errs.firstName = t('First name is required');
    if (!fields.lastName.trim()) errs.lastName = t('Last name is required');
    if (!fields.email.includes('@')) errs.email = t('Enter a valid email address');
    if (fields.password.length < 6) errs.password = t('Password must be at least 6 characters');
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      triggerShake();
      return;
    }
    setErrors({});

    const result = registerUser({
      firstName: fields.firstName,
      lastName: fields.lastName,
      email: fields.email,
      password: fields.password
    });

    if (result.success) {
      onSuccess();
    } else {
      setErrors({ email: t(result.error || 'Failed to create account.') });
      triggerShake();
    }
  };

  return (
    <div className="form-view entering">
      <div className="form-header form-field">
        <h1 className="form-header__title">{t('auth.signUp')}</h1>
        <div className="form-header__switch">
          {t('Already have an account?')}{' '}
          <button type="button" className="form-header__switch-link" onClick={onSwitch}>{t('Log in')}</button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className={`form-body${shake ? ' form-shake' : ''}`}>
          <div className="form-row form-field">
            <InputField
              id={`${idPrefix}firstName`}
              label={t('First name')}
              placeholder={t('First name')}
              value={fields.firstName}
              onChange={set('firstName')}
              error={errors.firstName}
              icon={<UserIcon />}
              autoComplete="given-name"
            />
            <InputField
              id={`${idPrefix}lastName`}
              label={t('Last name')}
              placeholder={t('Last name')}
              value={fields.lastName}
              onChange={set('lastName')}
              error={errors.lastName}
              autoComplete="family-name"
            />
          </div>

          <div className="form-field">
            <InputField
              id={`${idPrefix}email`}
              label={t('Email address')}
              type="email"
              placeholder={t('Email address')}
              value={fields.email}
              onChange={set('email')}
              error={errors.email}
              icon={<EmailIcon />}
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <InputField
              id={`${idPrefix}password`}
              label={t('Password')}
              placeholder={t('Create a password (min 6 characters)')}
              value={fields.password}
              onChange={set('password')}
              error={errors.password}
              icon={<LockIcon />}
              hasPassword
              autoComplete="new-password"
            />
          </div>

          <div className="form-field" style={{ marginTop: '8px' }}>
            <button type="submit" className="btn-primary">
              {t('auth.signUp')}
            </button>
          </div>
          <p className="auth-demo-disclaimer">
            {t('Demo account mode: credentials are stored locally in this browser.')}
          </p>
        </div>
      </form>
    </div>
  );
}

function ForgotPasswordForm({ onBack, onSuccess, idPrefix = '' }) {
  const { t } = useLanguage();
  const [fields, setFields] = useState({ email: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const timersRef = useRef([]);

  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const triggerShake = () => {
    setShake(true);
    timersRef.current.push(setTimeout(() => setShake(false), 500));
  };

  const validate = () => {
    const errs = {};
    if (!fields.email.includes('@')) errs.email = t('Enter a valid email address');
    if (!fields.newPassword || fields.newPassword.length < 6) errs.newPassword = t('Password must be at least 6 characters');
    if (fields.newPassword !== fields.confirmPassword) errs.confirmPassword = t('Passwords do not match');
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      triggerShake();
      return;
    }

    const result = resetPassword(fields.email, fields.newPassword);
    if (!result.success) {
      setErrors({ email: t(result.error) });
      triggerShake();
      return;
    }

    setSuccessMsg(t(result.message || 'Password reset successful! You can now log in.'));
    timersRef.current.push(setTimeout(() => {
      onSuccess();
    }, 1400));
  };

  return (
    <div className="form-view entering">
      <div className="form-header form-field">
        <button type="button" onClick={onBack} className="auth-inline-back-btn">
          <ArrowLeftIcon />
          <span>{t('Back to Login')}</span>
        </button>
        <p className="form-header__label">{t('Account Security')}</p>
        <h1 className="form-header__title">{t('Reset Password')}</h1>
        <p className="form-header__subtitle">{t('Enter your registered email and create a new password.')}</p>
      </div>

      {successMsg ? (
        <div className="auth-success-alert" role="status">
          {successMsg}
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className={`form-body${shake ? ' form-shake' : ''}`}>
            <div className="form-field">
              <InputField
                id={`${idPrefix}reset-email`}
                label={t('Registered email')}
                type="email"
                placeholder={t('Registered email address')}
                value={fields.email}
                onChange={set('email')}
                error={errors.email}
                icon={<EmailIcon />}
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <InputField
                id={`${idPrefix}new-password`}
                label={t('New password')}
                placeholder={t('New password (min 6 characters)')}
                value={fields.newPassword}
                onChange={set('newPassword')}
                error={errors.newPassword}
                icon={<LockIcon />}
                hasPassword
                autoComplete="new-password"
              />
            </div>

            <div className="form-field">
              <InputField
                id={`${idPrefix}confirm-password`}
                label={t('Confirm new password')}
                placeholder={t('Confirm new password')}
                value={fields.confirmPassword}
                onChange={set('confirmPassword')}
                error={errors.confirmPassword}
                icon={<LockIcon />}
                hasPassword
                autoComplete="new-password"
              />
            </div>

            <div className="form-field" style={{ marginTop: '8px' }}>
              <button type="submit" className="btn-primary">
                {t('Reset & Save Password')}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

function LoginForm({ onSwitch, onForgotPassword, onSuccess, idPrefix = '' }) {
  const { t } = useLanguage();
  const [fields, setFields] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const shakeTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(shakeTimerRef.current), []);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const triggerShake = () => {
    clearTimeout(shakeTimerRef.current);
    setShake(true);
    shakeTimerRef.current = setTimeout(() => setShake(false), 500);
  };

  const handleDemoLogin = () => {
    const result = loginDemoAccount();
    if (result.success) {
      setErrors({});
      onSuccess();
    }
  };

  const validate = () => {
    const errs = {};
    if (!fields.email.includes('@')) errs.email = t('Enter a valid email address');
    if (!fields.password) errs.password = t('Password is required');
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      triggerShake();
      return;
    }

    const result = loginUser(fields.email, fields.password);
    if (result.success) {
      setErrors({});
      onSuccess();
    } else {
      setErrors({ email: t(result.error || 'Invalid email or password') });
      triggerShake();
    }
  };

  return (
    <div className="form-view entering">
      <div className="form-header form-field">
        <p className="form-header__label">{t('Log in to Travio')}</p>
        <h1 className="form-header__title">{t('auth.welcome')}</h1>
        <p className="form-header__subtitle">{t('Sign in to manage trips, bookings, and your travel journal.')}</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className={`form-body${shake ? ' form-shake' : ''}`}>
          <div className="form-field">
            <InputField
              id={`${idPrefix}login-email`}
              label={t('Email address')}
              type="email"
              placeholder={t('Email address')}
              value={fields.email}
              onChange={set('email')}
              error={errors.email}
              icon={<EmailIcon />}
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <InputField
              id={`${idPrefix}login-password`}
              label={t('Password')}
              placeholder={t('Enter your password')}
              value={fields.password}
              onChange={set('password')}
              error={errors.password}
              icon={<LockIcon />}
              hasPassword
              autoComplete="current-password"
            />
          </div>

          <div className="auth-forgot-row">
            <button type="button" onClick={onForgotPassword} className="auth-link-btn">
              {t('Forgot Password?')}
            </button>
          </div>

          <div className="form-field">
            <button type="submit" className="btn-primary">{t('auth.signIn')}</button>
          </div>

          <div className="auth-demo-box">
            <span>{t('Demo Explorer Account (Aarav Sharma)')}</span>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="auth-demo-btn"
              title={t("Enter using Aarav Sharma's demo explorer account")}
            >
              {t('Use Demo Account')}
            </button>
          </div>

          <div className="form-footer-switch form-field">
            {t("Don't have an account?")}{' '}
            <button type="button" onClick={onSwitch}>{t('Create Account')}</button>
          </div>
          <p className="auth-demo-disclaimer">
            {t('Frontend demo authentication only — accounts are saved locally in this browser.')}
          </p>
        </div>
      </form>
    </div>
  );
}

function CarouselPanel({ current, onDotClick }) {
  const { t } = useLanguage();
  return (
    <div className="carousel-panel" aria-label={t('Destinations carousel')}>
      {SLIDES.map((slide, idx) => (
        <div
          key={slide.id}
          className={`carousel-slide${current === idx ? ' active' : ''}`}
          aria-hidden={current !== idx}
        >
          <div
            className="carousel-slide__bg"
            style={{ backgroundImage: `url(${slide.backgroundImage})` }}
          />
          <div className="carousel-slide__overlay" />
          <div className="carousel-footer">
            <div className="carousel-text">
              <h2 className="carousel-text__heading">{t(slide.heading)}</h2>
              <p className="carousel-text__desc">{t(slide.description)}</p>
            </div>
            <div className="carousel-dots" role="tablist">
              {SLIDES.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  className={`carousel-dot${current === dotIdx ? ' active' : ''}`}
                  onClick={() => onDotClick(dotIdx)}
                  role="tab"
                  aria-selected={current === dotIdx}
                  aria-label={t('Destination {index}', { index: dotIdx + 1 })}
                />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function DesktopAuth({ onAuthSuccess, onExploreGuest }) {
  const { t } = useLanguage();
  const { current, manualGo } = useCarousel(SLIDES.length, CAROUSEL_INTERVAL);
  const [view, setView] = useState('login');
  const [transitioning, setTransitioning] = useState(false);
  const transitionTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(transitionTimerRef.current), []);

  const switchTo = (newView) => {
    if (transitioning || newView === view) return;
    setTransitioning(true);
    transitionTimerRef.current = setTimeout(() => {
      setView(newView);
      setTransitioning(false);
    }, 220);
  };

  return (
    <div className="auth-page">
      <div className="auth-container" role="main">
        <CarouselPanel current={current} onDotClick={manualGo} />
        <div className="form-panel">
          <div className="form-panel__topbar">
            <button
              type="button"
              onClick={onExploreGuest}
              className="carousel-logo auth-brand-top-btn"
            >
              <div className="carousel-logo__icon">
                <CompassLogoIcon />
              </div>
              <span className="carousel-logo__text">Travio</span>
            </button>

            <button
              type="button"
              onClick={onExploreGuest}
              className="back-to-website-btn auth-skip-btn"
            >
              <span>{t('Explore as Guest')}</span>
              <ArrowRightIcon />
            </button>
          </div>

          <div className="form-wrapper" aria-live="polite">
            {!transitioning && (
              view === 'signup' ? (
                <SignUpForm onSwitch={() => switchTo('login')} onSuccess={onAuthSuccess} />
              ) : view === 'forgot' ? (
                <ForgotPasswordForm onBack={() => switchTo('login')} onSuccess={() => switchTo('login')} />
              ) : (
                <LoginForm
                  onSwitch={() => switchTo('signup')}
                  onForgotPassword={() => switchTo('forgot')}
                  onSuccess={onAuthSuccess}
                />
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileBottomSheet({ type, onClose, onContinue }) {
  const { t } = useLanguage();
  const [closing, setClosing] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleClose = () => {
    setClosing(true);
    timerRef.current = setTimeout(onClose, 220);
  };

  const handleContinue = () => {
    setClosing(true);
    timerRef.current = setTimeout(onContinue, 220);
  };

  const isLogin = type === 'login';

  return (
    <>
      <div className={`mobile-modal-backdrop${closing ? ' closing' : ''}`} onClick={handleClose} />
      <div className={`mobile-bottom-sheet${closing ? ' closing' : ''}`} role="dialog" aria-modal="true">
        <div className="mobile-sheet__handle" />
        <p className="mobile-sheet__label">{isLogin ? t('Travio Member') : t('Start Exploring')}</p>
        <h2 className="mobile-sheet__title">{isLogin ? t('Welcome Back!') : t('Join Travio')}</h2>
        <p className="mobile-sheet__desc">
          {isLogin
            ? t('Sign in to access your saved trips and customized itineraries.')
            : t('Create your free demo account to unlock saved itineraries and journals.')}
        </p>
        <button type="button" className="btn-primary" onClick={handleContinue}>
          {isLogin ? t('Continue to Login →') : t('Continue to Sign Up →')}
        </button>
      </div>
    </>
  );
}

function MobileFormPage({ view, onBack, onSwitchView, onAuthSuccess, onExploreGuest }) {
  const { t } = useLanguage();
  const isSignup = view === 'signup';
  const isForgot = view === 'forgot';
  const title = isForgot ? t('Reset Password') : isSignup ? t('Create Travio Account') : t('Log In to Travio');

  return (
    <div className="mobile-form-page" role="main">
      <header className="mobile-form-page__header">
        <button type="button" className="btn-back-mobile" onClick={onBack} aria-label={t('Go back to landing')}>
          <ArrowLeftIcon />
        </button>
        <span className="mobile-form-page__header-title">{title}</span>
        <button type="button" onClick={onExploreGuest} className="auth-mobile-skip-btn">
          <span>{t('Guest Mode')}</span>
          <ArrowRightIcon />
        </button>
      </header>

      <div className="mobile-form-page__scroll">
        <div className="mobile-form-page__inner">
          {isSignup ? (
            <SignUpForm
              idPrefix="m-"
              onSwitch={() => onSwitchView('login')}
              onSuccess={onAuthSuccess}
            />
          ) : isForgot ? (
            <ForgotPasswordForm
              idPrefix="m-"
              onBack={() => onSwitchView('login')}
              onSuccess={() => onSwitchView('login')}
            />
          ) : (
            <LoginForm
              idPrefix="m-"
              onSwitch={() => onSwitchView('signup')}
              onForgotPassword={() => onSwitchView('forgot')}
              onSuccess={onAuthSuccess}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function MobileLanding({ onAuthSuccess, onExploreGuest }) {
  const { t } = useLanguage();
  const { current, manualGo } = useCarousel(SLIDES.length, CAROUSEL_INTERVAL);
  const [sheet, setSheet] = useState(null);
  const [formView, setFormView] = useState(null);

  if (formView) {
    return (
      <MobileFormPage
        view={formView}
        onBack={() => setFormView(null)}
        onSwitchView={(nextView) => setFormView(nextView)}
        onAuthSuccess={onAuthSuccess}
        onExploreGuest={onExploreGuest}
      />
    );
  }

  return (
    <div className="mobile-landing" role="main">
      {SLIDES.map((slide, idx) => (
        <div
          key={slide.id}
          className={`mobile-landing__slide${current === idx ? ' active' : ''}`}
          aria-hidden={current !== idx}
        >
          <div
            className="mobile-landing__bg"
            style={{ backgroundImage: `url(${slide.backgroundImage})` }}
          />
          <div className="mobile-landing__overlay" />
          <div className="mobile-landing__content">
            <div className="mobile-landing__top" style={{ justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="mobile-landing__logo-icon">
                  <CompassLogoIcon />
                </div>
                <span className="mobile-landing__logo-text">Travio</span>
              </div>
              <button type="button" onClick={onExploreGuest} className="auth-mobile-pill-skip">
                <span>{t('Guest Mode')}</span>
                <ArrowRightIcon />
              </button>
            </div>

            <div className="mobile-landing__bottom">
              <h1 className="mobile-landing__heading">{t(slide.heading)}</h1>
              <p className="mobile-landing__desc">{t(slide.description)}</p>

              <div className="mobile-landing__dots" role="tablist">
                {SLIDES.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    className={`mobile-landing__dot${current === dotIdx ? ' active' : ''}`}
                    onClick={() => manualGo(dotIdx)}
                    role="tab"
                    aria-selected={current === dotIdx}
                    aria-label={t('Destination {index}', { index: dotIdx + 1 })}
                  />
                ))}
              </div>

              <div className="mobile-landing__actions">
                <button type="button" className="btn-primary" onClick={() => setSheet('login')}>
                  {t('Log In')}
                </button>
                <button type="button" className="btn-outline" onClick={() => setSheet('signup')}>
                  {t('auth.signUp')}
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}

      {sheet && (
        <MobileBottomSheet
          type={sheet}
          onClose={() => setSheet(null)}
          onContinue={() => {
            const nextView = sheet;
            setSheet(null);
            setFormView(nextView);
          }}
        />
      )}
    </div>
  );
}

export default function AuthPage({ onLoginSuccess }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile(768);

  const getPostAuthTarget = useCallback(() => {
    const fromState = location.state?.from;
    if (fromState?.pathname && fromState.pathname !== '/auth') {
      return `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}`;
    }
    return '/dashboard';
  }, [location.state]);

  // Skip login screen if visitor already holds an active authenticated session
  useEffect(() => {
    if (isAuthenticatedSession() && Boolean(getCurrentUser())) {
      navigate(getPostAuthTarget(), { replace: true });
    }
  }, [getPostAuthTarget, navigate]);

  const redirectAfterAuth = () => {
    if (onLoginSuccess) onLoginSuccess();
    navigate(getPostAuthTarget(), { replace: true });
  };

  const exploreAsGuest = () => {
    navigate('/dashboard');
  };

  return isMobile ? (
    <MobileLanding onAuthSuccess={redirectAfterAuth} onExploreGuest={exploreAsGuest} />
  ) : (
    <DesktopAuth onAuthSuccess={redirectAfterAuth} onExploreGuest={exploreAsGuest} />
  );
}
