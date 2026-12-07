import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FlaskConical, Leaf, Bug, TestTube, Droplets, Target, Recycle,
  Sprout, Layers, Beaker, Package, CheckCircle2, Info,
} from 'lucide-react';
import { PageHeader, SectionHeading, SampleDataNote, EmptyState } from '@/components/ui';
import { CROPS, SOILS, GROWTH_STAGES, IMG } from '@/data/knowledge';

const FERTILIZER_CATEGORIES = [
  {
    id: 'chemical', icon: FlaskConical, name: 'Chemical Fertilizers',
    image: 'https://images.pexels.com/photos/12940879/pexels-photo-12940879.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Concentrated, fast-acting nutrient sources used to quickly meet crop demand.',
    items: ['Urea (46% N)', 'DAP (18% N, 46% P)', 'NPK complex grades', 'Muriate of Potash (MOP)'],
    nutrients: 'High N / P / K content in concentrated form',
    uses: 'Basal dose at sowing and split top-dressing during growth, based on soil test.',
  },
  {
    id: 'organic', icon: Leaf, name: 'Organic Fertilizers',
    image: 'https://images.pexels.com/photos/37091858/pexels-photo-37091858.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Natural materials that feed crops slowly while building long-term soil health.',
    items: ['Farmyard manure (FYM)', 'Vermicompost', 'Compost', 'Green manure crops'],
    nutrients: 'Low but balanced nutrients plus organic carbon and microbes',
    uses: 'Mixed into soil 2-3 weeks before sowing; ideal for vegetables and fruits.',
  },
  {
    id: 'bio', icon: Bug, name: 'Biofertilizers',
    image: 'https://images.pexels.com/photos/15376974/pexels-photo-15376974.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Beneficial living microorganisms that naturally fix or unlock nutrients.',
    items: ['Rhizobium (pulses)', 'Azotobacter & Azospirillum', 'Phosphate-solubilizing bacteria (PSB)', 'Mycorrhiza (VAM)'],
    nutrients: 'Not nutrients themselves - they fix N or solubilize P in soil',
    uses: 'Seed treatment or soil application; reduces need for chemical nitrogen.',
  },
  {
    id: 'micro', icon: Beaker, name: 'Micronutrient Fertilizers',
    image: 'https://images.pexels.com/photos/7543111/pexels-photo-7543111.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    desc: 'Small-quantity elements that prevent hidden deficiencies limiting yield.',
    items: ['Zinc sulphate', 'Iron (chelated)', 'Boron & borax', 'Other trace elements'],
    nutrients: 'Zn, Fe, B, Mn, Cu, Mo in tiny but essential amounts',
    uses: 'Soil application or foliar spray when deficiency symptoms appear or tests show gaps.',
  },
];

const NPK_DATA = [
  { sym: 'N', name: 'Nitrogen', role: 'Supports leafy growth', pct: 78, color: 'bg-primary-600' },
  { sym: 'P', name: 'Phosphorus', role: 'Supports root development', pct: 56, color: 'bg-accent-500' },
  { sym: 'K', name: 'Potassium', role: 'Supports water regulation and crop strength', pct: 67, color: 'bg-primary-900' },
];

const NUTRIENTS = [
  { sym: 'N', name: 'Nitrogen', role: 'Supports leafy growth', deficiency: 'Older leaves turn pale yellow; plant stays small.' },
  { sym: 'P', name: 'Phosphorus', role: 'Supports root development', deficiency: 'Purple or dull reddish leaves; poor root growth.' },
  { sym: 'K', name: 'Potassium', role: 'Supports water regulation and crop strength', deficiency: 'Leaf edges scorch yellow-brown; weak stems lodge easily.' },
  { sym: 'Ca', name: 'Calcium', role: 'Supports cell walls', deficiency: 'Blossom-end rot in tomato; deformed young leaves.' },
  { sym: 'Mg', name: 'Magnesium', role: 'Supports chlorophyll formation', deficiency: 'Yellowing between veins on older leaves.' },
  { sym: 'S', name: 'Sulphur', role: 'Supports protein formation', deficiency: 'Uniform yellowing of young leaves; low pungency in onion.' },
];

