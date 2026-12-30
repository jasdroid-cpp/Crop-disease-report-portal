import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CloudSun, CalendarDays, FlaskConical, Bug, FileUp,
  CheckCircle2, ArrowRight, AlertTriangle, CloudRainWind, BookOpen, Zap,
  Leaf, TrendingUp,
} from 'lucide-react';
import { IMG } from '@/data/knowledge';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/lib/i18n';
import HomeVideoGallery from '@/components/HomeVideoGallery';

const SERVICES = [
  {
    to: '/weather', icon: CloudSun, title: 'Weather, Soil & Climate',
    desc: 'Check live weather, 5-day forecast and understand six major Indian soil types.',
  },
  {
    to: '/season-crop', icon: CalendarDays, title: 'Season Crop',
    desc: 'Discover suitable crops, vegetables and fruits by month, season and region.',
  },
  {
    to: '/fertilizer', icon: FlaskConical, title: 'Fertilizer Guide',
    desc: 'Learn about nutrients, fertilizers by growth stage, and natural soil care.',
  },
  {
    to: '/disease', icon: Bug, title: 'Crop Disease',
    desc: 'Search a library of crop diseases with symptoms, causes and prevention.',
  },
  {
    to: '/report', icon: FileUp, title: 'Report a Problem',
    desc: 'Upload a crop photo or video and get an instant crop diagnosis.'
  },
];

const HERO_FEATURES = [
  { icon: CloudSun, label: 'Real-time Weather' },
  { icon: Leaf, label: 'Crop Health' },
  { icon: FlaskConical, label: 'Soil Analysis' },
  { icon: TrendingUp, label: 'Smart Yield' },
];

function GoldBotanical({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g stroke="#F3C969" strokeWidth="1.2" strokeLinecap="round" opacity="0.55">
        <path d="M40 400 C 120 330 210 220 380 50" />
        <path d="M120 330 C 150 350 190 360 240 356" />
        <path d="M175 268 C 140 250 105 250 70 265" />
        <path d="M230 210 C 265 230 300 235 340 226" />
        <path d="M285 150 C 250 132 215 132 180 148" />
        <path d="M335 95 C 365 112 392 118 418 112" />
      </g>
      <g fill="none" stroke="#F3C969" strokeWidth="1.1" strokeLinecap="round" opacity="0.5">
        <path d="M120 330 C 100 310 90 285 96 258 C 124 274 136 302 120 330 Z" />
        <path d="M175 268 C 196 242 222 226 252 222 C 238 252 212 274 175 268 Z" />
        <path d="M230 210 C 210 184 200 158 208 130 C 236 148 246 178 230 210 Z" />
        <path d="M285 150 C 308 124 336 108 366 106 C 350 136 322 158 285 150 Z" />
        <path d="M335 95 C 320 70 314 46 320 20 C 344 38 356 66 335 95 Z" />
        <path d="M240 356 C 262 372 290 380 318 376 C 300 356 274 344 240 356 Z" />
        <path d="M70 265 C 52 242 46 218 52 192 C 76 210 86 238 70 265 Z" />
      </g>
    </svg>
  );
}

const WHY = [
  { icon: BookOpen, title: 'Easy farming information', desc: 'Simple language, clear guides - designed for every farmer.' },
  { icon: CloudRainWind, title: 'Crop-specific guidance', desc: 'Advice filtered by your crop, season, soil and region.' },
  { icon: Zap, title: 'Instant crop diagnosis', desc: 'Upload a photo or video and see the likely problem and solution right away.' },
  { icon: FileUp, title: 'Saved report history', desc: 'Every report and its photo or solution stays in your dashboard.' },
  { icon: CheckCircle2, title: 'Accessible farming resources', desc: 'Works on any phone - no special app or training needed.' },
];

