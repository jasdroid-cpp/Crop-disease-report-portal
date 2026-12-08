// Instant crop disease screening.
//
// Everything here runs locally in the browser: the uploaded photo (or a
// frame of the uploaded video) is sampled on a canvas, the visible symptoms
// are measured as colour/lesion statistics, and those measurements are
// matched against the site's own disease knowledge base. No server round
// trip, no review queue, no approval step - the farmer gets a full report
// in a fraction of a second.

import { CROPS, DISEASES, type Disease } from '@/data/knowledge';

export interface MediaMetrics {
  green: number;
  yellow: number;
  brown: number;
  dark: number;
  white: number;
  orange: number;
  purple: number;
  lesionDensity: number;
  affected: number;
  healthScore: number;
  frames: number;
}

export interface DiagnosisAlternate {
  name: string;
  type: string;
  confidence: number;
  reason: string;
}

export interface CropDiagnosis {
  cropName: string;
  cropId?: string;
  cropImage?: string;
  metrics: MediaMetrics;
  severity: 'Low' | 'Moderate' | 'High' | 'Severe';
  healthScore: number;
  headline: string;
  confidence: number;
  isFallback: boolean;
  primary: {
    name: string;
    type: string;
    symptoms: string;
    causes: string;
    prevention: string;
    waterManagement: string;
    nextSteps: string;
  };
  findings: string[];
  immediateActions: string[];
  organic: string[];
  chemical: string[];
  monitoring: string[];
  alternates: DiagnosisAlternate[];
  generatedAt: string;
  elapsedMs: number;
}

/* ------------------------------------------------------------------ */
/* Image / video analysis                                              */
/* ------------------------------------------------------------------ */

const SAMPLE = 180;
const GRID = 24;

interface Accumulator {
  green: number;
  yellow: number;
  brown: number;
  dark: number;
  white: number;
  orange: number;
  purple: number;
  leaf: number;
  lesionCells: number;
  frames: number;
}

const emptyAccumulator = (): Accumulator => ({
  green: 0,
  yellow: 0,
  brown: 0,
  dark: 0,
  white: 0,
  orange: 0,
  purple: 0,
  leaf: 0,
  lesionCells: 0,
  frames: 0,
});

type PixelClass =
  | 'green'
  | 'yellow'
  | 'brown'
  | 'dark'
  | 'white'
  | 'orange'
  | 'purple'
  | 'none';

