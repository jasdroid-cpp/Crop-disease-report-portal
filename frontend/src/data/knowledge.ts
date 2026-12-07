// Sample reference data for KrishiMitra. All content is demonstration data.

export const IMG = {
  hero: 'https://images.pexels.com/photos/20445181/pexels-photo-20445181.jpeg?auto=compress&cs=tinysrgb&w=1920',
  farmerField: 'https://images.pexels.com/photos/2382904/pexels-photo-2382904.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  riceField: 'https://images.pexels.com/photos/29039798/pexels-photo-29039798.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  paddy: 'https://images.pexels.com/photos/39602572/pexels-photo-39602572.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  wheat: 'https://images.pexels.com/photos/27037415/pexels-photo-27037415.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  cotton: 'https://images.pexels.com/photos/13924870/pexels-photo-13924870.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  corn: 'https://images.pexels.com/photos/7543111/pexels-photo-7543111.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  tomato: 'https://images.pexels.com/photos/5685910/pexels-photo-5685910.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  tomatoPlant: 'https://images.pexels.com/photos/15376974/pexels-photo-15376974.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  veg: 'https://images.pexels.com/photos/37091858/pexels-photo-37091858.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  mango: 'https://images.pexels.com/photos/12639142/pexels-photo-12639142.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  banana: 'https://images.pexels.com/photos/39178841/pexels-photo-39178841.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  grape: 'https://images.pexels.com/photos/9840058/pexels-photo-9840058.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  watermelon: 'https://images.pexels.com/photos/12746876/pexels-photo-12746876.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  soilDark: 'https://images.pexels.com/photos/12940879/pexels-photo-12940879.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  soilDry: 'https://images.pexels.com/photos/12103291/pexels-photo-12103291.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  soilPlowed: 'https://images.pexels.com/photos/37168030/pexels-photo-37168030.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  leafSpots: 'https://images.pexels.com/photos/10479415/pexels-photo-10479415.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  leafFungus: 'https://images.pexels.com/photos/38636194/pexels-photo-38636194.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  leafGreenSpots: 'https://images.pexels.com/photos/30438530/pexels-photo-30438530.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  expert1: 'https://images.pexels.com/photos/3912469/pexels-photo-3912469.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  expert2: 'https://images.pexels.com/photos/8513381/pexels-photo-8513381.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  expert3: 'https://images.pexels.com/photos/8512674/pexels-photo-8512674.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

export type Season = 'Kharif' | 'Rabi' | 'Summer/Zaid';
export type CropCategory = 'Field Crops' | 'Vegetables' | 'Fruits';

export interface Crop {
  id: string;
  name: string;
  category: CropCategory;
  seasons: Season[];
  months: number[]; // 1-12 sowing months
  states: string[];
  image: string;
  sowingPeriod: string;
  harvestPeriod: string;
  description: string;
  climate: string;
  soil: string;
  water: string;
  diseases: string[];
  fertilizer: string;
}

export const CROPS: Crop[] = [
  {
    id: 'rice', name: 'Rice (Paddy)', category: 'Field Crops', seasons: ['Kharif'],
    months: [6, 7, 8], states: ['West Bengal', 'Punjab', 'Uttar Pradesh', 'Andhra Pradesh', 'Bihar', 'Odisha'],
    image: IMG.paddy, sowingPeriod: 'June - July', harvestPeriod: 'September - November',
    description: 'Rice is the staple food crop of India, grown on about one-fourth of the cropped area. It thrives in hot, humid climates with abundant water.',
    climate: 'Hot and humid with 25-35°C temperature and 100+ cm rainfall.',
    soil: 'Deep clayey or loamy soil that can hold water (retains moisture well).',
    water: 'High water requirement - standing water in the field for most of the season.',
    diseases: ['Bacterial Leaf Blight', 'Blast', 'Brown Spot'],
    fertilizer: 'Apply well-rotted farmyard manure before transplanting; top-dress nitrogen in 2-3 splits; add zinc if leaves show yellowing between veins.',
  },
  {
    id: 'wheat', name: 'Wheat', category: 'Field Crops', seasons: ['Rabi'],
    months: [10, 11, 12], states: ['Uttar Pradesh', 'Punjab', 'Haryana', 'Madhya Pradesh', 'Bihar', 'Rajasthan'],
    image: IMG.wheat, sowingPeriod: 'November - December', harvestPeriod: 'March - April',
    description: 'Wheat is India\'s second most important food crop and the main rabi cereal, grown in the cool winter season across the northern plains.',
    climate: 'Cool season crop - 10-15°C at sowing, 20-25°C at grain filling. Frost free.',
    soil: 'Well-drained loamy soil with good fertility; avoids acidic or waterlogged soils.',
    water: 'Requires 4-6 irrigations, critical at tillering and grain filling stages.',
    diseases: ['Wheat Rust', 'Smut', 'Karnal Bunt'],
    fertilizer: 'Apply basal dose of DAP at sowing; top-dress urea after first irrigation; add potash for stronger stems.',
  },
  {
    id: 'cotton', name: 'Cotton', category: 'Field Crops', seasons: ['Kharif'],
    months: [5, 6, 7], states: ['Gujarat', 'Maharashtra', 'Telangana', 'Punjab', 'Karnataka'],
    image: IMG.cotton, sowingPeriod: 'May - June', harvestPeriod: 'October - January',
    description: 'Cotton is the principal fibre crop of India, a long-duration kharif crop cultivated across the black soil belt.',
    climate: 'Warm climate with 21-30°C; needs 6-8 months frost-free period.',
    soil: 'Deep black soil (regur) with good water retention is ideal.',
    water: 'Moderate - 5-7 irrigations; avoid waterlogging.',
    diseases: ['Bollworm Damage', 'Leaf Curl', 'Bacterial Blight'],
    fertilizer: 'Balanced NPK at sowing, nitrogen top-dress at squaring; avoid excess nitrogen which invites pests.',
  },
  {
    id: 'maize', name: 'Maize', category: 'Field Crops', seasons: ['Kharif', 'Rabi', 'Summer/Zaid'],
    months: [1, 2, 6, 7, 10, 11], states: ['Karnataka', 'Madhya Pradesh', 'Bihar', 'Maharashtra', 'Uttar Pradesh'],
    image: IMG.corn, sowingPeriod: 'June - July (Kharif) / Jan - Feb (Zaid)', harvestPeriod: 'September - October / April - May',
    description: 'Maize is a versatile coarse cereal grown in all three seasons, used as food, fodder and industrial raw material.',
    climate: 'Grows well in 21-27°C with moderate rainfall; sensitive to frost.',
    soil: 'Well-drained alluvial or sandy loam soil.',
    water: 'Moderate - irrigate at knee-high, tasselling and grain filling stages.',
    diseases: ['Turcicum Leaf Blight', 'Downy Mildew', 'Stem Borer Damage'],
    fertilizer: 'Balanced NPK basal dose; split nitrogen application with irrigation.',
  },
  {
    id: 'tomato', name: 'Tomato', category: 'Vegetables', seasons: ['Kharif', 'Rabi', 'Summer/Zaid'],
    months: [1, 2, 6, 7, 10, 11], states: ['Andhra Pradesh', 'Madhya Pradesh', 'Karnataka', 'Gujarat', 'West Bengal'],
    image: IMG.tomato, sowingPeriod: 'Jun - Jul / Oct - Nov', harvestPeriod: 'Sep - Oct / Jan - Feb',
    description: 'Tomato is one of the most widely grown vegetables in India, cultivated in almost every state year-round.',
    climate: 'Mild, frost-free climate; 18-27°C ideal. Very high or low temperature causes flower drop.',
    soil: 'Well-drained sandy loam rich in organic matter; pH 6.0-7.0.',
    water: 'Regular and even moisture - avoid both drought and waterlogging to prevent fruit cracking.',
    diseases: ['Tomato Early Blight', 'Tomato Leaf Curl Virus', 'Late Blight'],
    fertilizer: 'Farmyard manure at land preparation; balanced NPK basal; nitrogen top-dressing after each fruiting flush; add calcium to avoid blossom-end rot.',
  },
  {
    id: 'potato', name: 'Potato', category: 'Vegetables', seasons: ['Rabi'],
    months: [10, 11, 12], states: ['Uttar Pradesh', 'West Bengal', 'Bihar', 'Gujarat', 'Madhya Pradesh'],
    image: IMG.veg, sowingPeriod: 'October - November', harvestPeriod: 'January - March',
    description: 'Potato is India\'s most important vegetable crop, grown mainly in the cool winter season of the northern plains.',
    climate: 'Cool climate - 15-20°C days, 8-12°C nights for tuber formation.',
    soil: 'Loose, well-drained sandy loam with plenty of organic matter.',
    water: 'Frequent light irrigations; keep soil moist but never waterlogged.',
    diseases: ['Potato Late Blight', 'Early Blight', 'Black Scurf'],
    fertilizer: 'Well-rotted FYM; full basal dose of NPK at planting; avoid excess nitrogen which delays tuber growth.',
  },
  {
    id: 'onion', name: 'Onion', category: 'Vegetables', seasons: ['Kharif', 'Rabi'],
    months: [6, 7, 10, 11, 12], states: ['Maharashtra', 'Madhya Pradesh', 'Karnataka', 'Gujarat', 'Bihar'],
    image: IMG.veg, sowingPeriod: 'Jun - Jul / Oct - Dec', harvestPeriod: 'Oct - Dec / Mar - May',
    description: 'Onion is a major spice-vegetable crop and one of India\'s biggest horticultural exports.',
    climate: 'Mild season with 13-24°C; bulbing needs longer days and dry weather.',
    soil: 'Friable loam with good drainage; pH 6.5-7.5.',
    water: 'Light frequent irrigation; stop watering 10-15 days before harvest.',
    diseases: ['Purple Blotch', 'Basal Rot', 'Thrips Damage'],
    fertilizer: 'FYM + balanced NPK basal; sulphur improves pungency and yield; stop nitrogen late to aid bulb maturity.',
  },
  {
    id: 'brinjal', name: 'Brinjal (Eggplant)', category: 'Vegetables', seasons: ['Kharif', 'Rabi', 'Summer/Zaid'],
    months: [1, 2, 6, 7, 10, 11], states: ['West Bengal', 'Odisha', 'Bihar', 'Andhra Pradesh', 'Karnataka'],
    image: IMG.tomatoPlant, sowingPeriod: 'Year-round in mild areas', harvestPeriod: '60-100 days after transplanting',
    description: 'Brinjal is a popular warm-season vegetable grown across India throughout the year in one region or another.',
    climate: 'Warm and frost-free; 21-27°C ideal.',
    soil: 'Sandy loam to clay loam, well-drained and rich in organic matter.',
    water: 'Weekly irrigation in summer; more frequent during fruiting.',
    diseases: ['Shoot and Fruit Borer Damage', 'Bacterial Wilt', 'Little Leaf'],
    fertilizer: 'FYM + balanced NPK; split nitrogen after each picking round.',
  },
  {
    id: 'okra', name: 'Okra (Lady Finger)', category: 'Vegetables', seasons: ['Kharif', 'Summer/Zaid'],
    months: [1, 2, 3, 6, 7], states: ['Andhra Pradesh', 'Gujarat', 'Bihar', 'Odisha', 'Karnataka'],
    image: IMG.veg, sowingPeriod: 'Feb - Mar / Jun - Jul', harvestPeriod: '45-60 days after sowing',
    description: 'Okra is a fast-growing warm-season vegetable, an important cash crop for small farmers.',
    climate: 'Hot humid weather; 22-30°C; cannot tolerate frost.',
    soil: 'Well-drained sandy loam; tolerates slightly acidic soils.',
    water: 'Moderate and regular; water stress makes fruits fibrous.',
    diseases: ['Yellow Vein Mosaic Virus', 'Powdery Mildew', 'Fruit Borer Damage'],
    fertilizer: 'FYM + moderate basal NPK; light nitrogen top-dress after first picking.',
  },
  {
    id: 'mango', name: 'Mango', category: 'Fruits', seasons: ['Kharif'],
    months: [7, 8, 9], states: ['Uttar Pradesh', 'Andhra Pradesh', 'Karnataka', 'Bihar', 'Maharashtra'],
    image: IMG.mango, sowingPeriod: 'July - September (planting)', harvestPeriod: 'April - June',
    description: 'The mango is India\'s national fruit and the country grows nearly half the world\'s supply.',
    climate: 'Tropical and subtropical; hot dry summer helps fruit ripening; frost damages young trees.',
    soil: 'Deep alluvial to laterite soil; well-drained, pH 5.5-7.5.',
    water: 'Young orchards need regular irrigation; mature trees need less; stop watering before flowering.',
    diseases: ['Mango Malformation', 'Powdery Mildew', 'Anthracnose'],
    fertilizer: 'Annual dose of FYM around the tree basin; NPK based on tree age; add micronutrients zinc and boron for better fruit set.',
  },
  {
    id: 'banana', name: 'Banana', category: 'Fruits', seasons: ['Kharif'],
    months: [6, 7, 8, 9], states: ['Tamil Nadu', 'Maharashtra', 'Karnataka', 'Andhra Pradesh', 'Kerala'],
    image: IMG.banana, sowingPeriod: 'June - September (planting)', harvestPeriod: '12-15 months after planting',
    description: 'Banana is the most widely cultivated fruit in India, grown as a year-round herbaceous crop in warm regions.',
    climate: 'Warm humid climate, 25-30°C; high humidity preferred; strong winds damage plants.',
    soil: 'Deep, fertile, well-drained loam rich in organic matter.',
    water: 'Very high water requirement - regular irrigation every 5-7 days.',
    diseases: ['Panama Wilt', 'Sigatoka Leaf Spot', 'Bunchy Top Virus'],
    fertilizer: 'Heavy feeder - split nitrogen and potash in many small doses; FYM and vermicompost improve soil life.',
  },
  {
    id: 'grape', name: 'Grape', category: 'Fruits', seasons: ['Rabi'],
    months: [12, 1, 2], states: ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Andhra Pradesh'],
    image: IMG.grape, sowingPeriod: 'December - February (planting)', harvestPeriod: 'March - May',
    description: 'India grows table grapes mainly in Maharashtra and Karnataka, exporting to many countries.',
    climate: 'Dry, sunny weather during ripening; mild winters for dormancy and pruning.',
    soil: 'Well-drained medium black or alluvial soil; tolerant of mild salinity.',
    water: 'Drip irrigation preferred; moderate and controlled.',
    diseases: ['Downy Mildew', 'Powdery Mildew', 'Anthracnose'],
    fertilizer: 'Balanced NPK through drip (fertigation); organic manure after pruning; boron spray before flowering.',
  },
  {
    id: 'watermelon', name: 'Watermelon', category: 'Fruits', seasons: ['Summer/Zaid'],
    months: [1, 2, 3, 4], states: ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Rajasthan', 'Haryana'],
    image: IMG.watermelon, sowingPeriod: 'January - March', harvestPeriod: 'April - June',
    description: 'Watermelon is the iconic summer fruit crop of India, grown on river beds and sandy soils.',
    climate: 'Hot dry weather, 25-35°C; needs plenty of sunshine.',
    soil: 'Light sandy to sandy loam soil with good drainage.',
    water: 'Moderate - regular irrigation during vine growth, reduce at ripening for sweetness.',
    diseases: ['Fusarium Wilt', 'Downy Mildew', 'Gummy Stem Blight'],
    fertilizer: 'FYM + balanced basal NPK; avoid excess nitrogen; potassium improves fruit quality.',
  },
  {
    id: 'papaya', name: 'Papaya', category: 'Fruits', seasons: ['Summer/Zaid'],
    months: [2, 3, 6, 7], states: ['Andhra Pradesh', 'Gujarat', 'Karnataka', 'Maharashtra', 'West Bengal'],
    image: IMG.mango, sowingPeriod: 'Feb - Mar / Jun - Jul (planting)', harvestPeriod: '10-12 months after planting',
    description: 'Papaya is a fast-yielding fruit crop valued for fruit and papain, grown year-round in warm regions.',
    climate: 'Warm humid climate, 25-30°C; cannot tolerate frost or strong wind.',
    soil: 'Deep, well-drained loam; waterlogging is fatal.',
    water: 'Regular light irrigation; never let water stand around the trunk.',
    diseases: ['Papaya Ring Spot Virus', 'Collar Rot', 'Leaf Curl Virus'],
    fertilizer: 'Frequent small doses of nitrogen and organic manure; micronutrient sprays for healthy leaf growth.',
  },
  {
    id: 'guava', name: 'Guava', category: 'Fruits', seasons: ['Kharif', 'Summer/Zaid'],
    months: [6, 7, 8], states: ['Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Maharashtra', 'Andhra Pradesh'],
    image: IMG.banana, sowingPeriod: 'June - September (planting)', harvestPeriod: 'Yearly - two flushes (rainy & winter)',
    description: 'Guava is called the "apple of the tropics" - a hardy, low-maintenance fruit tree for small farms.',
    climate: 'Wide adaptability; thrives in 23-28°C; tolerates drought once established.',
    soil: 'Grows in almost any well-drained soil; prefers alluvial to laterite loam.',
    water: 'Low to moderate; young plants need watering until established.',
    diseases: ['Guava Wilt', 'Anthracnose', 'Fruit Fly Damage'],
    fertilizer: 'FYM + balanced NPK twice a year; boron and zinc sprays reduce fruit cracking and bronzing.',
  },
];

export interface SoilInfo {
  id: string;
  name: string;
  image: string;
  characteristics: string;
  waterRetention: string;
  suitableCrops: string[];
  improvement: string;
}

export const SOILS: SoilInfo[] = [
  {
    id: 'black', name: 'Black Soil (Regur)', image: IMG.soilDark,
    characteristics: 'Dark, clay-rich soil formed from volcanic rock. Very fertile, rich in iron, lime, magnesium and alumina. Becomes sticky when wet and develops deep cracks when dry.',
    waterRetention: 'Excellent - holds moisture for a long time, ideal for rain-fed farming.',
    suitableCrops: ['Cotton', 'Sugarcane', 'Wheat', 'Oilseeds', 'Sunflower'],
    improvement: 'Add organic matter and compost to improve aeration; practice deep ploughing after rains; avoid over-irrigation to prevent waterlogging.',
  },
  {
    id: 'alluvial', name: 'Alluvial Soil', image: IMG.soilPlowed,
    characteristics: 'Fine silt deposited by rivers across the northern plains and deltas. Contains potash and lime but is often low in nitrogen and organic matter.',
    waterRetention: 'Good - generally moist and easily workable.',
    suitableCrops: ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Vegetables', 'Pulses'],
    improvement: 'Regular addition of farmyard manure or compost; include legumes in crop rotation to restore nitrogen; test soil for micronutrient gaps.',
  },
  {
    id: 'red', name: 'Red Soil', image: IMG.soilDry,
    characteristics: 'Reddish soil coloured by iron oxide, common in southern and eastern India. Usually less fertile, porous and slightly acidic.',
    waterRetention: 'Low to moderate - dries out quickly in summer.',
    suitableCrops: ['Groundnut', 'Millet', 'Pulses', 'Cotton', 'Orchards'],
    improvement: 'Mulching to conserve moisture; add compost and green manure; build bunds to reduce runoff erosion.',
  },
  {
    id: 'laterite', name: 'Laterite Soil', image: IMG.soilDry,
    characteristics: 'Formed in hot, wet tropical areas with heavy leaching. Rich in iron and aluminium but poor in fertility, becoming hard like brick when dry.',
    waterRetention: 'Low - drains very quickly.',
    suitableCrops: ['Cashew', 'Tea', 'Coffee', 'Rubber', 'Coconut', 'Areca nut'],
    improvement: 'Heavy use of compost and organic mulch; terracing on slopes; lime to correct acidity if soil test suggests it.',
  },
  {
    id: 'sandy', name: 'Sandy Soil', image: IMG.soilPlowed,
    characteristics: 'Coarse, gritty soil with large particles. Low in nutrients and organic matter; warms up fast in spring.',
    waterRetention: 'Very low - water drains away quickly.',
    suitableCrops: ['Watermelon', 'Groundnut', 'Millet', 'Coconut', 'Cactus pear'],
    improvement: 'Frequent small doses of fertilizer instead of one large dose; add bulky organic manure; use mulch and drip irrigation to save water.',
  },
  {
    id: 'clay', name: 'Clay Soil', image: IMG.soilDark,
    characteristics: 'Very fine particles that hold water and nutrients strongly. Heavy to till, slow to warm, and can become waterlogged in monsoon.',
    waterRetention: 'Very high - stays wet for long periods.',
    suitableCrops: ['Rice', 'Wheat', 'Barley', 'Sunflower'],
    improvement: 'Add sand and compost to loosen texture; ridge and furrow drainage; avoid tilling when soil is too wet.',
  },
];

export interface Disease {
  id: string;
  name: string;
  crop: string;
  category: CropCategory;
  type: 'Fungal' | 'Bacterial' | 'Viral' | 'Other Disorder';
  image: string;
  symptoms: string;
  causes: string;
  prevention: string;
  waterManagement: string;
  nextSteps: string;
}

export const DISEASES: Disease[] = [
  {
    id: 'tomato-early-blight', name: 'Tomato Early Blight', crop: 'Tomato', category: 'Vegetables', type: 'Fungal',
    image: IMG.leafSpots,
    symptoms: 'Brown to dark concentric spots ("target spots") appear on older leaves first, surrounded by yellowing. Leaves may fall prematurely, exposing fruits to sunscald. Dark lesions can also appear on stems.',
    causes: 'Caused by the fungus Alternaria solani. Spreads fast in warm (24-29°C), humid weather, and survives in old plant debris and soil. Common after splashing rain or overhead watering.',
    prevention: 'Use disease-free certified seed and resistant varieties. Practise 2-3 year crop rotation. Remove and destroy infected plant debris. Mulch to reduce soil splashing. Spray recommended fungicide (e.g. chlorothalonil or mancozeb) at first sign - follow local agricultural guidance for doses.',
    waterManagement: 'Water at the base in the morning, never overhead. Drip irrigation keeps leaves dry and reduces spread. Avoid late evening irrigation.',
    nextSteps: 'Take clear photos of affected leaves, upload them in Report a Problem, and get an expert-verified diagnosis before spraying.',
  },
  {
    id: 'rice-blast', name: 'Rice Blast', crop: 'Rice (Paddy)', category: 'Field Crops', type: 'Fungal',
    image: IMG.leafFungus,
    symptoms: 'Diamond-shaped lesions with grey centres and brown edges on leaves. Nodes and panicles may turn brown and break, giving "neck blast" that empties the grain.',
    causes: 'Fungus Magnaporthe oryzae. Favoured by humid cloudy weather, nights above 85% humidity, and excess nitrogen fertilizer.',
    prevention: 'Grow resistant varieties; avoid excess nitrogen; maintain 15-20 cm plant spacing for airflow; treat seed before sowing; spray tricyclazole or carbendazim at early lesions if locally recommended.',
    waterManagement: 'Do not let the field dry completely; maintain shallow standing water, as moisture stress increases infection.',
    nextSteps: 'Report a sample with photos through the portal so an expert can confirm neck blast before harvest.',
  },
  {
    id: 'tomato-leaf-curl', name: 'Tomato Leaf Curl Virus', crop: 'Tomato', category: 'Vegetables', type: 'Viral',
    image: IMG.leafGreenSpots,
    symptoms: 'Young leaves curl upward, become small, thick and leathery with yellow margins. Plants stay stunted and produce few or no fruits.',
    causes: 'A virus (ToLCV) spread mainly by whitefly. No cure once a plant is infected - control is prevention and vector management.',
    prevention: 'Use resistant hybrids; cover nursery with 40-50 mesh insect-proof net; manage whiteflies with yellow sticky traps and recommended insecticides; remove and destroy infected plants immediately.',
    waterManagement: 'Maintain even soil moisture; avoid over-watering which encourages lush growth attractive to whiteflies.',
    nextSteps: 'Uproot and bury infected plants, then report the outbreak so experts can advise on whitefly control in your area.',
  },
  {
    id: 'wheat-rust', name: 'Wheat Rust', crop: 'Wheat', category: 'Field Crops', type: 'Fungal',
    image: IMG.leafFungus,
    symptoms: 'Orange-yellow, brown or black powdery pustules in stripes or patches on leaves and stems. Severe infection dries leaves early and shrivels grain.',
    causes: 'Rust fungi spread by wind over long distances. Cool moist weather with dew favours yellow rust; warmer conditions favour brown rust.',
    prevention: 'Choose recommended resistant varieties for your zone; sow at the right time; scout fields weekly; spray propiconazole at first pustules if advised locally.',
    waterManagement: 'Avoid excess irrigation and water stress both - a balanced schedule keeps plants resilient.',
    nextSteps: 'Photograph pustules and submit a report for variety-specific guidance.',
  },
  {
    id: 'banana-panama-wilt', name: 'Banana Panama Wilt', crop: 'Banana', category: 'Fruits', type: 'Fungal',
    image: IMG.leafGreenSpots,
    symptoms: 'Older leaves yellow and wilt while the pseudostem stays green; when cut, the pseudostem shows brown or reddish streaks. Plants collapse before fruit matures.',
    causes: 'Soil-borne fungus Fusarium oxysporum that blocks water-carrying tissue. Spreads through infected suckers, irrigation water and farm tools.',
    prevention: 'Plant certified disease-free suckers; disinfect tools; apply lime and organic amendments in infected pits; grow resistant cultivars in affected plots; avoid moving soil from infected areas.',
    waterManagement: 'Ensure good drainage - standing water spreads the fungus quickly between plants.',
    nextSteps: 'Mark affected plants, avoid re-planting bananas there, and submit a report for site-specific advice.',
  },
  {
    id: 'potato-late-blight', name: 'Potato Late Blight', crop: 'Potato', category: 'Vegetables', type: 'Fungal',
    image: IMG.leafSpots,
    symptoms: 'Water-soaked dark patches on leaves with white fungal growth on the underside in humid mornings. Tubers develop reddish-brown dry rot inside.',
    causes: 'Water mould Phytophthora infestans, favoured by cool nights, humid days and fog. Can destroy an unprotected crop in days.',
    prevention: 'Use certified seed; destroy volunteer plants; earthing-up protects tubers; preventive fungicide sprays (mancozeb, cymoxanil) when weather warnings are issued locally.',
    waterManagement: 'Irrigate early in the day so foliage dries before nightfall; keep foliage dry in foggy weeks.',
    nextSteps: 'Harvest affected crop early if blight spreads, and report the outbreak for regional alerts.',
  },
  {
    id: 'okra-leaf-curl', name: 'Okra Yellow Vein Mosaic', crop: 'Okra (Lady Finger)', category: 'Vegetables', type: 'Viral',
    image: IMG.leafGreenSpots,
    symptoms: 'Bright yellow veins spread across green leaves; fruits become small, pale and distorted. Yield can drop almost completely in young infected crops.',
    causes: 'Virus spread by whiteflies; very high in summer-sown crops grown near old infected fields.',
    prevention: 'Sow resistant varieties; time sowing to escape whitefly peaks; remove infected plants early; use yellow sticky traps; manage whitefly with approved sprays.',
    waterManagement: 'Regular irrigation keeps plants vigorous; avoid water stress that makes plants more attractive to pests.',
    nextSteps: 'Remove yellow plants and report the field for whitefly management advice.',
  },
  {
    id: 'mango-powdery-mildew', name: 'Mango Powdery Mildew', crop: 'Mango', category: 'Fruits', type: 'Fungal',
    image: IMG.leafFungus,
    symptoms: 'White powdery coating on flower panicles, young leaves and small fruits. Affected flowers drop and fruits crack or stay small.',
    causes: 'Fungus Oidium mangiferae, favoured by cool cloudy mornings with high humidity during flowering season.',
    prevention: 'Spray wettable sulphur or recommended fungicide at panicle emergence; keep the canopy open by pruning; avoid dense planting.',
    waterManagement: 'Avoid overhead sprinklers during flowering; keep humidity around the canopy low.',
    nextSteps: 'Report with photos of the panicle so experts can suggest the right spray schedule for your district.',
  },
  {
    id: 'brinjal-borer', name: 'Brinjal Shoot & Fruit Borer', crop: 'Brinjal (Eggplant)', category: 'Vegetables', type: 'Other Disorder',
    image: IMG.leafSpots,
    symptoms: 'Dried, withered shoots with tiny holes; bored fruits with circular holes and frass (insect waste) inside, making them unmarketable.',
    causes: 'Larva of the moth Leucinodes orbonalis. Heavy infestation in warm months with repeated overlapping plantings.',
    prevention: 'Collect and destroy affected shoots and fruits; install pheromone traps; encourage natural enemies; spray neem-based insecticide or recommended chemicals at egg-laying peaks, rotating modes of action.',
    waterManagement: 'Drip irrigation avoids excess humidity that helps moth survival.',
    nextSteps: 'Report the infestation level so an expert can design a season-long management plan.',
  },
  {
    id: 'grape-downy-mildew', name: 'Grape Downy Mildew', crop: 'Grape', category: 'Fruits', type: 'Fungal',
    image: IMG.leafFungus,
    symptoms: 'Pale yellow oily spots on upper leaf surface with white downy growth beneath; berries turn grey-brown and shrivel. Defoliation weakens the vine.',
    causes: 'Fungus Plasmopara viticola, spreading in warm, wet, humid weather especially after rain or heavy dew.',
    prevention: 'Prune for airflow; remove wild vines nearby; preventive sprays of contact fungicide before rain, systemic ones after early infection, as locally advised.',
    waterManagement: 'Avoid overhead irrigation; use drip and manage canopy so leaves dry quickly.',
    nextSteps: 'Send photos of leaf undersides through the reporting page for spray-timing advice.',
  },
  {
    id: 'bacterial-wilt', name: 'Bacterial Wilt', crop: 'Tomato / Brinjal', category: 'Vegetables', type: 'Bacterial',
    image: IMG.leafSpots,
    symptoms: 'Plants wilt suddenly in hot weather with no leaf yellowing at first; when the stem is cut and dipped in water, milky bacterial ooze streams out.',
    causes: 'Soil bacterium Ralstonia solanacearum entering through roots. Persists in soil for years and spreads through irrigation water.',
    prevention: 'Grow resistant rootstock or varieties; long rotation with non-solanaceous crops; soil solarization in hot months; avoid planting in infested fields for several seasons.',
    waterManagement: 'Use separate irrigation channels - water flowing through infected fields spreads the bacterium.',
    nextSteps: 'Report the patch pattern of wilting so experts can suggest whether the field is fit for solanaceous crops.',
  },
  {
    id: 'citrus-canker', name: 'Citrus Canker', crop: 'Citrus', category: 'Fruits', type: 'Bacterial',
    image: IMG.leafGreenSpots,
    symptoms: 'Raised corky brown lesions with yellow halos on leaves, twigs and fruits. Severe infection causes leaf drop and fruit blemish.',
    causes: 'Bacterium Xanthomonas citri entering through stomata and wounds; spread by rain splash and wind, worst in monsoon.',
    prevention: 'Prune infected twigs during dry weather and burn them; spray copper-based bactericide before monsoon; establish windbreaks; use disease-free planting material.',
    waterManagement: 'Avoid overhead irrigation which spreads bacteria leaf to leaf.',
    nextSteps: 'Report affected trees so experts can advise on pruning and copper spray schedules.',
  },
];

export interface ExpertProfile {
  id: string;
  name: string;
  qualification: string;
  specialization: string;
  experience: string;
  photo: string;
  bio: string;
  availability: string;
}

export const EXPERTS: ExpertProfile[] = [
  {
    id: 'demo-expert-1', name: 'Dr. Anil Deshmukh', qualification: 'Ph.D. Plant Pathology',
    specialization: 'Crop Diseases', experience: '18 years',
    photo: IMG.expert1,
    bio: 'Specialist in fungal and viral diseases of tomato, rice and vegetable crops. Has guided thousands of farmers on integrated disease management.',
    availability: 'Mon-Sat, 9 AM - 5 PM',
  },
  {
    id: 'demo-expert-2', name: 'Dr. Meera Krishnan', qualification: 'M.Sc. Soil Science, Ph.D. Agronomy',
    specialization: 'Soil Health & Fertilizers', experience: '12 years',
    photo: IMG.expert2,
    bio: 'Focuses on soil testing, organic matter management and balanced fertilizer schedules for field crops and orchards.',
    availability: 'Mon-Fri, 10 AM - 4 PM',
  },
  {
    id: 'demo-expert-3', name: 'Dr. Ravi Patwardhan', qualification: 'Ph.D. Agricultural Entomology',
    specialization: 'Pest Management', experience: '15 years',
    photo: IMG.expert3,
    bio: 'Expert in integrated pest management for bollworms, borers and sucking pests, with emphasis on safe and economical practices.',
    availability: 'Tue-Sun, 8 AM - 2 PM',
  },
];

export const STATES = [
  'Andhra Pradesh', 'Bihar', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan',
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal',
];

export const DISTRICTS: Record<string, string[]> = {
  'Andhra Pradesh': ['Guntur', 'Kurnool', 'Krishna', 'Anantapur'],
  Bihar: ['Patna', 'Muzaffarpur', 'Gaya', 'Bhagalpur'],
  Gujarat: ['Ahmedabad', 'Rajkot', 'Vadodara', 'Junagadh'],
  Haryana: ['Karnal', 'Hisar', 'Kurukshetra', 'Sirsa'],
  Karnataka: ['Bengaluru Rural', 'Belagavi', 'Mysuru', 'Hubballi-Dharwad'],
  Kerala: ['Thrissur', 'Kottayam', 'Palakkad', 'Kollam'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Ujjain'],
  Maharashtra: ['Pune', 'Nashik', 'Nagpur', 'Aurangabad'],
  Odisha: ['Cuttack', 'Bhubaneswar', 'Sambalpur', 'Balasore'],
  Punjab: ['Ludhiana', 'Amritsar', 'Patiala', 'Bathinda'],
  Rajasthan: ['Jaipur', 'Kota', 'Bikaner', 'Sri Ganganagar'],
  'Tamil Nadu': ['Coimbatore', 'Thanjavur', 'Madurai', 'Salem'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi', 'Meerut'],
  'West Bengal': ['Kolkata', 'Bardhaman', 'Hooghly', 'Murshidabad'],
};

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const GROWTH_STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting'];
