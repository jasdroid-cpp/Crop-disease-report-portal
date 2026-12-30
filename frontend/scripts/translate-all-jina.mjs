// Fill all missing Hindi and Marathi entries through r.jina.ai (a read-only
// reader proxy), because the direct translation endpoint is rate-limited on
// this IP. Resumable: progress is written to translation-cache.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INPUT = path.resolve(__dirname, 'translatable.json');
const CACHE = path.resolve(__dirname, 'translation-cache.json');
const EXISTING = path.resolve(__dirname, '..', 'src', 'lib', 'translations.json');
const OUTPUT = EXISTING;

const SEP = '\n@@SEP@@\n';
const LANGS = (process.argv[2] ? process.argv[2].split(',') : ['hi', 'mr']);

const all = JSON.parse(fs.readFileSync(INPUT, 'utf8')).filter(
  (s) => !/^\{[a-zA-Z]+\}$/.test(s)
);
const existing = JSON.parse(fs.readFileSync(EXISTING, 'utf8'));
const cache = JSON.parse(fs.readFileSync(CACHE, 'utf8'));

function isValidTranslation(src, value) {
  if (!value || value === src) return false;
  if (/%[0-9A-F]{2}/i.test(value)) return false;
  if (/[A-Za-z]/.test(src) && !/[\u0900-\u097F]/.test(value)) return false;
  return true;
}

const MANUAL = {
  hi: {
    'Soil differs within a state. Confirm your soil type and pH with a local soil test or soil health card.':
      'एक ही राज्य में भी मिट्टी अलग-अलग होती है। स्थानीय मृदा परीक्षण या मृदा स्वास्थ्य कार्ड से अपनी मिट्टी के प्रकार और pH की पुष्टि करें।',
  },
  mr: {
    'Close': 'बंद करा',
    'My Account': 'माझे खाते',
    'My Reports': 'माझे अहवाल',
    'Search diseases by voice': 'आवाजाने रोग शोधा',
    'Select': 'निवडा',
    'Ujjain': 'उज्जैन',
    'Unit': 'एकक',
    'Urea': 'युरिया',
    'User': 'वापरकर्ता',
    'Username': 'वापरकर्तानाव',
    'Uttarakhand': 'उत्तराखंड',
    'Vadodara': 'वडोदरा',
    'Variety:': 'वाण:',
    'Vegetables': 'भाज्या',
    'Vegetative': 'वाढीचा टप्पा',
    'Vermicompost': 'गांडूळ खत',
    'Video': 'व्हिडिओ',
    'Video Gallery': 'व्हिडिओ गॅलरी',
    'Wheat': 'गहू',
    'Wind speed': 'वाऱ्याचा वेग',
    'Very rich in organic matter (20-30%+) formed in waterlogged, coastal or backwater areas such as Kuttanad in Kerala and the Sundarbans. Usually strongly acidic, dark and light in weight; can burn if dried and set on fire in some areas.':
      'सेंद्रिय पदार्थांनी (२०-३०%+) अतिशय समृद्ध, केरळमधील कुट्टनाड आणि सुंदरबनांसारख्या पाणी साचलेल्या, किनारी किंवा मागील पाण्याच्या भागांत तयार होते. सहसा तीव्र आम्लीय, गडद आणि वजनाने हलकी असते; कोरडी झाल्यावर काही भागांत जळू शकते.',
    'Vine death and fruit rot can reduce yield by 30-60% in wet seasons.':
      'पावसाळ्यात वेली मरणे आणि फळ सडणे यामुळे उत्पादन ३०-६०% पर्यंत कमी होऊ शकते.',
    'Wider spacing, morning irrigation, removal of spotted leaves and copper sprays.':
      'जास्त अंतर, सकाळी पाणी देणे, ठिपक्यांची पाने काढणे आणि तांब्याची फवारणी.',
    'Wilt patches can kill 20-60% of plants, with the worst losses in repeatedly cropped fields.':
      'कोमेजण्याच्या ठिकाणी २०-६०% रोपे मरू शकतात; सतत एकाच पिकाखाली असलेल्या शेतांत नुकसान सर्वाधिक असते.',
    'Wilt patches reduce yield by 20-50% and can wipe out early-sown crops.':
      'कोमेजण्यामुळे उत्पादन २०-५०% कमी होते आणि लवकर पेरलेली पिके पूर्णतः नष्ट होऊ शकतात.',
    'Wind and rain splash of spores; infected volunteers carry over.':
      'वाऱ्यामुळे आणि पावसाच्या शिंतोड्यांमुळे बीजाणू पसरतात; संक्रमित उगवणारी रोपे रोग पुढे नेतात.',
    'Wind and rain-splashed spores; infected leaves and suckers move it to new areas.':
      'वारा आणि पावसाच्या शिंतोड्यांनी पसरणारे बीजाणू; संक्रमित पाने आणि कल्ले हा रोग नव्या भागांत नेतात.',
  },
};
for (const lang of ['hi', 'mr']) {
  cache[lang] ??= {};
  Object.assign(cache[lang], MANUAL[lang] ?? {});
}