function classify(r: number, g: number, b: number): PixelClass {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const value = max / 255;
  const delta = max - min;
  const saturation = max === 0 ? 0 : delta / max;

  let hue = 0;
  if (delta !== 0) {
    if (max === r) hue = 60 * (((g - b) / delta) % 6);
    else if (max === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
  }
  if (hue < 0) hue += 360;

  // Near-black pixels are lesions, shadow or deep rot.
  if (value < 0.16) return 'dark';

  // Grey / white pixels: powdery coating, sporulation, sky or concrete.
  if (saturation < 0.12) {
    if (value > 0.72) return 'white';
    return 'none';
  }

  if (hue >= 70 && hue < 168) return 'green';
  if (hue >= 45 && hue < 70) return 'yellow';

  if (hue >= 20 && hue < 45) {
    // Only bright saturated orange reads as rust pustules. Dull browns and
    // tans are necrotic (dead, dry) tissue.
    return saturation > 0.62 && value > 0.6 ? 'orange' : 'brown';
  }

  if (hue < 20 || hue >= 340) {
    return saturation > 0.35 && value < 0.45 ? 'purple' : 'brown';
  }

  if (hue >= 250 && hue < 340) return 'purple';

  return 'none';
}

function sampleCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  acc: Accumulator
) {
  const data = ctx.getImageData(0, 0, width, height).data;

  const cells = new Float32Array(GRID * GRID);
  const cellLeaf = new Float32Array(GRID * GRID);
  const cellLesion = new Float32Array(GRID * GRID);
  const cellGreen = new Float32Array(GRID * GRID);

  const centreX = width / 2;
  const centreY = height / 2;
  const maxDistance = Math.hypot(centreX, centreY) || 1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const alpha = data[index + 3];

      if (alpha < 40) continue;

      const cls = classify(data[index], data[index + 1], data[index + 2]);

      if (cls === 'none') continue;

      // The affected part of a leaf is normally in the middle of the photo,
      // so centre pixels count up to twice as much as corner pixels.
      const distance = Math.hypot(x - centreX, y - centreY) / maxDistance;
      const weight = 1 + (1 - distance);

      acc[cls] += weight;
      acc.leaf += weight;

      const cell =
        Math.min(GRID - 1, Math.floor((y / height) * GRID)) * GRID +
        Math.min(GRID - 1, Math.floor((x / width) * GRID));

      cells[cell] += weight;
      cellLeaf[cell] += 1;

      if (cls === 'green') cellGreen[cell] += 1;
      if (cls === 'brown' || cls === 'dark' || cls === 'orange' || cls === 'purple') {
        cellLesion[cell] += 1;
      }
    }
  }

  // Spot patterns: a lesion patch that is surrounded by healthy green tissue
  // is much more diagnostic than a large continuous patch of dead leaf.
  for (let gy = 0; gy < GRID; gy += 1) {
    for (let gx = 0; gx < GRID; gx += 1) {
      const cell = gy * GRID + gx;
      const total = cellLeaf[cell];
      if (total < 3) continue;

      const lesionShare = cellLesion[cell] / total;
      if (lesionShare < 0.35) continue;

      let greenNeighbours = 0;
      let neighbours = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = gx + dx;
          const ny = gy + dy;
          if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
          const n = ny * GRID + nx;
          if (cellLeaf[n] < 3) continue;
          neighbours += 1;
          if (cellGreen[n] / cellLeaf[n] > 0.5) greenNeighbours += 1;
        }
      }

      if (neighbours > 0 && greenNeighbours / neighbours >= 0.4) {
        acc.lesionCells += 1;
      }
    }
  }

  acc.frames += 1;
}

function accToMetrics(acc: Accumulator): MediaMetrics {
  const leaf = acc.leaf || 1;
  const green = acc.green / leaf;
  const yellow = acc.yellow / leaf;
  const brown = acc.brown / leaf;
  const dark = acc.dark / leaf;
  const white = acc.white / leaf;
  const orange = acc.orange / leaf;
  const purple = acc.purple / leaf;
  const affected = Math.min(1, yellow + brown + dark + white + orange + purple);

  return {
    green,
    yellow,
    brown,
    dark,
    white,
    orange,
    purple,
    lesionDensity: acc.lesionCells / (GRID * GRID),
    affected,
    healthScore: Math.round(Math.max(0, Math.min(100, 100 * green))),
    frames: acc.frames,
  };
}

function mergeMetrics(list: MediaMetrics[]): MediaMetrics {
  if (list.length === 0) {
    return {
      green: 0,
      yellow: 0,
      brown: 0,
      dark: 0,
      white: 0,
      orange: 0,
      purple: 0,
      lesionDensity: 0,
      affected: 0,
      healthScore: 0,
      frames: 0,
    };
  }

  const sum = (pick: (m: MediaMetrics) => number) =>
    list.reduce((total, m) => total + pick(m), 0) / list.length;

  return {
    green: sum((m) => m.green),
    yellow: sum((m) => m.yellow),
    brown: sum((m) => m.brown),
    dark: sum((m) => m.dark),
    white: sum((m) => m.white),
    orange: sum((m) => m.orange),
    purple: sum((m) => m.purple),
    lesionDensity: sum((m) => m.lesionDensity),
    affected: sum((m) => m.affected),
    healthScore: Math.round(sum((m) => m.healthScore)),
    frames: list[list.length - 1].frames || list.length,
  };
}

function drawFrame(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number
): ImageData | null {
  if (!sourceWidth || !sourceHeight) return null;

  const canvas = document.createElement('canvas');
  const scale = SAMPLE / Math.max(sourceWidth, sourceHeight);
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function videoSeek(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      video.removeEventListener('seeked', done);
      clearTimeout(timer);
      resolve();
    };

    const timer = setTimeout(done, 3000);
    video.addEventListener('seeked', done);
    video.currentTime = time;
  });
}

