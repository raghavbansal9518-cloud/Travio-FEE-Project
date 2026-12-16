import React from 'react';

const ERROR_COPY = {
  en: {
    title: 'Navigation In Flight',
    desc: "We encountered a minor turbulence loading this view. Let's get you back on course.",
    errorLabel: 'Error:',
    dashboard: 'Go to Dashboard',
    reload: 'Reload'
  },
  es: {
    title: 'Navegación en Vuelo',
    desc: 'Encontramos una pequeña turbulencia al cargar esta vista. Volvamos a tu ruta.',
    errorLabel: 'Error:',
    dashboard: 'Ir al Panel',
    reload: 'Recargar'
  },
  fr: {
    title: 'Navigation en Vol',
    desc: 'Une légère turbulence est survenue lors du chargement de cette vue. Revenons sur votre itinéraire.',
    errorLabel: 'Erreur :',
    dashboard: 'Aller au Tableau de Bord',
    reload: 'Recharger'
  },
  de: {
    title: 'Navigation im Flug',
    desc: 'Beim Laden dieser Ansicht ist eine kleine Turbulenz aufgetreten. Kehren wir auf Ihren Kurs zurück.',
    errorLabel: 'Fehler:',
    dashboard: 'Zum Dashboard',
    reload: 'Neu laden'
  },
  it: {
    title: 'Navigazione in Volo',
    desc: 'Si è verificata una lieve turbolenza durante il caricamento di questa vista. Torniamo in rotta.',
    errorLabel: 'Errore:',
    dashboard: 'Vai alla Dashboard',
    reload: 'Ricarica'
  },
  ja: {
    title: 'ナビゲーション中にエラーが発生しました',
    desc: 'この画面の読み込み中に一時的な問題が発生しました。元のルートに戻りましょう。',
    errorLabel: 'エラー:',
    dashboard: 'ダッシュボードへ',
    reload: '再読み込み'
  }
};

function getBoundaryCopy() {
  try {
    const lang = localStorage.getItem('travio_language') || 'en';
    return ERROR_COPY[lang] || ERROR_COPY.en;
  } catch {
    return ERROR_COPY.en;
  }
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Travio Error Boundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      const copy = getBoundaryCopy();
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#0b0f19',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          fontFamily: "'Inter', sans-serif"
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '2.5rem',
            maxWidth: '520px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            backdropFilter: 'blur(16px)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(106, 76, 255, 0.15)',
              color: '#8b6fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
              fontSize: '32px'
            }}>
              <span className="material-symbols-rounded" style={{ fontSize: '36px' }}>flight_takeoff</span>
            </div>

            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.75rem', fontWeight: 700 }}>
              {copy.title}
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.25rem' }}>
              {copy.desc}
            </p>
            {this.state.error && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '8px',
                padding: '10px 14px',
                marginBottom: '1.5rem',
                textAlign: 'left',
                fontSize: '0.82rem',
                color: '#fca5a5',
                overflowX: 'auto',
                fontFamily: 'monospace'
              }}>
                <strong>{copy.errorLabel} </strong>{this.state.error.message || String(this.state.error)}
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                onClick={this.handleReset}
                style={{
                  backgroundColor: '#6a4cff',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '0.8rem 1.6rem',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'background 0.2s'
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>home</span>
                {copy.dashboard}
              </button>
              <button
                onClick={() => window.location.reload()}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '12px',
                  padding: '0.8rem 1.6rem',
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: '18px' }}>refresh</span>
                {copy.reload}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
