import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Leaf, Sprout } from 'lucide-react';
import { useLanguage, type TranslationKey } from '@/lib/i18n';

interface GalleryVideo {
  src: string;
  poster: string;
  title: TranslationKey;
  description: TranslationKey;
  tag: TranslationKey;
}

// The three farming videos uploaded to this project (HD portrait clips).
const VIDEOS: GalleryVideo[] = [
  {
    src: '/videos/video3.mp4',
    poster: '/videos/video3.jpg',
    title: 'galleryVideo1Title',
    description: 'galleryVideo1Desc',
    tag: 'galleryVideo1Tag',
  },
  {
    src: '/videos/video2.mp4',
    poster: '/videos/video2.jpg',
    title: 'galleryVideo2Title',
    description: 'galleryVideo2Desc',
    tag: 'galleryVideo2Tag',
  },
  {
    src: '/videos/video1.mp4',
    poster: '/videos/video1.jpg',
    title: 'galleryVideo3Title',
    description: 'galleryVideo3Desc',
    tag: 'galleryVideo3Tag',
  },
];

export default function HomeVideoGallery() {
  const { t } = useLanguage();
  const tb = (key: TranslationKey) => t(key).replace('{brand}', t('brandName'));
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [started, setStarted] = useState<boolean[]>([false, false, false]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // When one video starts, pause the other two. Every video has its own controls.
  const handlePlay = (index: number) => {
    setActiveIndex(index);
    videoRefs.current.forEach((video, i) => {
      if (video && i !== index) video.pause();
    });
  };

  const playVideo = (index: number) => {
    setStarted((prev) => (prev[index] ? prev : prev.map((v, i) => (i === index ? true : v))));
    handlePlay(index);
  };

  // Play after the video element mounts (first click) or becomes active.
  useEffect(() => {
    if (activeIndex === null) return;
    const video = videoRefs.current[activeIndex];
    if (!video) return;
    void video.play().catch(() => {});
  }, [activeIndex, started]);

  return (
    <section className="relative overflow-hidden bg-primary-900 py-16 sm:py-20">
      {/* Soft themed background shapes */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary-700/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-accent-400/10 blur-3xl" />

      <div className="container-page relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-10 sm:mb-12"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 text-xs font-semibold text-primary-100 backdrop-blur">
            <Sprout className="w-3.5 h-3.5 text-accent-400" />
            {tb('galleryBadge')}
          </span>
          <h2 className="mt-5 text-3xl sm:text-4xl font-bold text-white leading-tight">
            {tb('galleryTitle')}
          </h2>
          <p className="mt-3 text-primary-100 leading-relaxed">
            {t('galleryDesc')}
          </p>
        </motion.div>

        {/* 1 column on mobile, 2 on tablet, 3 side by side on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {VIDEOS.map((video, index) => {
            const isActive = activeIndex === index;
            const isStarted = started[index];
            return (
              <motion.article
                key={video.src}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.1 }}
                className="group bg-white rounded-2xl md:rounded-3xl overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-1.5 transition-all duration-300 flex flex-col border border-white/40"
              >
                <div className="home-video-frame relative bg-primary-900 overflow-hidden">
                  {isStarted ? (
                    <video
                      ref={(el) => { videoRefs.current[index] = el; }}
                      src={video.src}
                      poster={video.poster}
                      controls
                      playsInline
                      autoPlay
                      preload="metadata"
                      controlsList="nodownload"
                      onPlay={() => handlePlay(index)}
                      onPause={() => setActiveIndex((cur) => (cur === index ? null : cur))}
                      className="home-video-media absolute inset-0 w-full h-full bg-black"
                      title={t(video.title)}
                    >
                      {t('galleryControlsNote')}
                    </video>
                  ) : (
                    <>
                      <img
                        src={video.poster}
                        alt={t(video.title)}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => playVideo(index)}
                        aria-label={t('galleryWatch')}
                        className="absolute inset-0 z-10 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
                      >
                        <span className="w-16 h-16 rounded-full bg-white/95 shadow-card-hover flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                          <Play className="w-7 h-7 text-primary-900 fill-current translate-x-0.5" />
                        </span>
                      </button>
                    </>
                  )}

                  <span className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-primary-900/75 backdrop-blur px-3 py-1 text-[11px] font-semibold text-white">
                    <Leaf className="w-3 h-3 text-accent-400" />
                    {t(video.tag)}
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary-700">
                    {t(video.tag)}
                  </span>
                  <h3 className="mt-1.5 text-lg font-semibold text-ink group-hover:text-primary-700 transition-colors duration-300">
                    {t(video.title)}
                  </h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed flex-1">
                    {t(video.description)}
                  </p>
                  <button
                    type="button"
                    onClick={() => playVideo(index)}
                    className="mt-4 inline-flex items-center gap-2 self-start text-sm font-semibold text-primary-700 hover:text-primary-900 transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full bg-primary-50 flex items-center justify-center group-hover:bg-accent-400 transition-colors duration-300">
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </span>
                    {isActive ? t('galleryPlaying') : t('galleryWatch')}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-8 text-xs text-primary-200/90 text-center">
          {t('galleryControlsNote')}
        </p>
      </div>
    </section>
  );
}
