import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { translateBlock, translateValue } from './localTranslate';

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
  brandTaglineLong: 'Farming Support Partner - accessible farming information, weather, seasonal crops, disease guidance and instant crop problem solutions for every farmer.',
  navHome: 'Home',
  navWeather: 'Weather, Soil & Climate',
  navSeason: 'Season Crop',
  navFertilizer: 'Fertilizer Guide',
  navDisease: 'Crop Disease',
  navReport: 'Report a Problem',
  navVideoGallery: 'Video Gallery',
  login: 'Login',
  register: 'Register',
  logout: 'Logout',
  dashboard: 'Dashboard',
  language: 'Language',
  reportTitle: 'Report a Crop Problem',
  reportSubtitle: 'Share your crop problem and upload a photo or video to get an instant solution.',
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
  expertTitle: 'Instant Solution',
  expertSymptoms: 'Symptoms',
  expertCause: 'Cause',
  expertPrevention: 'Prevention',
  expertFertilizer: 'Fertilizer use or not',
  expertWater: 'Water level - how much',
  severityLow: 'Low',
  severityModerate: 'Moderate',
  severityHigh: 'High',
  severitySevere: 'Severe',
  homeBadge: 'Trusted farming support for every season',
  homeWelcome: 'Welcome to {brand}',
  homeFeatureWeather: 'Real-time Weather',
  homeFeatureCrop: 'Crop Health',
  homeFeatureSoil: 'Soil Analysis',
  homeFeatureYield: 'Smart Yield',
  homeTagline: 'Your Farming Support Partner',
  homeDesc: 'Get weather updates, discover seasonal crops, learn about crop diseases, improve soil health, and get instant solutions for crop problems - all in one place.',
  homeGetStarted: 'Get Started',
  homeExplore: 'Explore Services',
  diseaseTitle: 'Crop Disease Library',
  diseaseSubtitle: 'Identify possible crop problems and learn how to protect your harvest.',
  diseaseNote: 'Preliminary guidance only - not a guaranteed diagnosis',
  diseaseReportCta: 'Still Facing a Problem? Report It Now',
  diseaseSearch: 'Search disease, crop or symptom',
  diseaseSearchPlaceholder: 'e.g. blight, rust, yellow, wilt',
  diseaseCrop: 'Crop',
  diseaseAllCrops: 'All {count} crops and plants',
  diseaseCount: '{count} diseases',
  seasonTitle: 'Seasonal Agriculture Calendar',
  seasonSubtitle: 'Explore seasonal crops, fruits and vegetables throughout the year.',
  seasonNote: 'Month-wise seasonal data for Maharashtra, India',
  seasonPick: 'Pick a month',
  seasonPickSub: 'Crop suggestions update for the selected month, season and region.',
  thisMonth: 'This month',
  crops: 'Crops',
  fruits: 'Fruits',
  vegetables: 'Vegetables',
  agriSeasonKharif: 'Kharif',
  agriSeasonRabi: 'Rabi',
  agriSeasonZaid: 'Zaid / Summer',
  cropsFor: 'Crops for {month}',
  resultOne: '{count} result',
  resultMany: '{count} results',
  fertTitle: 'Fertilizer Guide',
  fertSubtitle: 'Feed your soil. Nourish your crops. Grow better.',
  fertNote: 'General guidance - doses must follow your soil test and local advice',
  fertPickTitle: 'Get guidance for your crop',
  fertPickSubtitle: 'Choose your crop, soil type and current growth stage to see focused fertilizer advice.',
  fertCrop: 'Crop name',
  fertSoil: 'Soil type',
  fertStage: 'Crop growth stage',
  fertSelectCrop: 'Select crop',
  fertSelectSoil: 'Select soil type',
  fertSelectStage: 'Select stage',
  fertYourSelection: 'Your selection',
  fertStageWord: 'stage',
  fertTypesTitle: 'Types of fertilizers',
  fertTypesSubtitle: 'Four main groups, each with a different role in feeding your crop.',
  fertProfilesTitle: 'Fertilizer profiles',
  fertProfilesSubtitle: 'Composition, general dose, application method, precautions and mixing rules for each common fertilizer, manure and biofertilizer.',
  fertNutrientsTitle: 'Know your nutrients',
  fertNutrientsSubtitle: 'What each major nutrient does for your crop.',
  fertStepsTitle: 'How to apply fertilizer - 4 simple steps',
  fertCalcTitle: 'Fertilizer calculator',
  fertCalcSubtitle: 'Estimate the quantity of fertilizer needed for your field.',
  fertCompareTitle: 'Fertilizer comparison',
  fertCompareSubtitle: 'Compare two fertilizers side by side.',
  fertVideosTitle: 'Farming educational videos',
  fertVideosSubtitle: 'Learn fertilizer use and soil care.',
  fertVideoLearnTitle: 'Learn About Fertilizers in Your Language',
  fertVideoLearnSubtitle: 'Watch the video in English, Hindi or Marathi. You can change the video language without changing the website language.',
  fertVideoLangLabel: 'Video language',
  fertVideoAudioNote: 'The audio is in English. Subtitles are shown in the language you choose.',
  fertVideoAudioDubbedNote: 'Audio and subtitles are in the language you choose.',
  fertVideoError: 'The video could not be loaded. Check your connection and try again.',
  fertVideoPlay: 'Play video',
  fertVideoPause: 'Pause video',
  fertVideoMute: 'Mute',
  fertVideoUnmute: 'Unmute',
  fertVideoFullscreen: 'Fullscreen',
  fertVideoExitFullscreen: 'Exit fullscreen',
  fertVideoProgress: 'Video progress',
  fertSoilCareTitle: 'Soil Health & Natural Soil Care',
  fertSoilCareSubtitle: 'Healthy soil grows healthy crops. These practices build fertility year after year.',
  expertDisclaimer: 'This is preliminary guidance, not a guaranteed diagnosis. Confirm with your local agriculture officer before spraying.',
  navMenu: 'Menu',
  notifications: 'Notifications',
  notificationsEmpty: 'No new notifications right now. Your crop reports and alerts will appear here.',
  weatherTitle: 'Weather, Soil & Climate',
  weatherSubtitle: 'Understand your farming conditions before you sow.',
  weatherSearchPlaceholder: 'Enter your village, district or city',
  weatherSearchAria: 'Location search',
  weatherSearch: 'Search',
  weatherSoilTitle: 'Soil in {state}',
  weatherSoilSubtitle: 'A representative soil type for your region, with crops suited to it and pH and moisture tips.',
  weatherUnderstandSoilTitle: 'Understand Your Soil',
  weatherUnderstandSoilSubtitle: 'Tap a soil card to learn its characteristics, water retention, suitable crops and general improvement practices.',
  weatherClimateTitle: 'Climate Zones of India',
  weatherClimateSubtitle: 'Every region has its own rainfall, temperature and crop pattern. Tap a zone to see what it means for your farm.',
  locationChange: 'Change location',
  locationAria: 'Change location. Current location: {place}',
  locationCityLabel: 'City or village',
  locationStateLabel: 'State',
  locationSave: 'Save location',
  locationUseMine: 'Use my location',
  locationDetecting: 'Detecting...',
  locationSourceGps: 'Source: phone location.',
  locationSourceSaved: 'Source: your saved choice.',
  locationSourceDefault: 'Source: default location.',
} as const;

