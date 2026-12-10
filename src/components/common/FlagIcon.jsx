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
    viewBox: '0 0 60 40',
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
          <rect width="60" height="40" fill="#012169" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#ffffff" strokeWidth="7" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="3.2" />
          <path d="M30,0 V40 M0,20 H60" stroke="#ffffff" strokeWidth="11" />
          <path d="M30,0 V40 M0,20 H60" stroke="#C8102E" strokeWidth="6.5" />
        </svg>
      );
    case 'es':
      return (
        <svg {...svgProps}>
          <rect width="60" height="10" y="0" fill="#AA151B" />
          <rect width="60" height="20" y="10" fill="#F1BF00" />
          <rect width="60" height="10" y="30" fill="#AA151B" />
          <rect x="14" y="15" width="7" height="10" rx="2" fill="#AA151B" />
        </svg>
      );
    case 'fr':
      return (
        <svg {...svgProps}>
          <rect width="20" height="40" x="0" fill="#0055A4" />
          <rect width="20" height="40" x="20" fill="#ffffff" />
          <rect width="20" height="40" x="40" fill="#EF4135" />
        </svg>
      );
    case 'de':
      return (
        <svg {...svgProps}>
          <rect width="60" height="13.34" y="0" fill="#000000" />
          <rect width="60" height="13.34" y="13.33" fill="#DD0000" />
          <rect width="60" height="13.34" y="26.66" fill="#FFCE00" />
        </svg>
      );
    case 'it':
      return (
        <svg {...svgProps}>
          <rect width="20" height="40" x="0" fill="#009246" />
          <rect width="20" height="40" x="20" fill="#ffffff" />
          <rect width="20" height="40" x="40" fill="#CE2B37" />
        </svg>
      );
    case 'ja':
      return (
        <svg {...svgProps}>
          <rect width="60" height="40" fill="#ffffff" />
          <circle cx="30" cy="20" r="10.5" fill="#BC002D" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Renders a consistent inline SVG flag across Chrome, Edge, Firefox, and mobile browsers.
 */
export default function FlagIcon({ code = 'en', width = 20, height = 14, title }) {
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
        borderRadius: '3px',
        overflow: 'hidden',
        flexShrink: 0,
        border: '1px solid rgba(255, 255, 255, 0.24)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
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
