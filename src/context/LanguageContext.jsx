import { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from './translationsData';

export { SUPPORTED_LANGUAGES, TRANSLATIONS };

const LanguageContext = createContext(null);

// Precompute lowercase phrase map per locale once at startup for O(1) lookups
const LOWERCASE_PHRASE_MAPS = Object.fromEntries(
  Object.entries(TRANSLATIONS).map(([code, dict]) => {
    const map = new Map();
    if (dict?.phrases) {
      Object.entries(dict.phrases).forEach(([k, v]) => {
        map.set(k.toLowerCase(), v);
      });
    }
    return [code, map];
  })
);

function resolveDotKey(dict, keyPath) {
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

  const t = useCallback((keyOrPhrase, fallback = '') => {
    if (!keyOrPhrase) return fallback;

    const currentLangDict = TRANSLATIONS[language] || TRANSLATIONS.en;
    const fallbackLangDict = TRANSLATIONS.en;

    if (typeof keyOrPhrase === 'string' && keyOrPhrase.includes('.')) {
      const resolved = resolveDotKey(currentLangDict, keyOrPhrase)
        ?? resolveDotKey(fallbackLangDict, keyOrPhrase);
      if (resolved !== null) return resolved;
    }

    if (currentLangDict?.phrases?.[keyOrPhrase]) {
      return currentLangDict.phrases[keyOrPhrase];
    }

    if (typeof keyOrPhrase === 'string') {
      const lower = keyOrPhrase.toLowerCase().trim();
      const lowerMatch = LOWERCASE_PHRASE_MAPS[language]?.get(lower);
      if (lowerMatch) return lowerMatch;
    }

    if (typeof currentLangDict?.[keyOrPhrase] === 'string') {
      return currentLangDict[keyOrPhrase];
    }

    if (fallbackLangDict?.phrases?.[keyOrPhrase]) {
      return fallbackLangDict.phrases[keyOrPhrase];
    }

    return fallback || keyOrPhrase;
  }, [language]);

  const contextValue = useMemo(() => {
    const currentLangObj =
      SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

    return {
      language,
      currentLanguage: language,
      currentLangObj,
      changeLanguage,
      t,
      languages: SUPPORTED_LANGUAGES,
      translations: TRANSLATIONS
    };
  }, [language, changeLanguage, t]);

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

export default LanguageContext;