export type TranslationKey = keyof typeof en;
export type Translation = Record<TranslationKey, string>;

const translations: Record<LanguageCode, Translation> = {
  en,
  hi: {
    brandName: 'कृषिमित्रा',
    brandTagline: 'कृषि सहायता साथी',
    brandTaglineLong: 'कृषि सहायता साथी - हर किसान के लिए सुलभ कृषि जानकारी, मौसम, मौसमी फसल, रोग मार्गदर्शन और तुरंत फसल समस्या समाधान।',
    navHome: 'होम', navWeather: 'मौसम, मिट्टी और जलवायु', navSeason: 'मौसमी फसल',
    navFertilizer: 'उर्वरक मार्गदर्शिका', navDisease: 'फसल रोग', navReport: 'समस्या दर्ज करें', navVideoGallery: 'वीडियो गैलरी',
    login: 'लॉग इन', register: 'पंजीकरण', logout: 'लॉग आउट', dashboard: 'डैशबोर्ड', language: 'भाषा',
    reportTitle: 'फसल की समस्या दर्ज करें',
    reportSubtitle: 'अपनी फसल की समस्या बताएं और फोटो या वीडियो अपलोड करके तुरंत समाधान पाएं।',
    stepUpload: 'फोटो/वीडियो', stepDetails: 'फसल विवरण', stepSymptoms: 'लक्षण', stepLocation: 'स्थान',
    stepReview: 'समीक्षा और जमा',
    uploadHeading: 'फसल की फोटो या वीडियो अपलोड करें',
    uploadHelp: 'प्रभावित पत्ती, फल, तना या खेत की स्पष्ट फोटो या छोटा वीडियो अपलोड करें।',
    uploadHint: 'JPG/PNG अधिकतम 5 MB, या MP4/WebM/MOV अधिकतम 25 MB',
    next: 'आगे', back: 'पीछे', cancel: 'रद्द करें', submitReport: 'रिपोर्ट जमा करें', saveDraft: 'ड्राफ्ट सहेजें',
    successTitle: 'रिपोर्ट सफलतापूर्वक जमा हुई',
    expertTitle: 'तुरंत समाधान', expertSymptoms: 'लक्षण', expertCause: 'कारण', expertPrevention: 'रोकथाम',
    expertFertilizer: 'उर्वरक उपयोग करें या नहीं', expertWater: 'पानी की मात्रा - कितना',
    severityLow: 'कमी', severityModerate: 'मध्यम', severityHigh: 'अधिक', severitySevere: 'गंभीर',
    homeBadge: 'हर मौसम के लिए भरोसेमंद कृषि सहायता',
    homeWelcome: '{brand} में आपका स्वागत है',
    homeFeatureWeather: 'रीयल-टाइम मौसम', homeFeatureCrop: 'फसल स्वास्थ्य', homeFeatureSoil: 'मिट्टी विश्लेषण', homeFeatureYield: 'स्मार्ट उपज',
    homeTagline: 'आपका कृषि सहायता साथी',
    homeDesc: 'मौसम की जानकारी पाएं, मौसमी फसलें जानें, फसल रोग सीखें, मिट्टी की सेहत सुधारें और फसल समस्याओं का तुरंत समाधान पाएं - सब एक ही जगह।',
    homeGetStarted: 'शुरू करें',
    homeExplore: 'सेवाएं देखें',
    diseaseTitle: 'फसल रोग संग्रह',
    diseaseSubtitle: 'फसल की संभावित समस्याओं को पहचानें और अपनी फसल को सुरक्षित रखना सीखें।',
    diseaseNote: 'यह केवल प्रारंभिक मार्गदर्शन है - पक्का निदान नहीं',
    diseaseReportCta: 'अभी कोई समस्या आ रही है? अभी रिपोर्ट करें',
    diseaseSearch: 'रोग, फसल या लक्षण खोजें',
    diseaseSearchPlaceholder: 'जैसे झुलसा, रतुआ, पीला, मुरझान',
    diseaseCrop: 'फसल',
    diseaseAllCrops: 'सभी {count} फसलें और पौधे',
    diseaseCount: '{count} रोग',
    seasonTitle: 'कृषि मौसम कैलेंडर',
    seasonSubtitle: 'साल भर की मौसमी फसलें, फल और सब्जियां देखें।',
    seasonNote: 'महाराष्ट्र, भारत के लिए महीनेवार मौसमी डेटा',
    seasonPick: 'महीना चुनें',
    seasonPickSub: 'चुने हुए महीने, मौसम और क्षेत्र के अनुसार फसल सुझाव बदल जाते हैं।',
    thisMonth: 'यह महीना',
    crops: 'फसलें',
    fruits: 'फल',
    vegetables: 'सब्जियां',
    agriSeasonKharif: 'खरीफ',
    agriSeasonRabi: 'रबी',
    agriSeasonZaid: 'जायद / ग्रीष्म',
    cropsFor: '{month} माह के लिए फसलें',
    resultOne: '{count} परिणाम',
    resultMany: '{count} परिणाम',
    fertTitle: 'उर्वरक मार्गदर्शिका',
    fertSubtitle: 'मिट्टी को पोषण दें, फसल को बल दें, बेहतर उपज पाएं।',
    fertNote: 'सामान्य मार्गदर्शन - मात्रा अपनी मिट्टी जांच और स्थानीय सलाह के अनुसार तय करें',
    fertPickTitle: 'अपनी फसल के लिए सलाह पाएं',
    fertPickSubtitle: 'अपनी फसल, मिट्टी का प्रकार और वृद्धि की अवस्था चुनें और उसी के अनुसार उर्वरक सलाह देखें।',
    fertCrop: 'फसल का नाम',
    fertSoil: 'मिट्टी का प्रकार',
    fertStage: 'फसल की वृद्धि अवस्था',
    fertSelectCrop: 'फसल चुनें',
    fertSelectSoil: 'मिट्टी का प्रकार चुनें',
    fertSelectStage: 'अवस्था चुनें',
    fertYourSelection: 'आपका चयन',
    fertStageWord: 'अवस्था',
    fertTypesTitle: 'खादों के प्रकार',
    fertTypesSubtitle: 'चार मुख्य समूह, फसल को पोषण देने में हर एक की अलग भूमिका।',
    fertProfilesTitle: 'खादों की विस्तृत जानकारी',
    fertProfilesSubtitle: 'हर सामान्य खाद, गोबर खाद और जैविक खाद की संरचना, सामान्य मात्रा, देने का तरीका, सावधानियां और मिलाने के नियम।',
    fertNutrientsTitle: 'अपने पोषक तत्व जानें',
    fertNutrientsSubtitle: 'हर प्रमुख पोषक तत्व आपकी फसल के लिए क्या करता है।',
    fertStepsTitle: 'खाद कैसे दें - 4 आसान चरण',
    fertCalcTitle: 'खाद कैलकुलेटर',
    fertCalcSubtitle: 'अपने खेत के लिए जरूरी खाद की मात्रा का अनुमान लगाएं।',
    fertCompareTitle: 'खादों की तुलना',
    fertCompareSubtitle: 'दो खादों की आमने-सामने तुलना करें।',
    fertVideosTitle: 'खेती से जुड़े शैक्षणिक वीडियो',
    fertVideosSubtitle: 'खाद के उपयोग और मिट्टी की देखभाल सीखें।',
    fertVideoLearnTitle: 'अपनी भाषा में उर्वरकों के बारे में सीखें',
    fertVideoLearnSubtitle: 'वीडियो अंग्रेज़ी, हिंदी या मराठी में देखें। आप वीडियो की भाषा बदल सकते हैं, इससे वेबसाइट की भाषा नहीं बदलेगी।',
    fertVideoLangLabel: 'वीडियो भाषा',
    fertVideoAudioNote: 'आवाज़ अंग्रेज़ी में है। सबटाइटल आपकी चुनी हुई भाषा में दिखाए जाते हैं।',
    fertVideoAudioDubbedNote: 'आवाज़ और सबटाइटल आपकी चुनी हुई भाषा में हैं।',
    fertVideoError: 'वीडियो लोड नहीं हो सका। अपना इंटरनेट कनेक्शन जांचें और फिर कोशिश करें।',
    fertVideoPlay: 'वीडियो चलाएं',
    fertVideoPause: 'वीडियो रोकें',
    fertVideoMute: 'आवाज़ बंद करें',
    fertVideoUnmute: 'आवाज़ चालू करें',
    fertVideoFullscreen: 'पूरी स्क्रीन',
    fertVideoExitFullscreen: 'पूरी स्क्रीन से बाहर',
    fertVideoProgress: 'वीडियो की प्रगति',
    fertSoilCareTitle: 'मिट्टी का स्वास्थ्य और प्राकृतिक मिट्टी देखभाल',
    fertSoilCareSubtitle: 'स्वस्थ मिट्टी से स्वस्थ फसलें उगती हैं। ये उपाय हर साल उर्वरता बढ़ाते हैं।',
    expertDisclaimer: 'यह प्रारंभिक मार्गदर्शन है, पक्का निदान नहीं। छिड़काव से पहले अपने स्थानीय कृषि अधिकारी से पुष्टि करें।',
    navMenu: 'मेन्यू',
    notifications: 'सूचनाएं',
    notificationsEmpty: 'अभी कोई नई सूचना नहीं है। आपकी फसल रिपोर्ट और अलर्ट यहां दिखेंगे।',
    weatherTitle: 'मौसम, मिट्टी और जलवायु',
    weatherSubtitle: 'बुवाई से पहले अपनी खेती की परिस्थितियां समझें।',
    weatherSearchPlaceholder: 'अपना गांव, जिला या शहर लिखें',
    weatherSearchAria: 'स्थान खोज',
    weatherSearch: 'खोजें',
    weatherSoilTitle: '{state} की मिट्टी',
    weatherSoilSubtitle: 'आपके क्षेत्र की एक प्रतिनिधि मिट्टी, उसके लिए उपयुक्त फसलें और pH व नमी सुझाव।',
    weatherUnderstandSoilTitle: 'अपनी मिट्टी समझें',
    weatherUnderstandSoilSubtitle: 'मिट्टी के कार्ड पर टैप करके उसकी विशेषताएं, पानी धारण क्षमता, उपयुक्त फसलें और सुधार के तरीके जानें।',
    weatherClimateTitle: 'भारत के जलवायु क्षेत्र',
    weatherClimateSubtitle: 'हर क्षेत्र की अपनी वर्षा, तापमान और फसल पद्धति होती है। अपने खेत के लिए इसका अर्थ जानने के लिए किसी क्षेत्र पर टैप करें।',
    locationChange: 'स्थान बदलें',
    locationAria: 'स्थान बदलें। वर्तमान स्थान: {place}',
    locationCityLabel: 'शहर या गांव',
    locationStateLabel: 'राज्य',
    locationSave: 'स्थान सहेजें',
    locationUseMine: 'मेरा स्थान उपयोग करें',
    locationDetecting: 'पता लगा रहे हैं...',
    locationSourceGps: 'स्रोत: फोन का स्थान।',
    locationSourceSaved: 'स्रोत: आपका सहेजा हुआ चुनाव।',
    locationSourceDefault: 'स्रोत: डिफ़ॉल्ट स्थान।',
  },
  mr: {
    brandName: 'कृषीमित्र',
    brandTagline: 'शेती सहाय्य साथीदार',
    brandTaglineLong: 'शेती सहाय्य साथीदार - सर्व शेतकऱ्यांसाठी सुलभ शेती माहिती, हवामान, हंगामी पीक, रोग मार्गदर्शन आणि त्वरित पीक समस्या उपाय.',
    navHome: 'मुख्यपृष्ठ', navWeather: 'हवामान, माती आणि वातावरण', navSeason: 'हंगामी पीक',
    navFertilizer: 'खेत मार्गदर्शक', navDisease: 'पिकांचे रोग', navReport: 'समस्या नोंदवा', navVideoGallery: 'व्हिडिओ गॅलरी',
    login: 'लॉग इन', register: 'नोंदणी', logout: 'लॉग आउट', dashboard: 'डॅशबोर्ड', language: 'भाषा',
    reportTitle: 'पिकाची समस्या नोंदवा',
    reportSubtitle: 'तुमच्या पिकाची समस्या सांगा आणि फोटो किंवा व्हिडिओ अपलोड करून त्वरित उपाय मिळवा.',
    stepUpload: 'फोटो/व्हिडिओ', stepDetails: 'पिकाचा तपशील', stepSymptoms: 'लक्षणे', stepLocation: 'स्थान',
    stepReview: 'पुनरावलोकन आणि सबमिट',
    uploadHeading: 'पिकाचा फोटो किंवा व्हिडिओ अपलोड करा',
    uploadHelp: 'बाधित पान, फळ, खोड किंवा शेताचा स्पष्ट फोटो किंवा छोटा व्हिडिओ अपलोड करा.',
    uploadHint: 'JPG/PNG कमाल 5 MB, किंवा MP4/WebM/MOV कमाल 25 MB',
    next: 'पुढे', back: 'मागे', cancel: 'रद्द करा', submitReport: 'अहवाल सबमिट करा', saveDraft: 'मसुदा जतन करा',
    successTitle: 'अहवाल यशस्वीरित्या सबमिट झाला',
    expertTitle: 'त्वरित उपाय', expertSymptoms: 'लक्षणे', expertCause: 'कारण', expertPrevention: 'प्रतिबंध',
    expertFertilizer: 'खत वापरावे की नाही', expertWater: 'पाण्याचे प्रमाण - किती',
    severityLow: 'कमी', severityModerate: 'मध्यम', severityHigh: 'जास्त', severitySevere: 'गंभीर',
    homeBadge: 'प्रत्येक हंगामासाठी विश्वासार्ह शेती सहाय्य',
    homeWelcome: '{brand} मध्ये तुमचे स्वागत आहे',
    homeFeatureWeather: 'थेट हवामान', homeFeatureCrop: 'पीक आरोग्य', homeFeatureSoil: 'माती विश्लेषण', homeFeatureYield: 'स्मार्ट उत्पादन',
    homeTagline: 'तुमचा शेती सहाय्यक साथीदार',
    homeDesc: 'हवामानाची माहिती मिळवा, हंगामी पिके जाणून घ्या, पिकांचे रोग शिका, जमिनीचे आरोग्य सुधारा आणि पीक समस्यांवर त्वरित उपाय मिळवा - सर्व एकाच ठिकाणी.',
    homeGetStarted: 'सुरुवात करा',
    homeExplore: 'सेवा पहा',
    diseaseTitle: 'पिकांचे रोग संग्रह',
    diseaseSubtitle: 'पिकाच्या संभाव्य समस्या ओळखा आणि तुमचे पीक सुरक्षित ठेवायला शिका.',
    diseaseNote: 'हे फक्त प्राथमिक मार्गदर्शन आहे - निश्चित निदान नाही',
    diseaseReportCta: 'अजूनही समस्या आहे? आता अहवाल द्या',
    diseaseSearch: 'रोग, पीक किंवा लक्षण शोधा',
    diseaseSearchPlaceholder: 'उदा. करपा, तांबेरा, पिवळे, मर',
    diseaseCrop: 'पीक',
    diseaseAllCrops: 'सर्व {count} पिके आणि वनस्पती',
    diseaseCount: '{count} रोग',
    seasonTitle: 'कृषी हंगाम दिनदर्शिका',
    seasonSubtitle: 'वर्षभराची हंगामी पिके, फळे आणि भाज्या पहा.',
    seasonNote: 'महाराष्ट्र, भारतासाठी महिन्यानुसार हंगामी माहिती',
    seasonPick: 'महिना निवडा',
    seasonPickSub: 'निवडलेल्या महिन्या, हंगाम आणि भागानुसार पीक सुचवणी बदलते.',
    thisMonth: 'हा महिना',
    crops: 'पिके',
    fruits: 'फळे',
    vegetables: 'भाज्या',
    agriSeasonKharif: 'खरीफ',
    agriSeasonRabi: 'रबी',
    agriSeasonZaid: 'जायद / उन्हाळा',
    cropsFor: '{month} महिन्यासाठी पीक',
    resultOne: '{count} निकाल',
    resultMany: '{count} निकाल',
    fertTitle: 'खेत मार्गदर्शक',
    fertSubtitle: 'मातीला पोषण द्या, पिकांना बळ द्या, चांगले उत्पादन घ्या.',
    fertNote: 'सामान्य मार्गदर्शन - मात्रा तुमच्या माती परीक्षण आणि स्थानिक सल्ल्यानुसार ठरवा',
    fertPickTitle: 'तुमच्या पिकासाठी सल्ला मिळवा',
    fertPickSubtitle: 'तुमचे पीक, मातीचा प्रकार आणि वाढीची अवस्था निवडा आणि त्यानुसार खेत सल्ला पहा.',
    fertCrop: 'पिकाचे नाव',
    fertSoil: 'मातीचा प्रकार',
    fertStage: 'पिकाची वाढीची अवस्था',
    fertSelectCrop: 'पीक निवडा',
    fertSelectSoil: 'मातीचा प्रकार निवडा',
    fertSelectStage: 'अवस्था निवडा',
    fertYourSelection: 'तुमची निवड',
    fertStageWord: 'अवस्था',
    fertTypesTitle: 'खेतांचे प्रकार',
    fertTypesSubtitle: 'चार मुख्य गट, प्रत्येकाची पिकाला पोषण देण्यात वेगळी भूमिका.',
    fertProfilesTitle: 'खेतांची तपशील माहिती',
    fertProfilesSubtitle: 'प्रत्येक सामान्य खेत, शेणखेत आणि जैविक खेताची रचना, सामान्य मात्रा, देण्याची पद्धत, काळजी आणि मिश्रणाचे नियम.',
    fertNutrientsTitle: 'तुमची अन्नद्रव्ये जाणून घ्या',
    fertNutrientsSubtitle: 'प्रत्येक मुख्य अन्नद्रव्य तुमच्या पिकासाठी काय करते.',
    fertStepsTitle: 'खेत कसे द्यावे - ४ सोपे टप्पे',
    fertCalcTitle: 'खेत गणक',
    fertCalcSubtitle: 'तुमच्या शेतासाठी लागणाऱ्या खेताचा अंदाज घ्या.',
    fertCompareTitle: 'खेतांची तुलना',
    fertCompareSubtitle: 'दोन खेतांची शेजारी शेजारी तुलना करा.',
    fertVideosTitle: 'शेतीविषयक शैक्षणिक व्हिडिओ',
    fertVideosSubtitle: 'खेतांचा वापर आणि मातीची काळजी शिका.',
    fertVideoLearnTitle: 'तुमच्या भाषेत खतांबद्दल जाणून घ्या',
    fertVideoLearnSubtitle: 'व्हिडिओ इंग्रजी, हिंदी किंवा मराठीत पहा. तुम्ही व्हिडिओची भाषा बदलू शकता, त्यामुळे वेबसाइटची भाषा बदलणार नाही.',
    fertVideoLangLabel: 'व्हिडिओ भाषा',
    fertVideoAudioNote: 'आवाज इंग्रजीत आहे. सबटायटल्स तुम्ही निवडलेल्या भाषेत दाखवली जातात.',
    fertVideoAudioDubbedNote: 'आवाज आणि सबटायटल्स तुम्ही निवडलेल्या भाषेत आहेत.',
    fertVideoError: 'व्हिडिओ लोड होऊ शकला नाही. तुमचे इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
    fertVideoPlay: 'व्हिडिओ चालू करा',
    fertVideoPause: 'व्हिडिओ थांबवा',
    fertVideoMute: 'आवाज बंद करा',
    fertVideoUnmute: 'आवाज चालू करा',
    fertVideoFullscreen: 'पूर्ण स्क्रीन',
    fertVideoExitFullscreen: 'पूर्ण स्क्रीनमधून बाहेर',
    fertVideoProgress: 'व्हिडिओ प्रगती',
    fertSoilCareTitle: 'मातीचे आरोग्य आणि नैसर्गिक माती संवर्धन',
    fertSoilCareSubtitle: 'निरोगी मातीतून निरोगी पिके येतात. हे उपाय वर्षानुवर्षे सुपीकता वाढवतात.',
    expertDisclaimer: 'हे प्राथमिक मार्गदर्शन आहे, निश्चित निदान नाही. फवारणीपूर्वी स्थानिक कृषी अधिकाऱ्यांशी खात्री करा.',
    navMenu: 'मेनू',
    notifications: 'सूचना',
    notificationsEmpty: 'सध्या कोणतीही नवीन सूचना नाही. तुमचे पीक अहवाल आणि अलर्ट येथे दिसतील.',
    weatherTitle: 'हवामान, माती आणि वातावरण',
    weatherSubtitle: 'पेरणीपूर्वी तुमच्या शेतीची परिस्थिती समजून घ्या.',
    weatherSearchPlaceholder: 'तुमचे गाव, जिल्हा किंवा शहर लिहा',
    weatherSearchAria: 'स्थान शोध',
    weatherSearch: 'शोधा',
    weatherSoilTitle: '{state} मधील माती',
    weatherSoilSubtitle: 'तुमच्या भागातील एक प्रातिनिधिक माती, तिच्यासाठी योग्य पिके आणि pH व ओलावा सल्ले.',
    weatherUnderstandSoilTitle: 'तुमची माती समजून घ्या',
    weatherUnderstandSoilSubtitle: 'मातीच्या कार्डवर टॅप करून तिची वैशिष्ट्ये, पाणी धारण क्षमता, योग्य पिके आणि सुधारणा उपाय जाणून घ्या.',
    weatherClimateTitle: 'भारतातील हवामान विभाग',
    weatherClimateSubtitle: 'प्रत्येक भागात पाऊस, तापमान आणि पीक पद्धत वेगळी असते. तुमच्या शेतासाठी त्याचा अर्थ जाणून घेण्यासाठी विभागावर टॅप करा.',
    locationChange: 'स्थान बदला',
    locationAria: 'स्थान बदला. सध्याचे स्थान: {place}',
    locationCityLabel: 'शहर किंवा गाव',
    locationStateLabel: 'राज्य',
    locationSave: 'स्थान जतन करा',
    locationUseMine: 'माझे स्थान वापरा',
    locationDetecting: 'शोधत आहे...',
    locationSourceGps: 'स्रोत: फोनचे स्थान.',
    locationSourceSaved: 'स्रोत: तुमची जतन केलेली निवड.',
    locationSourceDefault: 'स्रोत: डीफॉल्ट स्थान.',
  },
};

