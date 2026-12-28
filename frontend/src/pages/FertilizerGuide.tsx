import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FlaskConical, Leaf, Bug, TestTube, Droplets, Target, Recycle,
  Sprout, Layers, Beaker, Package, CheckCircle2, Info, Search,
} from 'lucide-react';
import { PageHeader, SectionHeading, SampleDataNote, EmptyState, Modal } from '@/components/ui';
import { CROPS, SOILS, GROWTH_STAGES, type Crop } from '@/data/knowledge';
import { useLocationContext } from '@/context/LocationContext';
import LocationControl from '@/components/LocationControl';
import { useLanguage } from '@/lib/i18n';
import { cropLabel, CropName } from '@/lib/cropNames';
import { growthStageLabel, growthStageText } from '@/lib/growthStages';
import { soilLabel } from '@/lib/soilNames';
import { stateLabel } from '@/lib/stateNames';
import { fertilizerLabel } from '@/lib/fertilizerNames';

const FERTILIZER_CATEGORIES = [
  {
    id: 'chemical', icon: FlaskConical, name: 'Chemical Fertilizers',
    image: 'https://images.pexels.com/photos/12940879/pexels-photo-12940879.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Concentrated, fast-acting nutrient sources used to quickly meet crop demand.',
    whenToUse: 'When a soil test shows a clear N, P or K shortage, or the crop needs a quick nutrient boost at sowing and during active growth.',
    items: ['Urea (46% N)', 'DAP (18-46-0)', 'SSP (16% P)', 'MOP (60% K)', 'SOP (50% K)', 'NPK complexes', 'CAN (26% N)'],
    nutrients: 'High N / P / K content in concentrated form',
    uses: 'Basal dose at sowing and split top-dressing during growth, based on soil test.',
  },
  {
    id: 'organic', icon: Leaf, name: 'Organic Fertilizers',
    image: 'https://images.pexels.com/photos/37091858/pexels-photo-37091858.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Natural materials that feed crops slowly while building long-term soil health.',
    whenToUse: 'Before sowing or planting, especially for vegetables, fruits and any soil that is low in organic carbon or dries out quickly.',
    items: ['Farmyard manure (FYM)', 'Vermicompost', 'Compost', 'Green manure crops', 'Neem cake', 'Poultry manure', 'Bone meal', 'Mustard cake'],
    nutrients: 'Low but balanced nutrients plus organic carbon and microbes',
    uses: 'Mixed into soil 2-3 weeks before sowing; ideal for vegetables and fruits.',
  },
  {
    id: 'bio', icon: Bug, name: 'Biofertilizers',
    image: 'https://images.pexels.com/photos/15376974/pexels-photo-15376974.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Beneficial living microorganisms that naturally fix or unlock nutrients.',
    whenToUse: 'At sowing as seed treatment or in the nursery, and with compost for pulses, oilseeds and transplanted crops.',
    items: ['Rhizobium (pulses)', 'Azotobacter', 'Azospirillum', 'Phosphate-solubilizing bacteria (PSB)', 'Mycorrhiza (VAM)', 'Trichoderma', 'Azolla'],
    nutrients: 'Not nutrients themselves - they fix N, solubilize P or protect roots',
    uses: 'Seed treatment or soil application; reduces need for chemical nitrogen.',
  },
  {
    id: 'micro', icon: Beaker, name: 'Micronutrient Fertilizers',
    image: 'https://images.pexels.com/photos/7543111/pexels-photo-7543111.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Small-quantity elements that prevent hidden deficiencies limiting yield.',
    whenToUse: 'When yellowing, leaf spots or poor fruit set points to a micronutrient gap, or when a soil test shows low zinc, boron or iron.',
    items: ['Zinc sulphate', 'Ferrous sulphate', 'Borax', 'Copper sulphate', 'Manganese sulphate', 'Ammonium molybdate'],
    nutrients: 'Zn, Fe, B, Mn, Cu, Mo in tiny but essential amounts',
    uses: 'Soil application or foliar spray when deficiency symptoms appear or tests show gaps.',
  },
];

const NPK_DATA = [
  { sym: 'N', name: 'Nitrogen', role: 'Supports leafy growth', pct: 78, color: 'bg-primary-600' },
  { sym: 'P', name: 'Phosphorus', role: 'Supports root development', pct: 56, color: 'bg-accent-500' },
  { sym: 'K', name: 'Potassium', role: 'Supports water regulation and crop strength', pct: 67, color: 'bg-primary-900' },
];

const NUTRIENTS = [
  { sym: 'N', name: 'Nitrogen', role: 'Supports leafy growth', deficiency: 'Older leaves turn pale yellow; plant stays small.' },
  { sym: 'P', name: 'Phosphorus', role: 'Supports root development', deficiency: 'Purple or dull reddish leaves; poor root growth.' },
  { sym: 'K', name: 'Potassium', role: 'Supports water regulation and crop strength', deficiency: 'Leaf edges scorch yellow-brown; weak stems lodge easily.' },
  { sym: 'Ca', name: 'Calcium', role: 'Supports cell walls', deficiency: 'Blossom-end rot in tomato; deformed young leaves.' },
  { sym: 'Mg', name: 'Magnesium', role: 'Supports chlorophyll formation', deficiency: 'Yellowing between veins on older leaves.' },
  { sym: 'S', name: 'Sulphur', role: 'Supports protein formation', deficiency: 'Uniform yellowing of young leaves; low pungency in onion.' },
];

const STEPS = [
  { icon: TestTube, title: 'Test the soil', desc: 'Get a soil health card or send samples to the local soil testing lab to know existing nutrient levels and pH.' },
  { icon: Target, title: 'Select the suitable fertilizer', desc: 'Match the crop and growth stage with the nutrients your soil lacks - organic, chemical or a mix of both.' },
  { icon: Package, title: 'Apply the recommended quantity', desc: 'Use the dose from your soil test and local agricultural guidance - split nitrogen into 2-3 applications.' },
  { icon: Droplets, title: 'Maintain suitable soil moisture', desc: 'Nutrients reach roots only with proper moisture. Irrigate after application, but never waterlog the field.' },
];

const SOIL_CARE = [
  { icon: Recycle, title: 'Organic compost', desc: 'Turn crop residues and kitchen waste into compost to return organic carbon and microbes to your soil.' },
  { icon: Layers, title: 'Crop rotation', desc: 'Alternate cereals with pulses between seasons to naturally restore nitrogen and break pest cycles.' },
  { icon: Sprout, title: 'Green manure', desc: 'Grow sunnhemp, dhaincha or cowpea and mix it into the soil before flowering for free nitrogen.' },
  { icon: Leaf, title: 'Mulching', desc: 'Cover soil with straw or leaves to hold moisture, control weeds and keep soil temperature stable.' },
  { icon: TestTube, title: 'Soil testing', desc: 'Test your soil every 2-3 years. A soil health card tells you exactly which nutrients to add and which to skip.' },
  { icon: FlaskConical, title: 'Natural soil improvement', desc: 'Add vermicompost, biofertilizers and farmyard manure regularly to improve texture, drainage and soil life.' },
];

type FertilizerCategory = 'Chemical' | 'Organic' | 'Biofertilizer' | 'Micronutrient';

interface CropRecommendation {
  n: number; // kg per acre per season
  p: number; // kg P2O5 per acre per season
  k: number; // kg K2O per acre per season
  timing: string;
  note: string;
}

