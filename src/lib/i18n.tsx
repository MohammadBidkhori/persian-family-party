import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../types/game';
import { toPersianDigits } from './persian';

const LANG_STORAGE_KEY = 'famparty_lang';

interface I18nContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (fa: string, en: string) => string;
  fmtNum: (value: string | number | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadInitialLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fa') return saved;
  } catch {
    // ignore storage errors
  }
  return 'fa';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(loadInitialLang);

  useEffect(() => {
    const isRtl = lang === 'fa';
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = isRtl
      ? 'دورهمی فامیلی | بازی گروهی خانوادگی'
      : 'Family Party | Real-time Multiplayer Game';
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'fa' ? 'en' : 'fa');
  }, [lang, setLang]);

  const t = useCallback(
    (fa: string, en: string) => (lang === 'fa' ? fa : en),
    [lang]
  );

  const fmtNum = useCallback(
    (value: string | number | null | undefined) => {
      if (value === null || value === undefined) return '';
      return lang === 'fa' ? toPersianDigits(value) : String(value);
    },
    [lang]
  );

  const value = useMemo(
    () => ({ lang, isRtl: lang === 'fa', setLang, toggleLang, t, fmtNum }),
    [lang, setLang, toggleLang, t, fmtNum]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
