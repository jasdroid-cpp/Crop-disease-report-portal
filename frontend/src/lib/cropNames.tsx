import type { LanguageCode } from '@/lib/i18n';
import { formatCropName } from '@/lib/formatName';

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
  gram: { hi: 'चना', mr: 'हरभरा' },
  'rabi jowar': { hi: 'रबी ज्वार', mr: 'रबी ज्वारी' },
  'sweet lime': { hi: 'मीठा नींबू', mr: 'मीठा लिंबू' },
  fig: { hi: 'अंजीर', mr: 'अंजीर' },
  pineapple: { hi: 'अनन्नास', mr: 'अनानास' },
  orange: { hi: 'संतरा', mr: 'संत्री' },
  'paddy harvesting': { hi: 'धान कटाई', mr: 'भात कापणी' },
  paddy: { hi: 'धान', mr: 'भात' },
  peas: { hi: 'मटर', mr: 'मटार' },

  // Items from the seasonal calendar. Lookup is case-insensitive.
  'gram (chana)': { hi: 'चना', mr: 'हरभरा' },
  jowar: { hi: 'ज्वार', mr: 'ज्वारी' },
  safflower: { hi: 'कुसुम', mr: 'करडई' },
  'green gram': { hi: 'मूंग', mr: 'मूग' },
  moong: { hi: 'मूंग', mr: 'मूग' },
  'summer maize': { hi: 'ग्रीष्मकालीन मक्का', mr: 'उन्हाळी मका' },
  'wheat harvesting': { hi: 'गेहूँ कटाई', mr: 'गहू कापणी' },
  'wheat sowing': { hi: 'गेहूँ बुवाई', mr: 'गहू पेरणी' },
  'gram harvesting': { hi: 'चना कटाई', mr: 'हरभरा कापणी' },
  'gram sowing': { hi: 'चना बुवाई', mr: 'हरभरा पेरणी' },
  'cotton harvesting': { hi: 'कपास कटाई', mr: 'कापूस कापणी' },
  'soybean harvesting': { hi: 'सोयाबीन कटाई', mr: 'सोयाबीन कापणी' },
  'early rice': { hi: 'अगेती धान', mr: 'लवकर भात' },
  tur: { hi: 'अरहर (तुअर)', mr: 'तूर' },
  chikoo: { hi: 'चीकू', mr: 'चिकू' },
  melon: { hi: 'खरबूजा', mr: 'खरबूज' },
  jamun: { hi: 'जामुन', mr: 'जांभूळ' },
  peach: { hi: 'आड़ू', mr: 'पीच' },
  plum: { hi: 'आलूबुखारा', mr: 'प्लम' },
  cherry: { hi: 'चेरी', mr: 'चेरी' },
  'mango (late varieties)': { hi: 'आम (देर से पकने वाली किस्में)', mr: 'आंबा (उशिरा पकणाऱ्या जाती)' },
  'custard apple': { hi: 'सीताफल', mr: 'सीताफळ' },
  brinjal: { hi: 'बैंगन', mr: 'वांगे' },
  methi: { hi: 'मेथी', mr: 'मेथी' },
  radish: { hi: 'मूली', mr: 'मुळा' },
  'spring onion': { hi: 'हरा प्याज', mr: 'कांदापात' },
  'green onion': { hi: 'हरा प्याज', mr: 'कांदापात' },
  capsicum: { hi: 'शिमला मिर्च', mr: 'ढोबळी मिरची' },
  parwal: { hi: 'परवल', mr: 'परवळ' },
  ladyfinger: { hi: 'भिंडी', mr: 'भेंडी' },
  'bitter gourd': { hi: 'करेला', mr: 'कारले' },
  'bottle gourd': { hi: 'लौकी', mr: 'दुधी भोपळा' },
  'snake gourd': { hi: 'चिचिंडा', mr: 'पडवळ' },
  beans: { hi: 'सेम फलियाँ', mr: 'शेंगा' },
  'cluster beans': { hi: 'ग्वार फली', mr: 'गवार' },
  'french beans': { hi: 'फरसबी', mr: 'फरसबी' },
  corn: { hi: 'मक्का', mr: 'मका' },
  'sweet potato': { hi: 'शकरकंद', mr: 'रताळे' },
  turnip: { hi: 'शलगम', mr: 'शलगम' },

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

  // Crops, fruits and vegetables added to the crop database and calendar.
  'Ragi (Finger Millet)': { hi: 'रागी (मडुआ)', mr: 'नाचणी' },
  Oats: { hi: 'जई', mr: 'ओट्स' },
  'Green Gram (Moong)': { hi: 'मूंग', mr: 'मूग' },
  'Black Gram (Urad)': { hi: 'उड़द', mr: 'उडीद' },
  'Field Peas': { hi: 'फील्ड मटर', mr: 'फील्ड मटार' },
  'Kidney Beans (Rajma)': { hi: 'राजमा', mr: 'राजमा' },
  Tobacco: { hi: 'तंबाकू', mr: 'तंबाखू' },
  Jute: { hi: 'जूट', mr: 'जूट' },
  Turmeric: { hi: 'हल्दी', mr: 'हळद' },
  Coconut: { hi: 'नारियल', mr: 'नारळ' },
  'Sapota (Chikoo)': { hi: 'चीकू', mr: 'चिकू' },
  Lemon: { hi: 'नींबू', mr: 'लिंबू' },
  'Amla (Indian Gooseberry)': { hi: 'आंवला', mr: 'आवळा' },
  'Ber (Indian Jujube)': { hi: 'बेर', mr: 'बोर' },
  Broccoli: { hi: 'ब्रोकली', mr: 'ब्रोकोली' },
  Drumstick: { hi: 'सहजन (मोरिंगा)', mr: 'शेवगा' },
  'Fenugreek (Methi)': { hi: 'मेथी', mr: 'मेथी' },
  'Parwal (Pointed Gourd)': { hi: 'परवल', mr: 'परवळ' },
  'Ash Gourd': { hi: 'पेठा', mr: 'कोहळा' },
  'Amaranthus (Chaulai)': { hi: 'चौलाई', mr: 'माठ' },
  Coriander: { hi: 'धनिया', mr: 'कोथिंबीर' },
  'Basil (Tulsi)': { hi: 'तुलसी', mr: 'तुळस' },
};

