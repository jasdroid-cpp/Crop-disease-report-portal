import { useCallback, useEffect, useRef } from 'react';
import { useLanguage, type LanguageCode } from '@/lib/i18n';

// Google Translate language codes.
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

const LANGUAGE_BY_GOOGLE_CODE = Object.fromEntries(
  (Object.entries(GOOGLE_CODES) as [LanguageCode, string][]).map(
    ([code, googleCode]) => [googleCode, code]
  )
) as Record<string, LanguageCode>;

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            includedLanguages: string;
            autoDisplay: boolean;
          },
          elementId: string
        ) => unknown;
      };
    };
  }
}

function clearGoogleTranslateCookie() {
  const expire = '; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  const parts = window.location.hostname.split('.');

  document.cookie = `googtrans=${expire}`;

  for (let i = 0; i < parts.length - 1; i++) {
    document.cookie =
      `googtrans=${expire}; domain=.${parts.slice(i).join('.')}`;
  }

  // Some pages were translated from a nested path, which stores a second
  // cookie that the root path can't delete.
  document.cookie = `googtrans=${expire}; path=${window.location.pathname}`;
}

function getCombo() {
  return document.querySelector<HTMLSelectElement>('.goog-te-combo');
}

export default function GoogleTranslate() {
  const { lang, setLang } = useLanguage();

  const initialized = useRef(false);
  const applyRef = useRef<() => void>(() => {});

  // Apply the selected language only when it actually changes.
  const applyLanguage = useCallback(() => {
    const combo = getCombo();

    if (!combo) return;

    const googleCode = GOOGLE_CODES[lang];

    // English is the original page language: drop any saved translation so
    // Google cannot re-translate the site into an earlier language.
    if (googleCode === 'en') {
      clearGoogleTranslateCookie();
    }

    // Avoid unnecessary translation events.
    if (combo.value === googleCode) return;

    combo.value = googleCode;

    combo.dispatchEvent(
      new Event('change', { bubbles: true })
    );
  }, [lang]);

  applyRef.current = applyLanguage;

  // A fresh visit must always open in English. Google Translate remembers the
  // last translated language in its "googtrans" cookie and would otherwise
  // re-apply it the moment its script loads.
  useEffect(() => {
    clearGoogleTranslateCookie();
  }, []);

  // Keep the app language in step when the visitor uses Google's own
  // dropdown instead of the site's selector.
  useEffect(() => {
    const onChange = (event: Event) => {
      const combo = event.target as HTMLSelectElement | null;

      if (!combo || !combo.classList.contains('goog-te-combo')) return;

      const code = LANGUAGE_BY_GOOGLE_CODE[combo.value];

      if (code) setLang(code);
    };

    document.addEventListener('change', onChange, true);

    return () => document.removeEventListener('change', onChange, true);
  }, [setLang]);

  // Load the Google Translate widget so it is visible, but wipe the stored
  // language first: the widget re-applies any saved translation as soon as it
  // starts, which is exactly what made the portal open in Assamese.
  useEffect(() => {
    clearGoogleTranslateCookie();

    let cancelled = false;
    let retryTimer: number | undefined;

    const waitForWidget = () => {
      let attempts = 0;

      retryTimer = window.setInterval(() => {
        if (cancelled) {
          if (retryTimer) window.clearInterval(retryTimer);
          return;
        }

        if (getCombo()) {
          if (retryTimer) window.clearInterval(retryTimer);
          applyRef.current();
        } else if (++attempts >= 40) {
          if (retryTimer) window.clearInterval(retryTimer);
          console.warn('Google Translate widget did not initialize.');
        }
      }, 250);
    };

    const initialize = () => {
      if (cancelled) return;

      const TranslateElement =
        window.google?.translate?.TranslateElement;

      if (!TranslateElement) return;

      if (!initialized.current && !getCombo()) {
        initialized.current = true;

        new TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: INCLUDED_LANGUAGES,
            autoDisplay: false,
          },
          'google_translate_element'
        );
      }

      waitForWidget();
    };

    window.googleTranslateElementInit = initialize;

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');

      script.id = 'google-translate-script';
      script.src =
        'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;

      script.onerror = () => {
        console.error('Could not load Google Translate.');
      };

      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      initialize();
    } else {
      waitForWidget();
    }

    return () => {
      cancelled = true;

      if (retryTimer) {
        window.clearInterval(retryTimer);
      }
    };
  }, [lang]);

  // Apply language changes without repeatedly translating on every route.
  useEffect(() => {
    if (lang === 'en' && !getCombo()) return;

    let attempts = 0;

    const timer = window.setInterval(() => {
      if (getCombo()) {
        window.clearInterval(timer);
        applyRef.current();
      } else if (++attempts >= 40) {
        window.clearInterval(timer);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [lang]);

  return (
    <div
      id="google_translate_element"
      className="notranslate hidden"
      translate="no"
      aria-hidden="true"
    />
  );
}
