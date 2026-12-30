import type { LanguageCode } from '@/lib/i18n';

export interface SubtitleCue {
  start: number; // seconds
  end: number; // seconds
  text: string;
}

export interface FertilizerVideoContent {
  title: string;
  description: string;
  subtitles: SubtitleCue[];
}

// Existing fertilizer video shown on the Fertilizer Guide page.
export const FERTILIZER_VIDEO_SRC = '/videos/types-of-fertilizers.mp4';

/**
 * Optional translated audio tracks (dubbing).
 * The current video has English narration only, so this map is empty and the
 * English audio plays in every language. When a dubbed MP4 is ready, put it in
 * public/videos/ and add it here. The player will then use that audio track
 * with the subtitles for the same language.
 */
export const FERTILIZER_VIDEO_AUDIO_TRACKS: Partial<Record<LanguageCode, string>> = {
  // hi: '/videos/types-of-fertilizers-hi.mp4',
  // mr: '/videos/types-of-fertilizers-mr.mp4',
};

// Timings match the captions in the video, so the selected language subtitle
// appears at the same moment as the narration.
export const FERTILIZER_VIDEO_CONTENT: Record<LanguageCode, FertilizerVideoContent> = {
  en: {
    title: 'Types of Fertilizers in Agriculture',
    description:
      'A short guide to organic, chemical and biofertilizers and how each one feeds your crop.',
    subtitles: [
      { start: 0.55, end: 8.3, text: 'Fertilizers are key to healthy crops and a rich harvest.' },
      { start: 8.55, end: 17.7, text: 'Let us discover the three main types of fertilizers.' },
      { start: 17.85, end: 20.4, text: 'First, organic fertilizers.' },
      { start: 20.55, end: 24.4, text: 'They come from natural plant and animal materials.' },
      { start: 24.5, end: 29.6, text: 'Examples are compost, vermicompost, farmyard manure and bone meal.' },
      { start: 30.2, end: 35.2, text: 'Organic fertilizers release nutrients slowly and improve soil health.' },
      { start: 35.3, end: 40.4, text: 'They add organic matter, keep the soil moist, and support friendly soil life.' },
      { start: 40.7, end: 43.3, text: 'Second, chemical fertilizers.' },
      { start: 43.5, end: 48.1, text: 'Made in factories, they supply essential nutrients to plants quickly.' },
      { start: 48.45, end: 52.2, text: 'Common types are Urea, DAP, MOP and NPK.' },
      { start: 52.7, end: 56.65, text: 'Urea supplies nitrogen, which helps leaves grow green.' },
      { start: 56.75, end: 61.9, text: 'DAP supplies nitrogen and phosphorus for roots and early growth.' },
      { start: 61.95, end: 66.55, text: 'MOP supplies potassium, which helps plants resist disease.' },
      { start: 66.6, end: 70.65, text: 'NPK supplies nitrogen, phosphorus and potassium together.' },
      { start: 70.95, end: 73.45, text: 'Third, biofertilizers.' },
      { start: 73.5, end: 78.9, text: 'They contain beneficial microorganisms that make nutrients available to plants.' },
      { start: 78.95, end: 81.55, text: 'They also improve soil fertility.' },
      { start: 82.0, end: 85.7, text: 'Rhizobium fixes nitrogen in the roots of pulses.' },
      { start: 85.75, end: 89.15, text: 'Azotobacter fixes nitrogen in the soil.' },
      { start: 89.45, end: 92.15, text: 'Azospirillum supports root growth.' },
      { start: 92.45, end: 98.15, text: 'And Mycorrhiza, a friendly fungus, helps roots absorb water and nutrients.' },
      { start: 98.45, end: 102.8, text: 'So, organic fertilizers improve soil health.' },
      { start: 102.85, end: 105.85, text: 'Chemical fertilizers give nutrients fast.' },
      { start: 105.95, end: 109.8, text: 'Biofertilizers make nutrients available naturally.' },
      { start: 109.95, end: 113.15, text: 'Together, they help farmers grow healthy crops.' },
      { start: 113.45, end: 118.15, text: 'Use the right fertilizer, grow healthy crops, build a better future!' },
    ],
  },
  hi: {
    title: 'कृषि में उर्वरकों के प्रकार',
    description:
      'जैविक, रासायनिक और जैव उर्वरकों की छोटी गाइड देखें और जानें कि हर एक आपकी फसल को कैसे पोषण देता है।',
    subtitles: [
      { start: 0.55, end: 8.3, text: 'उर्वरक स्वस्थ फसल और भरपूर पैदावार की कुंजी हैं।' },
      { start: 8.55, end: 17.7, text: 'आइए, उर्वरकों के तीन मुख्य प्रकार जानते हैं।' },
      { start: 17.85, end: 20.4, text: 'पहला, जैविक उर्वरक।' },
      { start: 20.55, end: 24.4, text: 'ये पौधों और जानवरों से मिलने वाली प्राकृतिक चीज़ों से बनते हैं।' },
      { start: 24.5, end: 29.6, text: 'उदाहरण: कंपोस्ट, वर्मी कंपोस्ट, गोबर की खाद और हड्डी की खाद।' },
      { start: 30.2, end: 35.2, text: 'जैविक उर्वरक पोषक तत्व धीरे-धीरे छोड़ते हैं और मिट्टी की सेहत सुधारते हैं।' },
      { start: 35.3, end: 40.4, text: 'ये जैविक पदार्थ बढ़ाते हैं, मिट्टी में नमी बनाए रखते हैं और मित्र सूक्ष्मजीवों को बढ़ावा देते हैं।' },
      { start: 40.7, end: 43.3, text: 'दूसरा, रासायनिक उर्वरक।' },
      { start: 43.5, end: 48.1, text: 'ये कारखानों में बनते हैं और पौधों को ज़रूरी पोषक तत्व जल्दी पहुँचाते हैं।' },
      { start: 48.45, end: 52.2, text: 'आम प्रकार हैं यूरिया, डीएपी, एमओपी और एनपीके।' },
      { start: 52.7, end: 56.65, text: 'यूरिया नाइट्रोजन देता है, जिससे पत्तियाँ हरी-भरी बढ़ती हैं।' },
      { start: 56.75, end: 61.9, text: 'डीएपी नाइट्रोजन और फॉस्फोरस देता है, जिससे जड़ें मज़बूत और शुरुआती बढ़वार अच्छी होती है।' },
      { start: 61.95, end: 66.55, text: 'एमओपी पोटैशियम देता है, जिससे पौधे रोगों से लड़ने में मज़बूत बनते हैं।' },
      { start: 66.6, end: 70.65, text: 'एनपीके नाइट्रोजन, फॉस्फोरस और पोटैशियम — तीनों एक साथ देता है।' },
      { start: 70.95, end: 73.45, text: 'तीसरा, जैव उर्वरक।' },
      { start: 73.5, end: 78.9, text: 'इनमें लाभकारी सूक्ष्मजीव होते हैं, जो पोषक तत्वों को पौधों के लिए आसान बनाते हैं।' },
      { start: 78.95, end: 81.55, text: 'ये मिट्टी की उपजाऊ शक्ति भी बढ़ाते हैं।' },
      { start: 82.0, end: 85.7, text: 'राइजोबियम दालों की जड़ों में हवा से नाइट्रोजन जमा करता है।' },
      { start: 85.75, end: 89.15, text: 'एज़ोटोबैक्टर मिट्टी में नाइट्रोजन जमा करता है।' },
      { start: 89.45, end: 92.15, text: 'एज़ोस्पिरिलम जड़ों की बढ़वार में मदद करता है।' },
      { start: 92.45, end: 98.15, text: 'और माइकोराइज़ा, एक मित्र फंगस, जड़ों को पानी और पोषक तत्व सोखने में मदद करता है।' },
      { start: 98.45, end: 102.8, text: 'इस तरह, जैविक उर्वरक मिट्टी की सेहत सुधारते हैं।' },
      { start: 102.85, end: 105.85, text: 'रासायनिक उर्वरक पोषक तत्व जल्दी देते हैं।' },
      { start: 105.95, end: 109.8, text: 'जैव उर्वरक पोषक तत्व प्राकृतिक तरीके से उपलब्ध कराते हैं।' },
      { start: 109.95, end: 113.15, text: 'मिलकर ये किसानों को स्वस्थ फसल उगाने में मदद करते हैं।' },
      { start: 113.45, end: 118.15, text: 'सही उर्वरक का उपयोग करें, स्वस्थ फसल उगाएँ, बेहतर भविष्य बनाएँ!' },
    ],
  },
  mr: {
    title: 'शेतीमधील खतांचे प्रकार',
    description:
      'सेंद्रिय, रासायनिक आणि जैव खतांचे छोटे मार्गदर्शन पहा आणि प्रत्येक खत पिकाला पोषण कसे देते ते जाणून घ्या.',
    subtitles: [
      { start: 0.55, end: 8.3, text: 'खते ही निरोगी पीक आणि भरपूर उत्पादनाची गुरुकिल्ली आहेत.' },
      { start: 8.55, end: 17.7, text: 'चला, खतांचे तीन मुख्य प्रकार जाणून घेऊया.' },
      { start: 17.85, end: 20.4, text: 'पहिले, सेंद्रिय खते.' },
      { start: 20.55, end: 24.4, text: 'हे वनस्पती आणि प्राण्यांपासून मिळणाऱ्या नैसर्गिक गोष्टींपासून तयार होतात.' },
      { start: 24.5, end: 29.6, text: 'उदाहरणे: कंपोस्ट, गांडूळ खत, गोठ्यातील खत आणि हाडाचे खत.' },
      { start: 30.2, end: 35.2, text: 'सेंद्रिय खते पोषक द्रव्ये हळूहळू सोडतात आणि मातीची तब्येत सुधारतात.' },
      { start: 35.3, end: 40.4, text: 'हे सेंद्रिय पदार्थ वाढवतात, मातीत ओलावा टिकवतात आणि मित्र सूक्ष्मजीवांना मदत करतात.' },
      { start: 40.7, end: 43.3, text: 'दुसरे, रासायनिक खते.' },
      { start: 43.5, end: 48.1, text: 'हे कारखान्यांत तयार होतात आणि पिकांना आवश्यक पोषक द्रव्ये लवकर पोहोचवतात.' },
      { start: 48.45, end: 52.2, text: 'सामान्य प्रकार म्हणजे युरिया, डीएपी, एमओपी आणि एनपीके.' },
      { start: 52.7, end: 56.65, text: 'युरिया नायट्रोजन देतो, त्यामुळे पाने हिरवीगार वाढतात.' },
      { start: 56.75, end: 61.9, text: 'डीएपी नायट्रोजन आणि स्फुरद देतो, त्यामुळे मुळे मजबूत होतात आणि सुरुवातीची वाढ चांगली होते.' },
      { start: 61.95, end: 66.55, text: 'एमओपी पोटॅशियम देतो, त्यामुळे रोगांशी लढण्याची पिकांची ताकद वाढते.' },
      { start: 66.6, end: 70.65, text: 'एनपीके नायट्रोजन, स्फुरद आणि पोटॅशियम — तिन्ही एकत्र देतो.' },
      { start: 70.95, end: 73.45, text: 'तिसरे, जैव खते.' },
      { start: 73.5, end: 78.9, text: 'यात फायद्याचे सूक्ष्मजीव असतात, जे पोषक द्रव्ये पिकांना सहज उपलब्ध करून देतात.' },
      { start: 78.95, end: 81.55, text: 'ही मातीची सुपीकता सुद्धा वाढवतात.' },
      { start: 82.0, end: 85.7, text: 'रायझोबियम कडधान्यांच्या मुळांत हवेतील नायट्रोजन साठवतो.' },
      { start: 85.75, end: 89.15, text: 'ॲझोटोबॅक्टर मातीत नायट्रोजन साठवतो.' },
      { start: 89.45, end: 92.15, text: 'ॲझोस्पिरिलम मुळांच्या वाढीस मदत करतो.' },
      { start: 92.45, end: 98.15, text: 'आणि मायकोरायझा, एक मित्र बुरशी, मुळांना पाणी आणि पोषक द्रव्ये शोषण्यास मदत करते.' },
      { start: 98.45, end: 102.8, text: 'म्हणून, सेंद्रिय खते मातीची तब्येत सुधारतात.' },
      { start: 102.85, end: 105.85, text: 'रासायनिक खते पोषक द्रव्ये लवकर देतात.' },
      { start: 105.95, end: 109.8, text: 'जैव खते पोषक द्रव्ये नैसर्गिकरित्या उपलब्ध करून देतात.' },
      { start: 109.95, end: 113.15, text: 'एकत्रितपणे ही शेतकऱ्यांना निरोगी पीक घेण्यास मदत करतात.' },
      { start: 113.45, end: 118.15, text: 'योग्य खत वापरा, निरोगी पीक घ्या, आणि उत्तम भविष्य घडवा!' },
    ],
  },
};