// Simple general NPK suggestions by crop group. Local soil test values always come first.
function cropRecommendation(crop: Crop): CropRecommendation {
  const name = crop.name.toLowerCase();

  if (/\b(chickpea|lentil|pea|pigeon|red gram|green gram|moong|cowpea|beans|pulses|gram)\b/.test(name)) {
    return {
      n: 15, p: 45, k: 20,
      timing: 'Apply the full P and K and a small starter N as a basal dose at sowing. Treat seed with Rhizobium before sowing.',
      note: 'Pulses fix their own nitrogen. Extra nitrogen makes leafy growth and reduces pod set.',
    };
  }
  if (/rice|paddy|wheat|maize|jowar|sorghum|bajra|millet|barley/.test(name)) {
    return {
      n: 55, p: 30, k: 25,
      timing: 'Apply all P and K with about half the N at sowing or transplanting. Apply the remaining N in two splits at tillering and at flowering or grain filling.',
      note: 'Split nitrogen with irrigation so it is not lost as gas or washed away by rain.',
    };
  }
  if (/cotton|soybean|groundnut|mustard|sesame|sunflower|safflower|castor|oilseed/.test(name)) {
    return {
      n: 30, p: 30, k: 30,
      timing: 'Apply full P and K with half the N as basal at sowing. Top-dress the remaining N 25-30 days after sowing with irrigation.',
      note: 'Oilseeds also respond to sulphur and zinc. Add them if the soil test shows low levels.',
    };
  }
  if (/sugarcane/.test(name)) {
    return {
      n: 110, p: 45, k: 45,
      timing: 'Apply 40% N with full P and K at planting. Split the remaining N into two or three doses with irrigation at 30, 60 and 90 days.',
      note: 'Use neem-coated urea and place fertilizer near the root zone to reduce loss.',
    };
  }
  if (crop.category === 'Fruits' || /mango|banana|grape|citrus|orange|guava|papaya|pomegranate|jackfruit|sapota|chikoo/.test(name)) {
    return {
      n: 50, p: 25, k: 50,
      timing: 'Split into two or three doses per year: once before monsoon or flowering, and again after fruit set. Apply in a ring around the drip line.',
      note: 'Add farmyard manure or vermicompost with each dose and irrigate after application.',
    };
  }
  if (crop.category === 'Vegetables' || /tomato|brinjal|chilli|cabbage|cauliflower|onion|potato|carrot|radish|spinach|okra|lady/.test(name)) {
    return {
      n: 50, p: 30, k: 30,
      timing: 'Apply half the N with full P and K as basal at transplanting or sowing. Top-dress the remaining N at 30 and 60 days.',
      note: 'Vegetables respond well to compost or vermicompost plus a balanced fertilizer.',
    };
  }
  return {
    n: 35, p: 25, k: 25,
    timing: 'Apply P and K with half the N as basal at sowing. Top-dress the remaining N 30-40 days after sowing with irrigation.',
    note: 'Adjust the dose to the crop stage and the soil test report.',
  };
}

interface FertilizerInfo {
  id: string;
  name: string;
  category: FertilizerCategory;
  content: string;
  form: string;
  release: string;
  dose: string;
  application: string;
  crops: string[];
  stage: string;
  benefit: string;
  precautions: string;
  compatibility: string;
}

const FERT_CATEGORY_STYLE: Record<FertilizerCategory, string> = {
  Chemical: 'bg-primary-50 text-primary-900',
  Organic: 'bg-green-50 text-green-800',
  Biofertilizer: 'bg-teal-50 text-teal-800',
  Micronutrient: 'bg-amber-50 text-amber-800',
};

