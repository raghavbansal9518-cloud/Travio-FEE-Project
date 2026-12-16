import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store/store';
import { routeLoaders, scheduleIdleRoutePrefetch } from './utils/routePrefetch';

// Core Entry Pages
import LandingPage from './pages/LandingPage';

// Lazy-loaded Route Pages for Code Splitting
const Dashboard = lazy(routeLoaders.dashboard);
const AuthPage = lazy(routeLoaders.auth);
const GeoWeather = lazy(routeLoaders.geoWeather);
const Explore = lazy(routeLoaders.explore);
const DestinationDetails = lazy(routeLoaders.destinationDetails);
const BookingsPage = lazy(routeLoaders.bookings);
const Booking = lazy(routeLoaders.booking);
const TripPlannerPage = lazy(routeLoaders.tripPlanner);
const FoodGuide = lazy(routeLoaders.foodGuide);
const Activities = lazy(routeLoaders.activities);
const WishlistPage = lazy(routeLoaders.wishlist);
const JournalPage = lazy(routeLoaders.journal);
const JournalStoryPage = lazy(routeLoaders.journalStory);
const BadgesPage = lazy(routeLoaders.badges);
const SettingsPage = lazy(routeLoaders.settings);
const ProfilePage = lazy(routeLoaders.profile);
const NotFoundPage = lazy(routeLoaders.notFound);

// Layout & Shell Components
import Sidebar from './components/common/Sidebar';
import ErrorBoundary from './components/common/ErrorBoundary';
import ProtectedRoute from './components/common/ProtectedRoute';

// Context Providers
import { TravelProvider } from './context/TravelContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';

function RouteLoadingFallback() {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#16181D',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        color: '#94a3b8',
        fontSize: '0.95rem'
      }}
    >
      <span className="material-symbols-rounded" style={{ fontSize: '32px', color: '#8b5cf6' }}>
        flight_takeoff
      </span>
      <span>{t('Loading view...')}</span>
    </div>
  );
}

function MainLayout() {
  useEffect(() => scheduleIdleRoutePrefetch(), []);

  return (
    <div className="page-layout home-theme">
      <Sidebar />
      <main className="main-content">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />

        {/* Public App Route (Accessible without sign-in) */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Protected Routes (Require sign-in at least once before accessing) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/explore" element={<Explore />} />
            <Route path="/destination/:id" element={<DestinationDetails />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/hotels" element={<Booking initialCategory="STAY" />} />
            <Route path="/stays" element={<Booking initialCategory="STAY" />} />
            <Route path="/flights" element={<Booking initialCategory="MOVE" initialTransport="flights" />} />
            <Route path="/trains" element={<Booking initialCategory="MOVE" initialTransport="trains" />} />
            <Route path="/buses" element={<Booking initialCategory="MOVE" initialTransport="buses" />} />
            <Route path="/cabs" element={<Booking initialCategory="MOVE" initialTransport="cabs" />} />
            <Route path="/experiences" element={<Booking initialCategory="EXPERIENCE" />} />
            <Route path="/transport" element={<Navigate to="/booking" replace />} />
            <Route path="/trip-planner" element={<TripPlannerPage />} />
            <Route path="/trip" element={<Navigate to="/trip-planner" replace />} />
            <Route path="/geoweather" element={<GeoWeather />} />
            <Route path="/food-guide" element={<FoodGuide />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/badges" element={<BadgesPage />} />
            <Route path="/badges/:badgeId" element={<BadgesPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/trips" element={<Navigate to="/bookings" replace />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/journal/:entryId" element={<JournalStoryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/membership" element={<SettingsPage defaultTab="membership" />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <LanguageProvider>
          <TravelProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </TravelProvider>
        </LanguageProvider>
      </ErrorBoundary>
    </Provider>
  );
}
