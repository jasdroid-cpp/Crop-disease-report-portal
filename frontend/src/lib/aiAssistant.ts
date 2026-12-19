// KrishiMitra AI assistant knowledge engine.
//
// Two layers answer a question:
//  1. The server-side assistant (/api/ai-assistant) forwards to a real LLM when
//     the deployment has an AI key configured.
//  2. This file is the complete offline fallback. It searches the whole crop,
//     disease and soil library, understands month/state/season/intent
//     questions and answers common farming topics, so the chat works without
//     any API key.

import {
  CROPS,
  DISEASES,
  SOILS,
  MONTHS,
  STATES,
  type Crop,
  type Disease,
  type SoilInfo,
} from '@/data/knowledge';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ============================================================
// TEXT NORMALISATION
// ============================================================

const STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'am', 'do', 'does',
  'did', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it',
  'its', 'they', 'them', 'their', 'this', 'that', 'these', 'those', 'to',
  'of', 'in', 'on', 'at', 'for', 'with', 'about', 'from', 'by', 'and', 'or',
  'but', 'not', 'no', 'can', 'could', 'should', 'would', 'will', 'shall',
  'have', 'has', 'had', 'please', 'tell', 'give', 'want', 'need', 'know',
  'how', 'what', 'when', 'where', 'which', 'who', 'why', 'best', 'good',
  'more', 'much', 'many', 'some', 'any', 'there', 'here', 'then', 'than',
]);

// Common local and alternate names mapped to library names.
const SYNONYMS: Record<string, string> = {
  paddy: 'rice', dhan: 'rice', chawal: 'rice',
  gehun: 'wheat', gehu: 'wheat', makka: 'maize', makai: 'maize', makki: 'maize',
  kapas: 'cotton', narma: 'cotton',
  tamatar: 'tomato', aloo: 'potato', aalu: 'potato', pyaz: 'onion',
  kanda: 'onion', mirchi: 'chilli', mirch: 'chilli', baingan: 'brinjal',
  bhindi: 'okra', kheera: 'cucumber', kaddu: 'pumpkin', matar: 'pea',
  palak: 'spinach', gobhi: 'cauliflower', gajar: 'carrot', mooli: 'radish',
  aam: 'mango', kela: 'banana', angoor: 'grape', angur: 'grape',
  tarbooz: 'watermelon', papita: 'papaya', amrud: 'guava', seb: 'apple',
  santra: 'orange', anaar: 'pomegranate', anar: 'pomegranate',
  nariyal: 'coconut', ananas: 'pineapple', annanas: 'pineapple',
  lichi: 'litchi', jowar: 'sorghum', bajri: 'bajra', bajara: 'bajra',
  masoor: 'lentil', chana: 'chickpea', soya: 'soybean', arhar: 'pigeonpea',
  tur: 'pigeonpea', mungfali: 'groundnut', makhan: 'groundnut',
  sarson: 'mustard', ganna: 'sugarcane', lehsun: 'garlic', adrak: 'ginger',
  shimla: 'capsicum', nimbu: 'lemon', chikoo: 'sapota', kathal: 'jackfruit',
  genda: 'marigold', gulab: 'rose', chameli: 'jasmine', mogra: 'jasmine',
  gudhal: 'hibiscus', pudina: 'mint', patta: 'mint', sajna: 'moringa',
  drumstick: 'moringa', gwarpatha: 'aloe', ghritkumari: 'aloe',
  // symptom and pest wording
  spots: 'spot', spotted: 'spot', yellowing: 'yellow', yellowed: 'yellow',
  curling: 'curl', curled: 'curl', wilting: 'wilt', wilts: 'wilt',
  rotting: 'rot', rotted: 'rot', insects: 'pest', insect: 'pest',
  worms: 'pest', worm: 'pest', bugs: 'pest', bug: 'pest',
  caterpillars: 'pest', caterpillar: 'pest', keeda: 'pest', kide: 'pest',
  powdery: 'powder', mildew: 'powder', fungi: 'fungal', funguses: 'fungal',
  kwashi: 'wilt', mar: 'wilt', bimari: 'disease', bimaree: 'disease',
};

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
}

/** Lowercase words with light stemming, keeping Hindi/other scripts intact. */
function tokens(text: string): string[] {
  const result: string[] = [];

  // Devanagari range includes combining marks by design.
  // eslint-disable-next-line no-misleading-character-class
  for (const raw of text.toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, ' ').split(' ')) {
    if (!raw) continue;

    let token = SYNONYMS[raw] ?? raw;

    if (STOPWORDS.has(token)) continue;

    if (token.length > 4 && token.endsWith('ies')) token = `${token.slice(0, -3)}y`;
    else if (token.length > 4 && token.endsWith('es')) token = token.slice(0, -2);
    else if (token.length > 3 && token.endsWith('s')) token = token.slice(0, -1);

    if (!STOPWORDS.has(token) && token.length > 1) result.push(token);
  }

  return result;
}

