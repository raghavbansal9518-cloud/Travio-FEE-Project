import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  findLocalDestination,
  getDestinationById,
  searchDestination
} from '../src/services/destinationService';
import { getOptimizedCardImage } from '../src/utils/imageUtils';
import { getQrMatrix, buildQrSvgString } from '../src/utils/qrUtils';
import { prefetchRoute, scheduleIdleRoutePrefetch } from '../src/utils/routePrefetch';

describe('Services & Utilities Unit Tests', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ googlePlaces: false, gemini: false })
      })
    );
  });

  it('finds destinations by ID, name, and global city aliases via destinationService', async () => {
    const goa = findLocalDestination('goa');
    expect(goa?.name).toBe('Goa');

    const zurichMatch = findLocalDestination('Zurich');
    expect(zurichMatch?.country).toBe('Switzerland');

    const byId = await getDestinationById('goa');
    expect(byId?.id).toBe('goa');

    const dynamicFallback = await searchDestination('NonexistentCityXYZ123');
    expect(dynamicFallback?.name).toBe('NonexistentCityXYZ123');
    expect(dynamicFallback?.stays?.length).toBeGreaterThan(0);
  });

  it('optimizes Unsplash thumbnail URLs and passes non-Unsplash URLs through unchanged', () => {
    const raw = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&q=90';
    const optimized = getOptimizedCardImage(raw, 520, 75);
    expect(optimized).toContain('w=520');
    expect(optimized).toContain('q=75');
    expect(optimized).toContain('auto=format');

    expect(getOptimizedCardImage('/images/hero-bg.webp')).toBe('/images/hero-bg.webp');
    expect(getOptimizedCardImage('')).toBe('');
  });

  it('generates valid QR matrix data and printable SVG markup locally', () => {
    const matrix = getQrMatrix('TRV-PNR-901');
    expect(matrix.size).toBeGreaterThan(10);
    expect(matrix.cells.length).toBe(matrix.size);

    const svg = buildQrSvgString('TRV-PNR-901', 80);
    expect(svg).toContain('<svg');
    expect(svg).toContain('width="80"');
    expect(svg).toContain('<rect');
    expect(svg).toContain('aria-label="Ticket verification QR code"');
  });

  it('runs route prefetch helpers and returns an idle-prefetch cleanup callback', () => {
    expect(() => prefetchRoute('/explore')).not.toThrow();
    expect(() => prefetchRoute('/unknown')).not.toThrow();
    const cancel = scheduleIdleRoutePrefetch();
    expect(typeof cancel).toBe('function');
    cancel();
  });
});
