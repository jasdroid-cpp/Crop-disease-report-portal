import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, RefreshCw, MapPin, Droplets, CloudRain, Wind, Thermometer,
  CloudSun, Sun, Cloud, CloudLightning, CloudDrizzle, CalendarDays, Info, Sprout, AlertTriangle,
} from 'lucide-react';
import { PageHeader, SectionHeading, SampleDataNote, Skeleton, Modal } from '@/components/ui';
import { SOILS, CLIMATES, type SoilInfo, type ClimateZone } from '@/data/knowledge';
import { useLanguage } from '@/lib/i18n';
import { CropName } from '@/lib/cropNames';
import { useLocationContext } from '@/context/LocationContext';
import LocationControl from '@/components/LocationControl';

// Representative soil type for each state, used by the regional soil section.
const REGION_SOIL: Record<string, string> = {
  Maharashtra: 'black',
  'Madhya Pradesh': 'black',
  Gujarat: 'black',
  Karnataka: 'red',
  'Tamil Nadu': 'red',
  'Andhra Pradesh': 'red',
  Telangana: 'red',
  'Uttar Pradesh': 'alluvial',
  Punjab: 'alluvial',
  Haryana: 'alluvial',
  Bihar: 'alluvial',
  'West Bengal': 'alluvial',
  Rajasthan: 'sandy',
  Kerala: 'laterite',
  Odisha: 'laterite',
};

const SOIL_TIPS: Record<string, { ph: string; moisture: string }> = {
  black: {
    ph: 'Usually neutral to slightly alkaline (pH 7.0-8.5). Add gypsum where the soil is sodic and use organic matter regularly.',
    moisture: 'Clay-rich and holds water well. Avoid working or irrigating when wet; allow the top layer to dry between waterings to prevent cracking.',
  },
  red: {
    ph: 'Usually slightly acidic to neutral (pH 5.5-7.0). Lime helps where the soil is strongly acidic.',
    moisture: 'Light and free-draining, so it dries fast. Irrigate more often in small amounts and add mulch or compost to hold moisture.',
  },
  alluvial: {
    ph: 'Usually neutral to slightly alkaline (pH 6.5-8.0). Add organic manure and zinc where levels are low.',
    moisture: 'Fertile and moisture-retentive. Irrigate at critical growth stages and avoid waterlogging during heavy rain.',
  },
  sandy: {
    ph: 'Often alkaline (pH 7.5-8.5). Add organic matter, gypsum and sulphur where needed.',
    moisture: 'Drains very quickly. Use drip irrigation and mulch; apply fertilizer in small split doses to reduce loss.',
  },
  laterite: {
    ph: 'Usually acidic (pH 5.0-6.5). Lime before sowing crops that prefer neutral soil.',
    moisture: 'Drains well but low in fertility. Add compost, green manure and rock phosphate; mulch to conserve moisture.',
  },
};

interface CurrentWeather {
  temp: number;
  humidity: number;
  rain: number;
  wind: number;
  condition: string;
  code: number;
  isSample: boolean;
  locationLabel: string;
}

interface ForecastDay {
  date: string;
  max: number;
  min: number;
  rainChance: number;
  rain: number;
  code: number;
}

const WEATHER_CODES: Record<number, { label: string; icon: typeof Sun }> = {
  0: { label: 'Clear sky', icon: Sun },
  1: { label: 'Mostly sunny', icon: Sun },
  2: { label: 'Partly cloudy', icon: CloudSun },
  3: { label: 'Cloudy', icon: Cloud },
  45: { label: 'Fog', icon: Cloud },
  48: { label: 'Fog', icon: Cloud },
  51: { label: 'Light drizzle', icon: CloudDrizzle },
  61: { label: 'Light rain', icon: CloudRain },
  63: { label: 'Rain', icon: CloudRain },
  65: { label: 'Heavy rain', icon: CloudRain },
  80: { label: 'Rain showers', icon: CloudRain },
  95: { label: 'Thunderstorm', icon: CloudLightning },
  99: { label: 'Thunderstorm', icon: CloudLightning },
};

