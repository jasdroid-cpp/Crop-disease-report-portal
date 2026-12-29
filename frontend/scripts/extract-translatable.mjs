// Extract English strings shown to visitors from the frontend source.
// The output feeds scripts/translate-dict.mjs, which builds
// src/lib/translations.json for the local translation layer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, '..', 'src');
const OUT = path.resolve(__dirname, 'translatable.json');

const SKIP_FILES = new Set([
  'lib/i18n.tsx',
  'lib/translations.json',
  'components/GoogleTranslate.tsx',
  'lib/cropNames.tsx',
  'lib/fertilizerNames.ts',
  'lib/soilNames.ts',
  'lib/stateNames.ts',
  'lib/monthNames.ts',
  'lib/growthStages.ts',
]);

const CODE_TOKEN =
  /(?:^|\s)(?:bg-|text-|mt-|mb-|ml-|mr-|mx-|my-|px-|py-|pt-|pb-|pl-|pr-|flex|grid|rounded|border|w-|h-|min-|max-|inline|absolute|relative|fixed|sticky|hover:|focus:|focus-visible:|group|space-|gap-|items-|justify-|self-|overflow|transition|animate-|shrink|z-|leading-|tracking-|uppercase|lowercase|truncate|sr-only|pointer-|select-|cursor-|backdrop|shadow|ring-|divide-|col-|row-|sm:|md:|lg:|xl:|2xl:|btn|card|input-|section-title|container-page|badge|notranslate|page-header|home-video)/;

function normalise(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function isTranslatable(value) {
  const text = normalise(value);
  if (text.length < 2 || text.length > 500) return false;
  if (!/[A-Za-z]/.test(text)) return false;
  if (/^(?:https?:|mailto:|\/|#|data:|\.\/|\.\.\/)/.test(text)) return false;
  if (/@/.test(text)) return false;
  if (codeTokenMatch(text)) return false;
  // Single lowercase token: code value, key, slug or class.
  if (!/\s/.test(text)) {
    if (/^[a-z][a-z0-9:_-]*$/.test(text)) return false;
    if (/^[A-Za-z_][A-Za-z0-9_]*\(\)$/.test(text)) return false;
    if (/[_-]/.test(text) && !/^[A-Z]/.test(text)) return false;
  }
  // Anything that looks like a file name, route path or identifier.
  if (/^[\w./-]+\.(?:tsx?|json|js|svg|png|jpe?g|webp|mp4|css)$/i.test(text)) return false;
  if (/^(?:GET|POST|PUT|DELETE|PATCH)$/.test(text)) return false;
  return true;
}

function codeTokenMatch(text) {
  return CODE_TOKEN.test(text);
}

function collectFromFile(filePath, relPath) {
  const source = fs.readFileSync(filePath, 'utf8');
  const isTsx = /\.tsx$/.test(filePath);
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );

  const found = new Set();

  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;

    if (ts.isJsxText(node)) {
      const text = normalise(node.getText(sf).replace(/&nbsp;/g, ' '));
      if (/[A-Za-z]/.test(text) && text.length >= 2 && text.length <= 500) {
        if (!codeTokenMatch(text)) found.add(text);
      }
    }

    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent;
      // Skip object keys like { 'some-key': value } unless computed property value.
      const isPropertyName =
        parent &&
        (ts.isPropertyAssignment(parent) ||
          ts.isPropertySignature(parent) ||
          ts.isEnumMember(parent)) &&
        parent.name === node;
      const isImportSpec =
        parent && (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent));
      const isJsxAttrName = parent && ts.isJsxAttribute(parent);

      if (!isPropertyName && !isImportSpec && !isJsxAttrName && isTranslatable(node.text)) {
        found.add(normalise(node.text));
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sf);
  return found;
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const all = new Set();
const perFile = {};
for (const file of walk(SRC)) {
  const rel = path.relative(SRC, file).replace(/\\/g, '/');
  if (SKIP_FILES.has(rel)) continue;
  const found = collectFromFile(file, rel);
  perFile[rel] = found.size;
  for (const s of found) all.add(s);
}

const sorted = [...all].sort((a, b) => a.localeCompare(b));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2));
console.log('per file:', perFile);
console.log('total unique:', sorted.length);
console.log('sample:', sorted.slice(0, 40));
