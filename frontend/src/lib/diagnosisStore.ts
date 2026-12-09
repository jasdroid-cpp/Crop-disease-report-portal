// Keeps the instant diagnosis that was generated when a report was saved,
// so the dashboard can show the same full report later without asking any
// authority to approve or answer it.

import type { CropDiagnosis } from './cropDoctor';

const STORAGE_KEY = 'krishimitra.instant-diagnoses.v1';
const MAX_ENTRIES = 40;

interface StoredDiagnosis {
  savedAt: string;
  diagnosis: CropDiagnosis;
}

function readStore(): Record<string, StoredDiagnosis> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, StoredDiagnosis>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage can be full or blocked - the diagnosis is still on screen.
  }
}

export function saveDiagnosis(reportId: string, diagnosis: CropDiagnosis) {
  if (!reportId) return;

  const store = readStore();

  store[reportId] = {
    savedAt: new Date().toISOString(),
    diagnosis,
  };

  const entries = Object.entries(store);

  if (entries.length > MAX_ENTRIES) {
    entries
      .sort((a, b) => (a[1].savedAt < b[1].savedAt ? 1 : -1))
      .slice(MAX_ENTRIES)
      .forEach(([key]) => {
        delete store[key];
      });
  }

  writeStore(store);
}

export function removeDiagnosis(reportId: string) {
  if (!reportId) return;

  const store = readStore();

  if (!(reportId in store)) return;

  delete store[reportId];

  writeStore(store);
}

export function getDiagnosis(reportId: string): CropDiagnosis | null {
  if (!reportId) return null;

  return readStore()[reportId]?.diagnosis ?? null;
}