// General reference doses. Real doses must follow the soil health card and local advice.
const FERTILIZERS: FertilizerInfo[] = [
  {
    id: 'urea', name: 'Urea', category: 'Chemical',
    content: '46% nitrogen (46-0-0) - the highest nitrogen content of any solid fertilizer',
    form: 'White crystalline prills that absorb moisture and dissolve quickly in water',
    release: 'Very fast - nitrogen is available within days and lasts about 30-45 days, so split doses are essential',
    dose: 'Generally 35-50 kg per acre per split (roughly 80-120 kg/acre for a cereal crop), set by the soil test',
    application: 'Broadcast on moist soil and incorporate, band 5-8 cm beside the row, or apply through drip as urea solution; always split into 2-3 doses with irrigation',
    crops: ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Vegetables', 'Millets'],
    stage: 'Vegetative growth and after each irrigation or rain',
    benefit: 'Cheapest and fastest source of nitrogen; gives a quick green-up when the crop looks pale and starved.',
    precautions: 'Never leave urea on the dry surface - up to 30% nitrogen escapes as ammonia gas. It cakes in humid storage. Overuse causes lodging, soft growth and heavier pest attack.',
    compatibility: 'Can be blended with SSP, MOP and most pesticides just before use, but never mix with DAP, CAN, ammonium sulphate or lime.',
  },
  {
    id: 'dap', name: 'DAP (Di-Ammonium Phosphate)', category: 'Chemical',
    content: '18% nitrogen and 46% phosphorus (18-46-0)',
    form: 'Dark grey granules, only partly soluble, that flow well in drills',
    release: 'Phosphorus is slow and feeds the crop all season; the small nitrogen fraction is quick',
    dose: 'Generally 40-50 kg/acre as the basal dose (about 100 kg/ha), adjusted to the soil phosphorus level',
    application: 'Place in the seed furrow at sowing, 2-3 cm below and beside the seed; do not put granules in direct contact with germinating seed',
    crops: ['Wheat', 'Rice', 'Maize', 'Sugarcane', 'Pulses', 'Oilseeds'],
    stage: 'Basal application at sowing or transplanting',
    benefit: 'The most popular single source of phosphorus for strong early roots, tillering and uniform establishment.',
    precautions: 'Phosphorus gets fixed in alkaline or calcareous soil - place it near the roots instead of broadcasting. Repeated heavy DAP use builds up phosphorus and can cause zinc deficiency.',
    compatibility: 'Do not mix with urea, CAN, ammonium sulphate or lime before application; blending with MOP is fine if used immediately.',
  },
  {
    id: 'ssp', name: 'SSP (Single Super Phosphate)', category: 'Chemical',
    content: '16% phosphorus, 11% sulphur and 19% calcium',
    form: 'Grey-brown powder or granules; about half the phosphorus is water soluble',
    release: 'Slow to medium, with sulphur feeding the crop through the season',
    dose: 'Generally 80-100 kg/acre (200-250 kg/ha) as a basal dose for oilseeds and pulses',
    application: 'Broadcast and incorporate before sowing or band near the seed row; works best when placed in the root zone',
    crops: ['Groundnut', 'Mustard', 'Soybean', 'Chickpea', 'Sugarcane', 'Vegetables'],
    stage: 'Basal application at land preparation or sowing',
    benefit: 'Supplies phosphorus along with sulphur and calcium - an excellent choice for oilseeds, pulses and groundnut.',
    precautions: 'Bulky to store and carry; granulated SSP flows better. Keep it dry and do not mix with lime or alkaline materials.',
    compatibility: 'Can be mixed with urea and MOP for immediate use; not with lime, CAN or basic slag.',
  },
  {
    id: 'tsp', name: 'TSP (Triple Super Phosphate)', category: 'Chemical',
    content: '46% phosphorus (0-46-0), with calcium but no sulphur',
    form: 'Grey granules, concentrated and easy to handle',
    release: 'Slow - phosphorus becomes available over the season',
    dose: 'Generally 30-40 kg/acre as a basal dose, half the quantity of SSP on a phosphorus basis',
    application: 'Band near the seed at sowing or incorporate into the root zone; useful where sulphur is already adequate',
    crops: ['Wheat', 'Maize', 'Vegetables', 'Fruit trees'],
    stage: 'Basal application at sowing or planting',
    benefit: 'Concentrated phosphorus with low storage and transport cost; no sulphur where it is not needed.',
    precautions: 'More expensive per bag but cheaper per kg of phosphorus. Fixes readily in alkaline soils, so place rather than broadcast.',
    compatibility: 'Do not mix with lime or calcium-containing fertilizers; can be blended with MOP before use.',
  },
  {
    id: 'mop', name: 'MOP (Muriate of Potash / KCl)', category: 'Chemical',
    content: '60% potassium (0-0-60) as potassium chloride',
    form: 'White to pinkish granules, highly soluble in water',
    release: 'Fast to medium - available soon after application',
    dose: 'Generally 16-25 kg/acre (40-60 kg/ha) as basal, or split between basal and flowering',
    application: 'Broadcast and incorporate at sowing, band beside the row, or apply through drip; split the dose on sandy soils',
    crops: ['Rice', 'Wheat', 'Sugarcane', 'Banana', 'Potato', 'Cotton', 'Vegetables'],
    stage: 'Basal application and again at grain or fruit filling',
    benefit: 'Cheapest potash source; improves grain filling, fruit size, stem strength, disease resistance and water use.',
    precautions: 'Contains chloride - avoid heavy doses on chloride-sensitive crops such as tobacco, some fruits and potato grown for chips. Excess potash blocks magnesium and calcium uptake.',
    compatibility: 'Mixes well with urea, DAP and SSP; never mix with lime.',
  },
  {
    id: 'sop', name: 'SOP (Sulphate of Potash)', category: 'Chemical',
    content: '50% potassium and 18% sulphur (0-0-50)',
    form: 'White crystalline granules, fully water soluble',
    release: 'Fast - potassium is immediately available',
    dose: 'Generally 20-25 kg/acre as basal or through fertigation',
    application: 'Basal, fertigation or a 2-3% foliar spray for a quick correction; ideal for drip systems',
    crops: ['Potato', 'Banana', 'Grapes', 'Citrus', 'Tobacco', 'Vegetables', 'Flowers'],
    stage: 'Fruit development, ripening and quality improvement',
    benefit: 'Chloride-free potash with sulphur - raises fruit size, colour, sweetness and keeping quality.',
    precautions: 'Costlier than MOP, so use it where chloride sensitivity or sulphur need justifies the price.',
    compatibility: 'Compatible with most fertilizers; do not mix with calcium nitrate in a concentrated tank mix.',
  },
  {
    id: 'npk-19-19-19', name: 'NPK 19:19:19 (Balanced Grade)', category: 'Chemical',
    content: '19% nitrogen, 19% phosphorus and 19% potassium, fully water soluble',
    form: 'Blue or pink free-flowing granules that dissolve completely',
    release: 'Mixed - nitrogen quick, potassium medium, phosphorus slow',
    dose: 'Generally 25-50 kg/acre depending on the soil test and crop',
    application: 'Basal dose, or through drip and foliar fertigation at low concentration; popular in horticulture',
    crops: ['Tomato', 'Chilli', 'Capsicum', 'Banana', 'Grapes', 'Flowers', 'Vegetables'],
    stage: 'Vegetative growth and early flowering',
    benefit: 'One balanced product for all three major nutrients; convenient for drip irrigation and nursery feeding.',
    precautions: 'Not a substitute for a soil test - using it blindly every week builds up phosphorus in the soil. Store dry.',
    compatibility: 'Do not mix with calcium-containing fertilizers in the same concentrated tank; apply separately.',
  },
  {
    id: 'npk-10-26-26', name: 'NPK 10:26:26 (Root & Bulb Grade)', category: 'Chemical',
    content: '10% nitrogen, 26% phosphorus and 26% potassium',
    form: 'Granular, partly soluble',
    release: 'Phosphorus slow, potassium medium, nitrogen quick',
    dose: 'Generally 40-50 kg/acre as a basal dose',
    application: 'Band at planting or transplanting, close to the root zone',
    crops: ['Potato', 'Onion', 'Garlic', 'Carrot', 'Banana', 'Sugarcane'],
    stage: 'Basal application at planting or transplanting',
    benefit: 'High phosphorus and potash starter grade that pushes early root growth and root or bulb bulking.',
    precautions: 'Low nitrogen, so a separate nitrogen top-dress is still needed. Avoid using it repeatedly where soil phosphorus is already high.',
    compatibility: 'Can be blended with urea for a basal mix; do not mix with lime.',
  },
  {
    id: 'npk-20-20-0', name: 'NPK 20:20:0', category: 'Chemical',
    content: '20% nitrogen and 20% phosphorus, with no potassium',
    form: 'Granular, free flowing',
    release: 'Nitrogen quick, phosphorus slow',
    dose: 'Generally 40-50 kg/acre as a basal dose',
    application: 'Drill at sowing or broadcast and incorporate before sowing',
    crops: ['Wheat', 'Chickpea', 'Mustard', 'Maize', 'Millets'],
    stage: 'Basal application at sowing',
    benefit: 'Economical nitrogen plus phosphorus starter for rain-fed cereals and pulses where potash is adequate.',
    precautions: 'No potash - add MOP where the soil test shows a potassium gap. Do not leave it exposed on the surface.',
    compatibility: 'Can be mixed with MOP at sowing; not with lime or CAN.',
  },
  {
    id: 'npk-12-32-16', name: 'NPK 12:32:16 (High P Starter)', category: 'Chemical',
    content: '12% nitrogen, 32% phosphorus and 16% potassium',
    form: 'Granular',
    release: 'Phosphorus slow, nitrogen and potassium medium',
    dose: 'Generally 40-50 kg/acre as a basal dose',
    application: 'Band below and beside the seed at sowing; also used in transplanted rice and vegetables',
    crops: ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Vegetables'],
    stage: 'Basal application at sowing or transplanting',
    benefit: 'Strong phosphorus starter that supports early root establishment and tillering in cereal crops.',
    precautions: 'High phosphorus grade - confirm the soil phosphorus level first to avoid unnecessary buildup.',
    compatibility: 'Blend with urea only just before use; do not mix with lime.',
  },
  {
    id: 'can', name: 'CAN (Calcium Ammonium Nitrate)', category: 'Chemical',
    content: '26% nitrogen, half nitrate and half ammonium, plus calcium',
    form: 'White to cream granules, highly hygroscopic',
    release: 'Fast - nitrate nitrogen is available immediately',
    dose: 'Generally 35-45 kg/acre per split, set by the soil test',
    application: 'Top-dress on moist soil or through fertigation; granules lose less nitrogen than urea on the surface',
    crops: ['Vegetables', 'Fruits', 'Tobacco', 'Rice', 'Potato'],
    stage: 'Vegetative and early reproductive top-dressing',
    benefit: 'Fast nitrogen with calcium; less ammonia loss than urea and gentler on acidic soils.',
    precautions: 'Absorbs moisture quickly, so keep bags sealed and dry. Do not apply on hot dry surface without irrigation.',
    compatibility: 'Do not mix with SSP, DAP, ammonium sulphate, MOP or lime - mixing releases ammonia or causes caking.',
  },
  {
    id: 'ammonium-sulphate', name: 'Ammonium Sulphate', category: 'Chemical',
    content: '20.6% nitrogen and 24% sulphur',
    form: 'White crystals, very soluble',
    release: 'Fast - nitrogen available within days',
    dose: 'Generally 30-40 kg/acre per application',
    application: 'Top-dress or basal; very useful on alkaline and sodic soils',
    crops: ['Oilseeds', 'Tea', 'Rice', 'Vegetables', 'Sugarcane'],
    stage: 'Vegetative growth and top-dressing',
    benefit: 'Nitrogen with sulphur; acidifying action helps on alkaline soils and sulphur improves oil content in oilseeds.',
    precautions: 'Strongly acidifying with repeated use, so lime periodically on acid-sensitive soils. Do not mix with lime or basic fertilizers.',
    compatibility: 'Can be blended with SSP and MOP for immediate use; incompatible with lime and CAN.',
  },
  {
    id: 'calcium-nitrate', name: 'Calcium Nitrate', category: 'Chemical',
    content: '15.5% nitrogen and 19% calcium, both fully soluble',
    form: 'White granules that absorb moisture very quickly',
    release: 'Fast - both nutrients are immediately available',
    dose: 'Generally 20-30 kg/acre, or 3-5 g per litre for foliar spray',
    application: 'Fertigation, soil drench or foliar spray; widely used to prevent calcium disorders in fruit crops',
    crops: ['Tomato', 'Capsicum', 'Apple', 'Banana', 'Vegetables', 'Flowers'],
    stage: 'Fruit development and periods of rapid growth',
    benefit: 'Quick calcium with nitrogen; prevents blossom-end rot in tomato and bitter pit in apple.',
    precautions: 'Extremely hygroscopic - keep sealed and use the opened bag quickly. Foliar sprays should be made fresh and applied in the evening.',
    compatibility: 'Never mix with phosphates, sulphates (including MOP and SOP) or magnesium sulphate in a concentrated solution - it precipitates.',
  },
  {
    id: 'potassium-nitrate', name: 'Potassium Nitrate (13-0-45)', category: 'Chemical',
    content: '13% nitrogen and 45% potassium, fully water soluble',
    form: 'White crystals or prills',
    release: 'Fast - both nutrients are immediately available',
    dose: 'Generally 10-15 kg/acre through drip, or a 1-2% foliar spray',
    application: 'Fertigation during fruit development or foliar spray for a quick quality boost',
    crops: ['Grapes', 'Banana', 'Citrus', 'Vegetables', 'Flowers'],
    stage: 'Fruiting, ripening and quality improvement',
    benefit: 'Quick potassium with nitrate nitrogen; improves fruit size, colour, sweetness and shelf life.',
    precautions: 'Expensive, so reserve it for high-value crops. Avoid applying just before heavy rain.',
    compatibility: 'Do not mix with calcium or magnesium fertilizers in a concentrated tank mix.',
  },
  {
    id: 'zinc-sulphate', name: 'Zinc Sulphate', category: 'Micronutrient',
    content: '21% zinc (33% in the monohydrate form) and about 15% sulphur',
    form: 'Colourless crystals or white powder, soluble in water',
    release: 'Medium - soil application lasts 2-3 seasons, foliar action is quick',
    dose: 'Soil: 10-20 kg/acre. Foliar: 0.5% spray (5 g per litre of water)',
    application: 'Broadcast with the basal fertilizer at sowing, or foliar spray on young leaves in the early morning or evening',
    crops: ['Rice', 'Wheat', 'Maize', 'Citrus', 'Mustard', 'Vegetables'],
    stage: 'Basal at sowing, or foliar at early vegetative growth when symptoms appear',
    benefit: 'Corrects zinc deficiency - khaira in rice, mottle leaf in citrus, white bud in maize and small leaves in many crops.',
    precautions: 'Excess zinc is toxic; do not exceed the recommended dose. Do not mix with phosphatic fertilizers, which fix the zinc.',
    compatibility: 'Do not mix with DAP, SSP or lime; a separate spray or a blend with organic manure is safer.',
  },
  {
    id: 'ferrous-sulphate', name: 'Ferrous Sulphate (Iron)', category: 'Micronutrient',
    content: '19-20% iron and about 11% sulphur',
    form: 'Pale green crystals that oxidize and turn brown in air',
    release: 'Fast but short-lived, especially in alkaline soil',
    dose: 'Foliar: 0.5-1% spray (5-10 g per litre), repeated 2-3 times',
    application: 'Foliar spray on young leaves is most effective; soil application works only in acid soils',
    crops: ['Citrus', 'Sugarcane', 'Groundnut', 'Vegetables', 'Grapes'],
    stage: 'Vegetative growth, as soon as young leaves show chlorosis',
    benefit: 'Corrects iron chlorosis - yellow young leaves with green veins - common in high-pH soils.',
    precautions: 'Oxidizes quickly once dissolved; use a fresh solution with a pinch of citric acid. Do not mix with lime or alkaline sprays.',
    compatibility: 'Do not tank-mix with calcium or phosphatic fertilizers; spray separately.',
  },
  {
    id: 'borax', name: 'Borax (Boron)', category: 'Micronutrient',
    content: '11% boron as sodium tetraborate',
    form: 'White crystals or powder, soluble in warm water',
    release: 'Slow to medium in soil; foliar action is quick',
    dose: 'Soil: 4-8 kg/acre. Foliar: 0.1-0.2% spray (1-2 g per litre)',
    application: 'Broadcast and mix with the basal fertilizer, or foliar spray at flowering and fruit set',
    crops: ['Mustard', 'Cotton', 'Cauliflower', 'Mango', 'Apple', 'Tomato'],
    stage: 'Flowering and fruit or seed set',
    benefit: 'Prevents hollow stem in cauliflower and cabbage, brown heart in turnip, fruit cracking and poor fruit set.',
    precautions: 'Boron has a very narrow safe range - a small overdose is toxic. Weigh carefully and never guess the dose.',
    compatibility: 'Do not mix with calcium fertilizers or lime; apply separately.',
  },
  {
    id: 'copper-sulphate', name: 'Copper Sulphate', category: 'Micronutrient',
    content: '25% copper and about 12% sulphur',
    form: 'Deep blue crystals, soluble in water',
    release: 'Medium - soil application lasts a few seasons',
    dose: 'Soil: 4-8 kg/acre. Foliar: 0.2-0.5% spray',
    application: 'Soil application with basal fertilizer, or foliar spray; also the copper source for Bordeaux mixture',
    crops: ['Citrus', 'Wheat', 'Vegetables', 'Fruit trees'],
    stage: 'Early growth and before disease-prone periods',
    benefit: 'Corrects copper deficiency and, as Bordeaux mixture, protects against bacterial and fungal diseases.',
    precautions: 'Toxic to plants at high doses and corrosive to metal sprayers; rinse equipment after use. Do not mix with lime except when preparing Bordeaux mixture.',
    compatibility: 'Do not mix with phosphates or lime in ordinary tank mixes.',
  },
  {
    id: 'manganese-sulphate', name: 'Manganese Sulphate', category: 'Micronutrient',
    content: '30.5% manganese and about 18% sulphur',
    form: 'Pale pink crystals, soluble in water',
    release: 'Fast - foliar uptake is quick',
    dose: 'Foliar: 0.2-0.5% spray (2-5 g per litre), repeated 2-3 times',
    application: 'Foliar spray on young leaves; soil application only helps in acidic soils',
    crops: ['Citrus', 'Wheat', 'Soybean', 'Vegetables', 'Sugarbeet'],
    stage: 'Vegetative growth when interveinal chlorosis appears',
    benefit: 'Corrects manganese deficiency - yellowing between veins with grey flecks on younger leaves.',
    precautions: 'Do not mix with lime, phosphates or alkaline sprays; prepare a fresh solution each time.',
    compatibility: 'Spray separately from calcium and phosphatic fertilizers.',
  },
  {
    id: 'ammonium-molybdate', name: 'Ammonium Molybdate', category: 'Micronutrient',
    content: '54% molybdenum',
    form: 'White crystalline powder, soluble in water',
    release: 'Fast - very small quantities are enough',
    dose: 'Seed treatment: 0.5-1 g per kg seed. Foliar: 0.05-0.1% spray (0.5-1 g per litre)',
    application: 'Seed treatment or a light foliar spray; dissolve completely before spraying',
    crops: ['Cauliflower', 'Cabbage', 'Legumes', 'Citrus'],
    stage: 'Seedling and early vegetative growth',
    benefit: 'Corrects molybdenum deficiency - whiptail in cauliflower and poor nodulation in legumes.',
    precautions: 'Only tiny amounts are needed; an overdose is toxic. Weigh the dose accurately and avoid repeated sprays.',
    compatibility: 'Can be applied with most foliar sprays, but do not mix with concentrated acids or lime.',
  },
  {
    id: 'fym', name: 'Farmyard Manure (FYM)', category: 'Organic',
    content: 'About 0.5% N, 0.2% P and 0.5% K, plus 15-20% organic carbon and micronutrients',
    form: 'Well-rotted dung, urine and bedding - dark, crumbly and odour-free when mature',
    release: 'Slow - feeds the crop through the season and leaves residual benefit for 2-3 years',
    dose: 'Generally 4-5 tonnes/acre (10-12 t/ha) for field crops; more for orchards and vegetable beds',
    application: 'Spread evenly and incorporate 2-3 weeks before sowing; use only fully rotted manure',
    crops: ['All crops'],
    stage: 'Land preparation before sowing or planting',
    benefit: 'Builds organic carbon, water-holding capacity, soil structure and soil life; supplies every micronutrient in small amounts.',
    precautions: 'Fresh manure burns seedlings, carries weed seeds and pathogens, and releases ammonia. Never use unrotted manure in nursery beds.',
    compatibility: 'Combines well with chemical fertilizers; where FYM is used, chemical doses can usually be cut by 20-30%.',
  },
  {
    id: 'vermicompost', name: 'Vermicompost', category: 'Organic',
    content: 'About 1-1.5% N, 0.5-1% P and 1-1.5% K, plus humus, enzymes and beneficial microbes',
    form: 'Dark, granular, odourless compost produced by earthworms',
    release: 'Slow - nutrients are released steadily as the humus breaks down',
    dose: 'Generally 1-2 tonnes/acre, or a handful per planting pit',
    application: 'Mix into nursery beds and planting pits, or top-dress around plants and cover with mulch',
    crops: ['Vegetables', 'Fruits', 'Flowers', 'Nursery plants'],
    stage: 'Nursery and transplanting, then as a mid-season top-dress',
    benefit: 'Rich in humus and microbes; improves germination, root growth and soil moisture retention.',
    precautions: 'Use mature, cooled compost - immature compost can heat up and burn roots. Store in shade and keep it moist, not wet.',
    compatibility: 'Can be enriched with biofertilizers and neem cake before application.',
  },
  {
    id: 'neem-cake', name: 'Neem Cake', category: 'Organic',
    content: 'About 5-6% N, 1% P and 1.5% K, plus azadirachtin and other limonoids',
    form: 'Brown cake granules or powder left after oil extraction',
    release: 'Slow - nitrogen becomes available over several weeks',
    dose: 'Generally 80-100 kg/acre',
    application: 'Broadcast and incorporate before sowing, or mix into planting pits and basins; also used against nematodes',
    crops: ['Cotton', 'Vegetables', 'Sugarcane', 'Banana', 'Spices', 'Fruit trees'],
    stage: 'Land preparation and early root establishment',
    benefit: 'Slow nitrogen plus natural pest and nematode suppression; improves soil health around the root zone.',
    precautions: 'Do not mix directly with chemical nitrogen at application - it slows the release. Strong smell; store dry to prevent mould.',
    compatibility: 'Excellent with FYM, compost and Trichoderma; do not store blended with urea.',
  },
  {
    id: 'poultry-manure', name: 'Poultry Manure', category: 'Organic',
    content: 'About 2-3% N, 1.5-2% P and 1-2% K, with calcium',
    form: 'Dry litter or pelleted manure',
    release: 'Medium - faster than FYM because the nutrients are more concentrated',
    dose: 'Generally 1-2 tonnes/acre after composting',
    application: 'Compost first, then spread and incorporate 2-3 weeks before sowing; keep it away from direct contact with seed',
    crops: ['Vegetables', 'Maize', 'Banana', 'Fruit orchards', 'Flowers'],
    stage: 'Land preparation before sowing or planting',
    benefit: 'Concentrated organic NPK; good for leafy vegetables, maize and fruit orchards.',
    precautions: 'Raw poultry manure is high in ammonia and salts and can burn roots. Compost it and avoid heavy use on saline soils.',
    compatibility: 'Blend with crop residue or FYM before composting; can be enriched with Trichoderma.',
  },
  {
    id: 'bone-meal', name: 'Bone Meal', category: 'Organic',
    content: 'About 3-4% N, 20-25% P2O5 and generous calcium',
    form: 'Crushed steamed bone, as powder or granules',
    release: 'Very slow - phosphorus is released over 2-3 seasons',
    dose: 'Generally 100-200 kg/acre, or 250-500 g per fruit tree basin',
    application: 'Mix into the root zone at planting for trees, bulbs and flowers; place it where roots can reach it',
    crops: ['Fruit trees', 'Flowers', 'Bulbs', 'Vegetables'],
    stage: 'Planting and early root establishment',
    benefit: 'Long-term phosphorus and calcium for root, bulb and flower development.',
    precautions: 'Releases phosphorus best in acid soils; in alkaline soils the effect is slow. Use steam-treated meal for safety.',
    compatibility: 'Combine with compost or FYM to speed up breakdown; do not mix with lime.',
  },
  {
    id: 'mustard-cake', name: 'Mustard Cake', category: 'Organic',
    content: 'About 4-5% N, 1.8% P and 1.2% K, plus sulphur',
    form: 'Cake or pellets left after oil extraction',
    release: 'Slow - nitrogen is released over 3-6 weeks',
    dose: 'Generally 100-150 kg/acre',
    application: 'Broadcast and incorporate before sowing, or place in fruit-tree basins and around established plants',
    crops: ['Vegetables', 'Fruits', 'Tea', 'Tobacco', 'Flowers'],
    stage: 'Land preparation and early growth',
    benefit: 'Slow organic nitrogen with sulphur; improves soil structure and suppresses some nematodes.',
    precautions: 'Do not apply fresh in large quantities close to seedlings; store dry and use within the season to avoid mould.',
    compatibility: 'Good with compost and biofertilizers; avoid mixing with lime.',
  },
  {
    id: 'green-manure', name: 'Green Manure (Dhaincha / Sunnhemp)', category: 'Organic',
    content: 'Adds roughly 50-80 kg nitrogen per hectare plus 2-3 tonnes of organic matter per acre',
    form: 'A legume crop grown in the field and ploughed in green',
    release: 'Nitrogen becomes available 3-4 weeks after incorporation as the biomass decomposes',
    dose: 'Seed rate about 8-12 kg/acre for dhaincha or sunnhemp',
    application: 'Sow before the main crop, grow for 45-60 days, then plough the green biomass into the soil before flowering',
    crops: ['Rice', 'Wheat', 'Orchards', 'Vegetables'],
    stage: 'Pre-season, before the main crop',
    benefit: 'Free nitrogen, better soil structure, weed suppression and reduced nematode populations.',
    precautions: 'Do not let the green manure crop set seed or it becomes a weed. Leave 10-15 days between incorporation and sowing the next crop.',
    compatibility: 'Inoculate the seed with Rhizobium for the best nodulation; combine with rock phosphate to enrich the biomass.',
  },
  {
    id: 'rhizobium', name: 'Rhizobium', category: 'Biofertilizer',
    content: 'Living bacteria that form root nodules and fix 40-80 kg nitrogen per hectare in pulses',
    form: 'Carrier-based powder or liquid culture',
    release: 'Colonizes the roots within 2-3 weeks of sowing',
    dose: '200 g per 10 kg seed, or 10-15 ml of liquid culture per kg seed',
    application: 'Seed treatment with jaggery or gum arabic as a sticker, dried in shade; can also be applied in the furrow with compost',
    crops: ['Chickpea', 'Lentil', 'Pea', 'Soybean', 'Groundnut', 'Cowpea', 'Pigeon Pea'],
    stage: 'At sowing',
    benefit: 'Forms nitrogen-fixing nodules and can cut the urea requirement of pulses substantially.',
    precautions: 'Store in cool shade below 30°C and use before expiry. Do not mix with chemical fungicides or fertilizer directly on seed.',
    compatibility: 'Can be combined with PSB; keep it away from urea and carbendazim at seed treatment.',
  },
  {
    id: 'azotobacter', name: 'Azotobacter', category: 'Biofertilizer',
    content: 'Free-living bacteria that fix about 15-25 kg nitrogen per hectare',
    form: 'Carrier-based powder or liquid culture',
    release: 'Establishes in the root zone within 4-6 weeks',
    dose: '200 g per 10 kg seed, or 2 kg/acre applied with compost',
    application: 'Seed treatment or soil application mixed with well-rotted compost near the root zone',
    crops: ['Wheat', 'Rice', 'Maize', 'Cotton', 'Vegetables'],
    stage: 'Sowing and early vegetative growth',
    benefit: 'Fixes nitrogen without needing a host plant and produces growth-promoting substances.',
    precautions: 'Use a fresh culture, keep it in shade and do not expose it to direct sun or chemical seed treatments.',
    compatibility: 'Compatible with PSB and organic manure; not a replacement for the full nitrogen dose.',
  },
  {
    id: 'azospirillum', name: 'Azospirillum', category: 'Biofertilizer',
    content: 'Associative bacteria that fix about 20-30 kg nitrogen per hectare in cereals and grasses',
    form: 'Carrier-based powder or liquid culture',
    release: 'Colonizes roots within 2-3 weeks',
    dose: '200 g per 10 kg seed, or 2 kg/acre for soil application',
    application: 'Seed treatment, root dip for transplanted rice, or soil application with compost',
    crops: ['Rice', 'Wheat', 'Maize', 'Millets', 'Sugarcane'],
    stage: 'Sowing or transplanting',
    benefit: 'Fixes nitrogen in the root zone of cereals and grasses and supports root growth.',
    precautions: 'Avoid direct sunlight and mixing with chemical seed treatments; store cool and dry.',
    compatibility: 'Works well with PSB and organic manure.',
  },
  {
    id: 'psb', name: 'PSB (Phosphate Solubilizing Bacteria)', category: 'Biofertilizer',
    content: 'Living bacteria that dissolve fixed phosphorus in the soil and make it available to roots',
    form: 'Carrier-based powder or liquid culture',
    release: 'Active through the crop season once established around the roots',
    dose: '200 g per 10 kg seed, or 4 kg/acre applied with compost',
    application: 'Seed treatment or soil application near the root zone with well-rotted compost',
    crops: ['All crops, especially pulses, oilseeds and cereals'],
    stage: 'Sowing and early root growth',
    benefit: 'Improves phosphorus use efficiency and can reduce the quantity of phosphatic fertilizer needed.',
    precautions: 'Do not mix directly with DAP or SSP, which harm the bacteria. Apply with organic matter and keep it out of direct sun.',
    compatibility: 'Combines well with Rhizobium and mycorrhiza; apply separately from chemical phosphatic fertilizer.',
  },
  {
    id: 'mycorrhiza', name: 'Mycorrhiza (VAM)', category: 'Biofertilizer',
    content: 'Beneficial fungi that extend the root network and improve uptake of phosphorus, zinc and water',
    form: 'Granular or powder inoculum containing fungal spores and root fragments',
    release: 'Colonizes roots over 3-6 weeks and persists for the season',
    dose: '4-8 kg/acre, or 10-20 g per nursery bag',
    application: 'Place in the root zone at sowing or transplanting, or mix into nursery potting media',
    crops: ['Fruit trees', 'Vegetables', 'Maize', 'Millets', 'Plantation crops'],
    stage: 'Planting and transplanting',
    benefit: 'Improves phosphorus and micronutrient uptake, drought tolerance and transplant survival.',
    precautions: 'Needs living roots to survive and does not tolerate fungicides. Apply in moist soil, not in dry hot conditions.',
    compatibility: 'Compatible with organic manure and PSB; avoid chemical fungicide drenches after application.',
  },
  {
    id: 'trichoderma', name: 'Trichoderma', category: 'Biofertilizer',
    content: 'Biocontrol fungus - not a nutrient source, but it protects roots and aids nutrient uptake',
    form: 'Powder or granular culture, often mixed with compost or vermicompost',
    release: 'Establishes around the roots within 1-2 weeks',
    dose: '4-5 kg/acre with compost, or 5-10 g per kg of seed',
    application: 'Seed treatment, nursery soil mix, or soil drench around the root zone against root rots',
    crops: ['All crops'],
    stage: 'Before sowing and in early growth',
    benefit: 'Protects roots from soil-borne rots and improves root growth and nutrient uptake.',
    precautions: 'Do not mix with chemical fungicides or apply in direct sun. Use with compost so the fungus establishes quickly.',
    compatibility: 'Can be applied with neem cake and FYM.',
  },
  {
    id: 'azolla', name: 'Azolla', category: 'Biofertilizer',
    content: 'Aquatic fern containing about 3-5% nitrogen on a dry basis, plus organic matter',
    form: 'Fresh green floating mat grown in shallow water',
    release: 'Nitrogen is released as the fern decomposes in the field, over 2-4 weeks',
    dose: 'Inoculate about 500-800 kg/acre of fresh azolla; the mat doubles every 5-7 days',
    application: 'Grow in shallow water channels or directly in flooded paddy; incorporate or let it decompose in the field',
    crops: ['Rice', 'Vegetables (as green manure)'],
    stage: 'Before transplanting and during early crop growth',
    benefit: 'Free nitrogen and weed suppression in paddy; also a protein-rich fodder for livestock.',
    precautions: 'Needs shallow water, partial shade and protection from strong wind; avoid saline water and tanks with fish.',
    compatibility: 'Combine with a small basal dose of chemical fertilizer to get the crop started.',
  },
];

