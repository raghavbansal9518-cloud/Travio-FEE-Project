import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store/store';

// Core Entry Pages
import LandingPage from './pages/LandingPage';

// Lazy-loaded Route Pages for Code Splitting
const Dashboard = lazy(() => import('./pages/Dashboard'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const GeoWeather = lazy(() => import('./pages/GeoWeather'));
const Explore = lazy(() => import('./pages/Explore'));
const DestinationDetails = lazy(() => import('./pages/DestinationDetails'));
const BookingsPage = lazy(() => import('./pages/BookingsPage'));
const Booking = lazy(() => import('./pages/Booking'));
const TripPlannerPage = lazy(() => import('./pages/TripPlannerPage'));
const FoodGuide = lazy(() => import('./pages/FoodGuide'));
const Activities = lazy(() => import('./pages/Activities'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const JournalPage = lazy(() => import('./pages/JournalPage'));
const JournalStoryPage = lazy(() => import('./pages/JournalStoryPage'));
const BadgesPage = lazy(() => import('./pages/BadgesPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Layout & Shell Components
import Sidebar from './components/common/Sidebar';
import ErrorBoundary from './components/common/ErrorBoundary';
import ProtectedRoute from './components/common/ProtectedRoute';

// Context Providers
import { TravelProvider } from './context/TravelContext';
import { LanguageProvider } from './context/LanguageContext';

function RouteLoadingFallback() {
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
      <span>Loading view...</span>
    </div>
  );
}

function MainLayout() {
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

        {/* Main App Routes with Persistent Sidebar Navigation */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/destination/:id" element={<DestinationDetails />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/trip-planner" element={<TripPlannerPage />} />
          <Route path="/trip" element={<Navigate to="/trip-planner" replace />} />
          <Route path="/hotels" element={<Booking initialCategory="STAY" />} />
          <Route path="/stays" element={<Booking initialCategory="STAY" />} />
          <Route path="/flights" element={<Booking initialCategory="MOVE" initialTransport="flights" />} />
          <Route path="/trains" element={<Booking initialCategory="MOVE" initialTransport="trains" />} />
          <Route path="/buses" element={<Booking initialCategory="MOVE" initialTransport="buses" />} />
          <Route path="/cabs" element={<Booking initialCategory="MOVE" initialTransport="cabs" />} />
          <Route path="/experiences" element={<Booking initialCategory="EXPERIENCE" />} />
          <Route path="/transport" element={<Navigate to="/booking" replace />} />
          <Route path="/geoweather" element={<GeoWeather />} />
          <Route path="/food-guide" element={<FoodGuide />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/badges" element={<BadgesPage />} />
          <Route path="/badges/:badgeId" element={<BadgesPage />} />

          {/* Protected User Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/trips" element={<Navigate to="/bookings" replace />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/journal/:entryId" element={<JournalStoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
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
