import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from '../src/store/store';
import { LanguageProvider } from '../src/context/LanguageContext';
import { TravelProvider } from '../src/context/TravelContext';
import { loginDemoAccount } from '../src/services/userProfileService';

import Dashboard from '../src/pages/Dashboard';
import Explore from '../src/pages/Explore';
import DestinationDetails from '../src/pages/DestinationDetails';
import Booking from '../src/pages/Booking';
import TripPlannerPage from '../src/pages/TripPlannerPage';
import BookingsPage from '../src/pages/BookingsPage';
import Activities from '../src/pages/Activities';
import FoodGuide from '../src/pages/FoodGuide';
import WishlistPage from '../src/pages/WishlistPage';
import BadgesPage from '../src/pages/BadgesPage';
import GeoWeather from '../src/pages/GeoWeather';
import JournalPage from '../src/pages/JournalPage';
import ProfilePage from '../src/pages/ProfilePage';
import SettingsPage from '../src/pages/SettingsPage';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="mock-leaflet-map">{children}</div>,
  TileLayer: () => null,
  Marker: ({ children }) => <div>{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn() }),
  useMapEvents: () => null
}));

const MOCK_WEATHER = {
  current: {
    temperature_2m: 28,
    relative_humidity_2m: 64,
    apparent_temperature: 30,
    weather_code: 0,
    wind_speed_10m: 12,
    surface_pressure: 1012
  },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18'],
    weather_code: [0, 1, 2],
    temperature_2m_max: [31, 30, 29],
    temperature_2m_min: [23, 22, 22],
    precipitation_probability_max: [5, 10, 15]
  },
  hourly: {
    time: ['2026-12-16T09:00', '2026-12-16T12:00', '2026-12-16T15:00'],
    temperature_2m: [25, 29, 30],
    weather_code: [0, 1, 1]
  }
};

function renderPage(ui, initialEntry = '/') {
  return render(
    <Provider store={store}>
      <LanguageProvider>
        <TravelProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            {ui}
          </MemoryRouter>
        </TravelProvider>
      </LanguageProvider>
    </Provider>
  );
}

describe('Travio Pages End-to-End Rendering, Flows & i18n Switching', () => {
  beforeEach(() => {
    loginDemoAccount();
    globalThis.fetch = vi.fn((url) => {
      const target = String(url);
      if (target.includes('open-meteo')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_WEATHER)
        });
      }
      if (target.includes('foodGuideCatalog.json')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([])
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ results: [] })
      });
    });
  });

  it('renders Dashboard cleanly and translates headings when switching language', async () => {
    renderPage(<Dashboard />, '/dashboard');

    expect(screen.getByText(/Travel Highlight/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Change language/i }));
    fireEvent.click(screen.getByText(/Spanish/i));

    await waitFor(() => {
      expect(screen.getByText(/Destacado del Mes/i)).toBeInTheDocument();
      expect(document.documentElement.lang).toBe('es');
    });
  });

  it('renders Explore and DestinationDetails routes cleanly', () => {
    const exploreView = renderPage(<Explore />, '/explore');
    const exploreSearch = screen.getByLabelText('Search destinations');
    expect(exploreSearch).toBeInTheDocument();

    // Filter to Beaches (28 destinations) -> verify pagination & sort controls
    fireEvent.click(screen.getByRole('heading', { level: 3, name: /^Beaches$/i }));
    expect(screen.getByLabelText(/Sort destinations/i)).toBeInTheDocument();
    const showMoreBtn = screen.getByRole('button', { name: /Show More/i });
    expect(showMoreBtn).toHaveTextContent('12 /');
    fireEvent.click(showMoreBtn);
    expect(screen.getByRole('button', { name: /Show More/i })).toHaveTextContent('24 /');

    fireEvent.change(screen.getByLabelText(/Sort destinations/i), { target: { value: 'budgetLow' } });
    expect(screen.getByLabelText(/Sort destinations/i)).toHaveValue('budgetLow');

    exploreView.unmount();

    renderPage(
      <Routes>
        <Route path="/destination/:id" element={<DestinationDetails />} />
      </Routes>,
      '/destination/goa'
    );
    expect(screen.getByRole('heading', { level: 1, name: /Goa/i })).toBeInTheDocument();
  });

  it('renders Booking flow tabs, TripPlannerPage, and BookingsPage', () => {
    const bookingView = renderPage(<Booking />, '/booking');
    expect(screen.getByRole('button', { name: /Stay/i })).toBeInTheDocument();
    bookingView.unmount();

    const plannerView = renderPage(<TripPlannerPage />, '/trip-planner');
    expect(plannerView.container.querySelector('.header-wrapper, header')).not.toBeNull();
    plannerView.unmount();

    renderPage(<BookingsPage />, '/bookings');
    expect(screen.getByPlaceholderText(/Search by city, airline, PNR/i)).toBeInTheDocument();
  });

  it('renders Activities, FoodGuide, WishlistPage, and BadgesPage', async () => {
    const actView = renderPage(<Activities />, '/activities');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    actView.unmount();

    const foodView = renderPage(<FoodGuide />, '/food-guide');
    await waitFor(() => {
      expect(screen.getByText(/Traditional Goan Fish Curry with Steamed Rice/i)).toBeInTheDocument();
    });
    foodView.unmount();

    const wishView = renderPage(<WishlistPage />, '/wishlist');
    expect(screen.getByPlaceholderText(/Search your saved places/i)).toBeInTheDocument();
    wishView.unmount();

    renderPage(<BadgesPage />, '/badges');
    expect(screen.getByPlaceholderText(/Search badges/i)).toBeInTheDocument();
  });

  it('renders GeoWeather, JournalPage, ProfilePage, and SettingsPage', async () => {
    const geoView = renderPage(<GeoWeather />, '/geoweather');
    await waitFor(() => {
      expect(screen.getByTestId('mock-leaflet-map')).toBeInTheDocument();
    });
    geoView.unmount();

    const journalView = renderPage(<JournalPage />, '/journal');
    expect(screen.getByPlaceholderText(/Search titles, destinations, stories or tags/i)).toBeInTheDocument();
    journalView.unmount();

    const profileView = renderPage(<ProfilePage />, '/profile');
    expect(screen.getAllByText(/Aarav Sharma/i).length).toBeGreaterThan(0);
    profileView.unmount();

    renderPage(<SettingsPage />, '/settings');
    expect(screen.getByRole('heading', { level: 2, name: /Personal & Travel Credentials/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Travel Preferences/i }));
    expect(screen.getByRole('heading', { level: 2, name: /Default Travel Preferences/i })).toBeInTheDocument();
  });
});
