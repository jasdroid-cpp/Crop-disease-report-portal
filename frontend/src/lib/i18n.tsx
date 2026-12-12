import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';

export type LanguageCode = 'en' | 'hi' | 'mr';

export interface LanguageOption {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  states: string;
  rtl?: boolean;
}

// The portal supports English, Hindi and Marathi.
export const LANGUAGES: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', states: 'All states' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', states: 'UP, Bihar, MP, Rajasthan, Haryana, Chhattisgarh, Jharkhand, Uttarakhand, Himachal Pradesh, Delhi' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', states: 'Maharashtra' },
];

export const en = {
  brandName: 'KrishiMitra',
  brandTagline: 'Your Farming Support Partner',
  brandTaglineLong: 'Farming Support Partner - accessible farming information, weather, seasonal crops, disease guidance and expert support for every farmer.',
  navHome: 'Home',
  navWeather: 'Weather, Soil & Climate',
  navSeason: 'Season Crop',
  navFertilizer: 'Fertilizer Guide',
  navDisease: 'Crop Disease',
  navReport: 'Report a Problem',
  login: 'Login',
  register: 'Register',
  logout: 'Logout',
  dashboard: 'Dashboard',
  language: 'Language',
  reportTitle: 'Report a Crop Problem',
  reportSubtitle: 'Share your crop problem and receive guidance from agricultural experts.',
  stepUpload: 'Upload Photo / Video',
  stepDetails: 'Crop Details',
  stepSymptoms: 'Symptoms',
  stepLocation: 'Location',
  stepReview: 'Review & Submit',
  uploadHeading: 'Upload Crop Photo or Video',
  uploadHelp: 'Upload a clear photo or a short video of the affected leaf, fruit, stem, or crop field.',
  uploadHint: 'JPG/PNG up to 5 MB, or MP4/WebM/MOV up to 25 MB',
  next: 'Next',
  back: 'Back',
  cancel: 'Cancel',
  submitReport: 'Submit Report',
  saveDraft: 'Save as Draft',
  successTitle: 'Report Submitted Successfully',
  expertTitle: 'Expert Solution',
  expertSymptoms: 'Symptoms',
  expertCause: 'Cause',
  expertPrevention: 'Prevention',
  expertFertilizer: 'Fertilizer use or not',
  expertWater: 'Water level - how much',
  expertDisclaimer: 'This is preliminary guidance, not a guaranteed diagnosis. Confirm with your local agriculture officer before spraying.',
} as const;

export type TranslationKey = keyof typeof en;
export type Translation = Record<TranslationKey, string>;