async function analyzeVideo(file: File): Promise<MediaMetrics> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');

  try {
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('That video could not be read in time.')),
        15000
      );

      video.onloadeddata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('That video format could not be decoded.'));
      };
    });

    const duration = Number.isFinite(video.duration) ? video.duration : 2;
    const safeDuration = Math.max(duration, 0.5);
    const times = [
      Math.min(0.05, safeDuration / 4),
      safeDuration * 0.35,
      safeDuration * 0.7,
    ];

    const metrics: MediaMetrics[] = [];

    for (const time of times) {
      await videoSeek(video, Math.min(time, Math.max(safeDuration - 0.1, 0)));
      const frame = drawFrame(video, video.videoWidth, video.videoHeight);
      if (!frame) continue;

      const accumulator = emptyAccumulator();
      // drawFrame already scaled the video onto an offscreen canvas; replay
      // the same pixels through the sampler.
      const canvas = document.createElement('canvas');
      canvas.width = frame.width;
      canvas.height = frame.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.putImageData(frame, 0, 0);
      sampleCanvas(ctx, frame.width, frame.height, accumulator);
      metrics.push(accToMetrics(accumulator));
    }

    if (metrics.length === 0) {
      throw new Error('No usable frame was found in that video.');
    }

    return mergeMetrics(metrics);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

async function analyzeImage(file: File): Promise<MediaMetrics> {
  let bitmap: ImageBitmap | null = null;

  try {
    bitmap = await createImageBitmap(file);
    const frame = drawFrame(bitmap, bitmap.width, bitmap.height);
    if (!frame) throw new Error('That photo could not be read.');

    const accumulator = emptyAccumulator();
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');
    ctx.putImageData(frame, 0, 0);
    sampleCanvas(ctx, frame.width, frame.height, accumulator);

    return accToMetrics(accumulator);
  } finally {
    bitmap?.close();
  }
}

export async function analyzeMedia(file: File): Promise<MediaMetrics> {
  if (file.type.startsWith('video/')) {
    return analyzeVideo(file);
  }
  return analyzeImage(file);
}

/* ------------------------------------------------------------------ */
/* Matching against the disease knowledge base                         */
/* ------------------------------------------------------------------ */

const SYNONYM_MAP: Record<string, string> = {
  yellowing: 'yellow',
  yellow: 'yellow',
  chlorosis: 'yellow',
  pale: 'yellow',
  brown: 'brown',
  tan: 'brown',
  necrotic: 'brown',
  necrosis: 'brown',
  dried: 'brown',
  dead: 'brown',
  black: 'dark',
  dark: 'dark',
  sooty: 'dark',
  charcoal: 'dark',
  white: 'white',
  grey: 'white',
  gray: 'white',
  powdery: 'white',
  mildew: 'white',
  ash: 'white',
  orange: 'orange',
  rust: 'orange',
  purple: 'purple',
  violet: 'purple',
  spot: 'lesion',
  spots: 'lesion',
  lesion: 'lesion',
  lesions: 'lesion',
  blotch: 'lesion',
  speck: 'lesion',
  target: 'lesion',
  concentric: 'lesion',
  ring: 'lesion',
  wilt: 'wilt',
  wilting: 'wilt',
  droop: 'wilt',
  drooping: 'wilt',
  curl: 'curl',
  curling: 'curl',
  mosaic: 'curl',
  mottle: 'curl',
  mottling: 'curl',
  stunted: 'curl',
  stunting: 'curl',
  rot: 'rot',
  rotting: 'rot',
  soft: 'rot',
};

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'from', 'that', 'this', 'are', 'has', 'have', 'its',
  'been', 'were', 'was', 'for', 'may', 'can', 'also', 'into', 'than', 'then',
  'over', 'some', 'very', 'more', 'most', 'when', 'they', 'them', 'their',
  'which', 'will', 'not', 'more', 'other', 'appear', 'appears', 'become',
  'becomes', 'leaves', 'leaf', 'plant', 'plants', 'crop', 'field',
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function signalScore(metric: MediaMetrics, signal: string): number {
  switch (signal) {
    case 'yellow':
      return metric.yellow;
    case 'brown':
      return metric.brown;
    case 'dark':
      return metric.dark;
    case 'white':
      return metric.white;
    case 'orange':
      return metric.orange;
    case 'purple':
      return metric.purple;
    case 'lesion':
      return Math.min(1, metric.lesionDensity * 2.2);
    case 'wilt':
      return Math.min(1, metric.affected * 1.4);
    case 'curl':
      return Math.min(1, metric.yellow * 0.7 + metric.affected * 0.5);
    case 'rot':
      return Math.min(1, metric.brown * 0.6 + metric.dark * 0.6);
    default:
      return 0;
  }
}

