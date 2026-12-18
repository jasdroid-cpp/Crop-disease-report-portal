import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CloudSun, CalendarDays, FlaskConical, Bug, FileUp,
  CheckCircle2, ArrowRight, AlertTriangle, CloudRainWind, BookOpen, Users,
  Thermometer, Droplets, CloudRain, Bot, PlayCircle, Sprout, Leaf,
} from 'lucide-react';
import { IMG, CROPS } from '@/data/knowledge';
import { CropName } from '@/lib/cropNames';
import { useLanguage } from '@/lib/i18n';
import { useAuth } from '@/context/AuthContext';

const SERVICES = [
  { to: '/weather', icon: CloudSun, title: 'Weather, Soil & Climate', desc: 'Check live weather, forecast and understand major Indian soil types.' },
  { to: '/season-crop', icon: CalendarDays, title: 'Season Crop Calendar', desc: 'Discover suitable crops, vegetables and fruits by month, season and region.' },
  { to: '/fertilizer', icon: FlaskConical, title: 'Fertilizer Guide', desc: 'Learn about nutrients, fertilizers and natural soil care.' },
  { to: '/disease', icon: Bug, title: 'Crop Disease Library', desc: 'Search crop diseases with symptoms, causes and prevention.' },
  { to: '/report', icon: FileUp, title: 'Report a Problem', desc: 'Upload a crop photo or video and get an expert solution instantly.' },
  { to: '/', icon: Bot, title: 'AI Assistant', desc: 'Ask farming questions in English, Hindi or Marathi.', action: 'ai' },
];

const WHY = [
  { icon: BookOpen, title: 'Easy farming information', desc: 'Simple language, clear guides - designed for every farmer.' },
  { icon: CloudRainWind, title: 'Crop-specific guidance', desc: 'Advice filtered by your crop, season, soil and region.' },
  { icon: Users, title: 'Expert assistance', desc: 'Real agricultural experts review your reported problems.' },
  { icon: FileUp, title: 'Problem reporting & tracking', desc: 'Submit photos, follow each step until it is resolved.' },
  { icon: CheckCircle2, title: 'Accessible farming resources', desc: 'Works on any phone - no special app or training needed.' },
];

const DAILY_TIPS = [
  'Water crops early morning or late evening to reduce evaporation loss.',
  'Scout the underside of leaves weekly for early signs of pests.',
  'Apply organic manure 2-3 weeks before sowing for best results.',
  'Avoid spraying pesticides when rain is expected within 6 hours.',
  'Keep field bunds clean to stop weeds from spreading into crops.',
  'Test your soil every 2-3 years to adjust fertilizer doses.',
];

const VIDEOS = [
  { title: 'Smart farming basics', url: 'https://www.youtube.com/embed/5gqC8k6v8vA' },
  { title: 'Organic compost making', url: 'https://www.youtube.com/embed/8mP5xOg3T1k' },
  { title: 'Pest control naturally', url: 'https://www.youtube.com/embed/2yJgBsZDuTo' },
];

