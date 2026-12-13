import React, { createContext, useContext, useState, useEffect } from 'react';
import { LanguageCode } from '../components/FlagIcon';
import { translations, TranslationDictionary } from './translations';

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  t: TranslationDictionary;
  isLanguageModalOpen: boolean;
  setIsLanguageModalOpen: (open: boolean) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function detectInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem('neuronfarm_lang') as LanguageCode;
    if (saved && translations[saved]) {
      return saved;
    }
    const tgLang = (window as any)?.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
    const navLang = typeof navigator !== 'undefined' ? navigator.language : '';
    const raw = String(tgLang || navLang || 'en').toLowerCase().split('-')[0];

    if (raw === 'ru' || raw === 'uk' || raw === 'be' || raw === 'kk') return 'ru';
    if (raw === 'ar') return 'ar';
    if (raw in translations) return raw as LanguageCode;
  } catch {
    // fallback
  }
  return 'en';
}

const LANG_PROMPT_KEY = 'neuronfarm_lang_prompt_v1';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => detectInitialLanguage());
  const [isLanguageModalOpen, setIsLanguageModalOpenState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LANG_PROMPT_KEY) !== 'done';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      document.documentElement.lang = language;
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    } catch {
      // ignore in SSR
    }
  }, [language]);

  const markPromptDone = () => {
    try {
      localStorage.setItem(LANG_PROMPT_KEY, 'done');
    } catch {
      // localStorage may fail in restricted iframes
    }
  };

  const setIsLanguageModalOpen = (open: boolean) => {
    if (!open) markPromptDone();
    setIsLanguageModalOpenState(open);
  };

  const setLanguage = (code: LanguageCode) => {
    setLanguageState(code);
    markPromptDone();
    try {
      localStorage.setItem('neuronfarm_lang', code);
    } catch {
      // localStorage may fail in restricted iframes
    }
  };

  const t = translations[language] || translations.en;

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        isLanguageModalOpen,
        setIsLanguageModalOpen,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