/** Token counts let us match whole words only ("rot" must not match "protect"). */
function tokenCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();

  for (const token of tokens(text)) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return counts;
}

/** Whole-word keyword match, so "rain" does not match "grain". */
function hasKeyword(q: string, qTokens: Set<string>, keyword: string): boolean {
  const parts = tokens(keyword);

  if (parts.length === 0) return false;

  if (parts.length === 1) return qTokens.has(parts[0]);

  return q.includes(` ${normalize(keyword).trim()} `);
}

function score(queryTokens: string[], weights: Array<[string, number]>): number {
  let total = 0;

  for (const [text, weight] of weights) {
    if (!text) continue;

    const counts = tokenCounts(text);

    for (const token of queryTokens) {
      const hits = counts.get(token);
      if (hits) total += Math.min(hits, 3) * weight;
    }
  }

  return total;
}

// ============================================================
// NAME LOOKUPS
// ============================================================

function findCropByName(text: string): Crop | null {
  const queryTokens = tokens(text);

  if (queryTokens.length === 0) return null;

  let best: Crop | null = null;
  let bestOverlap = 0;

  for (const crop of CROPS) {
    const nameTokens = tokens(crop.name);
    const overlap = nameTokens.filter((token) => queryTokens.includes(token)).length;

    if (overlap > bestOverlap) {
      best = crop;
      bestOverlap = overlap;
    }
  }

  // Ignore weak single-token hits on generic names.
  return bestOverlap >= 1 ? best : null;
}

function findDiseaseByName(text: string): Disease | null {
  const queryTokens = tokens(text);
  const normalizedQuery = normalize(text);

  if (queryTokens.length === 0) return null;

  let best: Disease | null = null;
  let bestScore = 0;

  for (const disease of DISEASES) {
    const nameTokens = tokens(disease.name);
    const fullName = normalize(disease.name).trim();

    let value = 0;

    if (normalizedQuery.includes(` ${fullName} `)) {
      value = 100;
    } else if (
      queryTokens.length <= 2 &&
      queryTokens.every((token) => nameTokens.includes(token))
    ) {
      // "blast" or "black spot" - prefer the shortest matching disease name.
      value = 50 - nameTokens.length;
    }

    if (value > bestScore) {
      best = disease;
      bestScore = value;
    }
  }

  return best;
}

// ============================================================
// LIBRARY SEARCH
// ============================================================

interface Scored<T> {
  item: T;
  score: number;
}

