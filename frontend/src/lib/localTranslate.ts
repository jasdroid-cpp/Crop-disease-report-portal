// Shared runtime translation engine.
//
// Every visible string in the app starts in English. This module turns one
// English string into the chosen language using:
//   1. an exact dictionary match (src/lib/translations.json),
//   2. runtime sentence templates with values (src/lib/translationPatterns.json),
//   3. smaller pieces: lines, " | ", comma lists and "Label: value" pairs.
//
// It is used by LocalTranslator (for all page text) and by report components
// (for generated diagnosis text), so future reports translate the same way.

import rawPatterns from './translationPatterns.json';

const PATTERNS = rawPatterns as unknown as Record<string, Record<string, string>>;

export type TranslateDictionary = Record<string, string>;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Units, symbols and plain numbers must stay as they are. Without this guard a
// separate text node such as "°C" gets translated on its own (for example to
// "सी" in Marathi) and reads as "25सी" instead of "25°C".
const UNTRANSLATABLE = /^(?:[°º]\s*[CF]?|[CF]|\d+(?:\.\d+)?(?:\s*[°º]\s*[CF]?)?|\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?)$/;

export function isUntranslatable(value: string): boolean {
  return UNTRANSLATABLE.test(value.trim());
}

export function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function splitSpace(value: string): { lead: string; core: string; trail: string } {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
  return {
    lead: match?.[1] ?? '',
    core: match?.[2] ?? value,
    trail: match?.[3] ?? '',
  };
}

// Translate one string: exact dictionary match, then runtime templates such as
// "about 7 of the next 7 days", then multi-line and "Label: value" pieces.
export function translateCore(
  source: string,
  lang: string,
  dict: TranslateDictionary,
  depth = 0
): string {
  if (lang === 'en' || !source.trim() || depth > 4) return source;
  if (isUntranslatable(source)) return source;
  const direct = dict[source];
  if (direct) return direct;

  const patterns = PATTERNS[lang] ?? {};
  for (const [template, to] of Object.entries(patterns)) {
    const parts = template.split(/\{(\d+)\}/);
    let src = '';
    for (const part of parts) {
      src += /^\d+$/.test(part) ? '(.+?)' : escapeRegExp(part);
    }
    const match = new RegExp('^' + src + '$', 's').exec(source);
    if (match) {
      return to.replace(/\{(\d+)\}/g, (_, n) => {
        const value = match[Number(n) + 1] ?? '';
        return translateCore(value, lang, dict, depth + 1);
      });
    }
  }

  if (source.includes('\n')) {
    const lines = source.split('\n').map((line) => translateCore(line, lang, dict, depth + 1));
    const joined = lines.join('\n');
    if (joined !== source) return joined;
  }

  if (source.includes(' | ')) {
    const pieces = source.split(' | ').map((piece) => translateCore(piece, lang, dict, depth + 1));
    if (pieces.some((p, i) => p !== source.split(' | ')[i])) return pieces.join(' | ');
  }

  // Lists like "Punjab, Haryana, Uttar Pradesh, Bihar +2".
  if (source.includes(', ')) {
    const parts = source.split(', ');
    const pieces = parts.map((part) => translateCore(part, lang, dict, depth + 1));
    if (pieces.some((p, i) => p !== parts[i])) return pieces.join(', ');
  }

  const colon = /^([A-Za-z][A-Za-z /()-]{1,38}):\s+(.+)$/s.exec(source);
  if (colon) {
    const label = dict[colon[1]] ?? colon[1];
    const value = translateCore(colon[2], lang, dict, depth + 1);
    if (label !== colon[1] || value !== colon[2]) return `${label}: ${value}`;
  }

  if (source.startsWith('- ')) {
    const rest = translateCore(source.slice(2), lang, dict, depth + 1);
    if (rest !== source.slice(2)) return `- ${rest}`;
  }

  // Numbered lines from copied reports: "1. Remove affected leaves".
  const numbered = /^(\d+)\.\s+(.+)$/s.exec(source);
  if (numbered) {
    const rest = translateCore(numbered[2], lang, dict, depth + 1);
    if (rest !== numbered[2]) return `${numbered[1]}. ${rest}`;
  }

  return source;
}

// Translate a full string and keep its leading/trailing whitespace.
export function translateValue(
  source: string,
  lang: string,
  dict: TranslateDictionary
): string {
  const { lead, core, trail } = splitSpace(source);
  const key = normalizeText(core);
  if (!key || isUntranslatable(key)) return source;
  const translated = lang === 'en' ? undefined : (dict[key] ?? translateCore(key, lang, dict));
  return translated && translated !== key ? `${lead}${translated}${trail}` : source;
}

// Translate a multi-line block (for copied or downloaded report text).
export function translateBlock(
  source: string,
  lang: string,
  dict: TranslateDictionary
): string {
  if (lang === 'en') return source;
  return source
    .split('\n')
    .map((line) => translateValue(line, lang, dict))
    .join('\n');
}
