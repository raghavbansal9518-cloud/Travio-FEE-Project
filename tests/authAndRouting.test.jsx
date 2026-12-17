import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from '../src/store/store';
import {
  registerUser,
  loginUser,
  loginDemoAccount,
  logoutCurrentUser,
  getCurrentUser,
  isAuthenticatedSession,
  hashDemoPassword
} from '../src/services/userProfileService';
import ProtectedRoute from '../src/components/common/ProtectedRoute';
import { LanguageProvider } from '../src/context/LanguageContext';
import { TravelProvider } from '../src/context/TravelContext';
import { AppRoutes } from '../src/App';

describe('Auth Service & Protected Routing', () => {
  it('registers a user with hashed credentials and maintains an authenticated session', () => {
    const res = registerUser({
      firstName: 'Aarav',
      lastName: 'Mehta',
      email: 'aarav@example.com',
      password: 'Password123!'
    });

    expect(res.success).toBe(true);
    expect(isAuthenticatedSession()).toBe(true);

    const user = getCurrentUser();
    expect(user).not.toBeNull();
    expect(user.email).toBe('aarav@example.com');
    expect(user.name).toBe('Aarav Mehta');
    expect(localStorage.getItem('auth_password')).toBeNull();

    const registry = JSON.parse(localStorage.getItem('travio_accounts'));
    const created = registry.find((acc) => acc.email === 'aarav@example.com');
    expect(created).toBeDefined();
    expect(created.password).toBeUndefined();
    expect(created.passwordHash).toBe(hashDemoPassword('Password123!'));
  });

  it('rejects unregistered accounts and wrong passwords without auto-signing up', () => {
    const missing = loginUser('nobody@example.com', 'secret123');
    expect(missing.success).toBe(false);
    expect(isAuthenticatedSession()).toBe(false);

    registerUser({
      firstName: 'Maya',
      lastName: 'Rao',
      email: 'maya@example.com',
      password: 'CorrectPassword1'
    });
    logoutCurrentUser();

    const wrongPass = loginUser('maya@example.com', 'WrongPass');
    expect(wrongPass.success).toBe(false);
    expect(getCurrentUser()).toBeNull();
  });

  it('migrates legacy plaintext passwords on valid login and blocks email-based admin escalation', () => {
    localStorage.setItem('travio_accounts', JSON.stringify([
      {
        name: 'Admin Spoof',
        email: 'admin@example.com',
        password: 'LegacyPassword1',
        role: 'user'
      }
    ]));

    const res = loginUser('admin@example.com', 'LegacyPassword1');
    expect(res.success).toBe(true);

    expect(localStorage.getItem('auth_role')).toBe('user');
    const registry = JSON.parse(localStorage.getItem('travio_accounts'));
    const migrated = registry.find((acc) => acc.email === 'admin@example.com');
    expect(migrated).toBeDefined();
    expect(migrated.password).toBeUndefined();
    expect(migrated.passwordHash).toBe(hashDemoPassword('LegacyPassword1'));
  });

  it('signs into explicit demo mode and clears state on logout', () => {
    const demo = loginDemoAccount();
    expect(demo.success).toBe(true);
    expect(getCurrentUser()?.email).toBe('aarav.sharma@example.com');

    logoutCurrentUser();
    expect(getCurrentUser()).toBeNull();
    expect(isAuthenticatedSession()).toBe(false);
  });

  it('redirects unauthenticated users from ProtectedRoute to /auth and renders content when authenticated', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route path="/auth" element={<div>Sign In Gate</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>Private Bookings</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Sign In Gate')).toBeInTheDocument();
    unmount();

    loginDemoAccount();
    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route path="/auth" element={<div>Sign In Gate</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>Private Bookings</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Private Bookings')).toBeInTheDocument();
  });

  it('renders LandingPage on / and NotFoundPage on unknown deep routes', async () => {
    const { unmount } = render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );
    expect(screen.getByRole('heading', { name: /Travio/i })).toBeInTheDocument();
    unmount();

    render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/reviews']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/404/)).toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('renders NotFoundPage on unknown deep routes', async () => {
    render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/does-not-exist-xyz']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/404/)).toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('keeps /dashboard public while redirecting other app options to /auth until signed in', async () => {
    const { unmount } = render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/dashboard']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Welcome,/i)).toBeInTheDocument();
    }, { timeout: 6000 });
    unmount();

    // Direct navigation to a protected option (e.g. /explore) while logged out redirects to /auth
    const gatedRender = render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/explore']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Log in to Travio/i)).toBeInTheDocument();
    }, { timeout: 6000 });
    gatedRender.unmount();

    // Signing in once unlocks direct navigation cleanly
    loginDemoAccount();
    render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter initialEntries={['/explore']}>
              <AppRoutes />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Where will you go next/i)).toBeInTheDocument();
    }, { timeout: 6000 });
  }, 15000);
});
