import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Apple, CalendarDays, Carrot, ChevronLeft, ChevronRight, MapPin, Sprout,
} from 'lucide-react';
import {
  AGRICULTURAL_SEASONS,
  SEASONAL_CALENDAR,
  calendarForMonth,
  itemVisual,
  itemDescription,
  seasonsForMonth,
  type CalendarCategory,
} from '@/data/seasonalCalendar';
import { useLanguage, type TranslationKey } from '@/lib/i18n';
import { cropLabel } from '@/lib/cropNames';
import { monthName } from '@/lib/monthNames';

const CATEGORY_META: {
  key: CalendarCategory;
  labelKey: TranslationKey;
  heading: string;
  icon: typeof Sprout;
  tileClass: string;
  topClass: string;
  activeClass: string;
  focusRing: string;
}[] = [
  {
    key: 'crops',
    labelKey: 'crops',
    heading: 'Agricultural Crops',
    icon: Sprout,
    tileClass: 'bg-primary-50 text-primary-700',
    topClass: 'border-t-primary-700',
    activeClass: 'border-primary-600 bg-primary-50/60',
    focusRing: 'ring-primary-700',
  },
  {
    key: 'fruits',
    labelKey: 'fruits',
    heading: 'Seasonal Fruits',
    icon: Apple,
    tileClass: 'bg-amber-50 text-amber-600',
    topClass: 'border-t-amber-500',
    activeClass: 'border-amber-500 bg-amber-50/60',
    focusRing: 'ring-amber-500',
  },
  {
    key: 'vegetables',
    labelKey: 'vegetables',
    heading: 'Seasonal Vegetables',
    icon: Carrot,
    tileClass: 'bg-emerald-50 text-emerald-700',
    topClass: 'border-t-emerald-600',
    activeClass: 'border-emerald-600 bg-emerald-50/60',
    focusRing: 'ring-emerald-600',
  },
];

const currentMonth = typeof window !== 'undefined' ? new Date().getMonth() + 1 : 12;

