const FLAG_META = {
  en: { label: 'English (United Kingdom)', iso: 'GB' },
  es: { label: 'Spanish (Spain)', iso: 'ES' },
  fr: { label: 'French (France)', iso: 'FR' },
  de: { label: 'German (Germany)', iso: 'DE' },
  it: { label: 'Italian (Italy)', iso: 'IT' },
  ja: { label: 'Japanese (Japan)', iso: 'JP' }
};

function renderFlagSvg(code, width, height) {
  const svgProps = {
    viewBox: '0 0 36 26',
    width,
    height,
    style: { display: 'block', width: '100%', height: '100%' },
    'aria-hidden': 'true',
    focusable: 'false'
  };

  switch (code) {
    case 'en':
      return (
        <svg {...svgProps}>
          <rect width="36" height="26" fill="#00247D" />
          <path d="M0,0 L36,26 M36,0 L0,26" stroke="#FFFFFF" strokeWidth="4.6" />
          <path d="M0,0 L36,26 M36,0 L0,26" stroke="#CF142B" strokeWidth="2.1" />
          <path d="M18,0 V26 M0,13 H36" stroke="#FFFFFF" strokeWidth="7.4" />
          <path d="M18,0 V26 M0,13 H36" stroke="#CF142B" strokeWidth="4.4" />
        </svg>
      );
    case 'es':
      return (
        <svg {...svgProps}>
          <rect width="36" height="6.5" y="0" fill="#C60B1E" />
          <rect width="36" height="13" y="6.5" fill="#FFC400" />
          <rect width="36" height="6.5" y="19.5" fill="#C60B1E" />
          {/* Simplified Spanish Coat of Arms crest */}
          <rect x="8.2" y="10.2" width="1.1" height="6.2" rx="0.4" fill="#B8860B" />
          <rect x="13.7" y="10.2" width="1.1" height="6.2" rx="0.4" fill="#B8860B" />
          <path d="M9.6,9.8 L13.4,9.8 L12.9,8.4 L10.1,8.4 Z" fill="#C60B1E" />
          <rect x="9.7" y="10.4" width="3.6" height="5.4" rx="1.4" fill="#D92B2B" stroke="#996515" strokeWidth="0.45" />
          <rect x="9.9" y="10.6" width="1.6" height="2.4" fill="#FFFFFF" opacity="0.85" />
          <circle cx="11.5" cy="13.1" r="0.85" fill="#0039A6" />
        </svg>
      );
    case 'fr':
      return (
        <svg {...svgProps}>
          <rect width="12" height="26" x="0" fill="#0055A4" />
          <rect width="12" height="26" x="12" fill="#FFFFFF" />
          <rect width="12" height="26" x="24" fill="#EF4135" />
        </svg>
      );
    case 'de':
      return (
        <svg {...svgProps}>
          <rect width="36" height="8.7" y="0" fill="#1A1A1E" />
          <rect width="36" height="8.7" y="8.65" fill="#DD0000" />
          <rect width="36" height="8.7" y="17.3" fill="#FFCE00" />
        </svg>
      );
    case 'it':
      return (
        <svg {...svgProps}>
          <rect width="12" height="26" x="0" fill="#009246" />
          <rect width="12" height="26" x="12" fill="#FFFFFF" />
          <rect width="12" height="26" x="24" fill="#CE2B37" />
        </svg>
      );
    case 'ja':
      return (
        <svg {...svgProps}>
          <rect width="36" height="26" fill="#F8FAFC" />
          <circle cx="18" cy="13" r="5.6" fill="#BC002D" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Renders a consistent Twemoji-proportioned inline SVG flag across Chrome, Edge, and Firefox.
 */
export default function FlagIcon({ code = 'en', width = 20, height = 15, title }) {
  const normalized = String(code || 'en').toLowerCase().trim();
  const meta = FLAG_META[normalized] || { label: normalized.toUpperCase(), iso: normalized.toUpperCase().slice(0, 2) || 'GL' };
  const svg = renderFlagSvg(normalized, width, height);

  return (
    <span
      className="travio-flag-icon"
      role="img"
      aria-label={title || meta.label}
      data-flag-code={normalized}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '4px',
        overflow: 'hidden',
        flexShrink: 0,
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
        background: svg ? 'transparent' : 'rgba(124, 58, 237, 0.35)',
        color: '#ffffff',
        fontSize: '9px',
        fontWeight: 800,
        lineHeight: 1
      }}
    >
      {svg || meta.iso}
    </span>
  );
}
