import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from './translationsData';
import { INTL_LOCALES, interpolateTemplate, translatePattern } from './i18nPatterns';

export { SUPPORTED_LANGUAGES, TRANSLATIONS };

export const LanguageContext = createContext(null);

export const useOptionalLanguage = () => useContext(LanguageContext);

const lowercasePhraseCache = new Map();
const localePromises = {};

function getLowercasePhraseMap(code, dict) {
  if (lowercasePhraseCache.has(code)) {
    return lowercasePhraseCache.get(code);
  }
  const map = new Map();
  if (dict?.phrases) {
    Object.entries(dict.phrases).forEach(([k, v]) => {
      map.set(k.toLowerCase(), v);
    });
  }
  lowercasePhraseCache.set(code, map);
  return map;
}

function loadLocaleChunk(langCode) {
  if (!langCode || langCode === 'en') {
    return Promise.resolve(TRANSLATIONS.en);
  }
  if (!localePromises[langCode]) {
    switch (langCode) {
      case 'es':
        localePromises[langCode] = import('./locales/es').then((m) => m.default || {});
        break;
      case 'fr':
        localePromises[langCode] = import('./locales/fr').then((m) => m.default || {});
        break;
      case 'de':
        localePromises[langCode] = import('./locales/de').then((m) => m.default || {});
        break;
      case 'it':
        localePromises[langCode] = import('./locales/it').then((m) => m.default || {});
        break;
      case 'ja':
        localePromises[langCode] = import('./locales/ja').then((m) => m.default || {});
        break;
      default:
        return Promise.resolve(TRANSLATIONS.en);
    }
  }
  return localePromises[langCode];
}

function resolveDotKey(dict, keyPath) {
  if (keyPath.startsWith('phrases.') && dict?.phrases) {
    const directPhraseKey = keyPath.slice(8);
    if (typeof dict.phrases[directPhraseKey] === 'string') {
      return dict.phrases[directPhraseKey];
    }
  }
  const parts = keyPath.split('.');
  let curr = dict;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in curr) {
      curr = curr[part];
    } else {
      return null;
    }
  }
  return typeof curr === 'string' ? curr : null;
}

function lookupDirectPhrase(phrase, language, currentLangDict, fallbackLangDict) {
  if (typeof phrase !== 'string') return null;

  if (currentLangDict?.phrases?.[phrase]) {
    return currentLangDict.phrases[phrase];
  }

  const lower = phrase.toLowerCase().trim();
  const lowerMatch = getLowercasePhraseMap(language, currentLangDict)?.get(lower);
  if (lowerMatch) return lowerMatch;

  if (typeof currentLangDict?.[phrase] === 'string') {
    return currentLangDict[phrase];
  }

  if (fallbackLangDict?.phrases?.[phrase]) {
    return fallbackLangDict.phrases[phrase];
  }

  return null;
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem('travio_language');
      if (saved && SUPPORTED_LANGUAGES.some((lang) => lang.code === saved)) {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'en';
  });

  const [dictionaries, setDictionaries] = useState(() => ({ ...TRANSLATIONS }));

  // Keep <html lang="..."> synced with selected language
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language || 'en';
    }
  }, [language]);

  // Load ONLY the requested non-English dictionary chunk dynamically
  useEffect(() => {
    if (language === 'en' || dictionaries[language]) return undefined;
    let active = true;
    loadLocaleChunk(language)
      .then((dict) => {
        if (active && dict) {
          lowercasePhraseCache.delete(language);
          setDictionaries((prev) => ({ ...prev, [language]: dict }));
        }
      })
      .catch((err) => {
        console.warn('Could not load translations:', err);
      });
    return () => {
      active = false;
    };
  }, [language, dictionaries]);

  const changeLanguage = useCallback((langCode) => {
    if (SUPPORTED_LANGUAGES.some((lang) => lang.code === langCode)) {
      setLanguage(langCode);
      try {
        localStorage.setItem('travio_language', langCode);
      } catch (err) {
        console.error('Failed to save language preference:', err);
      }
    }
  }, []);

  const t = useCallback((keyOrPhrase, fallbackOrVars = '', maybeVars = null) => {
    const vars =
      typeof fallbackOrVars === 'object' && fallbackOrVars !== null
        ? fallbackOrVars
        : maybeVars;
    const fallback = typeof fallbackOrVars === 'string' ? fallbackOrVars : '';

    if (!keyOrPhrase) return interpolateTemplate(fallback, vars);

    const currentLangDict = dictionaries[language] || dictionaries.en;
    const fallbackLangDict = dictionaries.en;

    if (typeof keyOrPhrase === 'string' && keyOrPhrase.includes('.')) {
      const resolved = resolveDotKey(currentLangDict, keyOrPhrase);
      if (resolved !== null) return interpolateTemplate(resolved, vars);

      // Try translating a fallback phrase if the dot key isn't in the current dict yet
      if (fallback) {
        const directFallback = lookupDirectPhrase(fallback, language, currentLangDict, fallbackLangDict);
        if (directFallback !== null) return interpolateTemplate(directFallback, vars);
      }

      const enResolved = resolveDotKey(fallbackLangDict, keyOrPhrase);
      if (enResolved !== null) return interpolateTemplate(enResolved, vars);
    }

    const direct = lookupDirectPhrase(keyOrPhrase, language, currentLangDict, fallbackLangDict);
    if (direct !== null) return interpolateTemplate(direct, vars);

    if (language !== 'en' && typeof keyOrPhrase === 'string') {
      const patternTranslated = translatePattern(keyOrPhrase, language, (part) =>
        lookupDirectPhrase(part, language, currentLangDict, fallbackLangDict)
      );
      if (patternTranslated) return interpolateTemplate(patternTranslated, vars);
    }

    return interpolateTemplate(fallback || keyOrPhrase, vars);
  }, [language, dictionaries]);

  const locale = INTL_LOCALES[language] || 'en-US';

  const formatDate = useCallback((value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat(locale, options).format(date);
  }, [locale]);

  const contextValue = useMemo(() => {
    const currentLangObj =
      SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

    return {
      language,
      currentLanguage: language,
      locale,
      currentLangObj,
      changeLanguage,
      t,
      formatDate,
      languages: SUPPORTED_LANGUAGES,
      translations: dictionaries
    };
  }, [language, locale, changeLanguage, t, formatDate, dictionaries]);

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