export default function SeasonalCalendar() {
  const { lang, t } = useLanguage();
  const [month, setMonth] = useState<number>(currentMonth);
  const [focusCategory, setFocusCategory] = useState<CalendarCategory | null>(null);
  const [hoverPreview, setHoverPreview] = useState<{ month: number; category: CalendarCategory } | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const selected = calendarForMonth(month);
  const monthSeasons = seasonsForMonth(month);

  const goToMonth = (next: number) => {
    const wrapped = ((next - 1 + 12) % 12) + 1;
    setMonth(wrapped);
  };

  const openCategory = (nextMonth: number, category: CalendarCategory) => {
    setMonth(nextMonth);
    setFocusCategory(category);
    window.requestAnimationFrame(() => {
      cardRefs.current[category]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const previewMonth = hoverPreview
    ? SEASONAL_CALENDAR.find((entry) => entry.month === hoverPreview.month)
    : undefined;
  const previewMeta = hoverPreview
    ? CATEGORY_META.find((meta) => meta.key === hoverPreview.category)
    : undefined;

  return (
    <section id="seasonal-calendar" aria-labelledby="seasonal-calendar-heading" className="container-page pt-12 sm:pt-14">
      {/* Heading and month controls */}
      <div className="rounded-3xl bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 p-6 sm:p-8 text-white shadow-card mb-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/25 px-3 py-1 text-[11px] font-semibold text-primary-100">
              <MapPin className="w-3.5 h-3.5 text-accent-400" /> Maharashtra, India
            </span>
            <h2 id="seasonal-calendar-heading" className="mt-3 text-xl sm:text-2xl font-bold notranslate" translate="no">
              {t('seasonTitle')}
            </h2>
            <p className="mt-2 text-primary-100 text-sm sm:text-base notranslate" translate="no">
              {t('seasonSubtitle')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label htmlFor="seasonal-calendar-month" className="sr-only">Select month</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToMonth(month - 1)}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-white/40 bg-white/10 px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Previous Month
              </button>
              <select
                id="seasonal-calendar-month"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="rounded-xl border border-white/30 bg-white px-3 py-2 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent-400 min-w-[138px]"
              >
                {SEASONAL_CALENDAR.map((entry) => (
                  <option key={entry.month} value={entry.month} className="notranslate" translate="no">
                    {monthName(entry.month - 1, lang)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => goToMonth(month + 1)}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-white/40 bg-white/10 px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Next Month <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Seasons active in the selected month */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary-100">
            Season in <span className="notranslate" translate="no">{monthName(month - 1, lang)}</span>:
          </span>
          {monthSeasons.map((season) => (
            <span key={season.key} className={`badge ${season.badgeClass}`}>
              <span className="notranslate" translate="no">{season.key === 'kharif' ? t('agriSeasonKharif') : season.key === 'rabi' ? t('agriSeasonRabi') : t('agriSeasonZaid')}</span>: {season.range}
            </span>
          ))}
        </div>
      </div>

      {/* Three category cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-10">
        {CATEGORY_META.map((meta, index) => {
          const items = selected[meta.key];
          const active = focusCategory === meta.key;
          const Icon = meta.icon;
          return (
            <motion.div
              key={meta.key}
              ref={(el) => { cardRefs.current[meta.key] = el as HTMLDivElement | null; }}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, ease: 'easeOut', delay: Math.min(index * 0.08, 0.4) }}
              tabIndex={0}
              onClick={() => setFocusCategory(meta.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFocusCategory(meta.key);
                }
              }}
              onMouseEnter={() => setFocusCategory(meta.key)}
              className={`card cursor-pointer scroll-mt-24 border-t-4 p-5 sm:p-6 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 ${meta.topClass} ${
                active ? `ring-2 ring-offset-2 ${meta.focusRing}` : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.tileClass}`}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
                    {meta.heading} of <span className="notranslate" translate="no">{monthName(month - 1, lang)}</span>
                  </h3>
                </div>
                <span className="badge bg-cream text-muted shrink-0">{items.length}</span>
              </div>

              <ul className="mt-5 space-y-2">
                {items.map((item) => {
                  const visual = itemVisual(item);
                  const description = itemDescription(item);
                  const label = cropLabel(item, lang);
                  return (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border border-gray-100 bg-cream/70 px-2.5 py-2"
                    >
                      {visual.image ? (
                        <img
                          src={visual.image}
                          alt={label}
                          width={32}
                          height={32}
                          loading="lazy"
                          className="w-8 h-8 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-8 h-8 rounded-lg bg-white border border-gray-100 flex items-center justify-center shrink-0 text-primary-700"
                        >
                          <Sprout className="w-4 h-4" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink leading-snug notranslate" translate="no">
                          {label}
                        </span>
                        {description && (
                          <span className="block text-xs text-muted leading-snug mt-0.5">{description}</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          );
        })}
      </div>

      {/* Agricultural seasons */}
      <div className="mb-12">
        <h3 className="text-lg font-bold text-ink">Agricultural Seasons</h3>
        <p className="mt-1 text-sm text-muted">Some months overlap two seasons, so both seasons are shown.</p>
        <div className="mt-4 grid sm:grid-cols-3 gap-4">
          {AGRICULTURAL_SEASONS.map((season) => {
            const active = season.months.includes(month);
            return (
              <div
                key={season.key}
                className={`rounded-2xl border p-4 transition-colors ${
                  active ? season.cardClass : 'border-gray-100 bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${season.dotClass}`} aria-hidden="true" />
                  <h4 className="text-sm font-bold text-ink notranslate" translate="no">{season.key === 'kharif' ? t('agriSeasonKharif') : season.key === 'rabi' ? t('agriSeasonRabi') : t('agriSeasonZaid')}</h4>
                  {active && (
                    <span className={`badge ml-auto text-[10px] px-2 py-0.5 ${season.badgeClass}`}>
                      In {selected.monthName}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-muted">{season.range}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 12-month overview */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-ink">12-Month Calendar Overview</h3>
            <p className="mt-1 text-sm text-muted">
              All 12 months at a glance. Hover or tap a category to see its month heading, then click to open it.
            </p>
          </div>
          <div className="flex items-center gap-2 min-h-[24px] text-sm" aria-live="polite">
            <CalendarDays className="w-4 h-4 text-primary-700 shrink-0" />
            {hoverPreview && previewMeta && previewMonth ? (
              <span className="font-semibold text-primary-900 notranslate" translate="no" aria-live="polite">
                {t(previewMeta.labelKey)} of {monthName(previewMonth.month - 1, lang)}
              </span>
            ) : (
              <span className="text-muted">Hover or tap a category below</span>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {SEASONAL_CALENDAR.map((entry) => {
            const active = entry.month === month;
            const entrySeasons = seasonsForMonth(entry.month);
            return (
              <div
                key={entry.month}
                className={`card p-4 sm:p-5 transition-all duration-200 hover:z-30 focus-within:z-30 relative ${
                  active ? 'ring-2 ring-primary-900 shadow-card-hover' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setMonth(entry.month)}
                    className="flex items-center gap-2 text-left rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 transition-all duration-200 hover:bg-primary-50"
                    aria-pressed={active}
                  >
                    <span className="text-base font-bold text-primary-900 notranslate" translate="no">
                      {monthName(entry.month - 1, lang)}
                    </span>
                    {entry.month === currentMonth && (
                      <span className="badge bg-accent-100 text-accent-800 text-[10px] px-2 py-0.5">This month</span>
                    )}
                  </button>
                  <div className="flex flex-wrap justify-end gap-1">
                    {entrySeasons.map((season) => (
                      <span key={season.key} className={`badge text-[10px] px-2 py-0.5 ${season.badgeClass}`}>
                        <span className="notranslate" translate="no">{season.key === 'kharif' ? t('agriSeasonKharif') : season.key === 'rabi' ? t('agriSeasonRabi') : t('agriSeasonZaid')}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {CATEGORY_META.map((meta) => {
                    const Icon = meta.icon;
                    const isFocused = focusCategory === meta.key && active;
                    const label = `${t(meta.labelKey)} of ${monthName(entry.month - 1, lang)}`;
                    return (
                      <button
                        key={meta.key}
                        type="button"
                        aria-label={label}
                        onMouseEnter={() => setHoverPreview({ month: entry.month, category: meta.key })}
                        onMouseLeave={() => setHoverPreview(null)}
                        onFocus={() => setHoverPreview({ month: entry.month, category: meta.key })}
                        onBlur={() => setHoverPreview(null)}
                        onClick={() => openCategory(entry.month, meta.key)}
                        className={`group relative flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-200 ${
                          isFocused
                            ? meta.activeClass
                            : 'border-gray-100 bg-cream/60 hover:border-primary-200 hover:bg-white hover:shadow-sm'
                        }`}
                      >
                        <Icon className="w-4 h-4 mt-0.5 shrink-0 text-primary-700" />
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold uppercase tracking-wide text-primary-800 notranslate" translate="no">
                            {t(meta.labelKey)}
                          </span>
                          <span className="block text-xs text-muted leading-snug">
                            {entry[meta.key].map((item) => cropLabel(item, lang)).join(', ')}
                          </span>
                        </span>
                        {/* Visible on hover and keyboard focus. */}
                        <span
                          role="tooltip"
                          className="notranslate pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 -top-8 whitespace-nowrap rounded-lg bg-primary-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                          translate="no"
                        >
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