interface Scored {
  disease: Disease;
  score: number;
  visual: number;
  text: number;
}

function scoreDisease(
  disease: Disease,
  metrics: MediaMetrics,
  noteTokens: Set<string>
): Scored {
  const symptomSignals = new Set<string>();
  tokens(`${disease.name} ${disease.symptoms}`).forEach((word) => {
    const signal = SYNONYM_MAP[word];
    if (signal) symptomSignals.add(signal);
  });

  let visualTotal = 0;
  symptomSignals.forEach((signal) => {
    visualTotal += signalScore(metrics, signal);
  });
  const visual = symptomSignals.size > 0 ? visualTotal / symptomSignals.size : 0;

  const diseaseWords = tokens(`${disease.name} ${disease.symptoms} ${disease.causes}`);
  const unique = new Set(diseaseWords);
  let hits = 0;
  noteTokens.forEach((word) => {
    if (unique.has(word)) hits += 1;
  });
  const text = Math.min(1, hits / 4);

  // A plant virus rarely produces necrosis alone, while powdery mildew almost
  // always shows pale grey-white growth - small structural priors.
  let prior = 0;
  if (disease.type === 'Viral' && metrics.yellow > 0.08) prior += 0.4;
  if (disease.type === 'Bacterial' && metrics.dark > 0.04) prior += 0.3;
  if (disease.type === 'Fungal' && (metrics.brown > 0.05 || metrics.orange > 0.02)) prior += 0.3;

  const score = visual * 0.55 + text * 0.33 + prior * 0.12;

  return { disease, score, visual, text };
}

function cropCategoryOf(cropName: string): string | undefined {
  const crop = CROPS.find(
    (c) =>
      c.name === cropName ||
      c.name.replace(/ \(.*\)/, '').toLowerCase() === cropName.replace(/ \(.*\)/, '').toLowerCase()
  );
  return crop?.category;
}

function cropsFor(cropName: string): Disease[] {
  const bare = cropName.replace(/ \(.*\)/, '').trim().toLowerCase();

  const exact = DISEASES.filter(
    (d) => d.crop.toLowerCase() === cropName.toLowerCase()
  );
  if (exact.length > 0) return exact;

  const loose = DISEASES.filter(
    (d) =>
      d.crop.replace(/ \(.*\)/, '').trim().toLowerCase() === bare ||
      d.name.toLowerCase().includes(bare)
  );
  if (loose.length > 0) return loose;

  const category = cropCategoryOf(cropName);
  return category ? DISEASES.filter((d) => d.category === category) : [];
}

/* ------------------------------------------------------------------ */
/* Report text                                                         */
/* ------------------------------------------------------------------ */

const percent = (value: number) => `${Math.round(value * 100)}%`;

function severityOf(metrics: MediaMetrics): CropDiagnosis['severity'] {
  const affected = metrics.affected;
  if (affected >= 0.45) return 'Severe';
  if (affected >= 0.25) return 'High';
  if (affected >= 0.1) return 'Moderate';
  return 'Low';
}