export default function Home() {
  const { profile } = useAuth();
  const { lang } = useLanguage();
  const [weather, setWeather] = useState<{ temp: number; humidity: number; rain: number; condition: string } | null>(null);
  const tip = DAILY_TIPS[new Date().getDate() % DAILY_TIPS.length];

  const currentMonth = new Date().getMonth() + 1;
  const seasonalCrops = CROPS.filter((c) => c.months.includes(currentMonth)).slice(0, 6);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const geo = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=Pune&count=1&language=en&format=json');
        const g = await geo.json();
        const place = g?.results?.[0];
        if (!place) throw new Error('no place');
        const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code&timezone=auto`);
        const d = await w.json();
        if (!cancelled && d?.current) {
          setWeather({
            temp: Math.round(d.current.temperature_2m),
            humidity: Math.round(d.current.relative_humidity_2m),
            rain: d.current.precipitation ?? 0,
            condition: 'Live weather',
          });
        }
      } catch {
        if (!cancelled) setWeather(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const openAi = () => window.dispatchEvent(new CustomEvent('open-ai-chat'));

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <img src={IMG.hero} alt="Indian farmer in a green wheat field" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900/90 via-primary-900/70 to-primary-900/30" />
        <div className="container-page relative py-24 sm:py-32 lg:py-40">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-medium text-primary-100 mb-6 backdrop-blur">
              <CheckCircle2 className="w-3.5 h-3.5 text-accent-400" />
              Trusted farming support for every season
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
              Empowering Farmers with Smart Agriculture
            </h1>
            <p className="mt-4 text-base sm:text-lg text-primary-50/95 leading-relaxed">
              Discover smarter ways to grow, protect and manage your crops with AI-powered agricultural solutions.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/season-crop" className="btn-accent !px-7 !py-3 text-base">
                Explore Smart Farming <ArrowRight className="w-5 h-5" />
              </Link>
              <Link to="/disease" className="btn-ghost !px-7 !py-3 text-base backdrop-blur">
                Detect Crop Disease
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Weather overview widget */}
      <section className="container-page -mt-12 relative z-10 mb-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center">
              <CloudSun className="w-6 h-6 text-primary-700" />
            </span>
            <div>
              <div className="text-sm font-semibold text-ink">Weather overview - Pune</div>
              <div className="text-xs text-muted">Live conditions from Open-Meteo</div>
            </div>
          </div>
          {weather ? (
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <Thermometer className="w-5 h-5 text-primary-700" />
                <div><div className="text-xl font-bold text-ink">{weather.temp}°C</div><div className="text-xs text-muted">Temperature</div></div>
              </div>
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-primary-700" />
                <div><div className="text-xl font-bold text-ink">{weather.humidity}%</div><div className="text-xs text-muted">Humidity</div></div>
              </div>
              <div className="flex items-center gap-2">
                <CloudRain className="w-5 h-5 text-primary-700" />
                <div><div className="text-xl font-bold text-ink">{weather.rain} mm</div><div className="text-xs text-muted">Rainfall</div></div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted">Loading live weather...</div>
          )}
          <Link to="/weather" className="btn-outline !px-4 !py-2 text-xs shrink-0">Full forecast</Link>
        </motion.div>
      </section>

      {/* Farming statistics */}
      <section className="container-page py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Crops in library', value: CROPS.length, icon: Leaf },
            { label: 'Soil types', value: 6, icon: Sprout },
            { label: 'Crop categories', value: new Set(CROPS.map((c) => c.category)).size, icon: BookOpen },
            { label: 'Seasons covered', value: 3, icon: CalendarDays },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="card p-5 flex items-center gap-4">
              <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <s.icon className="w-5 h-5 text-primary-700" />
              </span>
              <div>
                <div className="text-2xl font-bold text-ink">{s.value}</div>
                <div className="text-xs text-muted">{s.label}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Daily farming tip */}
      <section className="container-page py-4">
        <div className="card p-5 flex gap-3 bg-primary-50/60 border border-primary-100">
          <CheckCircle2 className="w-5 h-5 text-primary-700 shrink-0 mt-0.5" />
          <p className="text-sm text-ink"><strong>Daily farming tip:</strong> {tip}</p>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="bg-white py-16 sm:py-20 scroll-mt-20">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Our Services</span>
            <h2 className="section-title mt-3">Everything your farm needs, in one place</h2>
            <p className="mt-3 text-muted">Six services - plus more through the main navigation above.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s, i) => (
              <motion.div key={s.to + s.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.07 }}>
                {s.action === 'ai' ? (
                  <button onClick={openAi} className="card-hoverable block p-6 h-full group w-full text-left">
                    <span className="inline-flex w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mb-4 group-hover:bg-primary-900 transition-colors">
                      <s.icon className="w-6 h-6 text-primary-700 group-hover:text-accent-400 transition-colors" />
                    </span>
                    <h3 className="text-lg font-semibold text-ink">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{s.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
                      Open assistant <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </button>
                ) : (
                  <Link to={s.to} className="card-hoverable block p-6 h-full group">
                    <span className="inline-flex w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mb-4 group-hover:bg-primary-900 transition-colors">
                      <s.icon className="w-6 h-6 text-primary-700 group-hover:text-accent-400 transition-colors" />
                    </span>
                    <h3 className="text-lg font-semibold text-ink">{s.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{s.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
                      Open service <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">About KrishiMitra</span>
            <h2 className="section-title mt-3">Empowering Farmers with Smart Farming Solutions</h2>
            <p className="mt-4 text-muted leading-relaxed">
              KrishiMitra brings essential farming knowledge to your fingertips. Farmers often struggle to find
              reliable information about weather, soil, crop selection, fertilizers and plant diseases - and
              expert help can be far away and slow to reach.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              KrishiMitra solves this by combining live weather, a seasonal crop calendar, fertilizer and soil
              guides, a searchable disease library, and a direct reporting channel to agricultural experts.
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="relative">
            <img src={IMG.farmerField} alt="Farmers working in a green field" className="rounded-3xl shadow-card-hover w-full object-cover aspect-[4/3]" />
          </motion.div>
        </div>
      </section>

      {/* Seasonal crop recommendations */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Seasonal recommendations</span>
            <h2 className="section-title mt-3">Crops you can sow this month</h2>
            <p className="mt-3 text-muted">Based on the current month and the KrishiMitra crop library.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {seasonalCrops.map((crop, i) => (
              <motion.div key={crop.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="card-hoverable overflow-hidden">
                <img src={crop.image} alt={crop.name} className="w-full h-40 object-cover" />
                <div className="p-5">
                  <h3 className="font-semibold text-ink"><CropName name={crop.name} lang={lang} /></h3>
                  <p className="text-xs text-muted mt-1">{crop.sowingPeriod}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {crop.seasons.map((s) => (
                      <span key={s} className="badge bg-primary-50 text-primary-900 text-[11px]">{s}</span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/season-crop" className="btn-primary">Open Season Crop Calendar</Link>
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.img initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }} src={IMG.riceField} alt="Farmer in a paddy field" className="rounded-3xl shadow-card w-full object-cover aspect-[4/3]" />
          <div>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Why Choose KrishiMitra?</span>
            <h2 className="section-title mt-3">Built with farmers, for farmers</h2>
            <ul className="mt-6 space-y-5">
              {WHY.map((w) => (
                <li key={w.title} className="flex gap-4">
                  <span className="shrink-0 w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                    <w.icon className="w-5 h-5 text-primary-700" />
                  </span>
                  <div>
                    <div className="font-semibold text-ink">{w.title}</div>
                    <div className="text-sm text-muted mt-0.5">{w.desc}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* AI assistant section */}
      <section className="bg-primary-900 py-16 sm:py-20 text-white">
        <div className="container-page grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-sm font-semibold text-accent-400 uppercase tracking-wide">AI Assistant</span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3">Ask KrishiMitra AI anything about farming</h2>
            <p className="mt-4 text-primary-100 leading-relaxed">
              Get instant answers about crops, soil, fertilizers, pests, diseases, seasons and more - in English, Hindi or Marathi.
            </p>
            <button onClick={openAi} className="btn-accent !px-7 !py-3 text-base mt-8 inline-flex">
              <Bot className="w-5 h-5" /> Start chatting
            </button>
          </div>
          <div className="card p-6 bg-white/10 border border-white/20 backdrop-blur">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
                <Bot className="w-5 h-5 text-accent-400" />
              </span>
              <div className="text-sm font-semibold">KrishiMitra AI</div>
            </div>
            <p className="text-sm text-primary-100">Try: "What can I sow in July?" or "Yellow spots on wheat leaves"</p>
          </div>
        </div>
      </section>

      {/* Educational videos */}
      <section className="container-page py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Learn</span>
          <h2 className="section-title mt-3">Educational farming videos</h2>
          <p className="mt-3 text-muted">Watch and learn practical farming techniques.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {VIDEOS.map((v, i) => (
            <motion.div key={v.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="card overflow-hidden">
              <div className="aspect-video bg-black">
                <iframe src={v.url} title={v.title} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
              <div className="p-4 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-primary-700" />
                <span className="text-sm font-semibold text-ink">{v.title}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-16 sm:pb-20">
        <div className="relative rounded-3xl overflow-hidden">
          <img src={IMG.leafSpots} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-primary-900/90" />
          <div className="relative px-6 py-14 sm:px-14 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-medium text-primary-100 mb-5">
              <AlertTriangle className="w-3.5 h-3.5 text-accent-400" />
              Problem in your field right now?
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">Facing a Crop Problem?</h2>
            <p className="mt-3 text-primary-100 max-w-xl mx-auto">
              Share your crop problem and receive guidance from agricultural experts.
            </p>
            <Link to="/report" className="btn-accent !px-8 !py-3 text-base mt-8 inline-flex">
              <FileUp className="w-5 h-5" /> Report a Problem
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}