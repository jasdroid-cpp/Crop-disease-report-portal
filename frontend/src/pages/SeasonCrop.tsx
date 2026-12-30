import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Droplets, FlaskConical, Bug, Sprout, Wheat, CalendarClock, Info, Search, Star } from 'lucide-react';
import { PageHeader, SectionHeading, Modal, EmptyState, SampleDataNote } from '@/components/ui';
import SeasonalCalendar from '@/components/SeasonalCalendar';
import { cropAvailableInMonth } from '@/data/seasonalCalendar';
import { CROPS, MONTHS, STATES, DISTRICTS, type Crop, type Season, type CropCategory } from '@/data/knowledge';
import { useLanguage } from '@/lib/i18n';
import { cropLabel, CropName } from '@/lib/cropNames';
import { monthName, shortMonthName } from '@/lib/monthNames';
import { stateLabel } from '@/lib/stateNames';
import { useLocationContext } from '@/context/LocationContext';
import LocationControl from '@/components/LocationControl';

const SEASONS: Season[] = ['Kharif', 'Rabi', 'Summer/Zaid'];
const CATEGORIES: CropCategory[] = ['Field Crops', 'Vegetables', 'Fruits'];
const SOIL_TYPES = ['Loamy', 'Clay', 'Sandy', 'Red', 'Black', 'Alluvial'] as const;
const IRRIGATION_TYPES = ['Irrigated', 'Rain-fed', 'Drip'] as const;

function soilMatches(crop: Crop, soilType: string): boolean {
  const text = crop.soil.toLowerCase();
  const key = soilType.toLowerCase();
  const needles: Record<string, string[]> = {
    loamy: ['loam'],
    clay: ['clay'],
    sandy: ['sand'],
    red: ['red'],
    black: ['black'],
    alluvial: ['alluvial'],
  };
  return (needles[key] ?? [key]).some((n) => text.includes(n));
}

function irrigationMatches(crop: Crop, irrigation: string): boolean {
  const text = crop.water.toLowerCase();
  const rainFed = /rain[- ]?fed|rainfed/.test(text);
  if (irrigation === 'Rain-fed') return rainFed;
  if (irrigation === 'Drip') return text.includes('drip');
  return text.includes('irrigat');
}

const currentMonth = new Date().getMonth() + 1;

