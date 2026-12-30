// Month-wise seasonal data for Maharashtra, India.
// Keep this data in one place so it is easy to update later.

import { CROPS } from './knowledge';

export type CalendarCategory = 'crops' | 'fruits' | 'vegetables';
export type SeasonKey = 'kharif' | 'rabi' | 'zaid';

export interface MonthCalendar {
  month: number; // 1 = January ... 12 = December
  monthName: string;
  crops: string[];
  fruits: string[];
  vegetables: string[];
}

export interface AgriculturalSeason {
  key: SeasonKey;
  name: string;
  shortName: string;
  range: string;
  months: number[];
  /** Tailwind classes for the season badge and season card. */
  badgeClass: string;
  cardClass: string;
  dotClass: string;
}

export const AGRICULTURAL_SEASONS: AgriculturalSeason[] = [
  {
    key: 'kharif',
    name: 'Kharif Season',
    shortName: 'Kharif',
    range: 'June to October',
    months: [6, 7, 8, 9, 10],
    badgeClass: 'bg-emerald-100 text-emerald-800',
    cardClass: 'border-emerald-200 bg-emerald-50/70',
    dotClass: 'bg-emerald-500',
  },
  {
    key: 'rabi',
    name: 'Rabi Season',
    shortName: 'Rabi',
    range: 'October to April',
    months: [10, 11, 12, 1, 2, 3, 4],
    badgeClass: 'bg-amber-100 text-amber-800',
    cardClass: 'border-amber-200 bg-amber-50/70',
    dotClass: 'bg-amber-500',
  },
  {
    key: 'zaid',
    name: 'Zaid / Summer Season',
    shortName: 'Zaid / Summer',
    range: 'February to June',
    months: [2, 3, 4, 5, 6],
    badgeClass: 'bg-sky-100 text-sky-800',
    cardClass: 'border-sky-200 bg-sky-50/70',
    dotClass: 'bg-sky-500',
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * True when a crop can be seen in the field in this month - either because
 * its sowing/planting month list includes it, or because one of its growing
 * seasons is active in this month. The seasonal calendar cards and the crop
 * results on the Season Crop page both use this same rule, so the count and
 * the list below always match.
 */
export function cropAvailableInMonth(
  crop: { months: number[]; seasons: string[] },
  month: number,
): boolean {
  if (crop.months.includes(month)) return true;
  return crop.seasons.some((key) => {
    const season = AGRICULTURAL_SEASONS.find((entry) => entry.key === key.toLowerCase().replace('/summer', ''));
    return season ? season.months.includes(month) : false;
  });
}

// Build the 12-month calendar from the crop database so every item shown in
// the calendar is also available as a result card below the calendar.
export const SEASONAL_CALENDAR: MonthCalendar[] = MONTH_NAMES.map((monthName, index) => {
  const month = index + 1;
  const available = CROPS.filter((crop) => cropAvailableInMonth(crop, month));
  return {
    month,
    monthName,
    crops: available.filter((crop) => crop.category === 'Field Crops').map((crop) => crop.name),
    fruits: available.filter((crop) => crop.category === 'Fruits').map((crop) => crop.name),
    vegetables: available.filter((crop) => crop.category === 'Vegetables').map((crop) => crop.name),
  };
});

export function seasonsForMonth(month: number): AgriculturalSeason[] {
  return AGRICULTURAL_SEASONS.filter((season) => season.months.includes(month));
}

export function calendarForMonth(month: number): MonthCalendar {
  return SEASONAL_CALENDAR.find((entry) => entry.month === month) ?? SEASONAL_CALENDAR[0];
}

interface ItemVisual {
  emoji: string;
  image?: string;
}

// Emoji and local crop photo for each season item.
const ITEM_VISUALS: Record<string, ItemVisual> = {
  // Crops
  wheat: { emoji: '🌾', image: 'wheat' },
  'wheat harvesting': { emoji: '🌾', image: 'wheat' },
  'wheat sowing': { emoji: '🌾', image: 'wheat' },
  'gram (chana)': { emoji: '🫘', image: 'chickpea' },
  gram: { emoji: '🫘', image: 'chickpea' },
  'gram sowing': { emoji: '🫘', image: 'chickpea' },
  'gram harvesting': { emoji: '🫘', image: 'chickpea' },
  jowar: { emoji: '🌾', image: 'sorghum' },
  'rabi jowar': { emoji: '🌾', image: 'sorghum' },
  safflower: { emoji: '🌼', image: 'safflower' },
  'green gram': { emoji: '🫘', image: 'green-gram' },
  moong: { emoji: '🫘', image: 'green-gram' },
  'summer maize': { emoji: '🌽', image: 'maize' },
  maize: { emoji: '🌽', image: 'maize' },
  rice: { emoji: '🌾', image: 'rice' },
  'early rice': { emoji: '🌾', image: 'rice' },
  paddy: { emoji: '🌾', image: 'rice' },
  soybean: { emoji: '🫘', image: 'soybean' },
  'soybean harvesting': { emoji: '🫘', image: 'soybean' },
  cotton: { emoji: '🌿', image: 'cotton' },
  'cotton harvesting': { emoji: '🌿', image: 'cotton' },
  tur: { emoji: '🫘', image: 'pigeonpea' },
  groundnut: { emoji: '🥜', image: 'groundnut' },

  // Fruits
  watermelon: { emoji: '🍉', image: 'watermelon' },
  strawberry: { emoji: '🍓', image: 'strawberry' },
  grapes: { emoji: '🍇', image: 'grape' },
  guava: { emoji: '🍐', image: 'guava' },
  pomegranate: { emoji: '🍎', image: 'pomegranate' },
  papaya: { emoji: '🍈', image: 'papaya' },
  chikoo: { emoji: '🥝', image: 'chikoo' },
  orange: { emoji: '🍊', image: 'orange' },
  'sweet lime': { emoji: '🍋', image: 'sweet-lime' },
  melon: { emoji: '🍈', image: 'muskmelon' },
  mango: { emoji: '🥭', image: 'mango' },
  'mango (late varieties)': { emoji: '🥭', image: 'mango' },
  banana: { emoji: '🍌', image: 'banana' },
  pineapple: { emoji: '🍍', image: 'pineapple' },
  jackfruit: { emoji: '🍈', image: 'jackfruit' },
  jamun: { emoji: '🫐', image: 'jamun' },
  litchi: { emoji: '🍒', image: 'litchi' },
  peach: { emoji: '🍑', image: 'peach' },
  plum: { emoji: '🟣', image: 'plum' },
  cherry: { emoji: '🍒', image: 'cherry' },
  'custard apple': { emoji: '🍏', image: 'custard-apple' },
  fig: { emoji: '🌿', image: 'fig' },
  muskmelon: { emoji: '🍈', image: 'muskmelon' },

  // Vegetables
  spinach: { emoji: '🥬', image: 'spinach' },
  brinjal: { emoji: '🍆', image: 'brinjal' },
  tomato: { emoji: '🍅', image: 'tomato' },
  cauliflower: { emoji: '🥦', image: 'cauliflower' },
  cabbage: { emoji: '🥬', image: 'cabbage' },
  carrot: { emoji: '🥕', image: 'carrot' },
  peas: { emoji: '🫛', image: 'pea' },
  methi: { emoji: '🌿', image: 'methi' },
  radish: { emoji: '🌱', image: 'radish' },
  'spring onion': { emoji: '🧅', image: 'spring-onion' },
  capsicum: { emoji: '🫑', image: 'capsicum' },
  pumpkin: { emoji: '🎃', image: 'pumpkin' },
  parwal: { emoji: '🥒', image: 'parwal' },
  ladyfinger: { emoji: '🌿', image: 'okra' },
  cucumber: { emoji: '🥒', image: 'cucumber' },
  'bitter gourd': { emoji: '🥒', image: 'bitter-gourd' },
  'bottle gourd': { emoji: '🥒', image: 'bottle-gourd' },
  beans: { emoji: '🫘', image: 'beans' },
  'cluster beans': { emoji: '🫘', image: 'cluster-beans' },
  corn: { emoji: '🌽', image: 'maize' },
  'sweet potato': { emoji: '🍠', image: 'sweet-potato' },
  'snake gourd': { emoji: '🥒', image: 'snake-gourd' },
  'green onion': { emoji: '🧅', image: 'spring-onion' },
  'french beans': { emoji: '🫘', image: 'beans' },
  turnip: { emoji: '🥕', image: 'turnip' },
};

export function itemVisual(label: string): ItemVisual {
  const key = label.toLowerCase();
  const visual = ITEM_VISUALS[key];
  if (visual) return visual.image ? { emoji: visual.emoji, image: `/crops/${visual.image}.jpg` } : visual;
  // Calendar labels come from the crop database, so use each crop's own photo.
  const crop = CROPS.find((entry) => entry.name.toLowerCase() === key);
  if (crop) return { emoji: '🌱', image: crop.image };
  return { emoji: '🌱' };
}
