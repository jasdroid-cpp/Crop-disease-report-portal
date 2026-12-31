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
  homeAboutLabel: 'About',
  homeAboutTitle: 'Empowering Farmers with Smart Farming Solutions',
  homeAboutP1: '{brand} brings essential farming knowledge to your fingertips. Farmers often struggle to find reliable information about weather, soil, crop selection, fertilizers and plant diseases - and quick advice can be hard to find.',
  homeAboutP2: '{brand} solves this by combining live weather, a seasonal crop calendar, fertilizer and soil guides, a searchable disease library, and an instant crop check from a photo or video. This helps you make better farming decisions - what to sow, when to sow, how to protect your crop, and where to turn when something goes wrong.',
  homeStatServices: 'Farming services',
  homeStatSoils: 'Soil types explained',
  homeStatAccess: 'Report access',
  homeDesignTitle: 'Simple, farmer-first design',
  homeDesignDesc: 'Large buttons, clear language, works on mobile',
  homeServicesLabel: 'Our Services',
  homeServicesTitle: 'Everything your farm needs, in one place',
  homeServicesDesc: 'Five services on this page - plus more through the main navigation above.',
  homeOpenService: 'Open service',
  serviceWeatherTitle: 'Weather, Soil & Climate',
  serviceWeatherDesc: 'Check live weather, 5-day forecast and understand six major Indian soil types.',
  serviceSeasonTitle: 'Season Crop',
  serviceSeasonDesc: 'Discover suitable crops, vegetables and fruits by month, season and region.',
  serviceFertilizerTitle: 'Fertilizer Guide',
  serviceFertilizerDesc: 'Learn about nutrients, fertilizers by growth stage, and natural soil care.',
  serviceDiseaseTitle: 'Crop Disease',
  serviceDiseaseDesc: 'Search a library of crop diseases with symptoms, causes and prevention.',
  serviceReportTitle: 'Report a Problem',
  serviceReportDesc: 'Upload a crop photo or video and get an instant crop diagnosis.',
  homeWhyLabel: 'Why Choose {brand}?',
  homeWhyTitle: 'Built with farmers, for farmers',
  homeWhy1Title: 'Easy farming information',
  homeWhy1Desc: 'Simple language, clear guides - designed for every farmer.',
  homeWhy2Title: 'Crop-specific guidance',
  homeWhy2Desc: 'Advice filtered by your crop, season, soil and region.',
  homeWhy3Title: 'Instant crop diagnosis',
  homeWhy3Desc: 'Upload a photo or video and see the likely problem and solution right away.',
  homeWhy4Title: 'Saved report history',
  homeWhy4Desc: 'Every report and its photo or solution stays in your dashboard.',
  homeWhy5Title: 'Accessible farming resources',
  homeWhy5Desc: 'Works on any phone - no special app or training needed.',
  homeCtaBadge: 'Problem in your field right now?',
  homeCtaTitle: 'Facing a Crop Problem?',
  homeCtaDesc: 'Upload a photo or video of your crop problem and get an instant solution.',
  homeCtaButton: 'Report a Problem',
  homeHeroImageAlt: 'Vibrant green rice field under a blue sky',
  homeFarmerImageAlt: 'Farmers working in a green field',
  homeWhyImageAlt: 'Farmer in a paddy field',
  homeCtaImageAlt: 'Close-up of a diseased crop leaf with spots',
  galleryBadge: '{brand} Video Gallery',
  galleryTitle: 'Learn Smart Farming with {brand}',
  galleryDesc: 'Explore helpful farming videos, discover better techniques and improve your agricultural knowledge.',
  galleryVideo1Title: 'Harvest and Post-Harvest Care',
  galleryVideo1Desc: 'Learn how to harvest at the right time and store your produce safely to reduce losses.',
  galleryVideo1Tag: 'Harvest',
  galleryVideo2Title: 'Crop Care Through the Season',
  galleryVideo2Desc: 'Simple tips for watering, weeding and watching crop health from sowing to the harvest season.',
  galleryVideo2Tag: 'Crop Care',
  galleryVideo3Title: 'Modern Farming Techniques',
  galleryVideo3Desc: 'A practical walkthrough of everyday field techniques that help you prepare land, sow and care for your crop.',
  galleryVideo3Tag: 'Field Techniques',
  galleryWatch: 'Watch video',
  galleryPlaying: 'Playing',
  galleryControlsNote: 'Use the player controls to play, pause, change the volume, or watch in fullscreen.',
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
    homeAboutLabel: 'परिचय',
    homeAboutTitle: 'स्मार्ट खेती समाधानों से किसानों को सशक्त बनाना',
    homeAboutP1: '{brand} आपकी उंगलियों पर आवश्यक कृषि ज्ञान लाता है। किसानों को अक्सर मौसम, मिट्टी, फसल चयन, उर्वरकों और पौधों की बीमारियों के बारे में विश्वसनीय जानकारी प्राप्त करने में कठिनाई होती है - और तुरंत सलाह मिलना आसान नहीं होता।',
    homeAboutP2: '{brand} लाइव मौसम, मौसमी फसल कैलेंडर, उर्वरक और मिट्टी गाइड, खोजने योग्य रोग संग्रह और फोटो या वीडियो से तुरंत फसल जांच को एक साथ जोड़कर इसे हल करता है। इससे आप खेती के बेहतर निर्णय ले सकते हैं - क्या बोएं, कब बोएं, फसल की रक्षा कैसे करें और समस्या होने पर कहां जाएं।',
    homeStatServices: 'खेती सेवाएं',
    homeStatSoils: 'मिट्टी के प्रकार',
    homeStatAccess: 'रिपोर्ट पहुंच',
    homeDesignTitle: 'सरल, किसान-प्रथम डिज़ाइन',
    homeDesignDesc: 'बड़े बटन, स्पष्ट भाषा, मोबाइल पर काम करता है',
    homeServicesLabel: 'हमारी सेवाएं',
    homeServicesTitle: 'आपके खेत की सभी जरूरतें, एक ही जगह',
    homeServicesDesc: 'इस पेज पर पांच सेवाएं - और ऊपर मुख्य मेन्यू से और भी।',
    homeOpenService: 'सेवा खोलें',
    serviceWeatherTitle: 'मौसम, मिट्टी और जलवायु',
    serviceWeatherDesc: 'लाइव मौसम, 5 दिन का पूर्वानुमान देखें और भारत के छह प्रमुख मिट्टी प्रकारों को समझें।',
    serviceSeasonTitle: 'मौसमी फसल',
    serviceSeasonDesc: 'महीने, मौसम और क्षेत्र के अनुसार उपयुक्त फसलें, सब्जियां और फल खोजें।',
    serviceFertilizerTitle: 'उर्वरक मार्गदर्शिका',
    serviceFertilizerDesc: 'पोषक तत्व, वृद्धि अवस्था के अनुसार उर्वरक और प्राकृतिक मिट्टी देखभाल के बारे में जानें।',
    serviceDiseaseTitle: 'फसल रोग',
    serviceDiseaseDesc: 'लक्षण, कारण और रोकथाम के साथ फसल रोगों का संग्रह खोजें।',
    serviceReportTitle: 'समस्या दर्ज करें',
    serviceReportDesc: 'फसल की फोटो या वीडियो अपलोड करें और तुरंत फसल निदान पाएं।',
    homeWhyLabel: '{brand} क्यों चुनें?',
    homeWhyTitle: 'किसानों के साथ, किसानों के लिए बनाया गया',
    homeWhy1Title: 'आसान खेती की जानकारी',
    homeWhy1Desc: 'सरल भाषा, स्पष्ट गाइड - हर किसान के लिए बनाया गया।',
    homeWhy2Title: 'फसल-विशिष्ट मार्गदर्शन',
    homeWhy2Desc: 'आपकी फसल, मौसम, मिट्टी और क्षेत्र के अनुसार सलाह।',
    homeWhy3Title: 'फसल का तुरंत निदान',
    homeWhy3Desc: 'फोटो या वीडियो अपलोड करें और संभावित समस्या व समाधान तुरंत देखें।',
    homeWhy4Title: 'सहेजा हुआ रिपोर्ट इतिहास',
    homeWhy4Desc: 'हर रिपोर्ट और उसकी फोटो या समाधान आपके डैशबोर्ड में रहता है।',
    homeWhy5Title: 'सुलभ कृषि संसाधन',
    homeWhy5Desc: 'किसी भी फोन पर चलता है - कोई खास ऐप या प्रशिक्षण नहीं चाहिए।',
    homeCtaBadge: 'अभी आपके खेत में समस्या है?',
    homeCtaTitle: 'फसल की समस्या आ रही है?',
    homeCtaDesc: 'अपनी फसल की समस्या का फोटो या वीडियो अपलोड करें और तुरंत समाधान पाएं।',
    homeCtaButton: 'समस्या दर्ज करें',
    homeHeroImageAlt: 'नीले आकाश के नीचे हरा-भरा धान का खेत',
    homeFarmerImageAlt: 'हरे खेत में काम करते किसान',
    homeWhyImageAlt: 'धान के खेत में किसान',
    homeCtaImageAlt: 'धब्बों वाली रोगग्रस्त फसल की पत्ती का क्लोज-अप',
    galleryBadge: '{brand} वीडियो गैलरी',
    galleryTitle: '{brand} के साथ स्मार्ट खेती सीखें',
    galleryDesc: 'उपयोगी खेती वीडियो देखें, बेहतर तकनीकें जानें और अपना कृषि ज्ञान बढ़ाएं।',
    galleryVideo1Title: 'कटाई और कटाई के बाद की देखभाल',
    galleryVideo1Desc: 'सही समय पर कटाई कैसे करें और नुकसान कम करने के लिए उपज को सुरक्षित कैसे रखें, यह जानें।',
    galleryVideo1Tag: 'कटाई',
    galleryVideo2Title: 'पूरे मौसम में फसल की देखभाल',
    galleryVideo2Desc: 'बुवाई से लेकर कटाई तक पानी देने, निराई करने और फसल स्वास्थ्य पर नजर रखने के सरल सुझाव।',
    galleryVideo2Tag: 'फसल देखभाल',
    galleryVideo3Title: 'आधुनिक खेती की तकनीकें',
    galleryVideo3Desc: 'रोजमर्रा की खेती तकनीकों का व्यावहारिक परिचय, जो जमीन तैयार करने, बुवाई और फसल देखभाल में मदद करते हैं।',
    galleryVideo3Tag: 'खेत तकनीक',
    galleryWatch: 'वीडियो देखें',
    galleryPlaying: 'चल रहा है',
    galleryControlsNote: 'चलाने, रोकने, आवाज बदलने या पूरी स्क्रीन में देखने के लिए प्लेयर कंट्रोल इस्तेमाल करें।',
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
    homeAboutLabel: 'परिचय',
    homeAboutTitle: 'स्मार्ट शेती उपायांनी शेतकऱ्यांना सक्षम करणे',
    homeAboutP1: '{brand} तुमच्या बोटांच्या टोकापर्यंत आवश्यक शेती ज्ञान आणते. शेतकऱ्यांना हवामान, माती, पीक निवड, खते आणि वनस्पती रोगांबद्दल विश्वासार्ह माहिती मिळवणे अवघड जाते - आणि त्वरित सल्ला मिळणे कठीण होते.',
    homeAboutP2: '{brand} थेट हवामान, हंगामी पीक दिनदर्शिका, खत आणि माती मार्गदर्शक, शोधण्यायोग्य रोग संग्रह आणि फोटो किंवा व्हिडिओमधून त्वरित पीक तपासणी एकत्र करून हे सोडवते. यामुळे तुम्ही शेतीचे चांगले निर्णय घेऊ शकता - काय पेरायचे, केव्हा पेरायचे, पिकाचे रक्षण कसे करायचे आणि अडचण आल्यावर कुठे जायचे.',
    homeStatServices: 'शेती सेवा',
    homeStatSoils: 'मातीचे प्रकार',
    homeStatAccess: 'अहवाल प्रवेश',
    homeDesignTitle: 'साधे, शेतकरी-प्रथम डिझाइन',
    homeDesignDesc: 'मोठी बटणे, स्पष्ट भाषा, मोबाइलवर चालते',
    homeServicesLabel: 'आमच्या सेवा',
    homeServicesTitle: 'तुमच्या शेतीसाठी लागणारी प्रत्येक गोष्ट, एकाच ठिकाणी',
    homeServicesDesc: 'या पानावर पाच सेवा - आणि वरील मुख्य मेनूमधून अधिक.',
    homeOpenService: 'सेवा उघडा',
    serviceWeatherTitle: 'हवामान, माती आणि वातावरण',
    serviceWeatherDesc: 'थेट हवामान, 5 दिवसांचा अंदाज पहा आणि भारतातील सहा प्रमुख माती प्रकार समजून घ्या.',
    serviceSeasonTitle: 'हंगामी पीक',
    serviceSeasonDesc: 'महिना, हंगाम आणि प्रदेशानुसार योग्य पिके, भाज्या आणि फळे शोधा.',
    serviceFertilizerTitle: 'खत मार्गदर्शक',
    serviceFertilizerDesc: 'पोषक तत्वे, वाढीच्या अवस्थेनुसार खते आणि नैसर्गिक माती काळजी याबद्दल जाणून घ्या.',
    serviceDiseaseTitle: 'पिकांचे रोग',
    serviceDiseaseDesc: 'लक्षणे, कारणे आणि प्रतिबंधांसह पिकांच्या रोगांचा संग्रह शोधा.',
    serviceReportTitle: 'समस्या नोंदवा',
    serviceReportDesc: 'पिकाचा फोटो किंवा व्हिडिओ अपलोड करा आणि त्वरित पीक निदान मिळवा.',
    homeWhyLabel: '{brand} का निवडावे?',
    homeWhyTitle: 'शेतकऱ्यांसोबत, शेतकऱ्यांसाठी बनवले',
    homeWhy1Title: 'सोपी शेती माहिती',
    homeWhy1Desc: 'सोपी भाषा, स्पष्ट मार्गदर्शक - प्रत्येक शेतकऱ्यासाठी बनवले.',
    homeWhy2Title: 'पीक-विशिष्ट मार्गदर्शन',
    homeWhy2Desc: 'तुमचे पीक, हंगाम, माती आणि प्रदेशानुसार सल्ला.',
    homeWhy3Title: 'पिकाचे त्वरित निदान',
    homeWhy3Desc: 'फोटो किंवा व्हिडिओ अपलोड करा आणि संभाव्य समस्या व उपाय लगेच पहा.',
    homeWhy4Title: 'जतन केलेला अहवाल इतिहास',
    homeWhy4Desc: 'प्रत्येक अहवाल आणि त्याचा फोटो किंवा उपाय तुमच्या डॅशबोर्डमध्ये राहतो.',
    homeWhy5Title: 'सुलभ शेती संसाधने',
    homeWhy5Desc: 'कोणत्याही फोनवर चालते - खास ॲप किंवा प्रशिक्षणाची गरज नाही.',
    homeCtaBadge: 'सध्या तुमच्या शेतात समस्या आहे?',
    homeCtaTitle: 'पिकाची समस्या येत आहे?',
    homeCtaDesc: 'तुमच्या पीक समस्येचा फोटो किंवा व्हिडिओ अपलोड करा आणि त्वरित उपाय मिळवा.',
    homeCtaButton: 'समस्या नोंदवा',
    homeHeroImageAlt: 'निळ्या आकाशाखाली हिरवे भरपूर भाताचे शेत',
    homeFarmerImageAlt: 'हिरव्या शेतात काम करणारे शेतकरी',
    homeWhyImageAlt: 'भाताच्या शेतात शेतकरी',
    homeCtaImageAlt: 'डागांसह रोगग्रस्त पिकाच्या पानाचे क्लोज-अप',
    galleryBadge: '{brand} व्हिडिओ गॅलरी',
    galleryTitle: '{brand} सोबत स्मार्ट शेती शिका',
    galleryDesc: 'उपयुक्त शेती व्हिडिओ पहा, चांगली तंत्रे शोधा आणि तुमचे कृषी ज्ञान सुधारा.',
    galleryVideo1Title: 'कापणी आणि काढणीनंतरची काळजी',
    galleryVideo1Desc: 'योग्य वेळी कापणी कशी करायची आणि नुकसान कमी करण्यासाठी उत्पादन सुरक्षित कसे साठवायचे ते शिका.',
    galleryVideo1Tag: 'कापणी',
    galleryVideo2Title: 'हंगामभर पिकाची काळजी',
    galleryVideo2Desc: 'पेरणीपासून कापणीपर्यंत पाणी देणे, तण काढणे आणि पीक आरोग्यावर लक्ष ठेवण्यासाठी सोप्या टिप्स.',
    galleryVideo2Tag: 'पीक काळजी',
    galleryVideo3Title: 'आधुनिक शेती तंत्र',
    galleryVideo3Desc: 'रोजच्या शेतातील तंत्रांचा व्यावहारिक परिचय, जो जमीन तयार करण्यात, पेरणीत आणि पीक काळजीत मदत करतो.',
    galleryVideo3Tag: 'शेत तंत्र',
    galleryWatch: 'व्हिडिओ पहा',
    galleryPlaying: 'चालू आहे',
    galleryControlsNote: 'चालवणे, थांबवणे, आवाज बदलणे किंवा पूर्ण स्क्रीनमध्ये पाहण्यासाठी प्लेअर कंट्रोल वापरा.',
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
