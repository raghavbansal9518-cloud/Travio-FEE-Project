import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from '../src/store/store';
import { LanguageProvider } from '../src/context/LanguageContext';
import { TravelProvider } from '../src/context/TravelContext';
import PassengerForm from '../src/components/booking/PassengerForm';
import FilterModal from '../src/components/explore/FilterModal';
import CancelBookingModal from '../src/components/booking/CancelBookingModal';
import AuthPage from '../src/pages/AuthPage';
import LanguageSelector from '../src/components/common/LanguageSelector';
import Header from '../src/components/common/Header';
import Sidebar from '../src/components/common/Sidebar';
import FlightBooking from '../src/components/booking/FlightBooking';
import StaySection from '../src/components/booking/StaySection';
import { loginDemoAccount } from '../src/services/userProfileService';

function PassengerFormWrapper() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Male',
    hasInsurance: true,
    hasCarbonOffset: true,
    specialRequests: ''
  });
  const [errors, setErrors] = useState({});
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);

  return (
    <LanguageProvider>
      <PassengerForm
        formData={formData}
        setFormData={setFormData}
        errors={errors}
        setErrors={setErrors}
        appliedPromo={appliedPromo}
        setAppliedPromo={setAppliedPromo}
        promoDiscount={promoDiscount}
        setPromoDiscount={setPromoDiscount}
      />
      <div data-testid="promo-val">{promoDiscount}</div>
    </LanguageProvider>
  );
}