const STEPS = [
  { icon: TestTube, title: 'Test the soil', desc: 'Get a soil health card or send samples to the local soil testing lab to know existing nutrient levels and pH.' },
  { icon: Target, title: 'Select the suitable fertilizer', desc: 'Match the crop and growth stage with the nutrients your soil lacks - organic, chemical or a mix of both.' },
  { icon: Package, title: 'Apply the recommended quantity', desc: 'Use the dose from your soil test and local agricultural guidance - split nitrogen into 2-3 applications.' },
  { icon: Droplets, title: 'Maintain suitable soil moisture', desc: 'Nutrients reach roots only with proper moisture. Irrigate after application, but never waterlog the field.' },
];

const SOIL_CARE = [
  { icon: Recycle, title: 'Organic compost', desc: 'Turn crop residues and kitchen waste into compost to return organic carbon and microbes to your soil.' },
  { icon: Layers, title: 'Crop rotation', desc: 'Alternate cereals with pulses between seasons to naturally restore nitrogen and break pest cycles.' },
  { icon: Sprout, title: 'Green manure', desc: 'Grow sunnhemp, dhaincha or cowpea and mix it into the soil before flowering for free nitrogen.' },
  { icon: Leaf, title: 'Mulching', desc: 'Cover soil with straw or leaves to hold moisture, control weeds and keep soil temperature stable.' },
  { icon: TestTube, title: 'Soil testing', desc: 'Test your soil every 2-3 years. A soil health card tells you exactly which nutrients to add and which to skip.' },
  { icon: FlaskConical, title: 'Natural soil improvement', desc: 'Add vermicompost, biofertilizers and farmyard manure regularly to improve texture, drainage and soil life.' },
];

