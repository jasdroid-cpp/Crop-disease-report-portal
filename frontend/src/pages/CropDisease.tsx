import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Bug, FileUp, AlertTriangle, Droplets, ShieldCheck, ArrowRight, Info } from 'lucide-react';
import { PageHeader, SectionHeading, Modal, EmptyState, SampleDataNote } from '@/components/ui';
import { DISEASES, CROPS, type Disease, type CropCategory } from '@/data/knowledge';

const CATEGORIES: CropCategory[] = ['Field Crops', 'Vegetables', 'Fruits'];
const TYPES = ['Fungal', 'Bacterial', 'Viral', 'Other Disorder'] as const;

const typeColor: Record<string, string> = {
  Fungal: 'bg-amber-100 text-amber-800',
  Bacterial: 'bg-red-100 text-red-700',
  Viral: 'bg-blue-100 text-blue-800',
  'Other Disorder': 'bg-gray-100 text-gray-700',
};

export default function CropDisease() {
  const [search, setSearch] = useState('');
  const [crop, setCrop] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [selected, setSelected] = useState<Disease | null>(null);

  const crops = useMemo(() => Array.from(new Set(DISEASES.map((d) => d.crop))).sort(), []);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DISEASES.filter((d) => {
      if (q && !(d.name.toLowerCase().includes(q) || d.crop.toLowerCase().includes(q) || d.symptoms.toLowerCase().includes(q))) return false;
      if (crop && d.crop !== crop) return false;
      if (category && d.category !== category) return false;
      if (type && d.type !== type) return false;
      return true;
    });
  }, [search, crop, category, type]);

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
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="diseaseSearch" className="input-label">Search disease</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
                <input
                  id="diseaseSearch"
                  className="input-field pl-10"
                  placeholder="e.g. blight, yellow, rust"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="diseaseCrop" className="input-label">Select crop</label>
              <select id="diseaseCrop" className="input-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="">All crops</option>
                {crops.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="diseaseCategory" className="input-label">Category</label>
              <select id="diseaseCategory" className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="diseaseType" className="input-label">Disease type</label>
              <select id="diseaseType" className="input-field" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">All types</option>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {(search || crop || category || type) && (
            <button
              onClick={() => { setSearch(''); setCrop(''); setCategory(''); setType(''); }}
              className="mt-4 text-sm text-primary-700 font-semibold hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>

        <div className="flex items-center justify-between mb-6">
          <SectionHeading title={results.length > 0 ? `${results.length} disease${results.length !== 1 ? 's' : ''} found` : 'Search the library'} />
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={<Bug className="w-7 h-7 text-primary-600" />}
            title="No diseases match your search"
            message="Try a shorter search word like 'blight' or 'yellow', or clear the filters. Cannot find it? Report the problem and an expert will help."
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
                  <img src={d.image} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${typeColor[d.type]}`}>{d.type}</span>
                    <span className="badge bg-primary-50 text-primary-900">{d.category}</span>
                  </div>
                  <h3 className="mt-2.5 font-semibold text-ink">{d.name}</h3>
                  <p className="text-xs text-muted mt-0.5">Affects: {d.crop}</p>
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
            <p className="text-primary-100 text-sm mt-1">Report It Now - upload a photo and get expert-verified guidance for your field.</p>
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
            <img src={selected.image} alt={selected.name} className="w-full h-52 object-cover rounded-t-2xl sm:rounded-t-3xl" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`badge ${typeColor[selected.type]}`}>{selected.type}</span>
                <span className="badge bg-primary-50 text-primary-900">{selected.category}</span>
              </div>
              <h3 className="text-2xl font-bold text-ink">{selected.name}</h3>
              <p className="text-sm text-muted mt-1">Affected crop: <strong className="text-ink">{selected.crop}</strong></p>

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

              {relatedCrops.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold text-ink text-sm mb-2">Related crops in the Season Crop calendar</h4>
                  <div className="flex flex-wrap gap-2">
                    {relatedCrops.slice(0, 6).map((c) => (
                      <Link key={c.id} to="/season-crop" className="badge bg-white border border-gray-200 text-ink hover:border-primary-600">
                        {c.name}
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