describe('Interactive UI Forms & Modals', () => {
  it('validates passenger contact fields on blur and applies promo code TRAVIO500', () => {
    render(<PassengerFormWrapper />);

    const emailInput = screen.getByLabelText(/Email Address/i);
    fireEvent.change(emailInput, { target: { name: 'email', value: 'invalid-email' } });
    fireEvent.blur(emailInput);
    expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();

    fireEvent.change(emailInput, { target: { name: 'email', value: 'valid@example.com' } });
    fireEvent.blur(emailInput);
    expect(screen.queryByText(/Please enter a valid email address/i)).not.toBeInTheDocument();

    const promoInput = screen.getByPlaceholderText(/TRAVIO500/i);
    fireEvent.change(promoInput, { target: { value: 'TRAVIO500' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Code/i }));
    expect(screen.getByTestId('promo-val')).toHaveTextContent('500');
  });

  it('syncs FilterModal state when filters prop resets externally', () => {
    const empty = { country: null, maxBudget: 100000, weather: [], travelTypes: [], duration: [] };
    const filtered = { country: 'India', maxBudget: 40000, weather: ['sunny'], travelTypes: [], duration: [] };
    const onApplyFilters = vi.fn();

    const { rerender } = render(
      <LanguageProvider>
        <FilterModal
          isOpen={true}
          onClose={vi.fn()}
          filters={filtered}
          onApplyFilters={onApplyFilters}
          onResetFilters={vi.fn()}
          matchingCount={3}
        />
      </LanguageProvider>
    );

    expect(screen.getByText(/40,000/)).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <FilterModal
          isOpen={true}
          onClose={vi.fn()}
          filters={empty}
          onApplyFilters={onApplyFilters}
          onResetFilters={vi.fn()}
          matchingCount={15}
        />
      </LanguageProvider>
    );

    expect(screen.getByText(/1,00,000/)).toBeInTheDocument();
  });

  it('computes statutory cancellation fee and confirms cancellation via CancelBookingModal', async () => {
    const onConfirm = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();

    render(
      <LanguageProvider>
        <CancelBookingModal
          booking={{
            id: 'TRV-101',
            title: 'IndiGo DEL -> GOI',
            departureDate: '2026-12-22',
            totalCost: 10000
          }}
          onClose={onClose}
          onConfirm={onConfirm}
          showToast={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(screen.getByText(/- ₹1,500/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm & Refund ₹8,500/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirm & Refund ₹8,500/i }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('TRV-101');
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('renders AuthPage with explicit demo disclaimer and triggers login validation on empty submit', () => {
    render(
      <LanguageProvider>
        <TravelProvider>
          <MemoryRouter>
            <AuthPage />
          </MemoryRouter>
        </TravelProvider>
      </LanguageProvider>
    );

    expect(screen.getByText(/Frontend demo authentication only/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));
    expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
  });

  it('renders inline SVG flags in LanguageSelector across browsers and switches languages', async () => {
    const { container } = render(
      <LanguageProvider>
        <LanguageSelector />
      </LanguageProvider>
    );

    const toggle = screen.getByRole('button', { name: /Change language/i });
    expect(container.querySelector('[data-flag-code="en"] svg')).not.toBeNull();

    fireEvent.click(toggle);
    const frOption = screen.getByText(/French/i);
    expect(container.querySelector('[data-flag-code="fr"] svg')).not.toBeNull();
    fireEvent.click(frOption);

    await waitFor(() => {
      expect(container.querySelector('[data-flag-code="fr"] svg')).not.toBeNull();
    });
  });

  it('toggles mobile navigation drawer between Header menu button and Sidebar and marks Redux notifications read', () => {
    loginDemoAccount();
    const { container } = render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <MemoryRouter>
              <Sidebar />
              <Header />
            </MemoryRouter>
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    const sidebar = container.querySelector('aside.sidebar');
    const header = container.querySelector('header.travio-top-header');
    expect(sidebar).not.toHaveClass('mobile-expanded');
    expect(sidebar.querySelector('a[href="/badges"]')).toBeNull();
    expect(sidebar.querySelector('a[href="/settings"]')).toBeNull();
    expect(sidebar.querySelector('a[href="/booking"]')).not.toBeNull();
    expect(sidebar.querySelector('a[href="/trip-planner"]')).not.toBeNull();
    expect(sidebar.querySelector('a[href="/membership"]')).toBeNull();
    expect(sidebar.querySelector('.premium-btn')).toBeNull();
    expect(header.querySelector('a[href="/trip-planner"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /User Profile and Menu/i }));
    const profileMenu = container.querySelector('.travio-profile-menu');
    expect(profileMenu).not.toBeNull();
    expect(profileMenu).toHaveTextContent(/Profile/i);
    expect(profileMenu).toHaveTextContent(/My Bookings/i);
    expect(profileMenu).toHaveTextContent(/Badges/i);
    expect(profileMenu).toHaveTextContent(/Settings/i);
    expect(profileMenu).toHaveTextContent(/Logout/i);

    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    expect(sidebar).toHaveClass('mobile-expanded');

    const backdrop = container.querySelector('.sidebar-mobile-backdrop');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop);
    expect(sidebar).not.toHaveClass('mobile-expanded');

    // Notifications unread badge should clear when opened via Redux dispatch
    expect(container.querySelector('.travio-live-dot-badge')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    expect(container.querySelector('.travio-live-dot-badge')).toBeNull();
  });

  it('allows changing number of travelers in FlightBooking and scales selected booking total', () => {
    loginDemoAccount();
    const onSelectBookingItem = vi.fn();

    render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <FlightBooking onSelectBookingItem={onSelectBookingItem} />
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    const travelersBtn = screen.getByRole('button', { name: /Select travelers/i });
    expect(travelersBtn).toHaveAttribute('aria-expanded', 'false');
    expect(travelersBtn).toHaveTextContent('1');
    expect(travelersBtn).toHaveTextContent(/Traveler/i);

    fireEvent.click(travelersBtn);
    expect(travelersBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: /TRAVELERS/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Increase adults/i }));
    fireEvent.click(screen.getByRole('button', { name: /Increase children/i }));

    expect(travelersBtn).toHaveTextContent('3');
    expect(travelersBtn).toHaveTextContent(/Travelers/i);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(travelersBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: /TRAVELERS/i })).not.toBeInTheDocument();

    const selectButtons = screen.getAllByRole('button', { name: /Select Flight/i });
    fireEvent.click(selectButtons[0]);
    expect(onSelectBookingItem).toHaveBeenCalledTimes(1);
    expect(onSelectBookingItem.mock.calls[0][0].travelersCount).toBe(3);
  });

  it('allows changing guests and rooms in StaySection and closes on outside click', () => {
    loginDemoAccount();
    render(
      <Provider store={store}>
        <LanguageProvider>
          <TravelProvider>
            <StaySection onSelectBookingItem={vi.fn()} />
          </TravelProvider>
        </LanguageProvider>
      </Provider>
    );

    const guestsBtn = screen.getByRole('button', { name: /Select guests and rooms/i });
    expect(guestsBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(guestsBtn);
    expect(guestsBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Increase rooms/i }));
    fireEvent.click(screen.getByRole('button', { name: /Increase adults/i }));
    fireEvent.click(screen.getByRole('button', { name: /Increase children/i }));

    expect(guestsBtn).toHaveTextContent(/2 Room • 3 Adults/i);
    expect(guestsBtn).toHaveTextContent(/\+1 Child/i);

    fireEvent.mouseDown(document.body);
    expect(guestsBtn).toHaveAttribute('aria-expanded', 'false');
  });
});
