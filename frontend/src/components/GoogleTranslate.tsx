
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
}

export default function GoogleTranslate() {
  const { lang } = useLanguage();

  const initialized = useRef(false);
  const applyRef = useRef<() => void>(() => {});

  // Apply the selected language only when it actually changes.
  const applyLanguage = useCallback(() => {
    const combo =
      document.querySelector<HTMLSelectElement>('.goog-te-combo');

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

  // Initialize Google Translate once.
  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;

    const waitForWidget = () => {
      let attempts = 0;

      retryTimer = window.setInterval(() => {
        if (cancelled) {
          if (retryTimer) window.clearInterval(retryTimer);
          return;
        }

        const combo =
          document.querySelector<HTMLSelectElement>('.goog-te-combo');

        if (combo) {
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

      if (
        !initialized.current &&
        !document.querySelector('.goog-te-combo')
      ) {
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
    }

    return () => {
      cancelled = true;

      if (retryTimer) {
        window.clearInterval(retryTimer);
      }
    };
  }, []);

  // Apply language changes without repeatedly translating on every route.
  useEffect(() => {
    let attempts = 0;

    const timer = window.setInterval(() => {
      const combo =
        document.querySelector<HTMLSelectElement>('.goog-te-combo');

      if (combo) {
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
