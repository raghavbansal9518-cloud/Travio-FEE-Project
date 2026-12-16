import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import LanguageSelector from './LanguageSelector';
import { useLanguage } from '../../context/LanguageContext';
import { useTravel } from '../../context/TravelContext';
import { getCurrentUser, getInitials, logoutCurrentUser } from '../../services/userProfileService';
import { markNotificationsRead, addRecentSearch } from '../../store/uiSlice';
import { prefetchRoute } from '../../utils/routePrefetch';

export default function Header({ variant = '' }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const notificationsRead = useSelector((state) => state.ui.notificationsRead);
  const { t } = useLanguage();
  const travel = useTravel();
  const wishlistCount = Array.isArray(travel?.wishlist) ? travel.wishlist.length : 0;
  const bookingsCount = Number(travel?.bookingsCount) || 0;
  const unlockedBadgesCount = Number(travel?.unlockedBadgesCount) || 0;

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const profileRef = useRef(null);
  const notificationRef = useRef(null);

  useEffect(() => {
    const handleProfileUpdate = () => {
      setCurrentUser(getCurrentUser());
    };
    window.addEventListener('travio_profile_updated', handleProfileUpdate);
    window.addEventListener('storage', handleProfileUpdate);
    return () => {
      window.removeEventListener('travio_profile_updated', handleProfileUpdate);
      window.removeEventListener('storage', handleProfileUpdate);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleSidebarState = (event) => {
      setSidebarExpanded(Boolean(event?.detail?.expanded));
    };
    window.addEventListener('travio_sidebar_state', handleSidebarState);
    return () => window.removeEventListener('travio_sidebar_state', handleSidebarState);
  }, []);

  const handleLogout = () => {
    logoutCurrentUser();
    setShowProfileMenu(false);
    navigate('/auth');
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter' && headerSearch.trim()) {
      const term = headerSearch.trim();
      dispatch(addRecentSearch(term));
      navigate(`/explore?search=${encodeURIComponent(term)}`);
    }
  };

  return (
    <header className={`top-header travio-top-header${variant ? ` top-header--${variant}` : ''}`}>
      <button
        type="button"
        className={`travio-icon-circle-btn travio-mobile-menu-btn ${sidebarExpanded ? 'is-open' : ''}`}
        onClick={() => window.dispatchEvent(new CustomEvent('travio_toggle_mobile_sidebar'))}
        aria-label={t('Open navigation menu')}
        aria-expanded={sidebarExpanded}
        title={sidebarExpanded ? t('Collapse navigation menu') : t('Expand navigation menu')}
      >
        <span className="material-symbols-rounded" style={{ fontSize: '20px' }}>
          {sidebarExpanded ? 'menu_open' : 'menu'}
        </span>
      </button>

      {variant === 'dashboard' ? (
        <div className="travio-header-spacer" />
      ) : (
        <div className="travio-header-search-wrap">
          <span className="material-symbols-rounded travio-header-search-icon" aria-hidden="true">
            search
          </span>
          <input
            type="text"
            className="travio-header-search-input"
            placeholder={t('header.searchPlaceholder', 'Search destinations...')}
            value={headerSearch}
            onChange={(e) => setHeaderSearch(e.target.value)}
            onKeyDown={handleSearchSubmit}
            aria-label={t('header.searchPlaceholder', 'Search destinations')}
          />
        </div>
      )}

      <div className="travio-header-actions">
        {/* Notifications Bell */}
        <div className="travio-header-dropdown-host" ref={notificationRef}>
          <button
            type="button"
            className={`travio-icon-circle-btn ${showNotifications ? 'is-open' : ''}`}
            aria-label={t('header.notifications', 'Notifications')}
            aria-expanded={showNotifications}
            onClick={() => {
              setShowNotifications((prev) => !prev);
              dispatch(markNotificationsRead());
            }}
            title={t('header.notifications', 'Notifications')}
          >
            <span className="material-symbols-rounded" style={{ fontSize: '20px' }}>notifications</span>
            {!notificationsRead && <span className="travio-live-dot-badge" aria-hidden="true" />}
          </button>

          {showNotifications && (
            <div className="travio-popover-panel travio-popover-panel--wide" role="region" aria-label={t('header.notifications', 'Notifications')}>
              <div className="travio-popover-head">
                <span>{t('header.notifications', 'Notifications')}</span>
                <button
                  type="button"
                  className="travio-popover-close-txt"
                  onClick={() => setShowNotifications(false)}
                >
                  {t('header.close', 'Close')}
                </button>
              </div>
              <div className="travio-notif-list">
                <div className="travio-notif-card">
                  <strong style={{ color: '#f59e0b' }}>{t('Travel Highlights:')}</strong>{' '}
                  {t('Curated deals for Bali & Goa packages are available in Explore.')}
                </div>
                <div className="travio-notif-card">
                  <strong style={{ color: '#38bdf8' }}>{t('Weather Tip:')}</strong>{' '}
                  {t('Check live forecasts in GeoWeather before finalizing mountain treks.')}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wishlist Link */}
        <Link
          to="/wishlist"
          aria-label={t('nav.wishlist', 'Wishlist')}
          title={`${t('nav.wishlist', 'Wishlist')}${wishlistCount > 0 ? ` (${wishlistCount})` : ''}`}
          className="travio-icon-circle-btn travio-wishlist-btn"
          onMouseEnter={() => prefetchRoute('/wishlist')}
          onFocus={() => prefetchRoute('/wishlist')}
        >
          <span className="material-symbols-rounded" style={{ fontSize: '20px' }}>favorite</span>
          {wishlistCount > 0 && (
            <span className="travio-count-pill">{wishlistCount}</span>
          )}
        </Link>

        <span className="travio-actions-divider" aria-hidden="true" />

        {/* Language Selector */}
        <LanguageSelector />

        {/* Authenticated User Dropdown OR Guest Sign In CTA */}
        {currentUser ? (
          <div className="travio-header-dropdown-host" ref={profileRef}>
            <button
              type="button"
              className={`travio-profile-trigger ${showProfileMenu ? 'is-open' : ''}`}
              onClick={() => setShowProfileMenu((prev) => !prev)}
              onMouseEnter={() => {
                prefetchRoute('/profile');
                prefetchRoute('/bookings');
                prefetchRoute('/badges');
                prefetchRoute('/settings');
              }}
              onFocus={() => {
                prefetchRoute('/profile');
                prefetchRoute('/bookings');
                prefetchRoute('/badges');
                prefetchRoute('/settings');
              }}
              aria-expanded={showProfileMenu}
              aria-label={t('User Profile and Menu')}
            >
              <div className="travio-profile-avatar">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  getInitials(currentUser.name)
                )}
              </div>
              <span className="travio-profile-name">
                {currentUser.name}
                <i className={`fa-solid ${showProfileMenu ? 'fa-chevron-up' : 'fa-chevron-down'}`} aria-hidden="true" />
              </span>
            </button>

            {showProfileMenu && (
              <div className="travio-popover-panel travio-profile-menu">
                <div className="travio-profile-menu-meta">
                  <div className="name">{currentUser.name}</div>
                  <div className="email">{currentUser.email}</div>
                </div>

                <button
                  type="button"
                  className="travio-menu-item"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/profile');
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '19px', color: '#818cf8' }}>person</span>
                  <span>{t('settings.profileTab', 'Profile')}</span>
                </button>

                <button
                  type="button"
                  className="travio-menu-item"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/bookings');
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '19px', color: '#38bdf8' }}>confirmation_number</span>
                  <span>{t('nav.myBookings', 'My Bookings')}</span>
                  {bookingsCount > 0 && (
                    <span className="travio-menu-badge-pill travio-menu-badge-pill--blue">{bookingsCount}</span>
                  )}
                </button>

                <button
                  type="button"
                  className="travio-menu-item"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/badges');
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '19px', color: '#fbbf24' }}>workspace_premium</span>
                  <span>{t('nav.badges', 'Badges')}</span>
                  {unlockedBadgesCount > 0 && (
                    <span className="travio-menu-badge-pill">{unlockedBadgesCount}</span>
                  )}
                </button>

                <button
                  type="button"
                  className="travio-menu-item"
                  onClick={() => {
                    setShowProfileMenu(false);
                    navigate('/settings');
                  }}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '19px', color: '#94a3b8' }}>settings</span>
                  <span>{t('nav.settings', 'Settings')}</span>
                </button>

                <div className="travio-menu-divider" role="separator" />

                <button
                  type="button"
                  className="travio-menu-item danger"
                  onClick={handleLogout}
                >
                  <span className="material-symbols-rounded" style={{ fontSize: '19px', color: '#f43f5e' }}>logout</span>
                  <span>{t('header.logout', 'Logout')}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/auth" className="travio-header-signin-btn">
            <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>login</span>
            <span>{t('auth.signIn', 'Sign In')}</span>
          </Link>
        )}
      </div>
    </header>
  );
}
