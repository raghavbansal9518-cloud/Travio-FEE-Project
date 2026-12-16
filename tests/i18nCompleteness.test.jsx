import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LanguageProvider, useLanguage, TRANSLATIONS } from '../src/context/LanguageContext';
import { translatePattern } from '../src/context/i18nPatterns';
import es from '../src/context/locales/es';
import fr from '../src/context/locales/fr';
import de from '../src/context/locales/de';
import itLocale from '../src/context/locales/it';
import ja from '../src/context/locales/ja';

const LOCALE_MAP = { es, fr, de, it: itLocale, ja };

function collectStringLeafPaths(obj, prefix = '') {
  const paths = [];
  for (const [key, value] of Object.entries(obj || {})) {
    if (key === 'phrases') continue;
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      paths.push({ path: nextPath, enValue: value });
    } else if (value && typeof value === 'object') {
      paths.push(...collectStringLeafPaths(value, nextPath));
    }
  }
  return paths;
}

function getAtPath(obj, dotPath) {
  return dotPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
}

function I18nSwitchHarness() {
  const { language, changeLanguage, t, formatDate } = useLanguage();

  return (
    <div>
      <span data-testid="active-lang">{language}</span>
      <span data-testid="greeting">{t('dashboard.welcomeGreeting', { name: 'Aarav' })}</span>
      <span data-testid="search-badges">{t('phrases.Search badges...', 'Search badges…')}</span>
      <span data-testid="day-pattern">{t('Day 2')}</span>
      <span data-testid="dish-pattern">{t('Goa Traditional Fish Curry & Steamed Rice')}</span>
      <span data-testid="address-pattern">{t('Main Promenade, Goa, India')}</span>
      <span data-testid="formatted-date">{formatDate('2026-12-16')}</span>

      <button type="button" onClick={() => changeLanguage('es')}>Set ES</button>
      <button type="button" onClick={() => changeLanguage('fr')}>Set FR</button>
      <button type="button" onClick={() => changeLanguage('de')}>Set DE</button>
      <button type="button" onClick={() => changeLanguage('it')}>Set IT</button>
      <button type="button" onClick={() => changeLanguage('ja')}>Set JA</button>
    </div>
  );
}

