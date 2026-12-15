import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LanguageProvider } from '../src/context/LanguageContext';
import { TravelProvider, useTravel } from '../src/context/TravelContext';
import { registerUser, loginUser } from '../src/services/userProfileService';
import { loadJournalData, saveUserEntries } from '../src/services/journalService';
import { getTodayDate } from '../src/utils/dateUtils';

function TravelHarness() {
  const {
    bookings,
    wishlist,
    badges,
    tripPlan,
    addBooking,
    updateBooking,
    cancelBooking,
    deleteBooking,
    toggleWishlist,
    addToTripPlan,
    removeTripItem
  } = useTravel();

  return (
    <div>
      <div data-testid="booking-count">{bookings.length}</div>
      <div data-testid="booking-status">{bookings[0]?.status || 'none'}</div>
      <div data-testid="booking-passenger">{bookings[0]?.passenger?.fullName || 'none'}</div>
      <div data-testid="wishlist-count">{wishlist.length}</div>
      <div data-testid="trip-count">{tripPlan.items.length}</div>
      <div data-testid="first-trip-unlocked">
        {String(Boolean(badges.find((b) => b.id === 'first-adventure')?.unlocked))}
      </div>

      <button
        type="button"
        onClick={() => addBooking({
          id: 'TRV-HARNESS-1',
          type: 'FLIGHT',
          title: 'IndiGo DEL-BOM',
          from: 'Delhi',
          to: 'Mumbai',
          date: getTodayDate(),
          price: 5900,
          passenger: { fullName: 'Initial Name' }
        })}
      >
        Add Booking
      </button>

      <button
        type="button"
        onClick={() => updateBooking('TRV-HARNESS-1', { fullName: 'Updated Name' })}
      >
        Update Booking
      </button>

      <button
        type="button"
        onClick={() => cancelBooking('TRV-HARNESS-1')}
      >
        Cancel Booking
      </button>

      <button
        type="button"
        onClick={() => deleteBooking('TRV-HARNESS-1')}
      >
        Delete Booking
      </button>

      <button
        type="button"
        onClick={() => toggleWishlist({
          id: 'kyoto-test-dest',
          name: 'Kyoto Autumn Temple',
          country: 'Japan',
          category: 'heritage'
        })}
      >
        Toggle Kyoto
      </button>

      <button
        type="button"
        onClick={() => addToTripPlan({
          id: 'swiss-hotel-1',
          category: 'HOTEL',
          title: 'Zermatt Chalet',
          unitPrice: 12000
        }, { id: 'switzerland', name: 'Switzerland', country: 'Switzerland' })}
      >
        Add Swiss Hotel
      </button>

      <button
        type="button"
        onClick={() => {
          if (tripPlan.items[0]) removeTripItem(tripPlan.items[0].uid);
        }}
      >
        Remove First Trip Item
      </button>
    </div>
  );
}

describe('TravelContext Isolation, CRUD Lifecycle & Journal Persistence', () => {
  it('supports booking add, update, cancel, delete and isolates accounts cleanly', async () => {
    registerUser({ firstName: 'Alice', lastName: 'One', email: 'alice@example.com', password: 'Password1!' });

    const { unmount } = render(
      <LanguageProvider>
        <TravelProvider>
          <TravelHarness />
        </TravelProvider>
      </LanguageProvider>
    );

    expect(screen.getByTestId('booking-count')).toHaveTextContent('0');

    fireEvent.click(screen.getByText('Add Booking'));
    expect(screen.getByTestId('booking-count')).toHaveTextContent('1');
    expect(screen.getByTestId('booking-status')).toHaveTextContent('Confirmed');
    expect(screen.getByTestId('booking-passenger')).toHaveTextContent('Initial Name');

    fireEvent.click(screen.getByText('Update Booking'));
    expect(screen.getByTestId('booking-passenger')).toHaveTextContent('Updated Name');

    fireEvent.click(screen.getByText('Cancel Booking'));
    expect(screen.getByTestId('booking-status')).toHaveTextContent('Cancelled');

    // Switch user to Bob -> must NOT see Alice's booking
    unmount();
    registerUser({ firstName: 'Bob', lastName: 'Two', email: 'bob@example.com', password: 'Password2!' });

    const bobRender = render(
      <LanguageProvider>
        <TravelProvider>
          <TravelHarness />
        </TravelProvider>
      </LanguageProvider>
    );
    expect(screen.getByTestId('booking-count')).toHaveTextContent('0');
    bobRender.unmount();

    // Switch back to Alice -> delete her booking
    loginUser('alice@example.com', 'Password1!');
    render(
      <LanguageProvider>
        <TravelProvider>
          <TravelHarness />
        </TravelProvider>
      </LanguageProvider>
    );
    expect(screen.getByTestId('booking-count')).toHaveTextContent('1');
    fireEvent.click(screen.getByText('Delete Booking'));
    expect(screen.getByTestId('booking-count')).toHaveTextContent('0');
  });

  it('toggles wishlist items and unlocks travel badges upon confirmed bookings', async () => {
    registerUser({ firstName: 'Riya', lastName: 'Sen', email: 'riya@example.com', password: 'Password1!' });

    render(
      <LanguageProvider>
        <TravelProvider>
          <TravelHarness />
        </TravelProvider>
      </LanguageProvider>
    );

    const initialCount = Number(screen.getByTestId('wishlist-count').textContent);
    fireEvent.click(screen.getByText('Toggle Kyoto'));
    expect(screen.getByTestId('wishlist-count')).toHaveTextContent(String(initialCount + 1));

    fireEvent.click(screen.getByText('Toggle Kyoto'));
    expect(screen.getByTestId('wishlist-count')).toHaveTextContent(String(initialCount));

    fireEvent.click(screen.getByText('Add Booking'));
    await waitFor(() => {
      expect(screen.getByTestId('first-trip-unlocked')).toHaveTextContent('true');
    });
  });

  it('saves and reads user journal entries cleanly per owner', () => {
    registerUser({ firstName: 'Kabir', lastName: 'Das', email: 'kabir@example.com', password: 'Password1!' });
    saveUserEntries([
      { id: 'entry-1', title: 'Ladakh Dawn', destination: 'Ladakh', ownerId: 'kabir@example.com' }
    ]);

    const loaded = loadJournalData();
    expect(loaded.userEntries.length).toBe(1);
    expect(loaded.userEntries[0].title).toBe('Ladakh Dawn');
  });

  it('adds unified trip items without duplicates and allows removal', () => {
    registerUser({ firstName: 'Rohan', lastName: 'K', email: 'rohan@example.com', password: 'Password1!' });

    render(
      <LanguageProvider>
        <TravelProvider>
          <TravelHarness />
        </TravelProvider>
      </LanguageProvider>
    );

    expect(screen.getByTestId('trip-count')).toHaveTextContent('0');
    fireEvent.click(screen.getByText('Add Swiss Hotel'));
    expect(screen.getByTestId('trip-count')).toHaveTextContent('1');

    // Second click on same item must not add a duplicate
    fireEvent.click(screen.getByText('Add Swiss Hotel'));
    expect(screen.getByTestId('trip-count')).toHaveTextContent('1');

    fireEvent.click(screen.getByText('Remove First Trip Item'));
    expect(screen.getByTestId('trip-count')).toHaveTextContent('0');
  });
});
