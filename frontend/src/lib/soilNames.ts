import type { LanguageCode } from '@/lib/i18n';

// Soil type names shown in dropdowns and lists. Google Translate does not
// reliably translate short labels and <option> text, so these are spelled
// out here, like crop names in cropNames.tsx.
interface LocalSoilName {
  hi: string;
  mr: string;
}

const SOIL_NAMES: Record<string, LocalSoilName> = {
  'Black Soil (Regur)': { hi: 'काली मिट्टी (रेगुर)', mr: 'काळी माती (रेगूर)' },
  'Alluvial Soil': { hi: 'जलोढ़ मिट्टी', mr: 'गाळाची माती' },
  'Red Soil': { hi: 'लाल मिट्टी', mr: 'लाल माती' },
  'Laterite Soil': { hi: 'लैटेराइट मिट्टी', mr: 'लॅटराइट माती' },
  'Sandy Soil': { hi: 'बलुई मिट्टी', mr: 'वाळूमय माती' },
  'Clay Soil': { hi: 'चिकनी मिट्टी', mr: 'चिकण माती' },
  'Loamy Soil': { hi: 'दोमट मिट्टी', mr: 'दुमट माती' },
  'Saline & Alkaline Soil (Reh, Usar)': { hi: 'लवणीय और क्षारीय मिट्टी (रह, ऊसर)', mr: 'क्षारयुक्त व सोडीय माती (रेह, ऊसर)' },
  'Peaty & Marshy Soil': { hi: 'पीट और दलदली मिट्टी', mr: 'पीट व दलदली माती' },
  'Desert (Arid) Soil': { hi: 'मरुस्थलीय (शुष्क) मिट्टी', mr: 'वाळवंटी (कोरडी) माती' },
  'Forest & Mountain Soil': { hi: 'वन और पर्वतीय मिट्टी', mr: 'वन व पर्वतीय माती' },
  'Khadar (New Alluvium)': { hi: 'खादर (नई जलोढ़ मिट्टी)', mr: 'खादर (नवीन गाळाची माती)' },
  'Bhangar (Old Alluvium)': { hi: 'बांगर (पुरानी जलोढ़ मिट्टी)', mr: 'बांगर (जुनी गाळाची माती)' },
  'Terai Soil': { hi: 'तराई मिट्टी', mr: 'तरई माती' },
  'Coastal Alluvial Soil': { hi: 'तटीय जलोढ़ मिट्टी', mr: 'किनारी गाळाची माती' },
  'Acidic Hill Soil (North-East & Western Ghats)': { hi: 'अम्लीय पहाड़ी मिट्टी (पूर्वोत्तर और पश्चिमी घाट)', mr: 'आम्लीय डोंगरी माती (ईशान्य व पश्चिम घाट)' },
  'Mixed Red & Black Soil': { hi: 'मिश्रित लाल और काली मिट्टी', mr: 'मिश्र लाल व काळी माती' },
  'Skeletal & Shallow Rocky Soil': { hi: 'कंकड़-पत्थर वाली उथली चट्टानी मिट्टी', mr: 'खडकाळ व उथळ दगडी माती' },
  'Calcareous Soil': { hi: 'चूना युक्त मिट्टी', mr: 'चुनखडीयुक्त माती' },
  'Diara & Riverbed Soil': { hi: 'दियारा और नदीतटीय मिट्टी', mr: 'दियारा व नदीपात्रातील माती' },
};

/**
 * Localized soil name for Hindi/Marathi, falling back to the English name.
 */
export function soilLabel(name: string, lang: LanguageCode): string {
  if (lang === 'en') return name;
  return SOIL_NAMES[name]?.[lang] ?? name;
}