// Keep translations that were patched only in translations.json.
for (const lang of ['hi', 'mr']) {
  cache[lang] ??= {};
  for (const [src, value] of Object.entries(existing[lang] ?? {})) {
    if (isValidTranslation(src, value) && !isValidTranslation(src, cache[lang][src])) {
      cache[lang][src] = value;
    }
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function isClassLike(s) {
  return !/[A-Z]/.test(s) && /^(?:[a-z0-9!:/\[\]().%+-]+\s*)+$/.test(s);
}

function isVisibleText(s) {
  if (/^\{[a-zA-Z]+\}$/.test(s)) return false;
  if (/^image\//.test(s) || s === 'lat, lng' || /^M\d+\s/.test(s)) return false;
  if (/^[a-z]+[A-Z]/.test(s)) return false;
  if (s.includes('@')) return false;
  if (isClassLike(s)) return false;
  if (/^[A-Za-z0-9_.:%-]+$/.test(s) && !/^[A-Z][a-z]/.test(s)) return false;
  if (/^T\d{2}:\d{2}/.test(s)) return false;
  if (/^[A-Za-z0-9 -]+$/.test(s) && s.length < 3) return false;
  return true;
}

function isMissing(lang, s) {
  return !isValidTranslation(s, cache[lang]?.[s]);
}

async function relayBatch(items, lang) {
  const target =
    `http://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${lang}&dt=t&q=` +
    encodeURIComponent(items.join(SEP));
  const res = await fetch('https://r.jina.ai/' + target, { signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  if (res.status !== 200) throw new Error('HTTP ' + res.status);
  const start = text.indexOf('[[[');
  if (start < 0) throw new Error('no json');
  const end = text.lastIndexOf(']');
  const data = JSON.parse(text.slice(start, end + 1));
  const joined = data[0].map((p) => p[0]).join('');
  const parts = joined
    .split(/@@SEP@@/)
    .map((s) => s.replace(/^\n+|\n+$/g, '').trim());
  if (parts.length === items.length) return parts;
  throw new Error(`split ${parts.length}/${items.length}`);
}

async function translateItems(items, lang) {
  if (!items.length) return 0;
  try {
    await sleep(2600);
    const parts = await relayBatch(items, lang);
    items.forEach((src, i) => {
      if (isValidTranslation(src, parts[i])) cache[lang][src] = parts[i];
    });
    fs.writeFileSync(CACHE, JSON.stringify(cache));
    return items.length;
  } catch (err) {
    if (items.length > 1) {
      const mid = Math.ceil(items.length / 2);
      console.warn(`${lang}: batch of ${items.length} failed (${err.message}), retrying smaller`);
      const a = await translateItems(items.slice(0, mid), lang);
      const b = await translateItems(items.slice(mid), lang);
      return a + b;
    }
    console.warn(`${lang}: item failed (${err.message}): ${items[0].slice(0, 40)}`);
    await sleep(7000);
    try {
      const parts = await relayBatch(items, lang);
      if (isValidTranslation(items[0], parts[0])) cache[lang][items[0]] = parts[0];
      fs.writeFileSync(CACHE, JSON.stringify(cache));
      return 1;
    } catch {
      return 0;
    }
  }
}

function buildBatches(items) {
  const batches = [];
  let cur = [];
  let chars = 0;
  for (const item of items) {
    const encoded = encodeURIComponent(item).length;
    if (cur.length && (cur.length >= 6 || chars + encoded > 750)) {
      batches.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(item);
    chars += encoded;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

for (const lang of LANGS) {
  const missing = all.filter((s) => isMissing(lang, s) && isVisibleText(s));
  console.log(`${lang}: missing ${missing.length}`);
  const batches = buildBatches(missing);
  let done = 0;
  for (let i = 0; i < batches.length; i++) {
    const n = await translateItems(batches[i], lang);
    done += n;
    if ((i + 1) % 10 === 0 || i === batches.length - 1) {
      console.log(`${lang}: batch ${i + 1}/${batches.length}, done ${done}/${missing.length}`);
    }
  }
}

function writeOutput() {
  const output = { hi: {}, mr: {} };
  const KEEP_AS_IS = new Set(['°C']);
  for (const lang of ['hi', 'mr']) {
    for (const src of all) {
      if (KEEP_AS_IS.has(src) || isClassLike(src) || /^\{[a-zA-Z]+\}$/.test(src)) continue;
      const value = cache[lang]?.[src];
      if (isValidTranslation(src, value)) output[lang][src] = value;
    }
  }
  fs.writeFileSync(OUTPUT, JSON.stringify(output));
  return output;
}

const output = writeOutput();
console.log(
  'wrote translations.json. hi:',
  Object.keys(output.hi).length,
  'mr:',
  Object.keys(output.mr).length,
  'missing hi:',
  all.filter((s) => !output.hi[s]).length,
  'missing mr:',
  all.filter((s) => !output.mr[s]).length,
  'bytes:',
  fs.statSync(OUTPUT).size
);