export default function SeasonCrop() {
  const { lang, t } = useLanguage();
  const { location } = useLocationContext();
  const [month, setMonth] = useState<number>(currentMonth);
  const [state, setState] = useState<string>(() => (STATES.includes(location.state) ? location.state : ''));
  const [district, setDistrict] = useState<string>('');
  const [soilType, setSoilType] = useState<string>('');
  const [irrigation, setIrrigation] = useState<string>('');

  // Follow the shared location when the visitor changes it.
  useEffect(() => {
    if (STATES.includes(location.state)) setState(location.state);
  }, [location.state]);
  const [season, setSeason] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [favouritesOnly, setFavouritesOnly] = useState<boolean>(false);
  const [favourites, setFavourites] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('krishimitra-fav-crops');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });
  const [selected, setSelected] = useState<Crop | null>(null);

  const toggleFavourite = (id: string) => {
    setFavourites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem('krishimitra-fav-crops', JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  };

  const results = useMemo(() => {
    return CROPS.filter((c) => {
      if (!cropAvailableInMonth(c, month)) return false;
      if (state && !c.states.includes(state)) return false;
      if (season && !c.seasons.includes(season as Season)) return false;
      if (category && c.category !== category) return false;
      if (soilType && !soilMatches(c, soilType)) return false;
      if (irrigation && !irrigationMatches(c, irrigation)) return false;
      if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (favouritesOnly && !favourites.has(c.id)) return false;
      return true;
    });
  }, [month, state, season, category, soilType, irrigation, search, favouritesOnly, favourites]);

  const districts = state ? (DISTRICTS[state] ?? []) : [];

  return (
    <div>
      <PageHeader title={t('seasonTitle')} subtitle={t('seasonSubtitle')}>
        <div className="flex flex-wrap items-center gap-3 mt-6">
          <SampleDataNote label={t('seasonNote')} />
          <LocationControl light />
          <Link to="/fertilizer" className="text-sm text-accent-400 font-semibold hover:underline flex items-center gap-1">
            <FlaskConical className="w-4 h-4" /> {t('fertTitle')}
          </Link>
        </div>
      </PageHeader>

      <SeasonalCalendar />

      <div className="container-page py-12">
        {/* Month selector */}
        <SectionHeading title={t('seasonPick')} subtitle={t('seasonPickSub')} />
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-10">
          {MONTHS.map((_, i) => {
            const mn = i + 1;
            const active = mn === month;
            return (
              <button
                key={mn}
                onClick={() => setMonth(mn)}
                aria-pressed={active}
                className={`rounded-xl px-3 py-3 text-sm font-semibold transition-all border-2 ${
                  active
                    ? 'bg-primary-900 text-white border-primary-900 shadow-md scale-[1.02]'
                    : 'bg-white text-ink border-transparent hover:border-primary-200 shadow-card'
                }`}
              >
                <span className="notranslate" translate="no">{shortMonthName(i, lang)}</span>
                {mn === currentMonth && !active && (
                  <span className="notranslate block text-[10px] font-medium text-primary-600" translate="no">{t('thisMonth')}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="card p-6 mb-10">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="state" className="input-label">State / Region</label>
              <select
                id="state"
                className="input-field"
                value={state}
                onChange={(e) => { setState(e.target.value); setDistrict(''); }}
              >
                <option value="">All states</option>
                {STATES.map((s) => <option key={s} value={s} className="notranslate" translate="no">{stateLabel(s, lang)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="district" className="input-label">District</label>
              <select id="district" className="input-field" value={district} onChange={(e) => setDistrict(e.target.value)} disabled={!state}>
                <option value="">{state ? 'All districts' : 'Select state first'}</option>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="season" className="input-label">Season</label>
              <select id="season" className="input-field" value={season} onChange={(e) => setSeason(e.target.value)}>
                <option value="">All seasons</option>
                {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="category" className="input-label">Crop category</label>
              <select id="category" className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="soilType" className="input-label">Soil type</label>
              <select id="soilType" className="input-field" value={soilType} onChange={(e) => setSoilType(e.target.value)}>
                <option value="">All soil types</option>
                {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="irrigation" className="input-label">Irrigation type</label>
              <select id="irrigation" className="input-field" value={irrigation} onChange={(e) => setIrrigation(e.target.value)}>
                <option value="">All irrigation types</option>
                {IRRIGATION_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="search" className="input-label">Search crops</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                <input id="search" className="input-field pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type a crop name" />
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button onClick={() => setFavouritesOnly((v) => !v)} className={`text-sm font-semibold flex items-center gap-1.5 ${favouritesOnly ? 'text-accent-800' : 'text-primary-700'} hover:underline`}>
              <Star className={`w-4 h-4 ${favouritesOnly ? 'fill-accent-500 text-accent-500' : ''}`} /> {favouritesOnly ? 'Showing favourites' : 'Show favourites only'}
            </button>
          </div>
          {(state || season || category || soilType || irrigation) && (
            <button
              onClick={() => { setState(''); setDistrict(''); setSeason(''); setCategory(''); setSoilType(''); setIrrigation(''); }}
              className="mt-4 text-sm text-primary-700 font-semibold hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* Results */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title">
            {lang === 'en' ? (
              <>Crops for <span className="notranslate" translate="no">{monthName(month - 1, lang)}</span></>
            ) : (
              <span className="notranslate" translate="no">{t('cropsFor').replace('{month}', monthName(month - 1, lang))}</span>
            )}
            {state && <span className="text-muted text-lg font-medium"> in <span className="notranslate" translate="no">{stateLabel(state, lang)}</span></span>}
          </h2>
          <span className="notranslate text-sm text-muted" translate="no">
            {(results.length === 1 ? t('resultOne') : t('resultMany')).replace('{count}', String(results.length))}
          </span>
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={<Wheat className="w-7 h-7 text-primary-600" />}
            title="No crops match these filters"
            message="Try a different month, season or region. Some crops are only sown in specific windows - or clear the filters to see everything."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((crop, i) => (
              <motion.div
                key={crop.id}
                role="button"
                tabIndex={0}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: Math.min(i * 0.05, 0.3) }}
                onClick={() => setSelected(crop)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(crop);
                  }
                }}
                className="card-hoverable overflow-hidden text-left group cursor-pointer"
              >
                <div className="h-44 overflow-hidden">
                  <img src={crop.image} alt={cropLabel(crop.name, lang)} width={400} height={176} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-ink"><CropName name={crop.name} lang={lang} /></h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleFavourite(crop.id); }}
                        aria-label={favourites.has(crop.id) ? 'Remove from favourites' : 'Add to favourites'}
                        className="p-1 rounded-lg hover:bg-primary-50"
                      >
                        <Star className={`w-4 h-4 ${favourites.has(crop.id) ? 'fill-accent-500 text-accent-500' : 'text-muted'}`} />
                      </button>
                      <span className="badge bg-primary-50 text-primary-900 shrink-0">{crop.category}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {crop.seasons.map((s) => (
                      <span key={s} className="badge bg-accent-100 text-accent-800">{s}</span>
                    ))}
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-muted">
                    <p className="flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5" /> Sow: {crop.sowingPeriod}</p>
                    <p className="flex items-center gap-1.5"><Sprout className="w-3.5 h-3.5" /> Harvest: {crop.harvestPeriod}</p>
                    <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> <span className="notranslate" translate="no">{crop.states.slice(0, 3).map((s) => stateLabel(s, lang)).join(', ')}{crop.states.length > 3 ? ' +' + (crop.states.length - 3) : ''}</span></p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Crop details modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} wide>
        {selected && (
          <div>
            <img src={selected.image} alt={cropLabel(selected.name, lang)} width={800} height={224} loading="lazy" className="w-full h-56 object-cover rounded-t-2xl sm:rounded-t-3xl" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {selected.seasons.map((s) => <span key={s} className="badge bg-accent-100 text-accent-800">{s}</span>)}
                <span className="badge bg-primary-50 text-primary-900">{selected.category}</span>
              </div>
              <h3 className="text-2xl font-bold text-ink"><CropName name={selected.name} lang={lang} /></h3>
              <p className="mt-3 text-sm text-muted leading-relaxed">{selected.description}</p>

              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                {[
                  { icon: SunIcon, label: 'Suitable climate', value: selected.climate },
                  { icon: Sprout, label: 'Soil requirements', value: selected.soil },
                  { icon: Droplets, label: 'Water requirements', value: selected.water },
                  { icon: CalendarClock, label: 'Sowing time & duration', value: `Sow: ${selected.sowingPeriod} • Ready to harvest: ${selected.harvestPeriod}` },
                ].map((row) => (
                  <div key={row.label} className="rounded-xl bg-cream p-4 flex gap-3">
                    <row.icon className="w-5 h-5 text-primary-700 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-ink text-sm">{row.label}</h4>
                      <p className="text-sm text-muted mt-0.5">{row.value}</p>
                    </div>
                  </div>
                ))}
                <div className="rounded-xl bg-cream p-4 sm:col-span-2">
                  <h4 className="font-semibold text-ink text-sm flex items-center gap-2"><MapPin className="w-4 h-4 text-primary-700" /> Growing regions</h4>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selected.states.map((s) => <span key={s} className="badge bg-white border border-gray-200 text-ink notranslate" translate="no">{stateLabel(s, lang)}</span>)}
                  </div>
                </div>
                <div className="rounded-xl bg-cream p-4 sm:col-span-2">
                  <h4 className="font-semibold text-ink text-sm flex items-center gap-2"><Bug className="w-4 h-4 text-primary-700" /> Common diseases</h4>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {selected.diseases.map((d) => <span key={d} className="badge bg-red-50 text-red-700">{d}</span>)}
                  </div>
                </div>
                <div className="rounded-xl bg-primary-50 border border-primary-100 p-4 sm:col-span-2">
                  <h4 className="font-semibold text-primary-900 text-sm flex items-center gap-2"><FlaskConical className="w-4 h-4" /> Recommended fertilizer guidance</h4>
                  <p className="text-sm text-ink/80 mt-1.5">{selected.fertilizer}</p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/fertilizer" className="btn-primary">
                  <FlaskConical className="w-4 h-4" /> View Fertilizer Guide
                </Link>
                <Link to="/disease" className="btn-outline">
                  <Bug className="w-4 h-4" /> Explore Crop Diseases
                </Link>
              </div>

              <p className="mt-5 text-xs text-muted flex items-start gap-1.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                Recommendations are regional averages from sample data. Confirm varieties and doses with your local Krishi Vigyan Kendra.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function SunIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}
