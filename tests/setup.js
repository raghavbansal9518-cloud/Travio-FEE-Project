import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.scrollTo = vi.fn();
  if (typeof Element !== 'undefined') {
    Element.prototype.scrollTo = Element.prototype.scrollTo || vi.fn();
    Element.prototype.scrollBy = Element.prototype.scrollBy || vi.fn();
    Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || vi.fn();
  }
  window.matchMedia = window.matchMedia || (() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn()
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
