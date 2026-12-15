import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  notificationsRead: false,
  selectedBookingCategory: 'MOVE',
  recentSearches: []
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    markNotificationsRead(state) {
      state.notificationsRead = true;
    },
    setSelectedBookingCategory(state, action) {
      if (action.payload) {
        state.selectedBookingCategory = action.payload;
      }
    },
    addRecentSearch(state, action) {
      const term = String(action.payload || '').trim();
      if (!term) return;
      state.recentSearches = [
        term,
        ...state.recentSearches.filter((item) => item.toLowerCase() !== term.toLowerCase())
      ].slice(0, 5);
    },
    clearRecentSearches(state) {
      state.recentSearches = [];
    }
  }
});

export const {
  markNotificationsRead,
  setSelectedBookingCategory,
  addRecentSearch,
  clearRecentSearches
} = uiSlice.actions;

export default uiSlice.reducer;
