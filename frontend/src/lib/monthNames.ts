import type { LanguageCode } from '@/lib/i18n';

const MONTH_NAMES: Record<Exclude<LanguageCode, 'en'>, string[]> = {
  hi: [
    'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
    'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
  ],
  mr: [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर',
  ],
};

const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Localized full month name for a 0-based month index. */
export function monthName(index: number, lang: LanguageCode): string {
  if (lang === 'en') return ENGLISH_MONTHS[index] ?? '';
  return MONTH_NAMES[lang][index] ?? ENGLISH_MONTHS[index] ?? '';
}

/**
 * Compact month label. English uses the usual three-letter form; Hindi and
 * Marathi keep the full name because their three-letter forms are ambiguous.
 */
export function shortMonthName(index: number, lang: LanguageCode): string {
  if (lang === 'en') return monthName(index, lang).slice(0, 3);
  return monthName(index, lang);
}