// Case-insensitive lookup so 'Guava' and 'guava' both match.
const CROP_NAMES_LOWER: Record<string, LocalName> = Object.fromEntries(
  Object.entries(CROP_NAMES).map(([key, value]) => [key.toLowerCase(), value]),
);

function localCropName(name: string, lang: Exclude<LanguageCode, 'en'>): string | undefined {
  return CROP_NAMES[name]?.[lang] ?? CROP_NAMES_LOWER[name.toLowerCase()]?.[lang];
}

/**
 * Localized crop name for Hindi/Marathi, falling back to the English name.
 */
export function cropLabel(name: string, lang: LanguageCode): string {
  if (lang === 'en') return formatCropName(name);
  return localCropName(name, lang) ?? formatCropName(name);
}

/**
 * Renders a localized crop name. Google Translate re-translates Marathi/Hindi
 * text on the page into rubbish, so translated names are marked untranslatable;
 * names we have no translation for are left to Google.
 */
export function CropName({ name, lang }: { name: string; lang: LanguageCode }) {
  const local = lang === 'en' ? formatCropName(name) : localCropName(name, lang) ?? formatCropName(name);

  // Always render the same span and keep Google Translate away from it. A
  // text node that Google Translate has wrapped cannot be swapped for a span
  // by React, which crashed the page when switching to Hindi.
  return (
    <span className="notranslate" translate="no">
      {local || formatCropName(name)}
    </span>
  );
}