function buildFindings(metrics: MediaMetrics): string[] {
  const findings: string[] = [];

  findings.push(
    `Healthy green tissue: ${percent(metrics.green)} of the sampled plant area.`
  );

  if (metrics.yellow > 0.03) {
    findings.push(
      `Yellowing (chlorosis): ${percent(metrics.yellow)} - chlorophyll is breaking down, which points to infection, nutrient stress or waterlogging.`
    );
  }
  if (metrics.brown > 0.03) {
    findings.push(
      `Brown / necrotic patches: ${percent(metrics.brown)} - dead dry tissue, the classic footprint of fungal or bacterial lesions.`
    );
  }
  if (metrics.dark > 0.02) {
    findings.push(
      `Dark / black lesions: ${percent(metrics.dark)} - water-soaked or sunken spots that often carry pathogen spores.`
    );
  }
  if (metrics.white > 0.02) {
    findings.push(
      `Pale grey-white coating: ${percent(metrics.white)} - possible powdery mildew growth, sporulation or spray residue.`
    );
  }
  if (metrics.orange > 0.01) {
    findings.push(
      `Orange / rust-coloured pustules: ${percent(metrics.orange)} - typical of rust fungi or severe nutrient burn.`
    );
  }
  if (metrics.purple > 0.01) {
    findings.push(
      `Purple / violet-black discolouration: ${percent(metrics.purple)} - common in blight, purple blotch and cold-stressed tissue.`
    );
  }

  if (metrics.lesionDensity > 0.03) {
    findings.push(
      `Spot pattern: lesions cover ${percent(metrics.lesionDensity)} of the sampled area while healthy tissue remains between them - this scattered spot/blight pattern is strongly consistent with an infectious leaf disease.`
    );
  } else if (metrics.affected > 0.2) {
    findings.push(
      'Damage appears as large continuous patches rather than scattered spots, which can also mean root, water or nutrient problems rather than a leaf infection.'
    );
  }

  if (metrics.frames > 1) {
    findings.push(
      `Analyzed ${metrics.frames} frames from your video so the result reflects the whole sample, not a single blurry moment.`
    );
  }

  return findings;
}

function buildImmediateActions(
  type: string,
  severity: CropDiagnosis['severity']
): string[] {
  const actions: string[] = [
    'Remove and destroy the worst affected leaves or plants today - burn or bury them, never add them to compost or leave them at the field edge.',
    'Stop overhead watering and sprinklers. Water only at the base, early in the morning, so leaves stay dry overnight.',
    'Open up the canopy: remove lower leaves touching the soil, stake or prune overcrowded plants and widen spacing so air moves through the crop.',
  ];

  if (type === 'Viral') {
    actions.push(
      'Uproot every plant showing curling, mottling or stunting - there is no cure for a virus, and leaving it in place keeps the vector population breeding.',
      'Hang yellow sticky traps at canopy height (8-10 per acre) and check the underside of leaves for whitefly or aphids, which spread the virus.'
    );
  } else if (type === 'Bacterial') {
    actions.push(
      'Do not work in the field while the foliage is wet - bacteria spread on hands, tools and splashing water.',
      'Disinfect secateurs and tools with 1% bleach or spirit between plants, and mark the boundary of the affected block.'
    );
  } else if (type === 'Fungal') {
    actions.push(
      'Avoid evening irrigation and dense shade - fungal spores need 6+ hours of leaf wetness to germinate.',
      'Remove fallen leaves around the base, then mulch with clean straw so soil spores cannot splash back onto the leaves.'
    );
  } else {
    actions.push(
      'Check soil moisture 10 cm deep and the leaf underside for insects before treating - nutrient or water stress often mimics disease.',
      'Collect a soil or leaf sample if the pattern follows rows, low spots or the field edge, which usually signals a soil or irrigation problem.'
    );
  }

  if (severity === 'High' || severity === 'Severe') {
    actions.unshift(
      'Act within 24 hours: at this level of damage the disease can spread through the whole block within a week.'
    );
  }

  return actions;
}

