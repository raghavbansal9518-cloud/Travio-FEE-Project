// Shared lazy route loaders so React.lazy and hover/idle prefetch share the exact same chunks.
export const routeLoaders = {
  dashboard: () => import('../pages/Dashboard'),
  auth: () => import('../pages/AuthPage'),
  geoWeather: () => import('../pages/GeoWeather'),
  explore: () => import('../pages/Explore'),
  destinationDetails: () => import('../pages/DestinationDetails'),
  bookings: () => import('../pages/BookingsPage'),
  booking: () => import('../pages/Booking'),
  tripPlanner: () => import('../pages/TripPlannerPage'),
  foodGuide: () => import('../pages/FoodGuide'),
  activities: () => import('../pages/Activities'),
  wishlist: () => import('../pages/WishlistPage'),
  journal: () => import('../pages/JournalPage'),
  journalStory: () => import('../pages/JournalStoryPage'),
  badges: () => import('../pages/BadgesPage'),
  settings: () => import('../pages/SettingsPage'),
  profile: () => import('../pages/ProfilePage'),
  notFound: () => import('../pages/NotFoundPage')
};

const prefetchedKeys = new Set();

function resolveLoaderKey(path) {
  const clean = String(path || '').split('?')[0].trim().toLowerCase();
  if (!clean || clean === '/' || clean === '/dashboard') return 'dashboard';
  if (clean.startsWith('/auth')) return 'auth';
  if (clean.startsWith('/explore')) return 'explore';
  if (clean.startsWith('/destination/')) return 'destinationDetails';
  if (clean.startsWith('/bookings') || clean.startsWith('/trips')) return 'bookings';
  if (
    clean.startsWith('/booking')
    || clean.startsWith('/hotels')
    || clean.startsWith('/stays')
    || clean.startsWith('/flights')
    || clean.startsWith('/trains')
    || clean.startsWith('/buses')
    || clean.startsWith('/cabs')
    || clean.startsWith('/experiences')
    || clean.startsWith('/transport')
  ) {
    return 'booking';
  }
  if (clean.startsWith('/trip-planner') || clean === '/trip') return 'tripPlanner';
  if (clean.startsWith('/geoweather')) return 'geoWeather';
  if (clean.startsWith('/food-guide')) return 'foodGuide';
  if (clean.startsWith('/activities')) return 'activities';
  if (clean.startsWith('/wishlist')) return 'wishlist';
  if (clean.startsWith('/journal/')) return 'journalStory';
  if (clean.startsWith('/journal')) return 'journal';
  if (clean.startsWith('/badges')) return 'badges';
  if (clean.startsWith('/settings') || clean.startsWith('/membership')) return 'settings';
  if (clean.startsWith('/profile')) return 'profile';
  return null;
}

export function prefetchRoute(path) {
  const key = resolveLoaderKey(path);
  if (!key || prefetchedKeys.has(key)) return;
  prefetchedKeys.add(key);
  const loader = routeLoaders[key];
  if (typeof loader === 'function') {
    loader().catch(() => {
      prefetchedKeys.delete(key);
    });
  }
  if (key === 'geoWeather' && typeof Image !== 'undefined') {
    ['/images/weather/bg_default.webp', '/images/weather/bg_sunny.webp', '/images/weather/bg_clear.webp'].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }
}

export function scheduleIdleRoutePrefetch() {
  if (typeof window === 'undefined') return () => {};
  const conn = window.navigator?.connection;
  if (conn?.saveData) return () => {};

  const priorityRoutes = [
    '/dashboard',
    '/explore',
    '/booking',
    '/bookings',
    '/profile',
    '/badges',
    '/settings',
    '/trip-planner',
    '/wishlist',
    '/food-guide',
    '/journal',
    '/geoweather'
  ];

  let cancelled = false;
  let timerId = null;

  const runBatch = () => {
    if (cancelled) return;
    priorityRoutes.forEach((routePath, index) => {
      setTimeout(() => {
        if (!cancelled) prefetchRoute(routePath);
      }, index * 120);
    });
  };

  if (typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(runBatch, { timeout: 1500 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(idleId);
    };
  }

  timerId = window.setTimeout(runBatch, 800);
  return () => {
    cancelled = true;
    window.clearTimeout(timerId);
  };
}