export default function Home() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const brand = t('brandName');
  const welcome = t('homeWelcome');
  const welcomeParts = welcome.split(brand);

  return (
    <div>
      {/* Hero - forest and gold split layout */}
      <section className="km-hero relative overflow-hidden bg-primary-900">
        <div className="pointer-events-none absolute -top-40 -left-40 w-[34rem] h-[34rem] rounded-full bg-primary-500/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/4 right-0 w-[30rem] h-[30rem] rounded-full bg-accent-400/10 blur-3xl" />
        <GoldBotanical className="pointer-events-none absolute -left-24 -bottom-28 w-[26rem] h-[26rem] opacity-60" />
        <GoldBotanical className="pointer-events-none absolute -right-24 -top-24 w-[24rem] h-[24rem] opacity-40 rotate-180" />

        <div className="container-page relative py-16 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full km-glass px-4 py-2 text-xs font-medium text-primary-50/95 mb-7" >
                <span className="w-1.5 h-1.5 rounded-full bg-accent-400 shadow-[0_0_10px_rgba(243,201,105,0.9)]" aria-hidden="true" />
                <span className="notranslate" translate="no">Trusted farming support for every season</span>
              </span>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.08] notranslate" translate="no">
                {welcomeParts.length > 1 ? (
                  <>
                    <span className="text-white">{welcomeParts[0]}</span>
                    <span className="km-gold-text block">{brand}</span>
                    {welcomeParts.slice(1).join(brand) && (
                      <span className="text-white">{welcomeParts.slice(1).join(brand)}</span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-white block">{welcome}</span>
                    <span className="km-gold-text block">{brand}</span>
                  </>
                )}
              </h1>

              <p className="mt-5 text-xl sm:text-2xl font-semibold text-accent-300 tracking-wide notranslate" translate="no">
                {t('homeTagline')}
              </p>
              <p className="mt-4 max-w-xl text-base sm:text-lg text-primary-50/90 leading-relaxed notranslate" translate="no">
                {t('homeDesc')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={profile ? '/dashboard' : '/register'}
                  className="km-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-base font-semibold notranslate"
                  translate="no"
                >
                  {t('homeGetStarted')} <ArrowRight className="w-5 h-5" />
                </Link>
                <a
                  href="#services"
                  className="km-glass inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-white/15 notranslate"
                  translate="no"
                >
                  {t('homeExplore')}
                </a>
              </div>

              <ul className="mt-9 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl notranslate" translate="no">
                {HERO_FEATURES.map((f) => (
                  <li key={f.label} className="km-chip flex items-center gap-2.5 rounded-2xl px-3.5 py-3">
                    <span className="w-8 h-8 shrink-0 rounded-xl bg-accent-400/15 flex items-center justify-center">
                      <f.icon className="w-4 h-4 text-accent-300" />
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-white/95 leading-tight">{f.label}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }}
              className="relative mx-auto w-full max-w-md lg:max-w-lg lg:col-span-5"
            >
              <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-accent-400/20 blur-3xl" aria-hidden="true" />
              <div className="km-card-gold relative rounded-[2.25rem] p-[2px]">
                <div className="relative aspect-[3/4] rounded-[2.15rem] overflow-hidden bg-primary-950">
                  <img
                    src={IMG.riceFieldHd}
                    alt="Vibrant green rice field under a blue sky"
                    width={1600}
                    height={1100}
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary-900/45 via-transparent to-transparent" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">About <span className="notranslate" translate="no">{t('brandName')}</span></span>
            <h2 className="section-title mt-3">Empowering Farmers with Smart Farming Solutions</h2>
            <p className="mt-4 text-muted leading-relaxed">
              <span className="notranslate" translate="no">{t('brandName')}</span> brings essential farming knowledge to your fingertips. Farmers often struggle to find
              reliable information about weather, soil, crop selection, fertilizers and plant diseases - and
              quick advice can be hard to find.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              <span className="notranslate" translate="no">{t('brandName')}</span> solves this by combining live weather, a seasonal crop calendar, fertilizer and soil
              guides, a searchable disease library, and an instant crop check from a photo or video.
              This helps you make better farming decisions - what to sow, when to sow, how to protect your crop,
              and where to turn when something goes wrong.
            </p>
            <div className="mt-6 grid sm:grid-cols-3 gap-4">
              {[
                { num: '5', label: 'Farming services' },
                { num: '6', label: 'Soil types explained' },
                { num: '24x7', label: 'Report access' },
              ].map((s) => (
                <div key={s.label} className="card p-4 text-center">
                  <div className="text-2xl font-bold text-primary-700">{s.num}</div>
                  <div className="text-xs text-muted mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            className="relative"
          >
            <img src={IMG.farmerFieldHd} alt="Farmers working in a green field" width={1600} height={1100} loading="lazy" className="rounded-3xl shadow-card-hover w-full object-cover aspect-[4/3]" />
            <div className="absolute -bottom-5 left-6 right-6 sm:left-10 sm:right-auto card p-4 flex items-center gap-4 shadow-card-hover">
              <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-primary-700" />
              </span>
              <div>
                <div className="text-sm font-semibold text-ink">Simple, farmer-first design</div>
                <div className="text-xs text-muted">Large buttons, clear language, works on mobile</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Video Gallery */}
      <HomeVideoGallery />

      {/* Services */}
      <section id="services" className="bg-white py-16 sm:py-20 scroll-mt-20">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Our Services</span>
            <h2 className="section-title mt-3">Everything your farm needs, in one place</h2>
            <p className="mt-3 text-muted">Five services on this page - plus more through the main navigation above.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((s, i) => (
              <motion.div
                key={s.to}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
              >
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
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.img
            initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }}
            src={IMG.riceFieldHd} alt="Farmer in a paddy field" width={1600} height={1100} loading="lazy" className="rounded-3xl shadow-card w-full object-cover aspect-[4/3]"
          />
          <div>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Why Choose <span className="notranslate" translate="no">{t('brandName')}</span>?</span>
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

      {/* CTA */}
      <section className="container-page pb-16 sm:pb-20">
        <div className="relative rounded-3xl overflow-hidden">
          <img src={IMG.leafSpots} alt="Close-up of a diseased crop leaf with spots" width={940} height={650} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-primary-900/90" />
          <div className="relative px-6 py-14 sm:px-14 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-medium text-primary-100 mb-5">
              <AlertTriangle className="w-3.5 h-3.5 text-accent-400" />
              Problem in your field right now?
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">Facing a Crop Problem?</h2>
            <p className="mt-3 text-primary-100 max-w-xl mx-auto">
              Upload a photo or video of your crop problem and get an instant solution.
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
