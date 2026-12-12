import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Bug, FileUp, AlertTriangle, Droplets, ShieldCheck, ArrowRight, Info, ChevronDown, Sprout, X, ThermometerSun, Wind, Leaf, FlaskConical, TrendingDown } from 'lucide-react';
import { PageHeader, SectionHeading, Modal, EmptyState, SampleDataNote } from '@/components/ui';
import { DISEASES, CROPS, type Disease, type CropCategory } from '@/data/knowledge';
import { useLanguage } from '@/lib/i18n';
import { cropLabel, CropName } from '@/lib/cropNames';

const CATEGORIES: CropCategory[] = ['Field Crops', 'Vegetables', 'Fruits'];
const TYPES = [
  'Fungal',
  'Bacterial',
  'Viral',
  'Nematode',
  'Nutritional Disorder',
  'Other Disorder',
] as const;

const typeColor: Record<string, string> = {
  Fungal: 'bg-amber-100 text-amber-800',
  Bacterial: 'bg-red-100 text-red-700',
  Viral: 'bg-blue-100 text-blue-800',
  Nematode: 'bg-purple-100 text-purple-800',
  'Nutritional Disorder': 'bg-teal-100 text-teal-800',
  'Other Disorder': 'bg-gray-100 text-gray-700',
};

/** Searchable crop picker that lists every crop in the library, grouped by its category. */
function CropPicker({
  value,
  onChange,
  diseaseCounts,
}: {
  value: string;
  onChange: (crop: string) => void;
  diseaseCounts: Record<string, number>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const { lang } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CROPS;
    return CROPS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q),
    );
  }, [query]);

  const selected = CROPS.find((c) => c.name === value);

  const pick = (cropName: string) => {
    onChange(cropName);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="relative" ref={wrapRef}>
      <label htmlFor="cropPickerButton" className="input-label">Search crop</label>
      <button
        id="cropPickerButton"
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="input-field flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected ? (
            <img src={selected.image} alt="" className="h-6 w-6 shrink-0 rounded-md object-cover" />
          ) : (
            <Sprout className="h-4 w-4 shrink-0 text-primary-700" />
          )}
          <span className="truncate">{selected ? <CropName name={selected.name} lang={lang} /> : `All ${CROPS.length} crops and plants`}</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-card-hover">
          <div className="border-b border-gray-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                autoFocus
                className="input-field !py-2 pl-9 text-sm"
                placeholder={`Search all ${CROPS.length} crops, vegetables, fruits, flowers and herbs...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div role="listbox" className="max-h-72 overflow-y-auto py-1">
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => pick('')}
              className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-primary-50 ${!value ? 'bg-primary-50 font-semibold' : ''}`}
            >
              <span className="flex items-center gap-2"><Sprout className="h-4 w-4 text-primary-700" /> All crops</span>
              <span className="text-[11px] text-muted">{DISEASES.length} diseases</span>
            </button>
            {options.map((c) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={c.name === value}
                onClick={() => pick(c.name)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-primary-50 ${c.name === value ? 'bg-primary-50' : ''}`}
              >
                <img src={c.image} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink"><CropName name={c.name} lang={lang} /></span>
                  <span className="block text-[11px] text-muted">{c.category}</span>
                </span>
                <span className="shrink-0 text-[11px] text-muted">{diseaseCounts[c.name] ?? 0}</span>
              </button>
            ))}
            {options.length === 0 && (
              <p className="px-3 py-4 text-sm text-muted">
                No crop matches “{query}”. Try “tomato”, “mango” or “vegetables”.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CropDisease() {
  const { lang } = useLanguage();
  const [search, setSearch] = useState('');
  const [crop, setCrop] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [selected, setSelected] = useState<Disease | null>(null);

  const diseaseCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of DISEASES) counts[d.crop] = (counts[d.crop] ?? 0) + 1;
    return counts;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of DISEASES) counts[d.category] = (counts[d.category] ?? 0) + 1;
    return counts;
  }, []);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DISEASES.filter((d) => {
      if (
        q &&
        !(
          d.name.toLowerCase().includes(q) ||
          d.crop.toLowerCase().includes(q) ||
          d.symptoms.toLowerCase().includes(q) ||
          d.causes.toLowerCase().includes(q)
        )
      ) return false;
      if (crop && d.crop !== crop) return false;
      if (category && d.category !== category) return false;
      if (type && d.type !== type) return false;
      return true;
    });
  }, [search, crop, category, type]);

  const hasFilters = Boolean(search || crop || category || type);

  const relatedCrops = selected
    ? CROPS.filter((c) => {
        const cropKey = selected.crop.split(/[\s/(]/)[0].toLowerCase();
        return (
          c.diseases.some((dn) => selected.name.includes(dn) || dn.includes(selected.name.split(' ').slice(-1)[0])) ||
          c.name.toLowerCase().includes(cropKey)
        );
      })
    : [];

  return (
    <div>
      <PageHeader title="Crop Disease Library" subtitle="Identify possible crop problems and learn how to protect your harvest.">
        <div className="flex flex-wrap items-center gap-3 mt-6">
          <SampleDataNote label="Preliminary guidance only - not a guaranteed diagnosis" />
          <Link to="/report" className="btn-accent !py-2 !px-4 text-sm">
            <FileUp className="w-4 h-4" /> Still Facing a Problem? Report It Now
          </Link>
        </div>
      </PageHeader>

      <div className="container-page py-12">
        {/* Search + filters */}
        <div className="card p-6 mb-10">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="diseaseSearch" className="input-label">Search disease, crop or symptom</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                <input
                  id="diseaseSearch"
                  className="input-field pl-10"
                  placeholder={`e.g. blight, rust, yellow, ${CROPS[0].name.split(' ')[0].toLowerCase()}`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <CropPicker value={crop} onChange={setCrop} diseaseCounts={diseaseCounts} />
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted mr-1">Category</span>
              {['', ...CATEGORIES].map((c) => (
                <button
                  key={c || 'all'}
                  type="button"
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={`badge border transition-colors ${
                    category === c
                      ? 'bg-primary-900 text-white border-primary-900'
                      : 'bg-white text-ink border-gray-200 hover:border-primary-600'
                  }`}
                >
                  {c || 'All categories'}
                  {c && <span className="ml-1.5 opacity-70">{categoryCounts[c] ?? 0}</span>}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted mr-1">Disease type</span>
              {['', ...TYPES].map((t) => (
                <button
                  key={t || 'all'}
                  type="button"
                  onClick={() => setType(t)}
                  aria-pressed={type === t}
                  className={`badge border transition-colors ${
                    type === t
                      ? 'bg-primary-900 text-white border-primary-900'
                      : 'bg-white text-ink border-gray-200 hover:border-primary-600'
                  }`}
                >
                  {t || 'All types'}
                </button>
              ))}
            </div>
          </div>

          {hasFilters && (
            <button
              onClick={() => { setSearch(''); setCrop(''); setCategory(''); setType(''); }}
              className="mt-4 inline-flex items-center gap-1.5 text-sm text-primary-700 font-semibold hover:underline"
            >
              <X className="w-3.5 h-3.5" /> Clear all filters
            </button>
          )}
        </div>

        <div className="flex items-center justify-between mb-6">
          <SectionHeading
            title={
              results.length > 0
                ? `${results.length} disease${results.length !== 1 ? 's' : ''}${crop ? ` for ${cropLabel(crop, lang)}` : ''}`
                : 'Search the library'
            }
          />
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={<Bug className="w-7 h-7 text-primary-600" />}
            title="No diseases match your search"
            message="Try a shorter search word like 'blight' or 'yellow', pick another crop from the crop search, or clear the filters. Cannot find it? Report the problem and an expert will help."
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((d, i) => (
              <motion.button
                key={d.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: Math.min(i * 0.05, 0.3) }}
                onClick={() => setSelected(d)}
                className="card-hoverable overflow-hidden text-left group"
              >
                <div className="h-44 overflow-hidden">
                  <img src={d.image} alt={`${d.crop} - ${d.name}`} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${typeColor[d.type]}`}>{d.type}</span>
                    <span className="badge bg-primary-50 text-primary-900">{d.category}</span>
                  </div>
                  <h3 className="mt-2.5 font-semibold text-ink">{d.name}</h3>
                  <p className="text-xs text-muted mt-0.5">Affects: <CropName name={d.crop} lang={lang} /></p>
                  <p className="mt-2 text-sm text-muted line-clamp-2 leading-relaxed">{d.symptoms}</p>
                  <span className="mt-3 inline-block text-sm font-semibold text-primary-700">View details →</span>
                </div>
              </motion.button>
            ))}
          </div>
        )}

        {/* Report CTA */}
        <div className="mt-12 card p-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-primary-900 to-primary-700 border-0">
          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Still Facing a Problem?</h3>
            <p className="text-primary-100 text-sm mt-1">Report It Now - upload a photo and get an instant diagnosis for your field.</p>
          </div>
          <Link to="/report" className="btn-accent shrink-0">
            <FileUp className="w-4 h-4" /> Report a Problem
          </Link>
        </div>
      </div>

      {/* Disease details modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} wide>
        {selected && (
          <div>
            <img src={selected.image} alt={`${selected.crop} - ${selected.name}`} className="w-full h-52 object-cover rounded-t-2xl sm:rounded-t-3xl" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`badge ${typeColor[selected.type]}`}>{selected.type}</span>
                <span className="badge bg-primary-50 text-primary-900">{selected.category}</span>
              </div>
              <h3 className="text-2xl font-bold text-ink">{selected.name}</h3>
              <p className="text-sm text-muted mt-1">Affected crop: <strong className="text-ink"><CropName name={selected.crop} lang={lang} /></strong></p>

              <div className="mt-6 space-y-4">
                {[
                  { icon: Bug, label: 'Symptoms', text: selected.symptoms, cls: 'bg-red-50 border-red-100' },
                  { icon: AlertTriangle, label: 'Causes', text: selected.causes, cls: 'bg-amber-50 border-amber-100' },
                  { icon: ShieldCheck, label: 'Prevention methods', text: selected.prevention, cls: 'bg-primary-50 border-primary-100' },
                  { icon: Droplets, label: 'Water management guidance', text: selected.waterManagement, cls: 'bg-blue-50 border-blue-100' },
                  { icon: ArrowRight, label: 'Recommended next steps', text: selected.nextSteps, cls: 'bg-cream border-gray-100' },
                ].map((row) => (
                  <div key={row.label} className={`rounded-xl border p-4 flex gap-3 ${row.cls}`}>
                    <row.icon className="w-5 h-5 shrink-0 mt-0.5 text-primary-800" />
                    <div>
                      <h4 className="font-semibold text-ink text-sm">{row.label}</h4>
                      <p className="text-sm text-ink/80 mt-1 leading-relaxed">{row.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Extra profile detail for the newer library entries */}
              {[
                { icon: ThermometerSun, label: 'Conditions that favour it', text: selected.favorableConditions },
                { icon: Wind, label: 'How it spreads', text: selected.spread },
                { icon: Leaf, label: 'Organic and cultural control', text: selected.organicControl },
                { icon: FlaskConical, label: 'Chemical control', text: selected.chemicalControl },
                { icon: TrendingDown, label: 'Yield impact', text: selected.yieldImpact },
              ].some((row) => row.text) && (
                <div className="mt-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
                    Full disease profile
                  </h4>
                  <div className="space-y-3">
                    {[
                      { icon: ThermometerSun, label: 'Conditions that favour it', text: selected.favorableConditions },
                      { icon: Wind, label: 'How it spreads', text: selected.spread },
                      { icon: Leaf, label: 'Organic and cultural control', text: selected.organicControl },
                      { icon: FlaskConical, label: 'Chemical control', text: selected.chemicalControl },
                      { icon: TrendingDown, label: 'Yield impact', text: selected.yieldImpact },
                    ]
                      .filter((row) => row.text)
                      .map((row) => (
                        <div key={row.label} className="rounded-xl border border-gray-100 bg-white p-4 flex gap-3">
                          <row.icon className="w-5 h-5 shrink-0 mt-0.5 text-primary-800" />
                          <div>
                            <h4 className="font-semibold text-ink text-sm">{row.label}</h4>
                            <p className="text-sm text-ink/80 mt-1 leading-relaxed">{row.text}</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {relatedCrops.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold text-ink text-sm mb-2">Related crops in the Season Crop calendar</h4>
                  <div className="flex flex-wrap gap-2">
                    {relatedCrops.slice(0, 6).map((c) => (
                      <Link key={c.id} to="/season-crop" className="badge bg-white border border-gray-200 text-ink hover:border-primary-600">
                        <CropName name={c.name} lang={lang} />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/report" className="btn-primary">
                  <FileUp className="w-4 h-4" /> Report This Problem
                </Link>
                <Link to="/fertilizer" className="btn-outline">
                  Fertilizer Guide
                </Link>
              </div>

              <p className="mt-5 text-xs text-muted flex items-start gap-1.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                This information is a preliminary suggestion, not a guaranteed diagnosis. Confirm with an expert before spraying.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
