import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CloudSun, CalendarDays, FlaskConical, Bug, FileUp,
  CheckCircle2, ArrowRight, AlertTriangle, CloudRainWind, BookOpen, Users,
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
    desc: 'Upload a crop photo or video and get a brief expert solution instantly.',
  },
];

const HERO_SLIDES = [
  { src: '/videos/video3.mp4', poster: '/videos/video3.jpg' },
  { src: '/videos/video2.mp4', poster: '/videos/video2.jpg' },
  { src: '/videos/video1.mp4', poster: '/videos/video1.jpg' },
];

const SLIDE_INTERVAL_MS = 9000;

const WHY = [
  { icon: BookOpen, title: 'Easy farming information', desc: 'Simple language, clear guides - designed for every farmer.' },
  { icon: CloudRainWind, title: 'Crop-specific guidance', desc: 'Advice filtered by your crop, season, soil and region.' },
  { icon: Users, title: 'Expert assistance', desc: 'Real agricultural experts review your reported problems.' },
  { icon: FileUp, title: 'Problem reporting & tracking', desc: 'Submit photos, follow each step until it is resolved.' },
  { icon: CheckCircle2, title: 'Accessible farming resources', desc: 'Works on any phone - no special app or training needed.' },
];

export default function Home() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [slide, setSlide] = useState(0);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (index === slide) {
        video.currentTime = 0;
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [slide]);

  return (
    <div>
      {/* Hero - Forest 3:4 split layout */}
      <section className="relative overflow-hidden bg-primary-900">
        <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-700/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-accent-400/10 blur-3xl" />
        <div className="container-page relative py-16 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-medium text-primary-100 mb-6 backdrop-blur notranslate" translate="no">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent-400" />
                {t('homeBadge')}
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight notranslate" translate="no">
                {t('homeWelcome').replace('{brand}', t('brandName'))}
              </h1>
              <p className="mt-4 text-xl sm:text-2xl font-semibold text-accent-400 notranslate" translate="no">
                {t('homeTagline')}
              </p>
              <p className="mt-4 text-base sm:text-lg text-primary-50/95 leading-relaxed notranslate" translate="no">
                {t('homeDesc')}
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to={profile ? '/dashboard' : '/register'} className="btn-accent !px-7 !py-3 text-base notranslate" translate="no">
                  {t('homeGetStarted')} <ArrowRight className="w-5 h-5" />
                </Link>
                <a href="#services" className="btn-ghost !px-7 !py-3 text-base backdrop-blur notranslate" translate="no">{t('homeExplore')}</a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }}
              className="relative mx-auto w-full max-w-md lg:max-w-lg"
            >
              <div className="relative aspect-[3/4] rounded-3xl overflow-hidden shadow-card-hover bg-primary-950 ring-1 ring-white/15">
                {HERO_SLIDES.map((item, index) => (
                  <video
                    key={item.src}
                    ref={(el) => { videoRefs.current[index] = el; }}
                    src={item.src}
                    poster={item.poster}
                    muted
                    loop
                    playsInline
                    preload="auto"
                    aria-hidden="true"
                    tabIndex={-1}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${index === slide ? 'opacity-100' : 'opacity-0'}`}
                  />
                ))}
              </div>
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 rounded-full bg-primary-900/90 ring-1 ring-white/15 px-3 py-2">
                {HERO_SLIDES.map((item, index) => (
                  <span
                    key={item.src}
                    className={`h-1.5 rounded-full transition-all duration-300 ${index === slide ? 'w-6 bg-accent-400' : 'w-1.5 bg-white/40'}`}
                  />
                ))}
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
              expert help can be far away and slow to reach.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              <span className="notranslate" translate="no">{t('brandName')}</span> solves this by combining live weather, a seasonal crop calendar, fertilizer and soil
              guides, a searchable disease library, and a direct reporting channel to agricultural experts.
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
