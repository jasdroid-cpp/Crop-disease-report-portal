// Builds a short, practical "expert solution" from the site's own knowledge
// base based on the crop and symptoms the farmer enters.

import { CROPS, DISEASES, type Crop, type Disease } from '@/data/knowledge';

export interface ExpertSolution {
  matched: boolean;
  diseaseName: string | null;
  cropName: string | null;
  symptoms: string;
  cause: string;
  prevention: string;
  fertilizer: string;
  water: string;
}

function bareName(name: string): string {
  return name.replace(/\(.*?\)/g, '').trim().toLowerCase();
}

function findCrop(cropName: string): Crop | null {
  const q = bareName(cropName);
  if (!q) return null;
  return (
    CROPS.find((c) => {
      const bare = bareName(c.name);
      return bare === q || bare.includes(q) || q.includes(bare) || bare.split(' ')[0] === q.split(' ')[0];
    }) ?? null
  );
}

function cropRelated(disease: Disease, crop: Crop): boolean {
  const cropParts = bareName(crop.name).split(' ');
  return bareName(disease.crop)
    .split(' / ')
    .some((part) => cropParts.includes(part) || part === bareName(crop.name));
}

function matchDisease(crop: Crop | null, description: string): Disease | null {
  const words = description.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  let best: Disease | null = null;
  let bestScore = 0;

  for (const disease of DISEASES) {
    const related = crop ? cropRelated(disease, crop) : true;
    if (crop && !related) continue;

    const text = `${disease.name} ${disease.symptoms} ${disease.causes}`.toLowerCase();
    const wordScore = words.reduce((n, word) => n + (text.includes(word) ? 1 : 0), 0);

    // Without a crop name, require a reasonably clear symptom/name match.
    if (!crop && wordScore < 2) continue;
    if (wordScore > bestScore) {
      best = disease;
      bestScore = wordScore;
    }
  }

  return best;
}

function describeFertilizer(crop: Crop | null, disease: Disease | null): string {
  if (disease) {
    const base = crop
      ? `Yes - keep the normal ${crop.name} fertilizer plan.`
      : 'Yes - use a balanced NPK dose based on a soil test.';
    return `${base} Avoid excess nitrogen while symptoms are active, as it can worsen fungal and pest problems.`;
  }
  if (crop) return `Yes - ${crop.fertilizer}`;
  return 'Yes - apply a balanced NPK dose based on a soil test and crop stage; avoid excess nitrogen.';
}

function describeWater(crop: Crop | null, disease: Disease | null): string {
  if (disease) {
    return `${disease.waterManagement}${crop ? ` Crop water need: ${crop.water}` : ''}`;
  }
  if (crop) return crop.water;
  return 'Keep soil evenly moist - water at the base, avoid waterlogging, and reduce overhead watering.';
}

export function generateExpertSolution(cropName: string, description: string): ExpertSolution {
  const crop = findCrop(cropName);
  const disease = matchDisease(crop, description);

  if (disease) {
    return {
      matched: true,
      diseaseName: disease.name,
      cropName: crop?.name ?? disease.crop,
      symptoms: disease.symptoms,
      cause: disease.causes,
      prevention: disease.prevention,
      fertilizer: describeFertilizer(crop, disease),
      water: describeWater(crop, disease),
    };
  }

  const reported = description.trim();
  return {
    matched: false,
    diseaseName: null,
    cropName: crop?.name ?? null,
    symptoms: reported
      ? `You reported: "${reported}". Watch for spreading spots, yellowing, wilting, holes or distorted growth on leaves, stems and fruits.`
      : 'Look for yellowing, brown spots, wilting, holes, curling leaves or distorted fruits. Note where symptoms started and how fast they are spreading.',
    cause:
      'Possible causes: fungal, bacterial or viral infection, insect pests, nutrient deficiency, or water stress. A close photo and field history help narrow it down.',
    prevention:
      'Remove and destroy badly affected leaves or fruits, keep good spacing for airflow, avoid overhead watering, rotate crops next season, and use certified seed or seedlings.',
    fertilizer: describeFertilizer(crop, null),
    water: describeWater(crop, null),
  };
}