function buildOrganic(type: string): string[] {
  if (type === 'Viral') {
    return [
      'Neem oil 3-5 ml per litre with a few drops of sticker, sprayed in the evening every 7 days, suppresses whitefly and aphid vectors.',
      'Install 40-50 mesh insect-proof net on nursery beds and use yellow sticky traps to bring the vector population down before it spreads.',
      'Spray milk or buttermilk solution (1 part in 10 parts water) weekly - it slows viral spread in many vegetable crops, though it is not a cure.'
    ];
  }

  if (type === 'Bacterial') {
    return [
      'Copper oxychloride 50% WP at 3 g per litre (or Bordeaux mixture 1%) as a protective cover spray on unaffected leaves.',
      'Cow-urine extract with garlic and chilli (5%) sprayed in the early morning reduces bacterial leaf spot pressure.',
      'Trichoderma viride or Pseudomonas fluorescens soil drench (5 g per litre) strengthens root defences and outcompetes soil bacteria.'
    ];
  }

  if (type === 'Fungal') {
    return [
      'Neem oil 3-5 ml per litre or a garlic-chilli extract every 7 days, alternating products so the fungus does not adapt.',
      'Trichoderma viride 5 g per litre as a soil drench and Pseudomonas fluorescens spray (5 g per litre) on the foliage.',
      'Milk spray (1 part milk to 9 parts water) weekly is effective against powdery mildew, and 1% Bordeaux mixture against leaf spots.'
    ];
  }

  return [
    'Correct nutrition first: 19:19:19 at 2 g per litre as a foliar spray if growth is pale, plus a micronutrient mix if the yellowing sits between the veins.',
    'Jeevamrut or well-rotted farmyard manure slurry improves soil biology and helps plants recover from stress.',
    'Seaweed extract or humic acid spray every 10 days reduces transplant and stress-related damage.'
  ];
}

function buildChemical(type: string): string[] {
  if (type === 'Viral') {
    return [
      'No chemical cures a virus. Vector control is the only chemical tool: Imidacloprid 17.8% SL at 0.3 ml per litre or Thiamethoxam 25% WG at 0.2 g per litre, rotated so resistance does not build.',
      'Follow the label dose exactly and observe the pre-harvest interval printed on the pack.',
      'Destroy infected plants before spraying - spraying a virus-infected plant wastes both money and the chemical.'
    ];
  }

  if (type === 'Bacterial') {
    return [
      'Copper oxychloride 50% WP at 3 g per litre plus Streptocycline at 0.5 g per 10 litres, where that combination is locally registered.',
      'Spray in the early morning or evening and repeat after 10 days only if new lesions are still appearing.',
      'Do not mix copper with acidic products, and respect the pre-harvest interval on the label.'
    ];
  }

  if (type === 'Fungal') {
    return [
      'Protectant: Mancozeb 75% WP at 2-2.5 g per litre or Chlorothalonil 75% WP at 2 g per litre, covering both leaf surfaces.',
      'Systemic (rotate after one spray): Azoxystrobin 23% SC at 1 ml per litre, Propiconazole 25% EC at 1 ml per litre, or Hexaconazole 5% EC at 1 ml per litre.',
      'Always follow the label dose, wear a mask and gloves, and respect the pre-harvest interval - do not spray within the window stated on the pack.'
    ];
  }

  return [
    'No pesticide is recommended until the cause is confirmed - a wrong spray adds cost and can make the disorder worse.',
    'If a leaf spot is confirmed later, use Chlorothalonil 75% WP at 2 g per litre as a protective spray only.',
    'Get a soil test before applying any corrective fertilizer so the dose is based on measured nutrient status.'
  ];
}

function buildMonitoring(severity: CropDiagnosis['severity']): string[] {
  const items = [
    'Re-scan the same leaves in 48 hours and again after 7 days, at the same time of day and from the same angle, so you can actually compare.',
    'Note the percentage of infected plants in three random spots: if it climbs above 30% within a week, the block needs urgent intervention.',
    'Record every spray date, product and dose in one notebook - this is what a local extension officer needs to help you if the problem persists.'
  ];

  if (severity === 'Severe') {
    items.unshift(
      'Treat this as an outbreak: isolate the affected block from irrigating water running into healthy rows, and show the scan to your local KVK or agriculture officer today.'
    );
  }

  return items;
}