describe('i18n Completeness & Runtime Translation', () => {
  it('defines every English nested dictionary key across es, fr, de, it, and ja locales', () => {
    const enLeafPaths = collectStringLeafPaths(TRANSLATIONS.en);
    expect(enLeafPaths.length).toBeGreaterThan(50);

    for (const [code, dict] of Object.entries(LOCALE_MAP)) {
      const missing = enLeafPaths.filter(({ path }) => {
        const val = getAtPath(dict, path);
        return typeof val !== 'string' || val.trim().length === 0;
      });
      expect(missing, `Missing nested keys in ${code}`).toEqual([]);
    }
  });

  it('maintains phrase key parity and non-empty values across all five non-English locales', () => {
    const esKeys = Object.keys(es.phrases || {}).sort();
    expect(esKeys.length).toBeGreaterThan(3000);

    for (const [code, dict] of Object.entries(LOCALE_MAP)) {
      const keys = Object.keys(dict.phrases || {}).sort();
      expect(keys, `Phrase key parity mismatch in ${code}`).toEqual(esKeys);
      const emptyValues = keys.filter((k) => typeof dict.phrases[k] !== 'string' || dict.phrases[k].trim() === '');
      expect(emptyValues, `Empty phrase translations in ${code}`).toEqual([]);
    }
  });

  it('translates composite patterns (days, counts, addresses, dishes, durations) in all languages', () => {
    for (const [code, dict] of Object.entries(LOCALE_MAP)) {
      const lookup = (part) => dict.phrases?.[part] || null;

      expect(translatePattern('Day 2', code, lookup)).not.toBe('Day 2');
      expect(translatePattern('36 places', code, lookup)).not.toBe('36 places');
      expect(translatePattern('50+ places', code, lookup)).not.toBe('50+ places');
      expect(translatePattern('12h 15m', code, lookup)).not.toBe('12h 15m');
      expect(translatePattern('85% Humidity', code, lookup)).not.toBe('85% Humidity');
      expect(translatePattern('Main Promenade, Goa, India', code, lookup)).not.toBe('Main Promenade, Goa, India');
      expect(translatePattern('Goa Traditional Fish Curry & Steamed Rice', code, lookup)).not.toBe(
        'Goa Traditional Fish Curry & Steamed Rice'
      );
      expect(translatePattern('Boarding in 45m • Final Call', code, lookup)).not.toBe('Boarding in 45m • Final Call');
      expect(translatePattern('AVAILABLE-18', code, lookup)).not.toBe('AVAILABLE-18');
      expect(translatePattern('1 Room(s), 2 Adults', code, lookup)).not.toBe('1 Room(s), 2 Adults');
      expect(translatePattern('2 Traveler(s) • 3 Included Service(s)', code, lookup)).not.toBe(
        '2 Traveler(s) • 3 Included Service(s)'
      );
      expect(translatePattern('Check-in: 02:00 PM • Check-out: 11:00 AM', code, lookup)).not.toBe(
        'Check-in: 02:00 PM • Check-out: 11:00 AM'
      );
      expect(translatePattern('12K+ reviews', code, lookup)).not.toBe('12K+ reviews');
      expect(translatePattern('4 Passengers • 2 Bags', code, lookup)).not.toBe('4 Passengers • 2 Bags');
      expect(translatePattern('Japan (Tokyo)', code, lookup)).not.toBe('Japan (Tokyo)');
      expect(translatePattern('Goa Marine Bay', code, lookup)).not.toBe('Goa Marine Bay');
      expect(dict.phrases['Explore Destinations']).toBeTruthy();
      expect(dict.phrases['Profile & Passport']).toBeTruthy();
      expect(dict.phrases['Membership & Miles']).toBeTruthy();
      expect(dict.phrases['Airport Lounges']).toBeTruthy();
    }
  });

  it('switches LanguageProvider across es, fr, de, it, ja and resolves phrases with periods', async () => {
    render(
      <LanguageProvider>
        <I18nSwitchHarness />
      </LanguageProvider>
    );

    expect(screen.getByTestId('active-lang')).toHaveTextContent('en');
    expect(screen.getByTestId('search-badges')).toHaveTextContent('Search badges');

    const targets = [
      { button: 'Set ES', code: 'es', badgesText: es.phrases['Search badges...'] },
      { button: 'Set FR', code: 'fr', badgesText: fr.phrases['Search badges...'] },
      { button: 'Set DE', code: 'de', badgesText: de.phrases['Search badges...'] },
      { button: 'Set IT', code: 'it', badgesText: itLocale.phrases['Search badges...'] },
      { button: 'Set JA', code: 'ja', badgesText: ja.phrases['Search badges...'] }
    ];

    for (const target of targets) {
      fireEvent.click(screen.getByText(target.button));

      await waitFor(() => {
        expect(screen.getByTestId('active-lang')).toHaveTextContent(target.code);
        expect(document.documentElement.lang).toBe(target.code);
        expect(screen.getByTestId('search-badges')).toHaveTextContent(target.badgesText);
        expect(screen.getByTestId('greeting').textContent).not.toBe('Welcome back,');
        expect(screen.getByTestId('greeting').textContent.trim().length).toBeGreaterThan(0);
        expect(screen.getByTestId('day-pattern').textContent).not.toBe('Day 2');
        expect(screen.getByTestId('dish-pattern').textContent).not.toBe('Goa Traditional Fish Curry & Steamed Rice');
        expect(screen.getByTestId('address-pattern').textContent).not.toBe('Main Promenade, Goa, India');
      });
    }
  });
});
