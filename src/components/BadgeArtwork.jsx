import { useId } from 'react';

const PALETTES = {
  'first-adventure': { rimA: '#f7d774', rimB: '#d99b38', bgA: '#1d3b72', bgB: '#132044' },
  'frequent-traveller': { rimA: '#c9b2ff', rimB: '#8663db', bgA: '#272963', bgB: '#16163a' },
  'global-explorer': { rimA: '#7ce8cf', rimB: '#2da68d', bgA: '#174857', bgB: '#102939' },
  'city-wanderer': { rimA: '#ffca7a', rimB: '#d67f3c', bgA: '#2a3769', bgB: '#181e42' },
  'mountain-explorer': { rimA: '#8bd6ff', rimB: '#3e8fd1', bgA: '#193d66', bgB: '#102342' },
  'beach-lover': { rimA: '#7be7e0', rimB: '#289da6', bgA: '#17475e', bgB: '#10283d' },
  'cultural-traveller': { rimA: '#f3a4d7', rimB: '#b9599c', bgA: '#3d2459', bgB: '#211338' },
  'adventure-seeker': { rimA: '#ffb87d', rimB: '#cf6440', bgA: '#3a2b4f', bgB: '#201733' },
  'photo-master': { rimA: '#92cbff', rimB: '#517be0', bgA: '#223266', bgB: '#141d42' },
  'wishlist-dreamer': { rimA: '#ffa3b5', rimB: '#d64566', bgA: '#451d3b', bgB: '#241026' }
};

