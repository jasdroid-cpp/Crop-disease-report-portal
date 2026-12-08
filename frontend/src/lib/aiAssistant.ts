// Local AI fallback engine - answers farming questions from the site's own
// knowledge base. Used when the AI model service is not connected.

import { CROPS, DISEASES, SOILS, MONTHS } from '@/data/knowledge';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

const GREETINGS = ['hello', 'hi ', 'hey', 'namaste', 'good morning', 'good afternoon', 'good evening'];

function findCrops(text: string) {
  return CROPS.filter((c) => {
    const bare = c.name.replace(/ \(.*\)/, '').toLowerCase();
    return text.includes(bare);
  });
}

function findDiseases(text: string) {
  return DISEASES.filter((d) => text.includes(d.name.toLowerCase()) || text.includes(d.name.toLowerCase().split(' ').pop() ?? '###'));
}

function findSoils(text: string) {
  return SOILS.filter((s) => {
    const key = s.name.replace(/ \(.*\)/, '').split(' ')[0].toLowerCase();
    return text.includes(key);
  });
}

export function localAiAnswer(question: string): string {
  const q = ' ' + question.toLowerCase().trim() + ' ';

  if (GREETINGS.some((g) => q.includes(g)) && q.length < 30) {
    return 'Namaste! I am the KrishiMitra AI assistant. Ask me about crops, sowing seasons, soil types, fertilizers, or crop diseases - for example: "When should I sow tomato?" or "What is early blight?"';
  }

  if (q.includes('weather') || q.includes('rain') || q.includes('forecast') || q.includes('temperature')) {
    return 'You can check live weather, a 5-day forecast and rainfall probability on the Weather, Soil & Climate page. Enter your village or district in the search box there. Farming tip: postpone spraying and fertilizer application if heavy rain is forecast.';
  }

  const soils = findSoils(q);
  if (soils.length > 0) {
    const s = soils[0];
    return `${s.name}: ${s.characteristics}\n\nWater retention: ${s.waterRetention}\n\nSuitable crops: ${s.suitableCrops.join(', ')}\n\nImprovement: ${s.improvement}\n\nMore details are on the Weather, Soil & Climate page.`;
  }

  const diseases = findDiseases(q);
  if (diseases.length > 0 || q.includes('blight') || q.includes('rust') || q.includes('wilt') || q.includes('mosaic') || q.includes('mildew') || q.includes('spot')) {
    const d = diseases[0];
    if (d) {
      return `${d.name} (affects ${d.crop}, ${d.type}):\n\nSymptoms: ${d.symptoms}\n\nCauses: ${d.causes}\n\nPrevention: ${d.prevention}\n\nWater management: ${d.waterManagement}\n\nRemember - this is a preliminary suggestion, not a guaranteed diagnosis. Upload a photo or video in Report a Problem and you get the full scan report instantly.`;
    }
    return 'I can help with disease information. The Crop Disease Library has detailed guides on diseases like Tomato Early Blight, Rice Blast, Wheat Rust and more. Search by name, crop or symptom there - and for a specific problem, upload a photo or video in Report a Problem to get an instant diagnosis with treatment steps.';
  }

  const crops = findCrops(q);
  if (crops.length > 0) {
    const c = crops[0];
    return `${c.name} (${c.category}):\n\n${c.description}\n\nSowing: ${c.sowingPeriod} | Harvest: ${c.harvestPeriod}\nSeason: ${c.seasons.join(', ')}\nClimate: ${c.climate}\nSoil: ${c.soil}\nWater: ${c.water}\n\nCommon diseases: ${c.diseases.join(', ')}\nFertilizer guidance: ${c.fertilizer}`;
  }

  if (q.includes('sow') || q.includes('plant') || q.includes('season') || MONTHS.some((m) => q.includes(m.toLowerCase()))) {
    return 'Open the Seasonal Crop Calendar to see crops matched to your month, state and season (Kharif, Rabi or Summer/Zaid). Pick a month and region, then tap any crop card for full growing details.';
  }

  if (q.includes('fertilizer') || q.includes('urea') || q.includes('npk') || q.includes('nutrient') || q.includes('compost') || q.includes('manure')) {
    return 'The Fertilizer Guide explains chemical, organic, bio and micronutrient fertilizers, the role of N-P-K, and a 4-step application process. Remember: the right dose depends on your soil test, crop and growth stage - there is no single fixed dose for all farms.';
  }

  if (q.includes('report') || q.includes('expert') || q.includes('help') || q.includes('problem')) {
          return 'To diagnose a problem: go to Report a Problem, pick your crop, and upload a clear photo or a short video of the affected leaf, fruit or field. The scan runs on your device and the full report - likely disease, severity, treatment and prevention - appears within a second. Your report ID like KM-2026-001 keeps it in your Dashboard.';
  }

  return 'I can help with: seasonal crops and sowing times, soil types, fertilizers and nutrients, crop diseases and their prevention, weather guidance, and how to report a problem to an expert. What would you like to know?';
}

export const AI_SUGGESTIONS = [
  'When should I sow tomato?',
  'What is Tomato Early Blight?',
  'Which soil suits cotton?',
  'How do I report a crop problem?',
];