export default function FertilizerGuide() {
  const [crop, setCrop] = useState('');
  const [soil, setSoil] = useState('');
  const [stage, setStage] = useState('');

  const cropObj = useMemo(() => CROPS.find((c) => c.name === crop) ?? null, [crop]);

  const stageTip = useMemo(() => {
    switch (stage) {
      case 'Seedling': return 'Keep doses light - young roots are sensitive. A starter dose of phosphorus helps root establishment.';
      case 'Vegetative': return 'This is the peak nitrogen demand stage. Apply the main nitrogen top-dress now, with irrigation.';
      case 'Flowering': return 'Avoid heavy nitrogen which delays flowering. Ensure boron and zinc are adequate for good flower set.';
      case 'Fruiting': return 'Shift to potassium-rich feeding - it improves fruit size, sweetness and shelf life.';
      default: return '';
    }
  }, [stage]);

  return (
    <div>
      <PageHeader title="Fertilizer Guide" subtitle="Feed your soil. Nourish your crops. Grow better.">
        <div className="flex flex-wrap items-center gap-3 mt-6">
          <SampleDataNote label="General guidance - doses must follow your soil test and local advice" />
        </div>
      </PageHeader>

      <div className="container-page py-12">
        {/* Crop selection filters */}
        <SectionHeading title="Get guidance for your crop" subtitle="Choose your crop, soil type and current growth stage to see focused fertilizer advice." />
        <div className="card p-6 mb-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="fertCrop" className="input-label">Crop name</label>
              <select id="fertCrop" className="input-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="">Select crop</option>
                {CROPS.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fertSoil" className="input-label">Soil type</label>
              <select id="fertSoil" className="input-field" value={soil} onChange={(e) => setSoil(e.target.value)}>
                <option value="">Select soil type</option>
                {SOILS.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fertStage" className="input-label">Crop growth stage</label>
              <select id="fertStage" className="input-field" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="">Select stage</option>
                {GROWTH_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {(cropObj || stageTip || soil) && (
            <div className="mt-5 rounded-xl bg-primary-50 border border-primary-100 p-5">
              <h3 className="font-semibold text-primary-900 text-sm mb-2">Your selection</h3>
              <ul className="space-y-2 text-sm text-ink/80">
                {cropObj && (
                  <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    {cropObj.name}: {cropObj.fertilizer}
                  </li>
                )}
                {soil && (
                  <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    {soil}: {SOILS.find((s) => s.name === soil)?.improvement}
                  </li>
                )}
                {stageTip && (
                  <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" />
                    {stage} stage: {stageTip}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        {!cropObj && !stage && !soil && (
          <div className="mb-6">
            <EmptyState
              icon={<FlaskConical className="w-7 h-7 text-primary-600" />}
              title="Select a crop, soil and stage above"
              message="Fertilizer needs change with crop, soil test results, growth stage and local conditions - there is no single fixed dose for all farms."
            />
          </div>
        )}

        {/* Fertilizer categories */}
        <div className="mt-12">
          <SectionHeading title="Types of fertilizers" subtitle="Four main groups, each with a different role in feeding your crop." />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FERTILIZER_CATEGORIES.map((f, i) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.07 }}
                className="card-hoverable overflow-hidden"
              >
                <div className="h-36 overflow-hidden">
                  <img src={f.image} alt={f.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <f.icon className="w-5 h-5 text-primary-700" />
                    <h3 className="font-semibold text-ink text-sm">{f.name}</h3>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold text-primary-900 uppercase tracking-wide">Common products</div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {f.items.map((it) => <span key={it} className="badge bg-primary-50 text-primary-900 !text-[10px]">{it}</span>)}
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-[11px] text-muted">
                    <p><strong className="text-ink">Nutrients:</strong> {f.nutrients}</p>
                    <p><strong className="text-ink">Common uses:</strong> {f.uses}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* NPK infographic */}
        <div className="mt-14 grid lg:grid-cols-2 gap-8 items-start">
          <div>
            <SectionHeading title="Know your nutrients" subtitle="What each major nutrient does for your crop." />
            <div className="card p-6 space-y-5">
              {NPK_DATA.map((n) => (
                <div key={n.sym}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-ink">{n.name} ({n.sym})</span>
                    <span className="text-xs text-muted">{n.role}</span>
                  </div>
                  <div className="h-3 rounded-full bg-cream overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${n.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8 }}
                      className={`h-full rounded-full ${n.color}`}
                    />
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted flex items-start gap-1.5 pt-2 border-t border-gray-100">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                A balanced NPK ratio is the foundation - most Indian soils also benefit from added zinc and organic manure.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {NUTRIENTS.map((n) => (
              <div key={n.sym} className="card p-4 flex gap-3">
                <span className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white ${n.sym === 'N' ? 'bg-primary-600' : n.sym === 'P' ? 'bg-accent-500' : n.sym === 'K' ? 'bg-primary-900' : 'bg-primary-500'}`}>
                  {n.sym}
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink">{n.name}</div>
                  <div className="text-xs text-muted mt-0.5">{n.role}</div>
                  <div className="text-[11px] text-amber-700 mt-1">Low? {n.deficiency}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4-step application */}
        <div className="mt-14">
          <SectionHeading title="How to apply fertilizer - 4 simple steps" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card p-6 relative"
              >
                <span className="absolute top-4 right-5 text-4xl font-bold text-primary-50 select-none">{i + 1}</span>
                <span className="inline-flex w-12 h-12 rounded-xl bg-primary-50 items-center justify-center mb-4">
                  <s.icon className="w-6 h-6 text-primary-700" />
                </span>
                <h3 className="font-semibold text-ink text-sm">{s.title}</h3>
                <p className="mt-2 text-xs text-muted leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Soil health */}
        <div className="mt-14">
          <SectionHeading title="Soil Health & Natural Soil Care" subtitle="Healthy soil grows healthy crops. These practices build fertility year after year." />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SOIL_CARE.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="card p-5 flex gap-4"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-accent-100 flex items-center justify-center">
                  <s.icon className="w-5 h-5 text-accent-700" />
                </span>
                <div>
                  <h3 className="font-semibold text-ink text-sm">{s.title}</h3>
                  <p className="mt-1 text-xs text-muted leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mt-12 card p-8 flex flex-col sm:flex-row items-center justify-between gap-6 bg-gradient-to-r from-primary-900 to-primary-700 border-0">
          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Seeing spots, yellowing or wilting?</h3>
            <p className="text-primary-100 text-sm mt-1">Some symptoms look like nutrient deficiency but are actually diseases. Check the library.</p>
          </div>
          <Link to="/disease" className="btn-accent shrink-0">
            <Bug className="w-4 h-4" /> Explore Crop Diseases
          </Link>
        </div>
      </div>
    </div>
  );
}