export default function FertilizerGuide() {
  const { lang, t } = useLanguage();
  const { location } = useLocationContext();
  const [recCrop, setRecCrop] = useState('');
  const [recArea, setRecArea] = useState<number>(1);
  const [recUnit, setRecUnit] = useState<'acre' | 'hectare' | 'bigha'>('acre');
  const [crop, setCrop] = useState('');
  const [soil, setSoil] = useState('');
  const [stage, setStage] = useState('');
  const [fertQuery, setFertQuery] = useState('');
  const [fertCategory, setFertCategory] = useState('');
  const [selectedFert, setSelectedFert] = useState<FertilizerInfo | null>(null);

  // Calculator state
  const [calcCrop, setCalcCrop] = useState('');
  const [calcArea, setCalcArea] = useState<number>(1);
  const [calcUnit, setCalcUnit] = useState<'acre' | 'hectare' | 'bigha'>('acre');
  const [calcFert, setCalcFert] = useState('');
  const [calcRate, setCalcRate] = useState<number>(50);

  // Comparison state
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  const cropObj = useMemo(() => CROPS.find((c) => c.name === crop) ?? null, [crop]);

  const filteredFertilizers = useMemo(() => {
    const q = fertQuery.trim().toLowerCase();
    return FERTILIZERS.filter((f) => {
      if (fertCategory && f.category !== fertCategory) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.content.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.benefit.toLowerCase().includes(q) ||
        f.crops.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [fertQuery, fertCategory]);

  const stageTip = useMemo(
    () => (stage ? growthStageText(stage, lang).tip : ''),
    [stage, lang]
  );

  return (
    <div>
      <PageHeader title={t('fertTitle')} subtitle={t('fertSubtitle')}>
        <div className="flex flex-wrap items-center gap-3 mt-6">
          <SampleDataNote label={t('fertNote')} />
          <LocationControl light />
        </div>
      </PageHeader>

      <div className="container-page py-12">
        {/* Crop selection filters */}
        <SectionHeading title={t('fertPickTitle')} subtitle={t('fertPickSubtitle')} />
        <div className="card p-6 mb-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="fertCrop" className="input-label notranslate" translate="no">{t('fertCrop')}</label>
              <select id="fertCrop" className="input-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="" className="notranslate" translate="no">{t('fertSelectCrop')}</option>
                {CROPS.map((c) => <option key={c.id} value={c.name} className="notranslate" translate="no">{cropLabel(c.name, lang)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fertSoil" className="input-label notranslate" translate="no">{t('fertSoil')}</label>
              <select id="fertSoil" className="input-field" value={soil} onChange={(e) => setSoil(e.target.value)}>
                <option value="" className="notranslate" translate="no">{t('fertSelectSoil')}</option>
                {SOILS.map((s) => <option key={s.id} value={s.name} className="notranslate" translate="no">{soilLabel(s.name, lang)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fertStage" className="input-label notranslate" translate="no">{t('fertStage')}</label>
              <select id="fertStage" className="input-field" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="" className="notranslate" translate="no">{t('fertSelectStage')}</option>
                {GROWTH_STAGES.map((s) => <option key={s} value={s} className="notranslate" translate="no">{growthStageLabel(s, lang)}</option>)}
              </select>
            </div>
          </div>

          {(cropObj || stageTip || soil) && (
            <div className="mt-5 rounded-xl bg-primary-50 border border-primary-100 p-5">
              <h3 className="font-semibold text-primary-900 text-sm mb-2 notranslate" translate="no">{t('fertYourSelection')}</h3>
              <ul className="space-y-2 text-sm text-ink/80">
                {cropObj && (
                  <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    <CropName name={cropObj.name} lang={lang} />: {cropObj.fertilizer}
                  </li>
                )}
                {soil && (
                  <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    <span className="notranslate" translate="no">{soilLabel(soil, lang)}</span>: {SOILS.find((s) => s.name === soil)?.improvement}
                  </li>
                )}
                {stageTip && (
                  <li className="flex gap-2 notranslate" translate="no"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    {growthStageLabel(stage, lang)} {t('fertStageWord')}: {stageTip}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        {!cropObj && !stage && !soil && (
          <div className="mb-6">
            <EmptyState
              icon={<FlaskConical className="w-7 h-7 text-primary-600" />}
              title={<span className="notranslate" translate="no">{t('fertPickTitle')}</span>}
              message="Fertilizer needs change with crop, soil test results, growth stage and local conditions - there is no single fixed dose for all farms."
            />
          </div>
        )}

        {/* Crop-based fertilizer recommendation tool */}
        <div className="mt-12">
          <SectionHeading
            translatable
            title="Crop-based fertilizer recommendation"
            subtitle={`Select a crop and area to see a suggested NPK dose and timing for ${location.city}, ${stateLabel(location.state, 'en')}.`}
          />
          <div className="card p-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="recCrop" className="input-label">Crop</label>
                <select id="recCrop" className="input-field" value={recCrop} onChange={(e) => setRecCrop(e.target.value)}>
                  <option value="">Select crop</option>
                  {CROPS.map((c) => <option key={c.id} value={c.name} className="notranslate" translate="no">{cropLabel(c.name, lang)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="recArea" className="input-label">Area</label>
                <input id="recArea" type="number" min={0} step={0.25} className="input-field" value={recArea} onChange={(e) => setRecArea(Number(e.target.value))} />
              </div>
              <div>
                <label htmlFor="recUnit" className="input-label">Unit</label>
                <select id="recUnit" className="input-field" value={recUnit} onChange={(e) => setRecUnit(e.target.value as 'acre' | 'hectare' | 'bigha')}>
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                  <option value="bigha">Bigha</option>
                </select>
              </div>
            </div>
            {(() => {
              const selectedCrop = CROPS.find((c) => c.name === recCrop);
              if (!selectedCrop) {
                return (
                  <p className="mt-5 text-sm text-muted">
                    Pick a crop and enter your area to see a general NPK suggestion and application timing.
                  </p>
                );
              }
              const rec = cropRecommendation(selectedCrop);
              const factor = recUnit === 'hectare' ? 2.471 : recUnit === 'bigha' ? 0.619 : 1;
              const acres = Math.max(0, recArea || 0) * factor;
              return (
                <div className="mt-5 rounded-xl bg-primary-50 border border-primary-100 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-primary-900">
                      Suggested dose for <CropName name={selectedCrop.name} lang={lang} />
                    </h3>
                    <span className="text-xs text-muted">{acres.toFixed(2)} acres</span>
                  </div>
                  <div className="mt-4 grid sm:grid-cols-3 gap-3">
                    {[
                      { label: 'Nitrogen (N)', perAcre: rec.n },
                      { label: 'Phosphorus (P₂O₅)', perAcre: rec.p },
                      { label: 'Potassium (K₂O)', perAcre: rec.k },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl bg-white border border-primary-100 p-4">
                        <div className="text-xs text-muted">{item.label}</div>
                        <div className="text-xl font-bold text-ink">{(item.perAcre * acres).toFixed(1)} kg</div>
                        <div className="text-xs text-muted">for your area · {item.perAcre} kg/acre</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-sm text-ink/80">
                    <p><strong className="text-ink">Timing:</strong> {rec.timing}</p>
                    <p className="mt-1.5"><strong className="text-ink">Note:</strong> {rec.note}</p>
                  </div>
                </div>
              );
            })()}
            <p className="mt-4 text-xs text-muted flex items-start gap-1.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              Disclaimer: these are general starter doses. Always follow your local soil test report and advice from your agriculture officer or Krishi Vigyan Kendra before buying or applying fertilizer.
            </p>
          </div>
        </div>

        {/* Fertilizer categories */}
        <div className="mt-12">
          <SectionHeading title={t('fertTypesTitle')} subtitle={t('fertTypesSubtitle')} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FERTILIZER_CATEGORIES.map((f, i) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="card-hoverable overflow-hidden"
              >
                <div className="h-36 overflow-hidden">
                  <img src={f.image} alt={f.name} width={400} height={144} loading="lazy" className="w-full h-full object-cover" />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <f.icon className="w-5 h-5 text-primary-700" />
                    <h3 className="font-semibold text-ink text-sm">{f.name}</h3>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
                  <p className="mt-2 text-xs text-ink/80 leading-relaxed"><strong className="text-ink">When to use:</strong> {f.whenToUse}</p>
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold text-primary-900 uppercase tracking-wide">Common products</div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {f.items.map((it) => <span key={it} className="badge bg-primary-50 text-primary-900 !text-[10px] notranslate" translate="no">{fertilizerLabel(it, lang)}</span>)}
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-[11px] text-muted">
                    <p><strong className="text-ink">Nutrients:</strong> {f.nutrients}</p>
                    <p><strong className="text-ink">Common uses:</strong> {f.uses}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Detailed fertilizer profiles */}
        <div className="mt-14">
          <SectionHeading
            title={t('fertProfilesTitle')}
            subtitle={t('fertProfilesSubtitle')}
          />
          <div className="card p-5 mb-8">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {(['', 'Chemical', 'Organic', 'Biofertilizer', 'Micronutrient'] as const).map((c) => (
                  <button
                    key={c || 'all'}
                    type="button"
                    onClick={() => setFertCategory(c)}
                    aria-pressed={fertCategory === c}
                    className={`badge border transition-colors ${
                      fertCategory === c
                        ? 'bg-primary-900 text-white border-primary-900'
                        : 'bg-white text-ink border-gray-200 hover:border-primary-600'
                    }`}
                  >
                    {c || `All ${FERTILIZERS.length} fertilizers`}
                  </button>
                ))}
              </div>
              <div className="relative w-full lg:w-72">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                <input
                  className="input-field pl-10"
                  placeholder="Search urea, potash, zinc, FYM..."
                  aria-label="Search fertilizers"
                  value={fertQuery}
                  onChange={(e) => setFertQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {filteredFertilizers.length === 0 ? (
            <EmptyState
              icon={<FlaskConical className="w-7 h-7 text-primary-600" />}
              title="No fertilizer matches this search"
              message="Try a shorter word such as 'urea', 'potash', 'zinc' or 'compost', or clear the category filter."
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredFertilizers.map((f, i) => (
                <motion.button
                  key={f.id}
                  initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                  transition={{ delay: Math.min(i * 0.03, 0.25) }}
                  onClick={() => setSelectedFert(f)}
                  className="card-hoverable p-5 text-left flex flex-col"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${FERT_CATEGORY_STYLE[f.category]}`}>{f.category}</span>
                  </div>
                  <h3 className="mt-2.5 font-semibold text-ink notranslate" translate="no">{fertilizerLabel(f.name, lang)}</h3>
                  <p className="mt-1 text-xs text-muted leading-relaxed">{f.content}</p>
                  <p className="mt-2.5 text-sm text-muted line-clamp-2 leading-relaxed">{f.benefit}</p>
                  <span className="mt-3 inline-block text-sm font-semibold text-primary-700">View full details →</span>
                </motion.button>
              ))}
            </div>
          )}

          <p className="mt-6 text-xs text-muted flex items-start gap-1.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            Doses are general reference values for Indian conditions. Always follow your soil health card, crop stage and
            local agriculture officer advice before buying or applying fertilizer.
          </p>
        </div>

        {/* NPK infographic */}
        <div className="mt-14 grid lg:grid-cols-2 gap-8 items-start">
          <div>
            <SectionHeading title={t('fertNutrientsTitle')} subtitle={t('fertNutrientsSubtitle')} />
            <div className="card p-6 space-y-5">
              {NPK_DATA.map((n) => (
                <div key={n.sym}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-ink">{n.name} ({n.sym})</span>
                    <span className="text-xs text-muted">{n.role}</span>
                  </div>
                  <div className="h-3 rounded-full bg-cream overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${n.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8 }}
                      className={`h-full rounded-full ${n.color}`}
                    />
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted flex items-start gap-1.5 pt-2 border-t border-gray-100">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                A balanced NPK ratio is the foundation - most Indian soils also benefit from added zinc and organic manure.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {NUTRIENTS.map((n) => (
              <div key={n.sym} className="card p-4 flex gap-3">
                <span className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white ${n.sym === 'N' ? 'bg-primary-600' : n.sym === 'P' ? 'bg-accent-500' : n.sym === 'K' ? 'bg-primary-900' : 'bg-primary-500'}`}>
                  {n.sym}
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink">{n.name}</div>
                  <div className="text-xs text-muted mt-0.5">{n.role}</div>
                  <div className="text-[11px] text-amber-700 mt-1">Low? {n.deficiency}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4-step application */}
        <div className="mt-14">
          <SectionHeading title={t('fertStepsTitle')} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card p-6 relative"
              >
                <span className="absolute top-4 right-5 text-4xl font-bold text-primary-50 select-none">{i + 1}</span>
                <span className="inline-flex w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mb-4">
                  <s.icon className="w-6 h-6 text-primary-700" />
                </span>
                <h3 className="font-semibold text-ink text-sm">{s.title}</h3>
                <p className="mt-2 text-xs text-muted leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Fertilizer calculator */}
        <div className="mt-14">
          <SectionHeading title={t('fertCalcTitle')} subtitle={t('fertCalcSubtitle')} />
          <div className="card p-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="input-label">Crop</label>
                <select className="input-field" value={calcCrop} onChange={(e) => setCalcCrop(e.target.value)}>
                  <option value="">Select crop</option>
                  {CROPS.map((c) => <option key={c.id} value={c.name} className="notranslate" translate="no">{cropLabel(c.name, lang)}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Field area</label>
                <input type="number" min={0} className="input-field" value={calcArea} onChange={(e) => setCalcArea(Number(e.target.value))} />
              </div>
              <div>
                <label className="input-label">Land unit</label>
                <select className="input-field" value={calcUnit} onChange={(e) => setCalcUnit(e.target.value as 'acre' | 'hectare' | 'bigha')}>
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                  <option value="bigha">Bigha</option>
                </select>
              </div>
              <div>
                <label className="input-label">Fertilizer type</label>
                <select className="input-field" value={calcFert} onChange={(e) => setCalcFert(e.target.value)}>
                  <option value="">Select fertilizer</option>
                  {FERTILIZERS.map((f) => <option key={f.id} value={f.id} className="notranslate" translate="no">{fertilizerLabel(f.name, lang)}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Verified rate (kg/acre)</label>
                <input type="number" min={0} className="input-field" value={calcRate} onChange={(e) => setCalcRate(Number(e.target.value))} />
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-primary-50 border border-primary-100 p-5">
              <div className="text-sm font-semibold text-primary-900 mb-2">Estimated quantity</div>
              {(() => {
                const factor = calcUnit === 'hectare' ? 2.471 : calcUnit === 'bigha' ? 0.619 : 1;
                const areaAcres = (calcArea || 0) * factor;
                const qty = areaAcres * (calcRate || 0);
                return (
                  <div className="text-ink">
                    <div className="text-2xl font-bold">{qty.toFixed(1)} kg</div>
                    <div className="text-xs text-muted mt-1">
                      For {calcArea} {calcUnit}(s) ({areaAcres.toFixed(2)} acres) at {calcRate} kg/acre
                      {calcFert ? <> of <span className="notranslate" translate="no">{fertilizerLabel(FERTILIZERS.find((f) => f.id === calcFert)?.name ?? '', lang)}</span></> : ''}.
                    </div>
                    <p className="text-xs text-muted mt-2">
                      Application guidance: apply in 2-3 split doses with irrigation. Confirm the rate with your soil health card and local agriculture officer before buying.
                    </p>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Fertilizer comparison */}
        <div className="mt-14">
          <SectionHeading title={t('fertCompareTitle')} subtitle={t('fertCompareSubtitle')} />
          <div className="card p-6">
            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="input-label">Fertilizer A</label>
                <select className="input-field" value={compareA} onChange={(e) => setCompareA(e.target.value)}>
                  <option value="">Select</option>
                  {FERTILIZERS.map((f) => <option key={f.id} value={f.id} className="notranslate" translate="no">{fertilizerLabel(f.name, lang)}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Fertilizer B</label>
                <select className="input-field" value={compareB} onChange={(e) => setCompareB(e.target.value)}>
                  <option value="">Select</option>
                  {FERTILIZERS.map((f) => <option key={f.id} value={f.id} className="notranslate" translate="no">{fertilizerLabel(f.name, lang)}</option>)}
                </select>
              </div>
            </div>
            {compareA && compareB && (() => {
              const a = FERTILIZERS.find((f) => f.id === compareA)!;
              const b = FERTILIZERS.find((f) => f.id === compareB)!;
              const rows = [
                ['Category', a.category, b.category],
                ['Content', a.content, b.content],
                ['Release', a.release, b.release],
                ['Dose', a.dose, b.dose],
                ['Application', a.application, b.application],
                ['Precautions', a.precautions, b.precautions],
              ];
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 pr-4 text-ink">Property</th>
                        <th className="text-left py-2 pr-4 text-ink notranslate" translate="no">{fertilizerLabel(a.name, lang)}</th>
                        <th className="text-left py-2 text-ink notranslate" translate="no">{fertilizerLabel(b.name, lang)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r[0]} className="border-b border-gray-100 align-top">
                          <td className="py-2 pr-4 font-semibold text-ink text-xs">{r[0]}</td>
                          <td className="py-2 pr-4 text-muted text-xs">{r[1]}</td>
                          <td className="py-2 text-muted text-xs">{r[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Educational videos */}
        <div className="mt-14">
          <SectionHeading title={t('fertVideosTitle')} subtitle={t('fertVideosSubtitle')} />
          {/* Featured fertilizer video with local narration */}
          <div className="card overflow-hidden mb-6">
            <div className="aspect-video bg-black">
              <video
                src="/videos/types-of-fertilizers.mp4"
                controls
                preload="metadata"
                playsInline
                className="w-full h-full"
                title="Types of fertilizers"
              >
                Your browser does not support the video tag.
              </video>
            </div>
            <div className="p-4">
              <h3 className="text-sm font-semibold text-ink">Types of fertilizers</h3>
              <p className="mt-1 text-xs text-muted">
                Watch a short guide to organic, chemical and biofertilizers and how each one feeds your crop.
              </p>
            </div>
          </div>
        </div>

        {/* Soil health */}
        <div className="mt-14">
          <SectionHeading title={t('fertSoilCareTitle')} subtitle={t('fertSoilCareSubtitle')} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOIL_CARE.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="card p-5 flex gap-4"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-accent-100 flex items-center justify-center">
                  <s.icon className="w-5 h-5 text-accent-800" />
                </span>
                <div>
                  <h3 className="font-semibold text-ink text-sm">{s.title}</h3>
                  <p className="mt-1 text-xs text-muted leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mt-12 card p-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-primary-900 to-primary-700 border-0">
          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Seeing spots, yellowing or wilting?</h3>
            <p className="text-primary-100 text-sm mt-1">Some symptoms look like nutrient deficiency but are actually diseases. Check the library.</p>
          </div>
          <Link to="/disease" className="btn-accent shrink-0">
            <Bug className="w-4 h-4" /> Explore Crop Diseases
          </Link>
        </div>
      </div>

      {/* Fertilizer detail modal */}
      <Modal open={!!selectedFert} onClose={() => setSelectedFert(null)} wide>
        {selectedFert && (
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`badge ${FERT_CATEGORY_STYLE[selectedFert.category]}`}>{selectedFert.category}</span>
            </div>
            <h3 className="text-2xl font-bold text-ink notranslate" translate="no">{fertilizerLabel(selectedFert.name, lang)}</h3>
            <p className="mt-2 text-sm text-muted leading-relaxed">{selectedFert.benefit}</p>

            <div className="mt-5 grid sm:grid-cols-2 gap-4">
              {[
                { label: 'Nutrient content', value: selectedFert.content },
                { label: 'Form and appearance', value: selectedFert.form },
                { label: 'Release speed', value: selectedFert.release },
                { label: 'General dose', value: selectedFert.dose },
                { label: 'How to apply', value: selectedFert.application },
                { label: 'Best stage', value: selectedFert.stage },
                { label: 'Precautions', value: selectedFert.precautions },
                { label: 'Mixing and compatibility', value: selectedFert.compatibility },
              ].map((row) => (
                <div key={row.label} className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm mb-1.5">{row.label}</h4>
                  <p className="text-sm text-muted leading-relaxed">{row.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-primary-50 border border-primary-100 p-4">
              <h4 className="font-semibold text-primary-900 text-sm mb-2">Best for these crops</h4>
              <div className="flex flex-wrap gap-2">
                {selectedFert.crops.map((c) => (
                  <span key={c} className="badge bg-white border border-primary-200 text-ink"><CropName name={c} lang={lang} /></span>
                ))}
              </div>
            </div>

            <p className="mt-5 text-xs text-muted flex items-start gap-1.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              This is general guidance, not a prescription. Confirm the dose and method with your soil test report and
              local Krishi Vigyan Kendra before applying.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
