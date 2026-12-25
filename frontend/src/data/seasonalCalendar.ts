// Month-wise seasonal data for Maharashtra, India.
// Keep this data in one place so it is easy to update later.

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

export const SEASONAL_CALENDAR: MonthCalendar[] = [
  {
    month: 1,
    monthName: 'January',
    crops: ['Wheat', 'gram (chana)', 'jowar', 'safflower'],
    fruits: ['Strawberry', 'grapes', 'guava', 'pomegranate', 'papaya'],
    vegetables: ['Spinach', 'brinjal', 'tomato', 'cauliflower', 'cabbage', 'carrot', 'peas'],
  },
  {
    month: 2,
    monthName: 'February',
    crops: ['Wheat', 'gram', 'jowar', 'green gram', 'summer maize'],
    fruits: ['Chikoo', 'grapes', 'orange', 'melon', 'guava', 'strawberry', 'papaya'],
    vegetables: ['Cabbage', 'methi', 'carrot', 'radish', 'spring onion', 'capsicum'],
  },
  {
    month: 3,
    monthName: 'March',
    crops: ['Wheat harvesting', 'gram', 'summer maize', 'moong'],
    fruits: ['Watermelon', 'mango', 'grapes', 'orange', 'banana', 'pineapple'],
    vegetables: ['Spinach', 'methi', 'carrot', 'capsicum', 'pumpkin', 'parwal'],
  },
  {
    month: 4,
    monthName: 'April',
    crops: ['Wheat', 'gram harvesting', 'summer maize', 'green gram'],
    fruits: ['Mango', 'watermelon', 'muskmelon', 'grapes', 'jackfruit', 'banana'],
    vegetables: ['Ladyfinger', 'cucumber', 'bitter gourd', 'bottle gourd', 'pumpkin', 'beans'],
  },
  {
    month: 5,
    monthName: 'May',
    crops: ['Green gram', 'summer maize', 'watermelon'],
    fruits: ['Mango', 'jamun', 'litchi', 'papaya', 'watermelon', 'jackfruit'],
    vegetables: ['Cucumber', 'spinach', 'bottle gourd', 'bitter gourd', 'beans'],
  },
  {
    month: 6,
    monthName: 'June',
    crops: ['Rice', 'soybean', 'cotton', 'tur', 'maize', 'groundnut'],
    fruits: ['Mango', 'jackfruit', 'jamun'],
    vegetables: ['Ladyfinger', 'cucumber', 'spinach', 'cluster beans', 'corn', 'sweet potato'],
  },
  {
    month: 7,
    monthName: 'July',
    crops: ['Rice', 'soybean', 'cotton', 'tur', 'groundnut', 'maize'],
    fruits: ['Peach', 'plum', 'cherry', 'mango (late varieties)'],
    vegetables: ['Bottle gourd', 'snake gourd', 'bitter gourd', 'cucumber', 'ladyfinger', 'spinach'],
  },
  {
    month: 8,
    monthName: 'August',
    crops: ['Rice', 'soybean', 'cotton', 'tur', 'maize'],
    fruits: ['Custard apple', 'peach', 'plum', 'cherry'],
    vegetables: ['Bottle gourd', 'snake gourd', 'bitter gourd', 'spinach', 'ladyfinger', 'sweet potato'],
  },
  {
    month: 9,
    monthName: 'September',
    crops: ['Early rice', 'soybean', 'maize', 'cotton'],
    fruits: ['Guava', 'papaya', 'pomegranate', 'custard apple'],
    vegetables: ['Pumpkin', 'bottle gourd', 'bitter gourd', 'ladyfinger', 'cucumber', 'corn'],
  },
  {
    month: 10,
    monthName: 'October',
    crops: ['Soybean harvesting', 'rice', 'cotton', 'wheat sowing', 'gram sowing'],
    fruits: ['Guava', 'papaya', 'pomegranate', 'custard apple'],
    vegetables: ['Brinjal', 'tomato', 'spinach', 'cucumber', 'capsicum', 'green onion'],
  },
  {
    month: 11,
    monthName: 'November',
    crops: ['Rice', 'maize', 'cotton harvesting', 'wheat', 'gram', 'jowar'],
    fruits: ['Orange', 'guava', 'papaya', 'pomegranate', 'custard apple'],
    vegetables: ['Brinjal', 'tomato', 'spinach', 'French beans', 'peas', 'carrot'],
  },
  {
    month: 12,
    monthName: 'December',
    crops: ['Wheat', 'gram', 'rabi jowar', 'paddy'],
    fruits: ['Strawberry', 'orange', 'sweet lime', 'guava', 'fig', 'pineapple'],
    vegetables: ['Cabbage', 'cauliflower', 'carrot', 'radish', 'peas', 'spinach', 'turnip'],
  },
];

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
  const visual = ITEM_VISUALS[label.toLowerCase()];
  if (!visual) return { emoji: '🌱' };
  return visual.image ? { emoji: visual.emoji, image: `/crops/${visual.image}.jpg` } : visual;
}
