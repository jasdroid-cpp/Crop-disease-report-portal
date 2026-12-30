import { useEffect } from 'react';
import {
  getLoadedTranslations,
  loadTranslations,
  useLanguage,
  type LocalDictionary,
  type LocalTranslations,
} from '@/lib/i18n';
import rawPatterns from '@/lib/translationPatterns.json';

const PATTERNS = rawPatterns as unknown as Record<string, Record<string, string>>;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Units, symbols and plain numbers must stay as they are. Without this guard a
// separate text node such as "°C" gets translated on its own (for example to
// "सी" in Marathi) and reads as "25सी" instead of "25°C".
const UNTRANSLATABLE = /^(?:[°º]\s*[CF]?|[CF]|\d+(?:\.\d+)?(?:\s*[°º]\s*[CF]?)?|\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?)$/;

function isUntranslatable(value: string): boolean {
  return UNTRANSLATABLE.test(value.trim());
}

// Translate one string: exact dictionary match, then runtime templates such as
// "about 7 of the next 7 days", then multi-line and "Label: value" pieces.
function translateCore(source: string, lang: string, dict: LocalDictionary, depth = 0): string {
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

  return source;
}

function translateValue(source: string, lang: string, dict: LocalDictionary): string {
  const { lead, core, trail } = splitSpace(source);
  const key = norm(core);
  if (!key || isUntranslatable(key)) return source;
  const translated = lang === 'en' ? undefined : (dict[key] ?? translateCore(key, lang, dict));
  return translated && translated !== key ? `${lead}${translated}${trail}` : source;
}

// Translates every text node on the page with the local dictionary. It replaces
// the third-party Google Translate widget: nothing leaves the site at runtime
// and every page switches in one step.

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;

const SKIP_ANCESTOR = '[data-keep-original], script, style, noscript, code, pre, textarea';

// Original English text of each node we changed, so switching back to English
// or to another language always starts from the source text.
const originals = new WeakMap<Text, string>();
const lastSet = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();
const attrLastSet = new WeakMap<Element, Record<string, string>>();

function norm(value: string): string {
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

function skipped(parent: Node | null): boolean {
  if (!parent) return true;
  const el = parent.nodeType === Node.ELEMENT_NODE ? (parent as Element) : parent.parentElement;
  return !!el?.closest(SKIP_ANCESTOR);
}

function translateText(node: Text, lang: string, dict: LocalDictionary, force = false) {
  if (skipped(node.parentNode)) return;
  const raw = node.nodeValue ?? '';
  if (!raw) return;

  const previousSet = lastSet.get(node);
  const isOwnValue = previousSet !== undefined && raw === previousSet;
  if (isOwnValue && !force) return;

  // React changed the text (new content, state change). The current value is
  // the new English source. When we are re-applying a language change, the
  // current value is our own earlier translation, so keep the saved source.
  if (!isOwnValue || !originals.has(node)) {
    originals.set(node, raw);
  }
  const source = originals.get(node) ?? raw;
  const value = translateValue(source, lang, dict);

  if (value !== raw) {
    node.nodeValue = value;
    if (lang !== 'en') lastSet.set(node, value);
    else lastSet.delete(node);
  } else if (lang === 'en') {
    lastSet.delete(node);
  }
}

function translateAttr(el: Element, attr: string, lang: string, dict: LocalDictionary, force = false) {
  const raw = el.getAttribute(attr);
  if (raw === null || !raw.trim()) return;

  const last = attrLastSet.get(el)?.[attr];
  const isOwnValue = last !== undefined && raw === last;
  if (isOwnValue && !force) return;

  const store = attrOriginals.get(el) ?? {};
  if (!isOwnValue || store[attr] === undefined) {
    store[attr] = raw;
    attrOriginals.set(el, store);
  }
  const source = store[attr];
  const value = translateValue(source, lang, dict);

  if (value !== raw) {
    el.setAttribute(attr, value);
    if (lang !== 'en') {
      const setStore = attrLastSet.get(el) ?? {};
      setStore[attr] = value;
      attrLastSet.set(el, setStore);
    }
  } else if (lang === 'en') {
    const setStore = attrLastSet.get(el);
    if (setStore) delete setStore[attr];
  }
}

function applyToSubtree(root: Node, lang: string, dict: LocalDictionary, force = false) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateText(root as Text, lang, dict, force);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode: Node | null;
  const textNodes: Text[] = [];
  while ((textNode = walker.nextNode())) textNodes.push(textNode as Text);
  for (const node of textNodes) translateText(node, lang, dict, force);

  const elements = root.nodeType === Node.ELEMENT_NODE ? [root as Element] : [];
  const descendants = (root as Element | DocumentFragment).querySelectorAll?.('*') ?? [];
  for (const el of [...elements, ...Array.from(descendants)]) {
    for (const attr of ATTRS) {
      if (el.hasAttribute(attr)) translateAttr(el, attr, lang, dict, force);
    }
  }
}

function applyAll(lang: string, dict: LocalDictionary) {
  if (!document.body) return;
  applyToSubtree(document.body, lang, dict, true);
}

export default function LocalTranslator() {
  const { lang } = useLanguage();

  useEffect(() => {
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let activeLang = lang;
    let activeDict: LocalDictionary = {};

    const startObserver = () => {
      if (observer) observer.disconnect();
      observer = new MutationObserver((mutations) => {
        if (activeLang === 'en') return;
        for (const mutation of mutations) {
          if (mutation.type === 'characterData') {
            translateText(mutation.target as Text, activeLang, activeDict);
          } else if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => applyToSubtree(node, activeLang, activeDict));
          } else if (mutation.type === 'attributes' && mutation.attributeName) {
            if ((ATTRS as readonly string[]).includes(mutation.attributeName)) {
              translateAttr(mutation.target as Element, mutation.attributeName, activeLang, activeDict);
            }
          }
        }
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...ATTRS],
      });
    };

    const run = async () => {
      if (lang === 'en') {
        activeLang = 'en';
        activeDict = {};
        applyAll('en', {});
        startObserver();
        return;
      }

      const translations: LocalTranslations = getLoadedTranslations() ?? (await loadTranslations());
      if (cancelled) return;

      activeLang = lang;
      activeDict = translations[lang] ?? {};
      applyAll(activeLang, activeDict);
      startObserver();
    };

    void run();

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [lang]);

  return null;
}
