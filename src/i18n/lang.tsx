import React, { useEffect, useState } from 'react';

export type Lang = 'en' | 'et';

const STORAGE_KEY = 'frontierlens_lang';

function readInitialLang(defaultLang: Lang): Lang {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('lang');
    if (q === 'en' || q === 'et') return q;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'et') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return defaultLang;
}

export function useLanguage(
  defaultLang: Lang,
  titles?: { en: string; et: string }
): [Lang, (next: Lang) => void] {
  const [lang, setLangState] = useState<Lang>(() => readInitialLang(defaultLang));

  useEffect(() => {
    document.documentElement.lang = lang;
    if (titles) {
      document.title = titles[lang];
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, titles]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', next);
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore history errors in restricted contexts
    }
  };

  return [lang, setLang];
}

export function pick<T>(lang: Lang, en: T, et: T): T {
  return lang === 'et' ? et : en;
}

interface LanguageSwitchProps {
  lang: Lang;
  onChange: (next: Lang) => void;
}

export const LanguageSwitch: React.FC<LanguageSwitchProps> = ({ lang, onChange }) => (
  <div className="segmented" role="group" aria-label={lang === 'et' ? 'Keelevalik' : 'Language'}>
    <button
      type="button"
      className={`seg-btn ${lang === 'et' ? 'active' : ''}`}
      onClick={() => onChange('et')}
      aria-pressed={lang === 'et'}
    >
      EST
    </button>
    <button
      type="button"
      className={`seg-btn ${lang === 'en' ? 'active' : ''}`}
      onClick={() => onChange('en')}
      aria-pressed={lang === 'en'}
    >
      ENG
    </button>
  </div>
);
