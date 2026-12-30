import type { LanguageCode } from '@/lib/i18n';

// Fertilizer names shown in cards, lists and dropdowns. Google Translate
// leaves some names (like Azolla) in English, so they are spelled out here,
// like crop names in cropNames.tsx and soil names in soilNames.ts.
interface LocalFertilizerName {
  hi: string;
  mr: string;
}

const FERTILIZER_NAMES: Record<string, LocalFertilizerName> = {
  Urea: { hi: 'यूरिया', mr: 'युरिया' },
  'DAP (Di-Ammonium Phosphate)': { hi: 'डीएपी (डाई-अमोनियम फॉस्फेट)', mr: 'डीएपी (डाय-अमोनियम फॉस्फेट)' },
  'SSP (Single Super Phosphate)': { hi: 'एसएसपी (सिंगल सुपर फॉस्फेट)', mr: 'एसएसपी (सिंगल सुपर फॉस्फेट)' },
  'TSP (Triple Super Phosphate)': { hi: 'टीएसपी (ट्रिपल सुपर फॉस्फेट)', mr: 'टीएसपी (ट्रिपल सुपर फॉस्फेट)' },
  'MOP (Muriate of Potash / KCl)': { hi: 'एमओपी (म्यूरिएट ऑफ पोटाश / KCl)', mr: 'एमओपी (म्युरिएट ऑफ पोटाश / KCl)' },
  'SOP (Sulphate of Potash)': { hi: 'एसओपी (सल्फेट ऑफ पोटाश)', mr: 'एसओपी (सल्फेट ऑफ पोटाश)' },
  'NPK 19:19:19 (Balanced Grade)': { hi: 'एनपीके 19:19:19 (संतुलित ग्रेड)', mr: 'एनपीके 19:19:19 (संतुलित श्रेणी)' },
  'NPK 10:26:26 (Root & Bulb Grade)': { hi: 'एनपीके 10:26:26 (जड़ और कंद ग्रेड)', mr: 'एनपीके 10:26:26 (मूळ व कंद श्रेणी)' },
  'NPK 20:20:0': { hi: 'एनपीके 20:20:0', mr: 'एनपीके 20:20:0' },
  'NPK 12:32:16 (High P Starter)': { hi: 'एनपीके 12:32:16 (उच्च फॉस्फोरस स्टार्टर)', mr: 'एनपीके 12:32:16 (उच्च स्फुरद स्टार्टर)' },
  'CAN (Calcium Ammonium Nitrate)': { hi: 'कैन (कैल्शियम अमोनियम नाइट्रेट)', mr: 'कॅन (कॅल्शियम अमोनियम नायट्रेट)' },
  'Ammonium Sulphate': { hi: 'अमोनियम सल्फेट', mr: 'अमोनियम सल्फेट' },
  'Calcium Nitrate': { hi: 'कैल्शियम नाइट्रेट', mr: 'कॅल्शियम नायट्रेट' },
  'Potassium Nitrate (13-0-45)': { hi: 'पोटैशियम नाइट्रेट (13-0-45)', mr: 'पोटॅशियम नायट्रेट (13-0-45)' },
  'Zinc Sulphate': { hi: 'जिंक सल्फेट', mr: 'झिंक सल्फेट' },
  'Ferrous Sulphate (Iron)': { hi: 'फेरस सल्फेट (लोहा)', mr: 'फेरस सल्फेट (लोह)' },
  'Borax (Boron)': { hi: 'बोरेक्स (बोरॉन)', mr: 'बोरेक्स (बोरॉन)' },
  'Copper Sulphate': { hi: 'कॉपर सल्फेट', mr: 'कॉपर सल्फेट' },
  'Manganese Sulphate': { hi: 'मैंगनीज सल्फेट', mr: 'मँगेनीज सल्फेट' },
  'Ammonium Molybdate': { hi: 'अमोनियम मोलिब्डेट', mr: 'अमोनियम मॉलिब्डेट' },
  'Farmyard Manure (FYM)': { hi: 'गोबर की खाद (FYM)', mr: 'शेणखत (FYM)' },
  Vermicompost: { hi: 'वर्मीकम्पोस्ट', mr: 'गांडूळ खत' },
  'Neem Cake': { hi: 'नीम की खली', mr: 'निंबोळी पेंड' },
  'Poultry Manure': { hi: 'मुर्गी की खाद', mr: 'कोंबडीचे खत' },
  'Bone Meal': { hi: 'हड्डी का चूरा', mr: 'हाडाचे पीठ' },
  'Mustard Cake': { hi: 'सरसों की खली', mr: 'मोहरीची पेंड' },
  'Green Manure (Dhaincha / Sunnhemp)': { hi: 'हरी खाद (ढैंचा / सनई)', mr: 'हिरवे खत (ढेंचा / ताग)' },
  Rhizobium: { hi: 'राइजोबियम', mr: 'रायझोबियम' },
  Azotobacter: { hi: 'एजोटोबैक्टर', mr: 'अझोटोबॅक्टर' },
  Azospirillum: { hi: 'एजोस्पिरिलम', mr: 'अझोस्पिरिलम' },
  'PSB (Phosphate Solubilizing Bacteria)': { hi: 'पीएसबी (फॉस्फेट घुलनशील बैक्टीरिया)', mr: 'पीएसबी (फॉस्फेट विरघळणारे जिवाणू)' },
  'Mycorrhiza (VAM)': { hi: 'माइकोराइजा (VAM)', mr: 'मायकोरायझा (VAM)' },
  Trichoderma: { hi: 'ट्राइकोडर्मा', mr: 'ट्रायकोडर्मा' },
  Azolla: { hi: 'अजोला (जल फर्न)', mr: 'अझोला (जल फर्न)' },
};

/**
 * Localized fertilizer name for Hindi/Marathi, falling back to the English name.
 */
export function fertilizerLabel(name: string, lang: LanguageCode): string {
  if (lang === 'en') return name;
  return FERTILIZER_NAMES[name]?.[lang] ?? name;
}
