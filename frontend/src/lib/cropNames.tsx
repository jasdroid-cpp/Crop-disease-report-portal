import type { LanguageCode } from '@/lib/i18n';

// Crop names shown in lists and dropdowns. Google Translate does not reliably
// translate short labels and <option> text, so these are spelled out here.
interface LocalName {
  hi: string;
  mr: string;
}

const CROP_NAMES: Record<string, LocalName> = {
  Wheat: { hi: 'गेहूँ', mr: 'गहू' },
  'Chickpea (Gram)': { hi: 'चना', mr: 'हरभरा' },
  'Mustard (Rapeseed)': { hi: 'सरसों', mr: 'मोहरी' },
  Barley: { hi: 'जौ', mr: 'जव' },
  'Garden Pea': { hi: 'मटर', mr: 'मटार' },
  'Lentil (Masoor)': { hi: 'मसूर', mr: 'मसूर' },
  'Rice (Paddy)': { hi: 'धान', mr: 'भात' },
  'Summer Rice': { hi: 'ग्रीष्मकालीन धान', mr: 'उन्हाळी भात' },
  Maize: { hi: 'मक्का', mr: 'मका' },
  'Sorghum (Jowar)': { hi: 'ज्वार', mr: 'ज्वारी' },
  'Pearl Millet (Bajra)': { hi: 'बाजरा', mr: 'बाजरी' },
  Groundnut: { hi: 'मूंगफली', mr: 'भुईमूग' },
  Cotton: { hi: 'कपास', mr: 'कापूस' },
  Soybean: { hi: 'सोयाबीन', mr: 'सोयाबीन' },
  'Pigeon Pea (Tur)': { hi: 'अरहर (तुअर)', mr: 'तूर' },
  Mango: { hi: 'आम', mr: 'आंबा' },
  Banana: { hi: 'केला', mr: 'केळे' },
  Grape: { hi: 'अंगूर', mr: 'द्राक्ष' },
  Grapes: { hi: 'अंगूर', mr: 'द्राक्ष' },
  'Orange (Citrus)': { hi: 'संतरा', mr: 'संत्री' },
  Guava: { hi: 'अमरूद', mr: 'पेरू' },
  Papaya: { hi: 'पपीता', mr: 'पपई' },
  Watermelon: { hi: 'तरबूज', mr: 'कलिंगड' },
  Jackfruit: { hi: 'कटहल', mr: 'फणस' },
  Litchi: { hi: 'लीची', mr: 'लिची' },
  'Jamun (Indian Blackberry)': { hi: 'जामुन', mr: 'जांभूळ' },
  Pear: { hi: 'नाशपाती', mr: 'नासपती' },
  Pomegranate: { hi: 'अनार', mr: 'डाळिंब' },
  'Custard Apple (Sitaphal)': { hi: 'सीताफल', mr: 'सीताफळ' },
  Tomato: { hi: 'टमाटर', mr: 'टोमॅटो' },
  'Brinjal (Eggplant)': { hi: 'बैंगन', mr: 'वांगे' },
  'Okra (Lady Finger)': { hi: 'भिंडी', mr: 'भेंडी' },
  Chilli: { hi: 'मिर्च', mr: 'मिरची' },
  Cabbage: { hi: 'पत्तागोभी', mr: 'कोबी' },
  Cauliflower: { hi: 'फूलगोभी', mr: 'फुलकोबी' },
  Carrot: { hi: 'गाजर', mr: 'गाजर' },
  'Radish (Mooli)': { hi: 'मूली', mr: 'मुळा' },
  Spinach: { hi: 'पालक', mr: 'पालक' },
  Cucumber: { hi: 'खीरा', mr: 'काकडी' },
  Beetroot: { hi: 'चुकंदर', mr: 'बीट' },
  Pumpkin: { hi: 'कद्दू', mr: 'भोपळा' },
  'Bottle Gourd (Lauki)': { hi: 'लौकी', mr: 'दुधी भोपळा' },
  'Bitter Gourd (Karela)': { hi: 'करेला', mr: 'कारले' },
  'Ridge Gourd (Turai)': { hi: 'तोरई', mr: 'दोडका' },
  Muskmelon: { hi: 'खरबूजा', mr: 'खरबूज' },
  Strawberry: { hi: 'स्ट्रॉबेरी', mr: 'स्ट्रॉबेरी' },

  // Crops named in soil, climate-zone and fertilizer lists.
  Onion: { hi: 'प्याज', mr: 'कांदा' },
  Potato: { hi: 'आलू', mr: 'बटाटा' },
  Garlic: { hi: 'लहसुन', mr: 'लसूण' },
  Sugarcane: { hi: 'गन्ना', mr: 'ऊस' },
  Apple: { hi: 'सेब', mr: 'सफरचंद' },
  Citrus: { hi: 'नींबू वर्गीय फल', mr: 'लिंबूवर्गीय फळे' },
  'Sweet Orange': { hi: 'मीठा संतरा', mr: 'गोड संत्री' },
  'Red Gram': { hi: 'अरहर', mr: 'तूर' },
  Rice: { hi: 'धान', mr: 'भात' },
  'Pearl Millet': { hi: 'बाजरा', mr: 'बाजरी' },
  Bajra: { hi: 'बाजरा', mr: 'बाजरी' },
  'Pearl millet (Bajra)': { hi: 'बाजरा', mr: 'बाजरी' },
  Millets: { hi: 'मोटे अनाज', mr: 'भरड धान्य' },
  Millet: { hi: 'मोटा अनाज', mr: 'भरड धान्य' },
  'Millets (Ragi, Bajra, Jowar)': { hi: 'मोटे अनाज (रागी, बाजरा, ज्वार)', mr: 'भरड धान्य (नाचणी, बाजरी, ज्वारी)' },
  Sunflower: { hi: 'सूरजमुखी', mr: 'सूर्यफूल' },
  Castor: { hi: 'अरंडी', mr: 'एरंडी' },
  Linseed: { hi: 'अलसी', mr: 'जवस' },
  Sesame: { hi: 'तिल', mr: 'तीळ' },
  Pea: { hi: 'मटर', mr: 'मटार' },
  Cowpea: { hi: 'लोबिया', mr: 'चवळी' },
  Pulses: { hi: 'दलहन', mr: 'कडधान्य' },
  Oilseeds: { hi: 'तिलहन', mr: 'तेलबिया' },
  Vegetables: { hi: 'सब्जियाँ', mr: 'भाज्या' },
  Fruits: { hi: 'फल', mr: 'फळे' },
};

/**
 * Localized crop name for Hindi/Marathi, falling back to the English name.
 */
export function cropLabel(name: string, lang: LanguageCode): string {
  if (lang === 'en') return name;
  return CROP_NAMES[name]?.[lang] ?? name;
}

/**
 * Renders a localized crop name. Google Translate re-translates Marathi/Hindi
 * text on the page into rubbish, so translated names are marked untranslatable;
 * names we have no translation for are left to Google.
 */
export function CropName({ name, lang }: { name: string; lang: LanguageCode }) {
  const local = lang === 'en' ? name : CROP_NAMES[name]?.[lang];

  if (!local || local === name) return <>{name}</>;

  return (
    <span className="notranslate" translate="no">
      {local}
    </span>
  );
}
