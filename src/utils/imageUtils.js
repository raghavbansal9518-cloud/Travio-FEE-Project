// Rewrite oversized Unsplash query params on card thumbnails for faster mobile & Vercel loading.
export function getOptimizedCardImage(url, width = 520, quality = 75) {
  const raw = String(url || '').trim();
  if (!raw) return raw;
  if (!raw.includes('images.unsplash.com')) return raw;

  try {
    const parsed = new URL(raw);
    const currentW = Number(parsed.searchParams.get('w'));
    if (!currentW || currentW > width) {
      parsed.searchParams.set('w', String(width));
    }
    parsed.searchParams.set('q', String(quality));
    parsed.searchParams.set('auto', 'format');
    parsed.searchParams.set('fit', 'crop');
    return parsed.toString();
  } catch {
    return raw;
  }
}
