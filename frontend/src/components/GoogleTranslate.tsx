import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage, type LanguageCode } from '@/lib/i18n';

// Google Translate language codes. Most Indian languages use their ISO code,
// but a few have dedicated Google codes.
const GOOGLE_CODES: Record<LanguageCode, string> = {
  en: 'en',
  hi: 'hi',
  bn: 'bn',
  mr: 'mr',
  te: 'te',
  ta: 'ta',
  gu: 'gu',
  kn: 'kn',
  ml: 'ml',
  pa: 'pa',
  or: 'or',
  ur: 'ur',
  as: 'as',
  ne: 'ne',
  mai: 'mai',
  kok: 'gom',
  mni: 'mni-Mtei',
  sat: 'sat',
  ks: 'ks',
  doi: 'doi',
  brx: 'brx',
  sa: 'sa',
  sd: 'sd',
  lus: 'lus',
};

const INCLUDED_LANGUAGES = Object.values(GOOGLE_CODES).join(',');

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          elementId: string
        ) => unknown;
      };
    };
  }
}

/**
 * Loads Google's website translator and drives it from our language selector.
 * This translates the entire page, including knowledge-base content that is
 * not part of the hand-written UI dictionary.
 */
export default function GoogleTranslate() {
  const { lang } = useLanguage();
  const location = useLocation();
  const applyRef = useRef<() => void>(() => {});

  const apply = useCallback(() => {
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (!combo) return;
    combo.value = GOOGLE_CODES[lang];
    combo.dispatchEvent(new Event('change', { bubbles: true }));
  }, [lang]);

  applyRef.current = apply;

  useEffect(() => {
    const initialize = () => {
      if (document.querySelector('.goog-te-combo')) {
        applyRef.current();
        return;
      }
      const TranslateElement = window.google?.translate?.TranslateElement;
      if (!TranslateElement) return;
      new TranslateElement(
        { pageLanguage: 'auto', includedLanguages: INCLUDED_LANGUAGES, autoDisplay: false },
        'google_translate_element'
      );
      window.setTimeout(() => applyRef.current(), 400);
    };

    window.googleTranslateElementInit = initialize;

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      initialize();
    }
  }, []);

  // Re-apply after the selector or route changes so newly rendered content is
  // translated too.
  useEffect(() => {
    let attempts = 0;
    const timer = window.setInterval(() => {
      const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
      if (combo) {
        combo.value = GOOGLE_CODES[lang];
        combo.dispatchEvent(new Event('change', { bubbles: true }));
        window.clearInterval(timer);
      } else if (++attempts > 40) {
        window.clearInterval(timer);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [lang, location.pathname]);

  return <div id="google_translate_element" className="notranslate hidden" aria-hidden="true" />;
}
