import { useEffect } from 'react';
import {
  getLoadedTranslations,
  loadTranslations,
  useLanguage,
  type LocalDictionary,
  type LocalTranslations,
} from '@/lib/i18n';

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
  const { lead, core, trail } = splitSpace(source);
  const key = norm(core);
  if (!key) return;

  const translated = lang === 'en' ? undefined : dict[key];
  const value = translated ? `${lead}${translated}${trail}` : source;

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
  const { lead, core, trail } = splitSpace(source);
  const key = norm(core);
  const translated = lang === 'en' ? undefined : dict[key];
  const value = translated ? `${lead}${translated}${trail}` : source;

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
