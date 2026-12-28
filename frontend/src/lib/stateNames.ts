import type { LanguageCode } from '@/lib/i18n';

// State names shown in headings, labels and dropdowns. Google Translate often
// leaves short proper nouns such as "Bihar" in English, so these are spelled
// out here, like soil names in soilNames.ts.
interface LocalStateName {
  hi: string;
  mr: string;
}

const STATE_NAMES: Record<string, LocalStateName> = {
  'Andhra Pradesh': { hi: 'आंध्र प्रदेश', mr: 'आंध्र प्रदेश' },
  Bihar: { hi: 'बिहार', mr: 'बिहार' },
  Gujarat: { hi: 'गुजरात', mr: 'गुजरात' },
  Haryana: { hi: 'हरियाणा', mr: 'हरियाणा' },
  Karnataka: { hi: 'कर्नाटक', mr: 'कर्नाटक' },
  Kerala: { hi: 'केरल', mr: 'केरळ' },
  'Madhya Pradesh': { hi: 'मध्य प्रदेश', mr: 'मध्य प्रदेश' },
  Maharashtra: { hi: 'महाराष्ट्र', mr: 'महाराष्ट्र' },
  Odisha: { hi: 'ओडिशा', mr: 'ओडिशा' },
  Punjab: { hi: 'पंजाब', mr: 'पंजाब' },
  Rajasthan: { hi: 'राजस्थान', mr: 'राजस्थान' },
  'Tamil Nadu': { hi: 'तमिलनाडु', mr: 'तमिळनाडू' },
  Telangana: { hi: 'तेलंगाना', mr: 'तेलंगणा' },
  'Uttar Pradesh': { hi: 'उत्तर प्रदेश', mr: 'उत्तर प्रदेश' },
  'West Bengal': { hi: 'पश्चिम बंगाल', mr: 'पश्चिम बंगाल' },
};

/**
 * Localized state name for Hindi/Marathi, falling back to the English name.
 */
export function stateLabel(name: string, lang: LanguageCode): string {
  if (lang === 'en') return name;
  return STATE_NAMES[name]?.[lang] ?? name;
}