const translations: Record<LanguageCode, Translation> = {
  en,
  hi: {
    brandName: 'कृषिमित्रा',
    brandTagline: 'कृषि सहायता साथी',
    brandTaglineLong: 'कृषि सहायता साथी - हर किसान के लिए सुलभ कृषि जानकारी, मौसम, मौसमी फसल, रोग मार्गदर्शन और विशेषज्ञ सहायता।',
    navHome: 'होम', navWeather: 'मौसम, मिट्टी और जलवायु', navSeason: 'मौसमी फसल',
    navFertilizer: 'उर्वरक मार्गदर्शिका', navDisease: 'फसल रोग', navReport: 'समस्या दर्ज करें',
    login: 'लॉग इन', register: 'पंजीकरण', logout: 'लॉग आउट', dashboard: 'डैशबोर्ड', language: 'भाषा',
    reportTitle: 'फसल की समस्या दर्ज करें',
    reportSubtitle: 'अपनी फसल की समस्या बताएं और कृषि विशेषज्ञों से मार्गदर्शन पाएं।',
    stepUpload: 'फोटो/वीडियो', stepDetails: 'फसल विवरण', stepSymptoms: 'लक्षण', stepLocation: 'स्थान',
    stepReview: 'समीक्षा और जमा',
    uploadHeading: 'फसल की फोटो या वीडियो अपलोड करें',
    uploadHelp: 'प्रभावित पत्ती, फल, तना या खेत की स्पष्ट फोटो या छोटा वीडियो अपलोड करें।',
    uploadHint: 'JPG/PNG अधिकतम 5 MB, या MP4/WebM/MOV अधिकतम 25 MB',
    next: 'आगे', back: 'पीछे', cancel: 'रद्द करें', submitReport: 'रिपोर्ट जमा करें', saveDraft: 'ड्राफ्ट सहेजें',
    successTitle: 'रिपोर्ट सफलतापूर्वक जमा हुई',
    expertTitle: 'विशेषज्ञ समाधान', expertSymptoms: 'लक्षण', expertCause: 'कारण', expertPrevention: 'रोकथाम',
    expertFertilizer: 'उर्वरक उपयोग करें या नहीं', expertWater: 'पानी की मात्रा - कितना',
    expertDisclaimer: 'यह प्रारंभिक मार्गदर्शन है, पक्का निदान नहीं। छिड़काव से पहले अपने स्थानीय कृषि अधिकारी से पुष्टि करें।',
  },
  mr: {
    brandName: 'कृषीमित्र',
    brandTagline: 'शेती सहाय्य स 동반자',
    brandTaglineLong: 'शेती सहाय्य साथी - सर्व शेतकरीासाठी सुलभ शेती माहिती, हवामान, हंगामी पीक, रोग मार्गदर्शन आणि तज्ञ सहाय्य।',
    navHome: 'मुख्यपृष्ठ', navWeather: 'हवामान, माती आणि वातावरण', navSeason: 'हंगामी पीक',
    navFertilizer: 'खते मार्गदर्शक', navDisease: 'पिकांचे रोग', navReport: 'समस्या नोंदवा',
    login: 'लॉग इन', register: 'नोंदणी', logout: 'लॉग आउट', dashboard: 'डॅशबोर्ड', language: 'भाषा',
    reportTitle: 'पिकाची समस्या नोंदवा',
    reportSubtitle: 'तुमच्या पिकाची समस्या सांगा आणि कृषी तज्ञांकडून मार्गदर्शन मिळवा.',
    stepUpload: 'फोटो/व्हिडिओ', stepDetails: 'पिकाचा तपशील', stepSymptoms: 'लक्षणे', stepLocation: 'स्थान',
    stepReview: 'पुनरावलोकन आणि सबमिट',
    uploadHeading: 'पिकाचा फोटो किंवा व्हिडिओ अपलोड करा',
    uploadHelp: 'बाधित पान, फळ, खोड किंवा शेताचा स्पष्ट फोटो किंवा छोटा व्हिडिओ अपलोड करा.',
    uploadHint: 'JPG/PNG कमाल 5 MB, किंवा MP4/WebM/MOV कमाल 25 MB',
    next: 'पुढे', back: 'मागे', cancel: 'रद्द करा', submitReport: 'अहवाल सबमिट करा', saveDraft: 'मसुदा जतन करा',
    successTitle: 'अहवाल यशस्वीरित्या सबमिट झाला',
    expertTitle: 'तज्ञ उपाय', expertSymptoms: 'लक्षणे', expertCause: 'कारण', expertPrevention: 'प्रतिबंध',
    expertFertilizer: 'खत वापरावे की नाही', expertWater: 'पाण्याचे प्रमाण - किती',
    expertDisclaimer: 'हे प्राथमिक मार्गदर्शन आहे, निश्चित निदान नाही. फवारणीपूर्वी स्थानिक कृषी अधिकाऱ्यांशी खात्री करा.',
  },
};

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  option: LanguageOption;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // The site always opens in English. A language picked from the selector
  // applies for the current visit only, so a previously translated language
  // can never greet the next visitor.
  const [lang, setLang] = useState<LanguageCode>('en');

  useEffect(() => {
    const option = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = option?.rtl ? 'rtl' : 'ltr';
  }, [lang]);

  const t = useCallback((key: TranslationKey) => translations[lang][key] || en[key], [lang]);
  const option = useMemo(() => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0], [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, option }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
