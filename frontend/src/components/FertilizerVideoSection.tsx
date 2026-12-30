import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Info, Languages, Maximize, Minimize, Pause, Play, Volume2, VolumeX,
} from 'lucide-react';
import { SectionHeading } from '@/components/ui';
import {
  FERTILIZER_VIDEO_AUDIO_TRACKS,
  FERTILIZER_VIDEO_CONTENT,
  FERTILIZER_VIDEO_SRC,
} from '@/data/fertilizerVideo';
import { LANGUAGES, useLanguage, type LanguageCode } from '@/lib/i18n';

interface FertilizerVideoSectionProps {
  lang: LanguageCode;
  onLangChange: (lang: LanguageCode) => void;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Fertilizer Guide intro video with a language selector.
 * English audio is the only narration available today; Hindi and Marathi show
 * translated subtitles timed to the same captions.
 */
export default function FertilizerVideoSection({ lang, onLangChange }: FertilizerVideoSectionProps) {
  const { t } = useLanguage();
  const content = FERTILIZER_VIDEO_CONTENT[lang];
  const audioSrc = FERTILIZER_VIDEO_AUDIO_TRACKS[lang];
  const source = audioSrc ?? FERTILIZER_VIDEO_SRC;
  const hasDubbedAudio = !!audioSrc;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [caption, setCaption] = useState('');

  const syncCaption = useCallback(() => {
    const video = videoRef.current;
    const time = video ? video.currentTime : 0;
    const cue = content.subtitles.find((c) => time >= c.start && time < c.end);
    setCaption(cue ? cue.text : '');
  }, [content]);

  // Use a dubbed track when one exists for the chosen language.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || video.getAttribute('src') === source) return;

    const time = video.currentTime;
    const wasPlaying = !video.paused;
    const onReady = () => {
      video.currentTime = time;
      if (wasPlaying) void video.play().catch(() => {});
    };

    video.addEventListener('loadedmetadata', onReady, { once: true });
    video.src = source;
    video.load();
  }, [source]);

  useEffect(() => {
    syncCaption();
  }, [syncCaption]);

  // Update the subtitle while playing, more often than timeupdate fires.
  useEffect(() => {
    if (!playing) {
      syncCaption();
      return;
    }
    let raf = 0;
    const tick = () => {
      syncCaption();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, syncCaption]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === wrapperRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      if (video.ended || video.currentTime >= video.duration - 0.05) {
        video.currentTime = 0;
      }
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const seek = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = value;
    setCurrentTime(value);
    syncCaption();
  };

  const toggleFullscreen = () => {
    const wrapper = wrapperRef.current;
    const video = videoRef.current;
    if (!wrapper) return;

    if (document.fullscreenElement === wrapper) {
      void document.exitFullscreen().catch(() => {});
      return;
    }

    if (wrapper.requestFullscreen) {
      void wrapper.requestFullscreen().catch(() => {});
    } else if (video) {
      // Older iOS Safari can only fullscreen the video element itself.
      (video as HTMLVideoElement & { webkitEnterFullscreen?: () => void })
        .webkitEnterFullscreen?.();
    }
  };

  return (
    <div className="mb-12">
      <SectionHeading title={t('fertVideoLearnTitle')} subtitle={t('fertVideoLearnSubtitle')} />

      <div className="card overflow-hidden border border-primary-100">
        {/* Video language selector */}
        <div className="flex flex-col gap-3 border-b border-primary-100 bg-primary-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary-900">
            <Languages className="h-4 w-4 shrink-0 text-primary-700" />
            <span>{t('fertVideoLangLabel')}</span>
          </div>
          <div
            role="group"
            aria-label={t('fertVideoLangLabel')}
            className="notranslate inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-primary-100"
            translate="no"
          >
            {LANGUAGES.map((l) => {
              const active = l.code === lang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onLangChange(l.code)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-primary-700 text-white shadow-sm'
                      : 'text-primary-900 hover:bg-primary-50'
                  }`}
                >
                  {l.nativeName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Video player */}
        <div
          ref={wrapperRef}
          className="video-player group relative aspect-video w-full select-none overflow-hidden bg-black"
        >
          <video
            ref={videoRef}
            src={source}
            playsInline
            preload="metadata"
            aria-label={content.title}
            className="h-full w-full object-contain"
            onClick={togglePlay}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
              syncCaption();
            }}
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration);
              setMuted(e.currentTarget.muted);
              syncCaption();
            }}
            onDurationChange={(e) => setDuration(e.currentTarget.duration)}
            onSeeked={syncCaption}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
            onError={() => setFailed(true)}
          >
            Your browser does not support the video tag.
          </video>

          {/* Lower band hides the video's built-in English captions and backs the controls. */}
          <div
            className="video-player-scrim pointer-events-none absolute inset-x-0 bottom-0"
            aria-hidden="true"
          />

          {/* Translated subtitle, placed where the built-in captions sit */}
          {caption && !failed && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[3.4rem] z-10 flex justify-center px-3 sm:px-8">
              <p
                className="video-caption notranslate max-w-[94%] rounded-lg bg-black/85 px-3 py-1.5 text-center font-semibold text-white shadow-lg"
                translate="no"
              >
                {caption}
              </p>
            </div>
          )}

          {failed && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/85 p-6 text-center text-white">
              <AlertCircle className="h-8 w-8 text-accent-400" />
              <p className="max-w-md text-sm">{t('fertVideoError')}</p>
            </div>
          )}

          {!playing && !failed && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={t('fertVideoPlay')}
              className="absolute inset-0 z-[5] flex items-center justify-center bg-black/10 transition-colors hover:bg-black/20 focus-visible:bg-black/20"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-primary-800 shadow-2xl transition-transform hover:scale-105">
                <Play className="ml-1 h-7 w-7" fill="currentColor" />
              </span>
            </button>
          )}

          {/* Player controls */}
          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-2 pb-2 sm:gap-3 sm:px-4 sm:pb-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? t('fertVideoPause') : t('fertVideoPlay')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              {playing ? (
                <Pause className="h-5 w-5" fill="currentColor" />
              ) : (
                <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? t('fertVideoUnmute') : t('fertVideoMute')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 0}
              step={0.1}
              value={Math.min(currentTime, duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label={t('fertVideoProgress')}
              className="video-seek min-w-0 flex-1 cursor-pointer"
            />
            <span className="hidden shrink-0 text-xs tabular-nums text-white/90 sm:inline sm:text-sm">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? t('fertVideoExitFullscreen') : t('fertVideoFullscreen')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
            >
              {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Localized title, description and audio note */}
        <div className="p-5 sm:p-6">
          <div className="notranslate" translate="no">
            <h3 className="text-lg font-semibold text-ink sm:text-xl">{content.title}</h3>
            <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-muted">{content.description}</p>
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-700" />
            <span>
              {hasDubbedAudio ? t('fertVideoAudioDubbedNote') : t('fertVideoAudioNote')}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