function primaryFromDisease(disease: Disease) {
  return {
    name: disease.name,
    type: disease.type,
    symptoms: disease.symptoms,
    causes: disease.causes,
    prevention: disease.prevention,
    waterManagement: disease.waterManagement,
    nextSteps: disease.nextSteps,
  };
}

function fallbackPrimary(metrics: MediaMetrics) {
  if (metrics.yellow > metrics.brown && metrics.yellow > 0.12) {
    return {
      name: 'Nutrient deficiency or water stress (chlorosis)',
      type: 'Other Disorder',
      symptoms:
        'Leaves lose their green colour evenly or between the veins, growth slows down and the oldest leaves go pale first.',
      causes:
        'Nitrogen, iron or zinc shortage, waterlogging in the root zone, or salt buildup after heavy fertilizer use. Roots that stay wet stop taking up nutrients.',
      prevention:
        'Apply a balanced fertilizer based on a soil test, add organic matter, keep the field well drained and never top-dress without checking soil moisture first.',
      waterManagement:
        'Water deeply but less often; if the field is waterlogged, open a drainage channel and let the root zone breathe before the next irrigation.',
      nextSteps:
        'Compare a pale leaf with a healthy one, check soil moisture at 10 cm depth, and use a foliar micronutrient spray while the soil problem is corrected.',
    };
  }

  if (metrics.brown + metrics.dark > 0.12) {
    return {
      name: 'Leaf spot / blight complex (fungal or bacterial)',
      type: 'Fungal',
      symptoms:
        'Dead brown or black patches with dry edges on the leaves, which may merge into larger blighted areas and spread upward through the canopy.',
      causes:
        'Fungal or bacterial leaf pathogens that build up in plant debris, splash onto leaves from the soil and spread fastest in warm, humid, dense canopies.',
      prevention:
        'Rotate crops, remove crop debris after harvest, use certified seed, avoid overhead irrigation and keep plant spacing wide enough for air movement.',
      waterManagement:
        'Water at the base in the morning only. Drip irrigation and plastic or straw mulch stop spores splashing back onto the leaves.',
      nextSteps:
        'Remove the worst leaves, then take a second photo of the underside in 48 hours to confirm whether the lesion is spreading before buying a chemical.',
    };
  }

  return {
    name: 'Early-stage stress - no clear disease pattern yet',
    type: 'Other Disorder',
    symptoms:
      'Only minor discolouration is visible so far. The image does not show the clear lesion, coating or mosaic patterns needed to name a disease.',
    causes:
      'Possible early infection, light nutrient stress, heat or water shock, spray burn, or simply a photo taken too far from the affected part.',
    prevention:
      'Keep scanning weekly, keep the canopy clean and well ventilated, and record any recent spray, fertilizer or weather event that preceded the change.',
    waterManagement:
      'Keep moisture even - deep morning irrigation, no standing water, no dry-wet swings.',
    nextSteps:
      'Take a close-up of a single affected leaf with the camera about 20 cm away, filling the frame, and scan again for a sharper result.',
  };
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export interface DiagnoseInput {
  cropName: string;
  notes?: string;
  metrics: MediaMetrics;
  /** Real scan time (media analysis included), measured by the caller. */
  elapsedMs?: number;
}

export function diagnoseCrop({
  cropName,
  notes = '',
  metrics,
  elapsedMs,
}: DiagnoseInput): CropDiagnosis {
  const started = performance.now();

  const noteTokens = new Set(tokens(notes));
  const pool = cropsFor(cropName);
  const scored = pool
    .map((disease) => scoreDisease(disease, metrics, noteTokens))
    .sort((a, b) => b.score - a.score);

  const severity = severityOf(metrics);
  const healthScore = Math.round(
    Math.max(0, Math.min(100, 100 - metrics.affected * 100))
  );

  const top = scored[0];
  const meaningful = top && top.score > 0.04;

  const primary = meaningful ? primaryFromDisease(top.disease) : fallbackPrimary(metrics);

  const firstConfidence = meaningful
    ? Math.round(
        Math.max(
          42,
          Math.min(94, 46 + top.score * 68 + Math.min(metrics.affected, 0.6) * 22)
        )
      )
    : Math.round(Math.max(35, Math.min(70, 40 + metrics.affected * 60)));

  const alternates: DiagnosisAlternate[] = meaningful
    ? scored
        .slice(1, 3)
        .filter((item) => item.score > 0.02)
        .map((item, index) => ({
          name: item.disease.name,
          type: item.disease.type,
          confidence: Math.max(
            20,
            Math.min(firstConfidence - 12 - index * 8, Math.round(42 + item.score * 60))
          ),
          reason:
            item.text > 0.2
              ? 'Matches several symptoms you described.'
              : 'Shares a similar visual pattern in this crop.',
        }))
    : [];

  const headline = meaningful
    ? `${primary.name} is the most likely cause of the damage in your ${cropName}.`
    : `${cropName}: damage is visible but the pattern is not specific enough to name a single disease yet.`;

  const findings = buildFindings(metrics);
  const crop = CROPS.find(
    (c) =>
      c.name === cropName ||
      c.name.replace(/ \(.*\)/, '').toLowerCase() ===
        cropName.replace(/ \(.*\)/, '').toLowerCase()
  );

  return {
    cropName,
    cropId: crop?.id,
    cropImage: crop?.image,
    metrics,
    severity,
    healthScore,
    headline,
    confidence: firstConfidence,
    isFallback: !meaningful,
    primary,
    findings,
    immediateActions: buildImmediateActions(primary.type, severity),
    organic: buildOrganic(primary.type),
    chemical: buildChemical(primary.type),
    monitoring: buildMonitoring(severity),
    alternates,
    generatedAt: new Date().toISOString(),
    elapsedMs:
      elapsedMs ?? Math.max(1, Math.round(performance.now() - started)),
  };
}

export function diagnosisToText(diagnosis: CropDiagnosis): string {
  const lines = [
    `INSTANT CROP DIAGNOSIS - ${diagnosis.cropName}`,
    `Generated ${new Date(diagnosis.generatedAt).toLocaleString('en-IN')}`,
    `Most likely: ${diagnosis.primary.name} (${diagnosis.primary.type}) - ${diagnosis.confidence}% match`,
    `Severity: ${diagnosis.severity} | Crop health score: ${diagnosis.healthScore}/100`,
    '',
    'WHAT THE SCAN FOUND',
    ...diagnosis.findings.map((line) => `- ${line}`),
    '',
    'SYMPTOMS TO CONFIRM',
    diagnosis.primary.symptoms,
    '',
    'CAUSES',
    diagnosis.primary.causes,
    '',
    'ACT NOW (24-48 HOURS)',
    ...diagnosis.immediateActions.map((line, index) => `${index + 1}. ${line}`),
    '',
    'ORGANIC / BIOLOGICAL OPTIONS',
    ...diagnosis.organic.map((line) => `- ${line}`),
    '',
    'CHEMICAL OPTIONS (follow label doses)',
    ...diagnosis.chemical.map((line) => `- ${line}`),
    '',
    'WATER & FIELD MANAGEMENT',
    diagnosis.primary.waterManagement,
    '',
    'PREVENTION',
    diagnosis.primary.prevention,
    '',
    'MONITORING PLAN',
    ...diagnosis.monitoring.map((line, index) => `${index + 1}. ${line}`),
  ];

  if (diagnosis.alternates.length > 0) {
    lines.push(
      '',
      'ALSO POSSIBLE',
      ...diagnosis.alternates.map(
        (alt) => `- ${alt.name} (${alt.confidence}%) - ${alt.reason}`
      )
    );
  }

  lines.push(
    '',
    'This is an AI-assisted visual screening from your own photo or video. Confirm the diagnosis with your local KVK or agriculture officer before spending on large-area spraying.'
  );

  return lines.join('\n');
}
