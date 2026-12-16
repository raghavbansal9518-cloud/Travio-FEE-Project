import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { prefetchRoute } from '../../utils/routePrefetch';

const Sidebar = () => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const handleToggleDrawer = () => {
      setIsMobileExpanded((prev) => !prev);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMobileExpanded(false);
      }
    };
    window.addEventListener('travio_toggle_mobile_sidebar', handleToggleDrawer);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('travio_toggle_mobile_sidebar', handleToggleDrawer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('travio_sidebar_state', { detail: { expanded: isMobileExpanded } })
    );
  }, [isMobileExpanded]);

  const handleBrandClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1100) {
      setIsMobileExpanded(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeMobileMenu = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1100) {
      setIsMobileExpanded(false);
    }
  };

  return (
    <>
      {isMobileExpanded && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${isMobileExpanded ? 'mobile-expanded' : ''}`}>
      {/* Branding & Mobile Expand Button */}
      <div className="sidebar-brand">
        <NavLink to="/dashboard" className="logo-link" onClick={handleBrandClick}>
          <span className="material-symbols-rounded logo-icon">flight_takeoff</span>
          <div className="logo-text">
            <h1>Travio</h1>
            <p>{t('Explore. Plan. Travel.')}</p>
          </div>
        </NavLink>

        <button
          type="button"
          className="sidebar-mobile-toggle"
          onClick={() => setIsMobileExpanded((prev) => !prev)}
          aria-expanded={isMobileExpanded}
          aria-label={isMobileExpanded ? t('Collapse navigation menu') : t('Expand navigation menu')}
        >
          <span className="material-symbols-rounded">
            {isMobileExpanded ? 'chevron_left' : 'menu'}
          </span>
        </button>
      </div>

      {/* Main Navigation Links */}
      <nav className="sidebar-nav" aria-label={t('Main navigation')}>
        <ul className="nav-list">
          <li>
            <NavLink to="/dashboard" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/dashboard')} onFocus={() => prefetchRoute('/dashboard')}>
              <span className="material-symbols-rounded">home</span>
              <span className="nav-text">{t('nav.home', 'Home')}</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/explore" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/explore')} onFocus={() => prefetchRoute('/explore')}>
              <span className="material-symbols-rounded">explore</span>
              <span className="nav-text">{t('nav.explore', 'Explore')}</span>
            </NavLink>
          </li>

          <li className="nav-divider" role="separator" aria-hidden="true" />

          <li>
            <NavLink to="/booking" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/booking')} onFocus={() => prefetchRoute('/booking')}>
              <span className="material-symbols-rounded">airplane_ticket</span>
              <span className="nav-text">{t('nav.bookTrip', 'Book a Trip')}</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/trip-planner" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/trip-planner')} onFocus={() => prefetchRoute('/trip-planner')}>
              <span className="material-symbols-rounded">luggage</span>
              <span className="nav-text">{t('Trip Planner')}</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/geoweather" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/geoweather')} onFocus={() => prefetchRoute('/geoweather')}>
              <span className="material-symbols-rounded">travel_explore</span>
              <span className="nav-text">{t('nav.geoWeather', 'GeoWeather')}</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/food-guide" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/food-guide')} onFocus={() => prefetchRoute('/food-guide')}>
              <span className="material-symbols-rounded">restaurant</span>
              <span className="nav-text">{t('nav.foodGuide', 'Food Guide')}</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/journal" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/journal')} onFocus={() => prefetchRoute('/journal')}>
              <span className="material-symbols-rounded">menu_book</span>
              <span className="nav-text">{t('nav.journal', 'Journal')}</span>
            </NavLink>
          </li>
        </ul>

        <div className="sidebar-bottom">
          <div className="premium-section">
            <NavLink to="/membership" className="premium-btn" onClick={closeMobileMenu} onMouseEnter={() => prefetchRoute('/membership')} onFocus={() => prefetchRoute('/membership')}>
              <span className="material-symbols-rounded">workspace_premium</span>
              <span className="nav-text">{t('nav.getPremium', 'Get Premium')}</span>
            </NavLink>
          </div>

          <div className="support-card">
            <h4>{t('nav.needHelp', 'Need Help?')}</h4>
            <p>{t('nav.support', '24/7 Travel Support')}</p>
            <a href="tel:+910000000000" className="support-link">
              <span className="material-symbols-rounded">support_agent</span>
              <span>+91 XXXXX XXXXX</span>
            </a>
          </div>
        </div>
      </nav>
    </aside>
    </>
  );
};

export default Sidebar;