export type LocalDictionary = Record<string, string>;
export type LocalTranslations = Record<Exclude<LanguageCode, 'en'>, LocalDictionary>;

let loadedTranslations: LocalTranslations | null = null;
let loadingTranslations: Promise<LocalTranslations> | null = null;

// The full-page dictionary (all page text, data and labels) is kept out of the
// first bundle. It loads when the visitor picks an Indian language, and is
// prefetched in the background so the switch is instant.
export function loadTranslations(): Promise<LocalTranslations> {
  if (loadedTranslations) return Promise.resolve(loadedTranslations);
  if (!loadingTranslations) {
    loadingTranslations = import('./translations.json').then((mod) => {
      loadedTranslations = mod.default as unknown as LocalTranslations;
      return loadedTranslations;
    });
  }
  return loadingTranslations;
}

export function getLoadedTranslations(): LocalTranslations | null {
  return loadedTranslations;
}

const STORAGE_KEY = 'km-lang';

function readSavedLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'mr') return saved;
  } catch {
    // Ignore storage errors (private mode, blocked storage).
  }
  return 'en';
}

function saveLanguage(lang: LanguageCode) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors.
  }
}

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  /** Translate any English sentence or generated report text into the current language. */
  tr: (source: string) => string;
  /** Translate a multi-line block, such as copied or downloaded report text. */
  trBlock: (source: string) => string;
  option: LanguageOption;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // The chosen language stays for the next visit. All text on every page is
  // translated from the same local dictionary, so no part of the page can be
  // left in a different language.
  const [lang, setLangState] = useState<LanguageCode>(readSavedLanguage);
  const [dictionary, setDictionary] = useState<{ lang: LanguageCode; dict: LocalDictionary } | null>(() => {
    const loaded = getLoadedTranslations();
    const initial = readSavedLanguage();
    return loaded && initial !== 'en' ? { lang: initial, dict: loaded[initial] ?? {} } : null;
  });

  // Load the page dictionary for the chosen language. Components that use tr()
  // re-render when it is ready, so generated report text never shows English.
  useEffect(() => {
    if (lang === 'en') {
      setDictionary(null);
      return;
    }
    let active = true;
    void loadTranslations().then((loaded) => {
      if (active) setDictionary({ lang, dict: loaded[lang] ?? {} });
    });
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    const option = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = option?.rtl ? 'rtl' : 'ltr';
  }, [lang]);

  // Warm the dictionary after the first screen so the first switch is fast.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTranslations();
    }, 400);
    return () => window.clearTimeout(timer);
  }, []);

  // Wait for the dictionary before switching, so the selector text and all
  // page text change together instead of in two steps.
  const setLang = useCallback((next: LanguageCode) => {
    const apply = (loaded: LocalTranslations | null) => {
      setDictionary(
        loaded && next !== 'en' ? { lang: next, dict: loaded[next] ?? {} } : null
      );
      saveLanguage(next);
      setLangState(next);
    };
    if (next === 'en' || getLoadedTranslations()) {
      apply(getLoadedTranslations());
      return;
    }
    void loadTranslations().then((loaded) => apply(loaded));
  }, []);

  const t = useCallback((key: TranslationKey) => translations[lang][key] || en[key], [lang]);
  const activeDict = dictionary && dictionary.lang === lang ? dictionary.dict : null;
  const tr = useCallback(
    (source: string) => (lang === 'en' || !activeDict ? source : translateValue(source, lang, activeDict)),
    [lang, activeDict]
  );
  const trBlock = useCallback(
    (source: string) => (lang === 'en' || !activeDict ? source : translateBlock(source, lang, activeDict)),
    [lang, activeDict]
  );
  const option = useMemo(() => LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0], [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, tr, trBlock, option }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