const artwork = {
  'first-adventure': (
    <g>
      <circle cx="60" cy="60" r="26" fill="#1b3466" stroke="#f4d06f" strokeWidth="3" />
      <circle cx="60" cy="60" r="19" fill="none" stroke="#9ec4ff" strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="m60 39 5.5 16.5L81 60l-15.5 4.5L60 81l-5.5-16.5L39 60l15.5-4.5Z" fill="#f7d774" stroke="#fff3c4" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="60" cy="60" r="3.5" fill="#1b3466" />
    </g>
  ),
  'frequent-traveller': (
    <g>
      <path d="M26 74c14-14 34-18 68-8" fill="none" stroke="#9eb2ff" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />
      <path d="m28 60 22-4 7-18c1.5-4 4.5-4 6 0l7 18 22 4-1.5 6-22.5 1-4.5 15-5.5 4-5.5-4-4.5-15-22.5-1Z" fill="#eef2ff" stroke="#a6b9ff" strokeWidth="2" strokeLinejoin="round" />
      <path d="m60 47 4 15-4 12-4-12Z" fill="#7c6cf0" />
      <circle cx="60" cy="61" r="3.5" fill="#f7d774" />
    </g>
  ),
  'global-explorer': (
    <g>
      <circle cx="60" cy="60" r="27" fill="#2aa88e" stroke="#f5d576" strokeWidth="3" />
      <path d="M33 60h54M60 33c-14 11-14 43 0 54M60 33c14 11 14 43 0 54" fill="none" stroke="#d9fff3" strokeWidth="2" />
      <path d="m41 48 7-4 4 3-1 5 4 3-3 5-7-1-4-5Zm23-7 7 3 1 5-4 3-5-2-2-6Zm1 26 8-3 5 5-2 6-8 2-4-5Z" fill="#f7d774" />
    </g>
  ),
  'city-wanderer': (
    <g>
      <circle cx="83" cy="40" r="9" fill="#ffd27d" />
      <path d="M26 84h68v6H26Z" fill="#f5d699" opacity="0.85" />
      <path d="M52 44 60 33l8 11 3 40H49Z" fill="#f0ad5e" />
      <path d="M28 60h19v24H28ZM73 54h19v30H73Z" fill="#5b76db" />
      <path d="M56 49h8M56 58h8M56 67h8" stroke="#fff3d6" strokeWidth="2" strokeLinecap="round" />
      <path d="M33 65h4v5h-4m7-5h4v5h-4m38-4h4v5h-4m7-5h4v5h-4m-11 7h4v5h-4m7 0h4v5h-4" fill="#ffe29a" />
    </g>
  ),
  'mountain-explorer': (
    <g>
      <circle cx="60" cy="48" r="18" fill="#7cd4ff" opacity="0.28" />
      <path d="m24 84 23-36 11 16 10-14 28 34Z" fill="#dff3ff" />
      <path d="m24 84 23-36 9 15-6-2-5 6-5-2-4 7-5-1-4 7Z" fill="#5ca8f5" />
      <path d="m52 60 10-12 28 36-11-2-5-5-6 2-7-9-5 1Z" fill="#59b88c" />
      <path d="m24 84 22-8 14 6 14-6 22 8v6H24Z" fill="#236452" />
    </g>
  ),
  'beach-lover': (
    <g>
      <circle cx="82" cy="40" r="10" fill="#ffe17d" />
      <path d="M24 68c12-7 24-7 36 0s24 7 36 0v18H24Z" fill="#32c7c7" />
      <path d="M24 77c12-6 24-6 36 0s24 6 36 0v11H24Z" fill="#1a85a8" />
      <path d="M24 85c18-10 38-6 72 1v5H24Z" fill="#f0c975" />
      <path d="M47 78c4-18 3-30 2-36" stroke="#8a5430" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M49 44c-12-2-18-8-19-12 10-1 16 4 19 11 1-9 9-13 15-13-1 9-7 13-15 14 10-6 18-4 21-1-6 7-14 8-21 5Z" fill="#4cc786" />
    </g>
  ),
  'cultural-traveller': (
    <g>
      <path d="M36 50h48v34H36Z" fill="#d9629c" />
      <path d="M31 46h58v6H31Zm6-8h46l7 8H30Z" fill="#f2ba77" />
      <path d="M52 38c4-11 12-11 16 0Z" fill="#f7cf6b" />
      <path d="M42 58h7v14h-7m29-14h7v14h-7" fill="#ffe8ba" />
      <path d="M55 62h10v22H55Z" fill="#683d99" />
      <path d="M30 87h60" stroke="#f7d694" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  'adventure-seeker': (
    <g>
      <path d="m39 48 9-7h24l9 7 5 35-7 6H41l-7-6Z" fill="#e67e4d" stroke="#f7cf72" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M50 41v-6h20v6M38 56h44v19H38Z" fill="#b54953" />
      <path d="M50 56h20v16H50Z" fill="#32587d" stroke="#ffe099" strokeWidth="2" />
      <path d="M60 56v16" stroke="#f7cf72" strokeWidth="2.5" />
      <path d="m56 81 4-6 4 6-4 6Z" fill="#fff0a8" />
    </g>
  ),
  'photo-master': (
    <g>
      <path d="M29 48h15l4-7h24l4 7h15c3 0 5 2 5 5v27c0 3-2 5-5 5H29c-3 0-5-2-5-5V53c0-3 2-5 5-5Z" fill="#5870e8" stroke="#c7d2fe" strokeWidth="2.5" />
      <circle cx="60" cy="65" r="14.5" fill="#17284d" stroke="#f7cf6b" strokeWidth="4" />
      <circle cx="60" cy="65" r="7.5" fill="#6ed3ff" />
      <circle cx="60" cy="65" r="3" fill="#173861" />
      <circle cx="80" cy="55" r="2.5" fill="#fff" />
    </g>
  ),
  'wishlist-dreamer': (
    <g>
      <circle cx="60" cy="60" r="25" fill="#881337" opacity="0.35" />
      <path d="M60 80S38 66 38 54a11 11 0 0 1 19-7.5L60 50l3-3.5A11 11 0 0 1 82 54c0 12-22 26-22 26Z" fill="#eb4869" stroke="#fda4af" strokeWidth="2.5" />
      <path d="m34 39 1.5 3.5 3.5 1.5-3.5 1.5L34 49l-1.5-3.5L29 44l3.5-1.5Zm52 4 1.2 2.8 2.8 1.2-2.8 1.2L86 52l-1.2-2.8L82 48l2.8-1.2Z" fill="#f7d774" />
    </g>
  )
};

export default function BadgeArtwork({ badgeId, locked = false, className = '' }) {
  const rawId = useId().replace(/:/g, '');
  const gradientId = `badge-gradient-${rawId}`;
  const rimId = `badge-rim-${rawId}`;
  const palette = PALETTES[badgeId] || PALETTES['first-adventure'];

  return (
    <svg
      className={`badge-art ${locked ? 'badge-art--locked' : 'badge-art--earned'} ${className}`.trim()}
      viewBox="0 0 120 130"
      role="img"
      aria-label={`${String(badgeId || 'badge').replace(/-/g, ' ')} badge illustration${locked ? ', locked' : ''}`}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={locked ? '#283044' : palette.bgA} />
          <stop offset="1" stopColor={locked ? '#171c2b' : palette.bgB} />
        </linearGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={locked ? '#768096' : palette.rimA} />
          <stop offset="1" stopColor={locked ? '#4d5568' : palette.rimB} />
        </linearGradient>
      </defs>
      <path d="M60 6 107 28 100 83 60 119 20 83 13 28Z" fill="#070917" opacity=".6" transform="translate(0 3)" />
      <path d="M60 4 107 27 100 82 60 118 20 82 13 27Z" fill={`url(#${rimId})`} stroke={locked ? '#8892a8' : '#fff2c2'} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M60 11 99 30 93 78 60 108 27 78 21 30Z" fill={`url(#${gradientId})`} stroke={locked ? '#626b80' : '#b7d4ff'} strokeWidth="2" strokeLinejoin="round" />
      {artwork[badgeId] || artwork['first-adventure']}
      {!locked && (
        <g transform="translate(86 15)">
          <circle cx="8" cy="8" r="8" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" />
          <path d="m4.8 8.2 2.2 2.2 4.3-4.5" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <path d="M43 108h34" stroke={locked ? '#747e94' : palette.rimA} strokeWidth="2.5" strokeLinecap="round" opacity=".85" />
    </svg>
  );
}
