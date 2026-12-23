import type { LanguageCode } from '@/lib/i18n';

// The stage value saved in a report stays English ("Seedling"), so the data
// never changes language. Only the text a visitor reads is translated.

export interface GrowthStageText {
  label: string;
  tip: string;
}

const EN: Record<string, GrowthStageText> = {
  Seedling: {
    label: 'Seedling',
    tip: 'Keep doses light - young roots are sensitive. A starter dose of phosphorus helps root establishment.',
  },
  Vegetative: {
    label: 'Vegetative growth',
    tip: 'This is the peak nitrogen demand stage. Apply the main nitrogen top-dress now, with irrigation.',
  },
  Flowering: {
    label: 'Flowering',
    tip: 'Avoid heavy nitrogen which delays flowering. Ensure boron and zinc are adequate for good flower set.',
  },
  Fruiting: {
    label: 'Fruiting',
    tip: 'Shift to potassium-rich feeding - it improves fruit size, sweetness and shelf life.',
  },
};

const HI: Record<string, GrowthStageText> = {
  Seedling: {
    label: 'अंकुर',
    tip: 'मात्रा कम रखें - छोटी जड़ें संवेदनशील होती हैं। जड़ बनने के लिए शुरुआत में फॉस्फोरस दें।',
  },
  Vegetative: {
    label: 'वानस्पतिक वृद्धि',
    tip: 'इस समय नाइट्रोजन की सबसे ज्यादा जरूरत होती है। मुख्य नाइट्रोजन ऊपर से दें और सिंचाई करें।',
  },
  Flowering: {
    label: 'फूल आना',
    tip: 'ज्यादा नाइट्रोजन न दें, इससे फूल देर से आते हैं। अच्छे फूल के लिए बोरॉन और जिंक पूरा रखें।',
  },
  Fruiting: {
    label: 'फल बनना',
    tip: 'पोटैशियम वाला उर्वरक दें - इससे फल का आकार, मिठास और भंडारण अच्छा होता है।',
  },
};

const MR: Record<string, GrowthStageText> = {
  Seedling: {
    label: 'रोप',
    tip: 'मात्रा कम ठेवा - लहान मुळे नाजूक असतात. मुळे बांधण्यासाठी सुरुवातीला स्फुरद द्या.',
  },
  Vegetative: {
    label: 'वाढीची अवस्था',
    tip: 'या टप्प्यात नायट्रोजनची सर्वात जास्त गरज असते. मुख्य नायट्रोजन वरून द्या आणि पाणी द्या.',
  },
  Flowering: {
    label: 'फुलोरा',
    tip: 'जास्त नायट्रोजन देऊ नका, त्यामुळे फुले उशिरा येतात. चांगल्या फुलोरासाठी बोरॉन आणि जस्त पुरेसे ठेवा.',
  },
  Fruiting: {
    label: 'फळधारणा',
    tip: 'पोटॅशियमयुक्त खेत द्या - यामुळे फळाचा आकार, गोडी आणि साठवण क्षमता सुधारते.',
  },
};

const TEXT: Record<LanguageCode, Record<string, GrowthStageText>> = {
  en: EN,
  hi: HI,
  mr: MR,
};

export function growthStageText(
  stage: string,
  lang: LanguageCode
): GrowthStageText {
  return TEXT[lang]?.[stage] ?? EN[stage] ?? { label: stage, tip: '' };
}

export function growthStageLabel(stage: string, lang: LanguageCode): string {
  return growthStageText(stage, lang).label;
}
