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
  { src: 'videos/video1.mp4', poster: '/crops/wheat.jpg' },
  { src: 'videos/video2.mp4', poster: '/crops/rice.jpg' },
  { src: 'videos/video3.mp4', poster: '/crops/tomato.jpg' },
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
  const bgVideoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const syncVideos = (refs: (HTMLVideoElement | null)[]) => {
      refs.forEach((video, index) => {
        if (!video) return;
        if (index === slide) {
          video.currentTime = 0;
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    };
    syncVideos(videoRefs.current);
    syncVideos(bgVideoRefs.current);
  }, [slide]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary-900">
        <img src={IMG.hero} alt="Indian farmer in a green wheat field" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl" />
        {/* Blurred video backdrop, covers the whole hero */}
        <div className="absolute inset-0">
          {HERO_SLIDES.map((item, index) => (
            <video
              key={`bg-${item.src}`}
              ref={(el) => { bgVideoRefs.current[index] = el; }}
              src={item.src}
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
              className={`absolute inset-0 w-full h-full object-cover scale-110 blur-2xl transition-opacity duration-1000 ${index === slide ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
        </div>
        {/* Full, uncropped video */}
        <div className="absolute inset-0">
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
              className={`absolute inset-0 w-full h-full object-contain object-center transition-opacity duration-1000 ${index === slide ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900/90 via-primary-900/65 to-primary-900/15" />
        <div className="container-page relative py-24 sm:py-32 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-medium text-primary-100 mb-6 backdrop-blur">
              <CheckCircle2 className="w-3.5 h-3.5 text-accent-400" />
              {t('homeBadge')}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight notranslate" translate="no">
              {t('homeWelcome').replace('{brand}', t('brandName'))}
            </h1>
            <p className="mt-4 text-xl sm:text-2xl font-semibold text-accent-400 notranslate" translate="no">
              {t('homeTagline')}
            </p>
            <p className="mt-4 text-base sm:text-lg text-primary-50/95 leading-relaxed">
              {t('homeDesc')}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to={profile ? '/dashboard' : '/register'} className="btn-accent !px-7 !py-3 text-base">
                {t('homeGetStarted')} <ArrowRight className="w-5 h-5" />
              </Link>
              <a href="#services" className="btn-ghost !px-7 !py-3 text-base backdrop-blur">{t('homeExplore')}</a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* About */}
      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">About {t('brandName')}</span>
            <h2 className="section-title mt-3">Empowering Farmers with Smart Farming Solutions</h2>
            <p className="mt-4 text-muted leading-relaxed">
              {t('brandName')} brings essential farming knowledge to your fingertips. Farmers often struggle to find
              reliable information about weather, soil, crop selection, fertilizers and plant diseases - and
              expert help can be far away and slow to reach.
            </p>
            <p className="mt-3 text-muted leading-relaxed">
              {t('brandName')} solves this by combining live weather, a seasonal crop calendar, fertilizer and soil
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
            <img src={IMG.farmerField} alt="Farmers working in a green field" className="rounded-3xl shadow-card-hover w-full object-cover aspect-[4/3]" />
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
            src={IMG.riceField} alt="Farmer in a paddy field" className="rounded-3xl shadow-card w-full object-cover aspect-[4/3]"
          />
          <div>
            <span className="text-sm font-semibold text-primary-700 uppercase tracking-wide">Why Choose {t('brandName')}?</span>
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