function searchCrops(queryTokens: string[]): Scored<Crop>[] {
  return CROPS.map((crop) => ({
    item: crop,
    score: score(queryTokens, [
      [crop.name, 24],
      [crop.category, 4],
      [crop.description, 2],
      [crop.sowingPeriod, 4],
      [crop.harvestPeriod, 3],
      [crop.seasons.join(' '), 4],
      [crop.states.join(' '), 3],
      [crop.diseases.join(' '), 5],
      [crop.fertilizer, 2],
      [crop.soil, 2],
      [crop.water, 2],
    ]),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

function searchDiseases(queryTokens: string[]): Scored<Disease>[] {
  return DISEASES.map((disease) => ({
    item: disease,
    score: score(queryTokens, [
      [disease.name, 22],
      [disease.crop, 8],
      [disease.type, 3],
      [disease.symptoms, 7],
      [disease.causes, 4],
      [disease.prevention, 3],
      [disease.waterManagement, 2],
      [disease.organicControl ?? '', 3],
    ]),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

function searchSoils(queryTokens: string[]): Scored<SoilInfo>[] {
  return SOILS.map((soil) => ({
    item: soil,
    score: score(queryTokens, [
      [soil.name, 20],
      [soil.characteristics, 3],
      [soil.suitableCrops.join(' '), 4],
      [soil.improvement, 2],
    ]),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

// ============================================================
// ANSWER BUILDERS
// ============================================================

const DISCLAIMER =
  'This is general guidance - always follow the product label and your local agriculture office before spraying. For an exact diagnosis of your own field, upload a photo in Report a Problem and the scan runs instantly.';

function monthList(crop: Crop): string {
  return crop.months
    .map((month) => MONTHS[month - 1]?.slice(0, 3))
    .filter(Boolean)
    .join(', ');
}

function cropAnswer(crop: Crop): string {
  return [
    `${crop.name} (${crop.category})`,
    crop.description,
    `Sowing: ${crop.sowingPeriod} | Harvest: ${crop.harvestPeriod}`,
    `Season: ${crop.seasons.join(', ')} | Sowing months: ${monthList(crop)}`,
    `Climate: ${crop.climate}`,
    `Soil: ${crop.soil}`,
    `Water: ${crop.water}`,
    `Fertilizer: ${crop.fertilizer}`,
    `Common problems: ${crop.diseases.join(', ')}`,
    'Ask me about any of those problems by name, or open the Crop Disease Library for full guides.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function diseaseAnswer(disease: Disease): string {
  const lines = [
    `${disease.name} - affects ${disease.crop} (${disease.type})`,
    `Symptoms: ${disease.symptoms}`,
    `Causes: ${disease.causes}`,
    `Prevention: ${disease.prevention}`,
    `Water management: ${disease.waterManagement}`,
  ];

  if (disease.organicControl) lines.push(`Organic control: ${disease.organicControl}`);
  if (disease.chemicalControl) lines.push(`Chemical control: ${disease.chemicalControl}`);
  if (disease.favorableConditions) lines.push(`Favoured by: ${disease.favorableConditions}`);
  if (disease.spread) lines.push(`How it spreads: ${disease.spread}`);
  if (disease.yieldImpact) lines.push(`Yield impact: ${disease.yieldImpact}`);

  lines.push(DISCLAIMER);

  return lines.join('\n\n');
}

function soilAnswer(soil: SoilInfo): string {
  return [
    soil.name,
    soil.characteristics,
    `Water retention: ${soil.waterRetention}`,
    `Suitable crops: ${soil.suitableCrops.join(', ')}`,
    `How to improve it: ${soil.improvement}`,
    'Open the Weather, Soil & Climate page for more soil details.',
  ].join('\n\n');
}

function monthAnswer(monthIndex: number): string {
  const monthName = MONTHS[monthIndex];
  const crops = CROPS.filter((crop) => crop.months.includes(monthIndex + 1));

  if (crops.length === 0) {
    return `I do not have a crop listed for ${monthName}. Open the Seasonal Crop Calendar and pick another month - it shows every crop with its season, soil and water needs.`;
  }

  const byCategory = new Map<string, string[]>();

  for (const crop of crops) {
    const list = byCategory.get(crop.category) ?? [];
    list.push(crop.name);
    byCategory.set(crop.category, list);
  }

  const body = [...byCategory.entries()]
    .map(([category, names]) => `${category}: ${names.join(', ')}`)
    .join('\n');

  return [
    `Crops you can sow in ${monthName} (${crops.length} in the library):`,
    body,
    'Ask me about any crop above for its sowing window, water needs and common diseases, or open the Seasonal Crop Calendar to filter by your state.',
  ].join('\n\n');
}

function stateAnswer(stateName: string): string {
  const crops = CROPS.filter((crop) =>
    crop.states.some((state) => state.toLowerCase() === stateName.toLowerCase())
  );

  if (crops.length === 0) {
    return `I do not have a crop mapped to ${stateName} yet. Open the Seasonal Crop Calendar and choose your state and month - it filters the whole crop library for you.`;
  }

  return [
    `Crops grown in ${stateName} from the KrishiMitra library:`,
    crops.map((crop) => `- ${crop.name} (${crop.seasons.join('/')})`).join('\n'),
    'Tell me a month and I can list which of these you can sow then, or ask about any crop for full growing details.',
  ].join('\n\n');
}

// ============================================================
// INTENTS
// ============================================================

type Intent =
  | 'fertilizer'
  | 'water'
  | 'soil'
  | 'sowing'
  | 'disease'
  | 'pest'
  | 'harvest'
  | 'seed'
  | 'general';

const INTENT_KEYWORDS: Array<[Intent, string[]]> = [
  ['fertilizer', ['fertilizer', 'fertiliser', 'urea', 'dap', 'npk', 'khad', 'manure', 'compost', 'potash', 'nitrogen', 'phosphorus', 'nutrient', 'dose', 'micronutrient', 'zinc', 'boron']],
  ['water', ['water', 'watering', 'irrigate', 'irrigation', 'irrigating', 'pani', 'drip', 'sprinkler', 'moisture', 'sinchai']],
  ['soil', ['soil', 'matti', 'land', 'ph', 'loam', 'clay', 'sandy']],
  ['disease', ['disease', 'blight', 'rust', 'wilt', 'rot', 'spot', 'mildew', 'mosaic', 'curl', 'fungus', 'fungal', 'yellow', 'bimari', 'damage', 'problem', 'dying', 'drying', 'pale']],
  ['pest', ['pest', 'insect', 'borer', 'aphid', 'whitefly', 'thrips', 'mite', 'termite', 'mealybug', 'keeda', 'caterpillar', 'worm', 'snail', 'rat', 'bird']],
  ['harvest', ['harvest', 'harvesting', 'storage', 'store', 'storing', 'drying', 'katai', 'mandi', 'post']],
  ['seed', ['seed', 'seedling', 'variety', 'hybrid', 'nursery', 'transplant', 'spacing', 'germination', 'beej']],
  ['sowing', ['sow', 'sowing', 'sowed', 'plant', 'planting', 'season', 'kab', 'boye', 'lagaye', 'time', 'month', 'when']],
];

function detectIntent(text: string): Intent {
  const q = normalize(text);
  const qTokens = new Set(tokens(text));

  for (const [intent, keywords] of INTENT_KEYWORDS) {
    if (keywords.some((keyword) => hasKeyword(q, qTokens, keyword))) {
      return intent;
    }
  }

  return 'general';
}

const PEST_TOKENS = [
  'pest', 'insect', 'borer', 'caterpillar', 'worm', 'aphid', 'whitefly',
  'thrips', 'mite', 'mealybug', 'damage', 'larva', 'sucking', 'chewing',
];

function pickCropDisease(
  crop: Crop,
  queryTokens: string[],
  extraTokens: string[] = []
): Disease | undefined {
  const candidates = DISEASES.filter(
    (item) => item.crop.toLowerCase() === crop.name.toLowerCase()
  );

  if (candidates.length === 0) return undefined;

  return candidates
    .map((disease) => ({
      disease,
      value: score([...queryTokens, ...extraTokens], [
        [disease.symptoms, 6],
        [disease.name, 4],
        [disease.causes, 2],
        [disease.organicControl ?? '', 2],
      ]),
    }))
    .sort((a, b) => b.value - a.value)[0].disease;
}

function cropIntentAnswer(
  crop: Crop,
  intent: Intent,
  queryTokens: string[] = []
): string {
  switch (intent) {
    case 'fertilizer':
      return [
        `Fertilizer for ${crop.name}:`,
        crop.fertilizer,
        'General rules: test the soil first, apply FYM or compost 2-3 weeks before sowing, give phosphorus and potash as a basal dose and split nitrogen with irrigation. Never apply urea on wet leaves or before heavy rain.',
        `Open the Fertilizer Guide page for N-P-K basics and application steps, and the Seasonal Crop Calendar for the full growing schedule of ${crop.name}.`,
      ].join('\n\n');

    case 'water':
      return [
        `Water needs of ${crop.name}:`,
        crop.water,
        `Season: ${crop.seasons.join(', ')} | Sowing: ${crop.sowingPeriod}`,
        'Irrigate early morning or evening, water at the base rather than over the leaves, check moisture 5 cm deep before watering, and never let the field stay waterlogged for more than a day. Drip with mulch saves 30-50% water.',
      ].join('\n\n');

    case 'soil':
      return [
        `Best soil for ${crop.name}:`,
        crop.soil,
        `Climate: ${crop.climate}`,
        'If you are unsure about your soil, collect a sample and get a Soil Health Card test done - it tells you the exact fertilizer dose and pH correction you need.',
      ].join('\n\n');

    case 'sowing':
      return [
        `Sowing ${crop.name}:`,
        `Sowing window: ${crop.sowingPeriod}`,
        `Harvest: ${crop.harvestPeriod}`,
        `Season: ${crop.seasons.join(', ')} | Sowing months: ${monthList(crop)}`,
        `Climate: ${crop.climate}`,
        `Soil: ${crop.soil}`,
        `Water: ${crop.water}`,
      ].join('\n\n');

    case 'harvest':
      return [
        `Harvesting ${crop.name}:`,
        `Harvest window: ${crop.harvestPeriod}`,
        `Sowing: ${crop.sowingPeriod}`,
        'Harvest at the right maturity, dry grain to 12-14% moisture before storage, clean out dust and broken grain, store on wooden pallets in a dry ventilated room, and check the stock every 2-3 weeks.',
      ].join('\n\n');

    case 'seed':
      return [
        `Seed and planting for ${crop.name}:`,
        `Sowing window: ${crop.sowingPeriod}`,
        `Harvest: ${crop.harvestPeriod}`,
        'Use certified seed, treat it before sowing (Trichoderma 5-10 g/kg for cereals, Rhizobium + PSB for legumes), and keep the recommended spacing so air and light reach every plant.',
        `Common problems to watch in the nursery and field: ${crop.diseases.join(', ')}.`,
      ].join('\n\n');

    case 'pest':
    case 'disease': {
      let disease = pickCropDisease(
        crop,
        queryTokens,
        intent === 'pest' ? PEST_TOKENS : []
      );

      // "pest in cotton" should lead with the bollworm entry, not a virus.
      if (intent === 'pest') {
        const pestEntry = DISEASES.filter(
          (item) => item.crop.toLowerCase() === crop.name.toLowerCase()
        ).find((item) =>
          tokens(item.name).some((token) => PEST_TOKENS.includes(token))
        );

        if (pestEntry) disease = pestEntry;
      }

      const header = [
        `Problem guidance for ${crop.name}`,
        `Common problems in the library: ${crop.diseases.join(', ')}`,
        'First steps for any problem: scout early morning, check the underside of leaves, remove and destroy badly affected plants, avoid excess nitrogen, and keep the field drained.',
        DISCLAIMER,
      ].join('\n\n');

      return disease ? `${header}\n\n----------\n\n${diseaseAnswer(disease)}` : header;
    }

    default:
      return cropAnswer(crop);
  }
}

// ============================================================
// CURATED TOPIC ANSWERS
// ============================================================

const TOPICS: Array<{ keywords: string[]; answer: string }> = [
  {
    keywords: ['who are you', 'what can you do', 'yourself', 'capabilities', 'krishimitra ai'],
    answer:
      'I am KrishiMitra AI. I can answer questions about:\n\n' +
      '- Crops: sowing time, water, fertilizer, soil and harvest for 48+ crops including flowers, herbs and organic plants\n' +
      '- Diseases: symptoms, causes, prevention, organic and chemical control\n' +
      '- Soil: types, pH, testing, improvement and which crop suits your soil\n' +
      '- Seasons: what to sow in any month or state (Kharif, Rabi, Summer/Zaid)\n' +
      '- Pests, weeds, irrigation, compost and organic farming\n' +
      '- Harvesting, storage and market guidance\n\n' +
      'Ask in English, Hindi or Marathi - for example "yellow leaves in tomato", "kharif me kya boye" or "which fertilizer for banana".',
  },
  {
    keywords: ['weather', 'rain', 'forecast', 'monsoon', 'temperature', 'humidity', 'barish'],
    answer:
      'Check live weather, a 5-day forecast, rainfall probability and soil moisture on the Weather, Soil & Climate page - enter your village or district there.\n\nFarm rules of thumb:\n- Do not spray pesticides or apply urea when rain is expected within 6 hours.\n- Spray in the calm early morning or evening to avoid drift and evaporation.\n- After heavy rain, check for waterlogging within 24 hours and drain it - roots suffocate in 2-3 days of standing water.\n- Warm humid nights are when blight, blast and downy mildew spread fastest, so scout leaves daily.',
  },
  {
    keywords: ['fertilizer', 'fertiliser', 'urea', 'dap', 'npk', 'nutrient', 'khad', 'potash', 'phosphorus', 'nitrogen'],
    answer:
      'Fertilizer basics that work for almost every crop:\n\n' +
      '1. Test the soil first (Soil Health Card) - without it a dose is only a guess.\n' +
      '2. Apply well-rotted FYM or compost (about 4-8 tonnes/acre) 2-3 weeks before sowing.\n' +
      '3. Give phosphorus and potash as a basal dose at sowing; split nitrogen into 2-3 doses with irrigation.\n' +
      '4. Never apply urea on wet leaves or before heavy rain - it burns leaves and washes away.\n' +
      '5. For legumes (gram, pea, lentil, groundnut) use Rhizobium culture instead of extra nitrogen; add sulphur for oilseeds and onion.\n' +
      '6. Micronutrients matter: zinc for rice and maize, boron for cauliflower and mustard, magnesium for banana.\n\n' +
      'The Fertilizer Guide page explains chemical, organic, bio and micronutrient fertilizers in detail.',
  },
  {
    keywords: ['soil test', 'soil testing', 'ph', 'soil health', 'soil card', 'acidic', 'alkaline', 'saline', 'soil', 'matti'],
    answer:
      'How to test soil properly:\n\n' +
      '1. Collect samples from 8-10 spots in a zig-zag pattern, 15 cm deep, before sowing.\n' +
      '2. Mix them in a clean bucket, spread it out and quarter it down to about 500 g.\n' +
      '3. Label the sample with your name, village, crop and date, then submit it at a KVK, agriculture office or Soil Health Card centre.\n\n' +
      'Interpreting pH: below 6 is acidic (add lime), 6.5-7.5 is ideal for most crops, above 8.5 is alkaline (add gypsum and organic matter).\n\n' +
      'Soil test results tell you exactly how much N-P-K and micronutrients to apply, which usually saves money and prevents over-fertilizing.',
  },
  {
    keywords: ['pest', 'insect', 'borer', 'aphid', 'whitefly', 'thrips', 'mite', 'termite', 'mealybug', 'keeda', 'caterpillar', 'larvae'],
    answer:
      'For any pest problem, first identify the pest - sucking pests (aphids, whitefly, thrips) and chewing pests (borers, caterpillars) need different control.\n\n' +
      'Safe first steps:\n' +
      '1. Scout early morning; check the underside of leaves and growing tips.\n' +
      '2. Install yellow sticky traps for whitefly/aphids and pheromone traps for borers.\n' +
      '3. Spray neem oil 3-5 ml/litre with a little soap in the evening; repeat after 7 days.\n' +
      '4. Hand-pick and destroy egg clusters, caterpillars and infested shoots.\n' +
      '5. Use Trichoderma and vermicompost to keep soil pests down, and avoid excess nitrogen which invites sucking pests.\n\n' +
      'For a chemical, rotate between two different groups and always follow the label dose and pre-harvest interval. ' +
      DISCLAIMER,
  },
  {
    keywords: ['organic', 'natural farming', 'jaivik', 'jeevamrut', 'vermicompost', 'compost', 'manure', 'neem cake', 'mulch'],
    answer:
      'Organic farming that actually yields:\n\n' +
      '1. Build soil first: 5-10 tonnes/acre well-rotted FYM or compost, or 1-2 tonnes of vermicompost.\n' +
      '2. Grow a legume in rotation (gram, pea, groundnut, dhaincha or sunhemp as green manure) to add free nitrogen.\n' +
      '3. Use neem cake 150-200 kg/acre to suppress nematodes and soil pests.\n' +
      '4. Jeevamrut or panchagavya every 15-20 days keeps soil microbes active.\n' +
      '5. Mulch with straw or crop residue to save water and control weeds.\n' +
      '6. Biopesticides: Trichoderma for root rot, Bacillus thuringiensis for caterpillars, neem oil for sucking pests, sulphur for powdery mildew.\n\n' +
      'Organic produce usually earns a premium if you keep records and sell through a certified group or FPO.',
  },
  {
    keywords: ['water', 'watering', 'irrigate', 'irrigation', 'irrigating', 'drip', 'sprinkler', 'pani', 'moisture', 'sinchai'],
    answer:
      'Irrigation rules that suit almost every crop:\n\n' +
      '1. Irrigate early morning or evening; midday watering loses a lot to evaporation.\n' +
      '2. Water at the base, not over the leaves, to reduce leaf diseases.\n' +
      '3. Check moisture 5 cm below the surface before watering - if soil sticks together in a ball, it is wet enough.\n' +
      '4. Never let the field stay waterlogged for more than a day; drain it first, then check the roots.\n' +
      '5. Critical stages need water most: flowering, tasselling, pod or fruit filling and tuber bulking.\n' +
      '6. Drip with mulch saves 30-50% water and reduces foliar disease.\n\n' +
      'Ask me about a specific crop if you want its exact watering schedule.',
  },
  {
    keywords: ['seed', 'seed rate', 'spacing', 'nursery', 'transplant', 'germination', 'beej', 'variety', 'hybrid'],
    answer:
      'Seed and planting basics:\n\n' +
      '1. Always buy certified or truthfully-labelled seed; keep the bill for claims.\n' +
      '2. Treat seed before sowing: Trichoderma 5-10 g/kg for cereals, Rhizobium + PSB for legumes.\n' +
      '3. For vegetables, raise a nursery under 40-50 mesh insect-proof net and transplant 20-30 day old healthy seedlings.\n' +
      '4. Maintain recommended spacing so air and light reach every plant - crowding invites disease.\n' +
      '5. Sow at 2-3 times the seed diameter in depth, a little deeper in light sandy soil.\n\n' +
      'Tell me the crop and I will give its sowing window and common disease problems.',
  },
  {
    keywords: ['harvest', 'harvesting', 'storage', 'store', 'storing', 'post harvest', 'drying', 'grain', 'mandi', 'katai'],
    answer:
      'Harvest and storage checklist:\n\n' +
      '1. Harvest at the right maturity - delayed harvesting in wheat and paddy causes shattering and breakage.\n' +
      '2. Dry grain to 12-14% moisture for safe storage; grain should crack, not smash, when bitten.\n' +
      '3. Clean out dust and broken grain, which attract insects and mould.\n' +
      '4. Store in a dry, ventilated room on wooden pallets, never directly on the floor or against a wall.\n' +
      '5. Use clean dry bags, hermetic or metal bins; add neem leaves or a recommended grain protectant.\n' +
      '6. Check the stock every 2-3 weeks for heating, moisture or insects.\n\n' +
      'For fruits and vegetables, grade and pack in ventilated crates and keep them in shade - never in direct sun.',
  },
  {
    keywords: ['weed', 'grass', 'mulch', 'kharpara', 'herbicide'],
    answer:
      'Weed control that saves yield:\n\n' +
      '1. Remove weeds before they flower and set seed - one weed can produce thousands of seeds.\n' +
      '2. Do two hand weedings at 20-25 and 40-45 days after sowing for most field crops.\n' +
      '3. Mulch with straw, crop residue or plastic to smother weeds and save water.\n' +
      '4. Rotate crops and keep bunds clean; many weeds survive on field edges.\n' +
      '5. If using herbicide, choose one for the crop and weed type, spray on moist soil with a flat fan nozzle, and follow the label dose.',
  },
  {
    keywords: ['rotation', 'intercrop', 'mixed crop', 'green manure', 'companion'],
    answer:
      'Crop rotation and intercropping rules:\n\n' +
      '1. Never grow the same crop family in the same plot twice in a row - that is how soil-borne diseases and nematodes build up.\n' +
      '2. Follow a cereal with a legume: rice/paddy after gram or groundnut restores nitrogen and breaks disease cycles.\n' +
      '3. Add a green manure crop (dhaincha, sunhemp, cluster bean) and plough it in at 40-45 days.\n' +
      '4. Good intercrops: maize + cowpea, cotton + black gram, sugarcane + coriander.\n' +
      '5. Marigold planted around vegetable beds reduces nematodes.\n\n' +
      'Rotation plus compost is the cheapest long-term protection against most root diseases.',
  },
  {
    keywords: ['market', 'price', 'msp', 'profit', 'selling', 'mandi bhav', 'enam', 'income'],
    answer:
      'Getting a better price:\n\n' +
      '1. Check daily mandi rates on the eNAM portal or your state agriculture market app before harvesting.\n' +
      '2. Grade and clean your produce - uniform, clean lots sell higher.\n' +
      '3. Compare at least 2-3 mandis and their transport cost before deciding.\n' +
      '4. Sell through an FPO or farmer group for better bargaining power.\n' +
      '5. For storable crops like grain, store when prices are low and sell after 2-3 months if you have safe storage.\n' +
      '6. Keep a simple cost record (seed, fertilizer, labour, water, transport) - farmers who know their cost per quintal negotiate better.',
  },
  {
    keywords: ['scheme', 'subsidy', 'subsidies', 'loan', 'insurance', 'kisan', 'pmfby', 'kcc', 'government'],
    answer:
      'Farming schemes worth knowing:\n\n' +
      '1. PM-KISAN - direct income support in three instalments per year for eligible landholding farmers.\n' +
      '2. PMFBY - crop insurance for notified crops against drought, flood, pest and disease losses; enrol before the sowing cut-off date.\n' +
      '3. Kisan Credit Card - low-interest short-term credit for inputs and cultivation.\n' +
      '4. Soil Health Card - free soil testing with crop-wise nutrient recommendations.\n' +
      '5. State schemes for drip irrigation, farm machinery, seeds and organic certification.\n\n' +
      'Apply at your nearest CSC, block agriculture office or bank; keep Aadhaar, land records (7/12 or khatauni) and a bank account ready.',
  },
  {
    keywords: ['report a problem', 'upload photo', 'dashboard', 'my report', 'scan', 'expert', 'report'],
    answer:
      'To get help with a problem in your own field:\n\n' +
      '1. Go to Report a Problem and pick your crop.\n' +
      '2. Upload a clear photo (or a short video panning the affected plants) and describe what you see.\n' +
      '3. The scan runs on your device and the full report - likely disease, severity, treatment and prevention - appears instantly.\n' +
      '4. Your report and the uploaded photo are saved in My Reports with a report ID like KM-2026-001.\n\n' +
      'Tip: fill the frame with one affected leaf in good light; avoid blur and shadows for the sharpest result.',
  },
  {
    keywords: ['language', 'hindi', 'marathi', 'translate', 'bhasha'],
    answer:
      'You can read the whole site in English, Hindi or Marathi using the language selector in the top bar - it translates the pages instantly.\n\n' +
      'I can also answer in Hindi or Marathi. Just ask in your language, for example: "tamatar me patte pile kyu ho rahe hain?"',
  },
  {
    keywords: ['account', 'delete account', 'profile', 'sign out', 'logout', 'login problem'],
    answer:
      'Open your name in the top bar to see your My Account page. It shows your username, email ID, mobile number and account ID, and you can log out there.\n\n' +
      'If you want to leave permanently, use "Delete my account permanently" on that page - it removes your account, all crop reports and the uploaded photos, and cannot be undone.',
  },
];

function matchTopic(q: string, qTokens: Set<string>): string | null {
  for (const topic of TOPICS) {
    if (topic.keywords.some((keyword) => hasKeyword(q, qTokens, keyword))) {
      return topic.answer;
    }
  }
  return null;
}

// ============================================================
// MAIN ENTRY POINT
// ============================================================

const GREETINGS = ['hello', ' hi ', 'hey', 'namaste', 'namaskar', 'good morning', 'good afternoon', 'good evening', 'ram ram'];
const THANKS = ['thank', 'dhanyavad', 'dhanyawad', 'shukriya'];
const SYMPTOM_WORDS = [
  'yellow', 'spot', 'brown', 'black', 'white', 'wilt', 'rot', 'blight', 'rust',
  'mildew', 'mosaic', 'curl', 'hole', 'lesion', 'powder', 'pale', 'dying',
  'drying', 'eaten', 'sticky', 'fungus', 'fungal', 'mould', 'mold', 'decay',
  'disease', 'bimari', 'damage',
];

function recentCropFromHistory(history: AiMessage[]): Crop | null {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const crop = findCropByName(history[i].content);
    if (crop) return crop;
  }
  return null;
}

export function localAiAnswer(
  question: string,
  history: AiMessage[] = []
): string {
  const q = normalize(question);
  const queryTokens = tokens(question);
  const qTokens = new Set(queryTokens);

  // --- greetings and small talk -------------------------------------------
  if (GREETINGS.some((greeting) => q.includes(greeting)) && q.trim().split(' ').length <= 4) {
    return 'Namaste! I am KrishiMitra AI. Ask me anything about crops, sowing, soil, fertilizer, pests, diseases, flowers, herbs or organic farming - for example "when should I sow tomato", "yellow spots on wheat leaves" or "kharif me kya boye".';
  }

  if (THANKS.some((word) => q.includes(word))) {
    return 'You are welcome! If you have another crop question, just ask. For a problem in your own field, upload a photo in Report a Problem and you get the full scan report instantly.';
  }

  if (q.includes(' bye') || q.includes('goodbye')) {
    return 'Goodbye and good harvest! Come back any time with your farming questions.';
  }

  // --- named library entries ----------------------------------------------
  const namedDisease = findDiseaseByName(question);
  const namedCrop = findCropByName(question);

  if (namedDisease && (!namedCrop || tokens(namedDisease.name).filter((t) => queryTokens.includes(t)).length >= 2)) {
    return diseaseAnswer(namedDisease);
  }

  if (namedCrop) {
    return cropIntentAnswer(namedCrop, detectIntent(question), queryTokens);
  }

  // --- month and state questions ------------------------------------------
  const monthIndex = MONTHS.findIndex((month) => q.includes(normalize(month)));

  if (monthIndex >= 0) {
    return monthAnswer(monthIndex);
  }

  const stateName = STATES.find((state) => q.includes(normalize(state)));

  if (stateName) {
    return stateAnswer(stateName);
  }

  // --- follow-up questions ("how often should I water it?") ---------------
  if (/\b(it|that|this|them)\b/.test(q)) {
    const contextCrop = recentCropFromHistory(history);
    if (contextCrop) {
      return cropIntentAnswer(contextCrop, detectIntent(question), queryTokens);
    }
  }

  // --- soil ---------------------------------------------------------------
  const soils = searchSoils(queryTokens);
  if (soils.length > 0 && soils[0].score >= 12) {
    return soilAnswer(soils[0].item);
  }

  // --- disease by symptom -------------------------------------------------
  const diseases = searchDiseases(queryTokens);
  const hasSymptomWords = SYMPTOM_WORDS.some((word) => hasKeyword(q, qTokens, word));
  const topDisease = diseases[0];

  // A clear farming topic (storage, pests, compost, schemes...) is a better
  // answer than a disease guessed from a single shared word like "grain".
  const topic = matchTopic(q, qTokens);
  if (topic && !hasSymptomWords) {
    return topic;
  }

  if (topDisease && ((hasSymptomWords && topDisease.score >= 16) || topDisease.score >= 30)) {
    const nearby = diseases
      .slice(1, 3)
      .filter((entry) => entry.score >= Math.max(12, topDisease.score * 0.5))
      .map((entry) => `- ${entry.item.name} (${entry.item.crop})`)
      .join('\n');

    return topDisease.item
      ? `${diseaseAnswer(topDisease.item)}${
          nearby
            ? `\n\n----------\n\nOther problems with similar symptoms:\n${nearby}\n\nIf you are unsure, upload a close-up photo in Report a Problem for an instant scan.`
            : ''
        }`
      : diseaseAnswer(topDisease.item);
  }

  // --- curated farming topics (after a symptom match) ---------------------
  if (topic) return topic;

  // --- fuzzy crop search --------------------------------------------------
  const crops = searchCrops(queryTokens);

  if (crops.length > 0 && crops[0].score >= 14) {
    const tied = crops.filter((entry) => crops[0].score - entry.score < 6).slice(0, 4);

    if (tied.length > 1) {
      return [
        `Crops matching your question: ${tied.map((entry) => entry.item.name).join(', ')}.`,
        cropAnswer(crops[0].item),
        'Tell me which crop you mean for a more precise answer.',
      ].join('\n\n');
    }

    return cropAnswer(crops[0].item);
  }

  // --- nothing matched - stay useful -------------------------------------
  const nearbyCrops = crops.slice(0, 3).map((entry) => entry.item.name);
  const nearbyDiseases = diseases.slice(0, 3).map((entry) => `${entry.item.name} (${entry.item.crop})`);
  const hints: string[] = [];

  if (nearbyCrops.length > 0) {
    hints.push(`Crops you may be asking about: ${nearbyCrops.join(', ')}`);
  }

  if (nearbyDiseases.length > 0) {
    hints.push(`Diseases with similar symptoms: ${nearbyDiseases.join(', ')}`);
  }

  return [
    'I could not match that exactly, so here is what I can answer best:',
    hints.join('\n\n'),
    'Try asking with the crop name, for example:\n' +
      '- "When should I sow tomato?"\n' +
      '- "Which fertilizer for banana?"\n' +
      '- "Yellow leaves with brown spots on wheat"\n' +
      '- "What can I sow in July in Maharashtra?"\n' +
      '- "How do I make compost?"\n' +
      '- "How do I store grain safely?"',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export const AI_SUGGESTIONS = [
  'What can I sow in July?',
  'Yellow spots on wheat leaves',
  'Which fertilizer for banana?',
  'How do I control pests organically?',
  'Which soil suits cotton?',
  'How do I store grain safely?',
];