function codeInfo(code: number) {
  return WEATHER_CODES[code] ?? { label: 'Cloudy', icon: CloudSun };
}

// Sample forecast shown only when the live weather service cannot be reached.
const SAMPLE_FORECAST: ForecastDay[] = [
  { date: 'Today', max: 31, min: 22, rainChance: 20, rain: 0, code: 2 },
  { date: 'Day 2', max: 30, min: 22, rainChance: 35, rain: 2, code: 61 },
  { date: 'Day 3', max: 29, min: 21, rainChance: 60, rain: 8, code: 63 },
  { date: 'Day 4', max: 28, min: 21, rainChance: 45, rain: 4, code: 61 },
  { date: 'Day 5', max: 30, min: 22, rainChance: 15, rain: 0, code: 1 },
  { date: 'Day 6', max: 32, min: 23, rainChance: 10, rain: 0, code: 0 },
  { date: 'Day 7', max: 31, min: 22, rainChance: 25, rain: 1, code: 2 },
];

function sampleCurrent(label: string): CurrentWeather {
  return { temp: 29, humidity: 68, rain: 4, wind: 11, condition: 'Partly cloudy', code: 2, isSample: true, locationLabel: label };
}

async function fetchWeather(location: string): Promise<{ current: CurrentWeather; forecast: ForecastDay[] }> {
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
  );
  if (!geoRes.ok) throw new Error('geolocation failed');
  const geo = await geoRes.json();
  const place = geo?.results?.[0];
  if (!place) throw new Error('Location not found. Try a nearby town or district name.');
  const { latitude, longitude, name, admin1, country } = place;
  const label = [name, admin1, country].filter(Boolean).join(', ');

  const wRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&timezone=auto&forecast_days=7`
  );
  if (!wRes.ok) throw new Error('weather failed');
  const w = await wRes.json();
  if (!w?.current || !w?.daily) throw new Error('Unexpected weather response');

  return {
    current: {
      temp: Math.round(w.current.temperature_2m),
      humidity: Math.round(w.current.relative_humidity_2m),
      rain: w.current.precipitation ?? 0,
      wind: Math.round(w.current.wind_speed_10m),
      condition: codeInfo(w.current.weather_code).label,
      code: w.current.weather_code,
      isSample: false,
      locationLabel: label,
    },
          forecast: w.daily.time.map((d: string, i: number) => ({
      date: new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      max: Math.round(w.daily.temperature_2m_max[i]),
      min: Math.round(w.daily.temperature_2m_min[i]),
      rainChance: w.daily.precipitation_probability_max?.[i] ?? 0,
      rain: Math.round((w.daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
      code: w.daily.weather_code[i],
    })),
  };
}

function WeatherCard({ icon: Icon, label, value, unit }: { icon: typeof Sun; label: string; value: string | number; unit: string }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary-700" />
      </span>
      <div>
        <div className="text-xs text-muted">{label}</div>
        <div className="text-xl font-bold text-ink">{value}<span className="text-sm font-medium text-muted ml-1">{unit}</span></div>
      </div>
    </div>
  );
}

export default function Weather() {
  const { lang } = useLanguage();
  const { location } = useLocationContext();
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<CurrentWeather | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>(SAMPLE_FORECAST);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedSoil, setSelectedSoil] = useState<SoilInfo | null>(null);
  const [selectedClimate, setSelectedClimate] = useState<ClimateZone | null>(null);

  // Load live weather for the shared location; fall back to labelled sample data.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setCurrent(null);
      try {
        const data = await fetchWeather(location.city);
        if (!cancelled) {
          setCurrent(data.current);
          setForecast(data.forecast);
          setNotice(null);
        }
      } catch {
        if (!cancelled) {
          setCurrent(sampleCurrent(`${location.city}, ${location.state} (sample)`));
          setForecast(SAMPLE_FORECAST);
          setNotice('Live weather service could not be reached. Showing clearly labelled sample values - use Refresh or search your location to retry.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [location.city, location.state]);

  const doSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setNotice(null);
    try {
      const data = await fetchWeather(q);
      setCurrent(data.current);
      setForecast(data.forecast);
    } catch (err) {
      const message = err instanceof Error && !err.message.includes('failed') ? err.message : 'Could not load live weather for that place. Showing sample values instead.';
      setCurrent(sampleCurrent(q));
      setForecast(SAMPLE_FORECAST);
      setNotice(message);
    } finally {
      setLoading(false);
    }
  };

  const refresh = () => {
    if (query.trim()) doSearch();
    else {
      setLoading(true);
      fetchWeather(location.city)
        .then((d) => { setCurrent(d.current); setForecast(d.forecast); setNotice(null); })
        .catch(() => setNotice('Refresh failed - showing sample values. Check your internet connection.'))
        .finally(() => setLoading(false));
    }
  };

  // Farming advice generated from the current weather and 7-day forecast.
  const advice = useMemo(() => {
    const tips: string[] = [];
    const dryDays = forecast.filter((d) => d.rain < 1 && d.rainChance < 30).length;
    const rainyDays = forecast.filter((d) => d.rainChance >= 50 || d.rain >= 5).length;
    const maxTemp = Math.max(current?.temp ?? 0, ...forecast.map((d) => d.max));
    const minTemp = Math.min(current?.temp ?? 99, ...forecast.map((d) => d.min));
    const humidity = current?.humidity ?? 0;

    if (dryDays >= 4) {
      tips.push(`No useful rain is expected on about ${dryDays} of the next ${forecast.length} days. Plan light irrigation for moisture-stressed crops, preferably early morning or evening.`);
    }
    if (rainyDays >= 1) {
      tips.push('Rain is likely in the next week. Postpone fertilizer top-dressing and pesticide spraying on rainy days so they are not washed away.');
    }
    if (humidity >= 75 || rainyDays >= 3) {
      tips.push('High humidity or repeated rain raises the risk of fungal diseases. Check leaves for spots, ensure drainage and good air flow, and avoid wetting the foliage while irrigating.');
    }
    if (maxTemp >= 35) {
      tips.push('High temperature can cause heat stress. Irrigate in the evening, apply mulch to keep the soil cool, and give a light shade to young seedlings.');
    }
    if (minTemp <= 8) {
      tips.push('Low night temperature can damage tender crops. Cover nurseries and young plants, and irrigate lightly before a cold night.');
    }
    if (tips.length === 0) {
      tips.push('Weather looks moderate this week. Continue normal irrigation and field work, and check the crop daily for early signs of pests or disease.');
    }
    tips.push('Always confirm spray and fertilizer plans with your local agriculture officer.');
    return tips;
  }, [current, forecast]);

  // Soil type for the selected region.
  const regionSoil = useMemo(() => {
    const id = REGION_SOIL[location.state] ?? 'black';
    return SOILS.find((s) => s.id === id) ?? SOILS[0];
  }, [location.state]);
  const regionSoilTips = SOIL_TIPS[regionSoil.id] ?? SOIL_TIPS.black;

  const ConditionIcon = current ? codeInfo(current.code).icon : CloudSun;

  return (
    <div>
      <PageHeader title="Weather, Soil & Climate" subtitle="Understand your farming conditions before you sow.">
        <form onSubmit={doSearch} className="mt-8 flex max-w-md gap-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-white/30 bg-white/10 backdrop-blur pl-11 pr-4 py-3 text-sm text-white placeholder:text-primary-100/70 focus:outline-none focus:ring-2 focus:ring-accent-400"
              placeholder="Enter your village, district or city"
              aria-label="Location search"
            />
          </div>
          <button type="submit" className="btn-accent !px-5" disabled={loading}>
            <Search className="w-4 h-4" /> <span className="hidden sm:inline">Search</span>
          </button>
        </form>
        <div className="mt-4">
          <LocationControl light />
        </div>
      </PageHeader>

      <div className="container-page py-12">
        {notice && (
          <div className="mb-8 flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3" role="status">
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">{notice}</div>
            <button onClick={refresh} className="btn-outline !px-3 !py-1.5 text-xs shrink-0">Retry</button>
          </div>
        )}

        {loading && !current ? (
          <div role="status" aria-live="polite" aria-label="Loading weather">
            <div className="card p-6 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex items-center gap-5">
                  <Skeleton className="w-20 h-20 !rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-28" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 flex-1">
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
            <span className="sr-only">Loading weather...</span>
          </div>
        ) : current ? (
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="section-title">Current Weather</h2>
                <p className="text-sm text-muted mt-1 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> {current.locationLabel}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {current.isSample && <SampleDataNote label="Sample weather values - not live data" />}
                <button onClick={refresh} className="btn-outline !px-4 !py-2 text-xs" disabled={loading}>
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </button>
              </div>
            </div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex items-center gap-5">
                  <ConditionIcon className="w-20 h-20 text-accent-500" />
                  <div>
                    <div className="text-5xl font-bold text-ink">{current.temp}°C</div>
                    <div className="text-muted mt-1">{current.condition}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 flex-1 sm:pl-8 sm:border-l border-gray-100">
                  <WeatherCard icon={CloudRain} label="Rainfall (today)" value={current.rain} unit="mm" />
                  <WeatherCard icon={Droplets} label="Humidity" value={current.humidity} unit="%" />
                  <WeatherCard icon={Wind} label="Wind speed" value={current.wind} unit="km/h" />
                </div>
              </div>
            </motion.div>

            <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-primary-700" /> 7-Day Forecast
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mb-4">
              {forecast.map((d, i) => {
                const info = codeInfo(d.code);
                return (
                  <motion.div
                    key={d.date + i}
                    initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className="card p-4 text-center"
                  >
                    <div className="text-xs font-semibold text-muted uppercase tracking-wide">{d.date}</div>
                    <info.icon className="w-10 h-10 mx-auto my-3 text-accent-500" />
                    <div className="text-sm font-bold text-ink">{d.max}° <span className="text-muted font-medium">/ {d.min}°</span></div>
                    <div className="text-xs text-muted mt-1 flex items-center justify-center gap-1">
                      <Droplets className="w-3.5 h-3.5 text-blue-500" /> {d.rainChance}% rain
                    </div>
                    <div className="text-[11px] text-muted mt-1">{info.label}</div>
                  </motion.div>
                );
              })}
            </div>
            {current.isSample && (
              <p className="text-xs text-muted mb-10 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" /> Forecast below is sample demonstration data, not a real forecast.
              </p>
            )}
          </section>
        ) : null}

        {/* Weather alerts */}
        {current && (current.temp >= 38 || current.temp <= 5 || current.rain > 20) && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start gap-2" role="alert">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong>Weather alert:</strong>{' '}
              {current.temp >= 38 && 'High temperature - protect crops from heat stress and irrigate in the evening. '}
              {current.temp <= 5 && 'Low temperature - protect young plants from cold and frost. '}
              {current.rain > 20 && 'Heavy rainfall - check drainage and avoid waterlogging.'}
            </div>
          </div>
        )}

        {/* Weather chart (rain probability) */}
        {forecast.length > 0 && (
          <div className="card p-5 mb-6">
            <h3 className="text-sm font-semibold text-ink mb-4 flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-primary-700" /> Rain probability - 7 days
            </h3>
            <div className="flex items-end gap-2 h-32">
              {forecast.map((d, i) => (
                <div key={d.date + i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-primary-100 rounded-t-md relative" style={{ height: `${Math.max(4, d.rainChance)}%` }}>
                    <div className="absolute inset-0 bg-primary-600/70 rounded-t-md" />
                  </div>
                  <span className="text-[10px] text-muted">{d.rainChance}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Farming tip tied to forecast */}
        {forecast.length > 0 && (
          <div className="card p-5 mb-14 flex gap-3 bg-primary-50/60 border border-primary-100">
            <CalendarDays className="w-5 h-5 text-primary-700 shrink-0 mt-0.5" />
            <p className="text-sm text-ink">
              <strong>Farming tip:</strong> if the forecast shows more than 50% rain probability, postpone spraying
              and fertilizer application - heavy rain washes them away. Plan irrigation on dry days only.
            </p>
          </div>
        )}

        {/* Farming advice generated from the forecast */}
        {current && (
          <div className="card p-5 mb-10 bg-amber-50/60 border border-amber-100">
            <h3 className="text-sm font-semibold text-ink mb-2 flex items-center gap-2">
              <Sprout className="w-4 h-4 text-primary-700" /> Farming advice for {location.city}
            </h3>
            <ul className="text-sm text-muted space-y-1.5 list-disc pl-5">
              {advice.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        )}

        {/* Soil for the selected region */}
        <section className="mb-14">
          <SectionHeading
            title={`Soil in ${location.state}`}
            subtitle="A representative soil type for your region, with crops suited to it and pH and moisture tips."
          />
          <div className="card p-6 border border-primary-100">
            <div className="grid lg:grid-cols-2 gap-6">
              <div>
                <span className="badge bg-primary-50 text-primary-900">Common soil type</span>
                <h3 className="mt-3 text-xl font-bold text-ink">{regionSoil.name}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{regionSoil.characteristics}</p>
                <p className="mt-3 text-sm text-ink/80 leading-relaxed">{regionSoil.waterRetention}</p>
              </div>
              <div className="space-y-4">
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm">Recommended crops</h4>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {regionSoil.suitableCrops.map((c) => (
                      <span key={c} className="badge bg-white border border-gray-200 text-ink">
                        <CropName name={c} lang={lang} />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm">pH tip</h4>
                  <p className="text-sm text-muted mt-1">{regionSoilTips.ph}</p>
                </div>
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm">Moisture tip</h4>
                  <p className="text-sm text-muted mt-1">{regionSoilTips.moisture}</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted flex items-start gap-1.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              Soil differs within a state. Confirm your soil type and pH with a local soil test or soil health card.
            </p>
          </div>
        </section>

        {/* Soil section */}
        <section>
          <SectionHeading
            title="Understand Your Soil"
            subtitle="Tap a soil card to learn its characteristics, water retention, suitable crops and general improvement practices."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOILS.map((soil, i) => (
              <motion.button
                key={soil.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedSoil(soil)}
                className="card-hoverable overflow-hidden text-left group"
              >
                <div className="h-40 overflow-hidden">
                  <img src={soil.image} alt={soil.name} width={400} height={160} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-ink">{soil.name}</h3>
                  <p className="mt-2 text-sm text-muted line-clamp-2">{soil.characteristics}</p>
                  <span className="mt-3 inline-block text-sm font-semibold text-primary-700">View details →</span>
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Climate zones section */}
        <section className="mt-14">
          <SectionHeading
            title="Climate Zones of India"
            subtitle="Every region has its own rainfall, temperature and crop pattern. Tap a zone to see what it means for your farm."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CLIMATES.map((zone, i) => (
              <motion.button
                key={zone.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: Math.min(i * 0.04, 0.3) }}
                onClick={() => setSelectedClimate(zone)}
                className="card-hoverable p-5 text-left flex flex-col group"
              >
                <h3 className="font-semibold text-ink">{zone.name}</h3>
                <div className="mt-3 space-y-1.5 text-xs text-muted">
                  <p className="flex items-start gap-1.5"><MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span className="line-clamp-2">{zone.regions.slice(0, 4).join(', ')}{zone.regions.length > 4 ? ` +${zone.regions.length - 4}` : ''}</span></p>
                  <p className="flex items-start gap-1.5"><CloudRain className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span className="line-clamp-1">{zone.rainfall}</span></p>
                  <p className="flex items-start gap-1.5"><Thermometer className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span className="line-clamp-1">{zone.temperature}</span></p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {zone.crops.slice(0, 3).map((c) => (
                    <span key={c} className="badge bg-primary-50 text-primary-900"><CropName name={c} lang={lang} /></span>
                  ))}
                </div>
                <span className="mt-3 inline-block text-sm font-semibold text-primary-700">View details →</span>
              </motion.button>
            ))}
          </div>
        </section>

        <div className="mt-14 card p-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-primary-900 to-primary-700 border-0">
          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Know your soil? Find what grows best.</h3>
            <p className="text-primary-100 text-sm mt-1">Open the Seasonal Crop Calendar to see crops matched to your region and month.</p>
          </div>
          <Link to="/season-crop" className="btn-accent shrink-0">
            <CalendarDays className="w-4 h-4" /> Season Crop Calendar
          </Link>
        </div>
      </div>

      {/* Soil detail modal */}
      <Modal open={!!selectedSoil} onClose={() => setSelectedSoil(null)} wide>
        {selectedSoil && (
          <div>
            <img src={selectedSoil.image} alt={selectedSoil.name} width={800} height={208} loading="lazy" className="w-full h-52 object-cover rounded-t-2xl sm:rounded-t-3xl" />
            <div className="p-6 sm:p-8">
              <h3 className="text-2xl font-bold text-ink">{selectedSoil.name}</h3>
              <div className="mt-5 grid sm:grid-cols-2 gap-5">
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm mb-1.5">Characteristics</h4>
                  <p className="text-sm text-muted leading-relaxed">{selectedSoil.characteristics}</p>
                </div>
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm mb-1.5">Water retention</h4>
                  <p className="text-sm text-muted leading-relaxed">{selectedSoil.waterRetention}</p>
                </div>
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm mb-1.5">Suitable crops</h4>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selectedSoil.suitableCrops.map((c) => (
                      <span key={c} className="badge bg-primary-50 text-primary-900"><CropName name={c} lang={lang} /></span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-cream p-4">
                  <h4 className="font-semibold text-primary-900 text-sm mb-1.5">General improvement practices</h4>
                  <p className="text-sm text-muted leading-relaxed">{selectedSoil.improvement}</p>
                </div>
              </div>
              <p className="mt-5 text-xs text-muted flex items-start gap-1.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                This is general guidance. Confirm your exact soil type with a local soil health card or soil test.
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Climate zone detail modal */}
      <Modal open={!!selectedClimate} onClose={() => setSelectedClimate(null)} wide>
        {selectedClimate && (
          <div className="p-6 sm:p-8">
            <h3 className="text-2xl font-bold text-ink">{selectedClimate.name}</h3>
            <p className="mt-3 text-sm text-muted leading-relaxed">{selectedClimate.note}</p>
            <div className="mt-5 grid sm:grid-cols-2 gap-5">
              <div className="rounded-xl bg-cream p-4">
                <h4 className="font-semibold text-primary-900 text-sm mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> Regions covered
                </h4>
                <div className="flex flex-wrap gap-2 mt-1">
                  {selectedClimate.regions.map((r) => (
                    <span key={r} className="badge bg-white border border-gray-200 text-ink">{r}</span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-cream p-4">
                <h4 className="font-semibold text-primary-900 text-sm mb-1.5 flex items-center gap-1.5">
                  <CloudRain className="w-4 h-4" /> Rainfall
                </h4>
                <p className="text-sm text-muted leading-relaxed">{selectedClimate.rainfall}</p>
                <h4 className="font-semibold text-primary-900 text-sm mt-4 mb-1.5 flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4" /> Temperature
                </h4>
                <p className="text-sm text-muted leading-relaxed">{selectedClimate.temperature}</p>
              </div>
              <div className="rounded-xl bg-cream p-4 sm:col-span-2">
                <h4 className="font-semibold text-primary-900 text-sm mb-2 flex items-center gap-1.5">
                  <Sprout className="w-4 h-4" /> Main crops of the zone
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedClimate.crops.map((c) => (
                    <span key={c} className="badge bg-primary-50 text-primary-900"><CropName name={c} lang={lang} /></span>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-5 text-xs text-muted flex items-start gap-1.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              Zones are simplified regional averages. Your district can differ - confirm with your local Krishi Vigyan Kendra or agriculture office.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
