import { useState } from 'react';

import {
  AlertTriangle,
  Bug,
  Check,
  Copy,
  Download,
  Droplets,
  FlaskConical,
  Gauge,
  Leaf,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

import {
  diagnosisToText,
  type CropDiagnosis,
} from '@/lib/cropDoctor';
import { useLanguage } from '@/lib/i18n';

const severityStyle: Record<CropDiagnosis['severity'], string> = {
  Low: 'bg-emerald-100 text-emerald-800',
  Moderate: 'bg-amber-100 text-amber-800',
  High: 'bg-orange-100 text-orange-800',
  Severe: 'bg-red-100 text-red-800',
};

const severityKey: Record<CropDiagnosis['severity'], 'severityLow' | 'severityModerate' | 'severityHigh' | 'severitySevere'> = {
  Low: 'severityLow',
  Moderate: 'severityModerate',
  High: 'severityHigh',
  Severe: 'severitySevere',
};

function MetricBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const pct = Math.round(value * 100);

  if (pct < 1) return null;

  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-muted">{label}</span>
        <span className="font-semibold text-ink">{pct}%</span>
      </div>

      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  const { tr } = useLanguage();
  return (
    <section className="border-t border-gray-100 pt-5 mt-5 first:border-0 first:pt-0 first:mt-0 transition-all duration-200 hover:bg-cream/30 rounded-lg px-2 -mx-2">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-ink mb-3">
        {icon}
        {tr(title)}
      </h4>
      <div className="transition-all duration-200 opacity-90 hover:opacity-100">
        {children}
      </div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  const { tr } = useLanguage();
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li
          key={item}
          className="flex gap-2 text-sm text-ink/85 leading-relaxed opacity-0"
          style={{ animation: 'fadeIn 0.3s ease-out both', animationDelay: `${index * 0.05 + 0.1}s` }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-primary-600 mt-2 shrink-0" />
          <span>{tr(item)}</span>
        </li>
      ))}
    </ul>
  );
}

function Numbered({ items }: { items: string[] }) {
  const { tr } = useLanguage();
  return (
    <ol className="space-y-2">
      {items.map((item, index) => (
        <li key={item} className="flex gap-3 text-sm text-ink/85 leading-relaxed">
          <span className="w-5 h-5 rounded-full bg-primary-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
            {index + 1}
          </span>
          <span>{tr(item)}</span>
        </li>
      ))}
    </ol>
  );
}

export default function DiagnosisPanel({
  diagnosis,
}: {
  diagnosis: CropDiagnosis;
}) {
  const [copied, setCopied] = useState(false);
  const { t, tr, trBlock } = useLanguage();

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(trBlock(diagnosisToText(diagnosis)));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const downloadReport = () => {
    const blob = new Blob([trBlock(diagnosisToText(diagnosis))], {
      type: 'text/plain;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `${diagnosis.cropName.replace(/\s+/g, '-').toLowerCase()}-diagnosis.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const { metrics } = diagnosis;

  return (
    <div className="card overflow-hidden border-primary-200">
      {/* Verdict header */}
      <div className="bg-primary-900 text-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-500 text-ink text-[11px] font-bold px-2.5 py-1">
              <Sparkles className="w-3 h-3" />
              {tr(`Diagnosis ready in ${diagnosis.elapsedMs} ms - no waiting, no approval`)}
            </span>

            <h3 className="mt-3 text-xl sm:text-2xl font-bold leading-snug break-words">
              {tr(diagnosis.primary.name)}
            </h3>

            <p className="text-sm text-primary-100 mt-1">
              {tr(`Crop: ${diagnosis.cropName} · Type: ${diagnosis.primary.type}`)}
            </p>
          </div>

          <div className="shrink-0 text-center px-4 py-3 rounded-xl bg-white/10 border border-white/20">
            <div className="text-3xl font-bold">{diagnosis.confidence}%</div>
            <div className="text-[10px] uppercase tracking-wide text-primary-100">
              {tr('Match')}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-primary-50/90 leading-relaxed">
          {tr(diagnosis.headline)}
        </p>
      </div>

      {/* Severity + health strip */}
      <div className="grid sm:grid-cols-3 gap-3 p-5 sm:p-6 bg-cream/60 border-b border-gray-100">
        <div>
          <div className="text-[11px] text-muted mb-1">{tr('Severity')}</div>
          <span className={`badge ${severityStyle[diagnosis.severity]}`}>
            {t(severityKey[diagnosis.severity])}
          </span>
        </div>

        <div>
          <div className="text-[11px] text-muted mb-1">
            {tr('Crop health score')}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${diagnosis.healthScore}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-ink">
              {diagnosis.healthScore}/100
            </span>
          </div>
        </div>

        <div>
          <div className="text-[11px] text-muted mb-1">{tr('Analyzed')}</div>
          <div className="text-xs font-medium text-ink">
            {metrics.frames > 1
              ? tr(`${metrics.frames} video frames`)
              : tr('1 photo')}
            {' · '}
            {tr('local on-device scan')}
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {/* Measured symptom profile */}
        <Section
          icon={<Gauge className="w-4 h-4 text-primary-700" />}
          title="What the scan measured"
        >
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
            <MetricBar label={tr('Healthy green tissue')} value={metrics.green} color="bg-emerald-500" />
            <MetricBar label={tr('Yellowing (chlorosis)')} value={metrics.yellow} color="bg-yellow-400" />
            <MetricBar label={tr('Brown / necrotic tissue')} value={metrics.brown} color="bg-amber-700" />
            <MetricBar label={tr('Dark / black lesions')} value={metrics.dark} color="bg-gray-800" />
            <MetricBar label={tr('Grey-white coating')} value={metrics.white} color="bg-gray-300" />
            <MetricBar label={tr('Orange / rust pustules')} value={metrics.orange} color="bg-orange-500" />
            <MetricBar label={tr('Purple-black discolouration')} value={metrics.purple} color="bg-purple-700" />
            <MetricBar label={tr('Spot clusters')} value={metrics.lesionDensity} color="bg-red-500" />
          </div>

          <div className="mt-4">
            <Bullets items={diagnosis.findings} />
          </div>
        </Section>

        {/* Symptoms */}
        <Section
          icon={<Stethoscope className="w-4 h-4 text-primary-700" />}
          title="Symptoms this diagnosis is based on"
        >
          <p className="text-sm text-ink/85 leading-relaxed">
            {tr(diagnosis.primary.symptoms)}
          </p>

          <p className="text-sm text-ink/85 leading-relaxed mt-3">
            <span className="font-semibold text-ink">{tr('Why it happens:')} </span>
            {tr(diagnosis.primary.causes)}
          </p>
        </Section>

        {/* Immediate actions */}
        <Section
          icon={<AlertTriangle className="w-4 h-4 text-red-600" />}
          title="What to do in the next 24-48 hours"
        >
          <Numbered items={diagnosis.immediateActions} />
        </Section>

        {/* Organic */}
        <Section
          icon={<Leaf className="w-4 h-4 text-emerald-700" />}
          title="Organic and biological treatment"
        >
          <Bullets items={diagnosis.organic} />
        </Section>

        {/* Chemical */}
        <Section
          icon={<FlaskConical className="w-4 h-4 text-primary-700" />}
          title="Chemical treatment options"
        >
          <Bullets items={diagnosis.chemical} />

          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs p-3">
            {tr('Doses above are the usual label rates. Always read the pack label, wear gloves and a mask, and respect the pre-harvest interval. Never mix two products unless the label allows it.')}
          </div>
        </Section>

        {/* Water */}
        <Section
          icon={<Droplets className="w-4 h-4 text-blue-600" />}
          title="Water and field management"
        >
          <p className="text-sm text-ink/85 leading-relaxed">
            {tr(diagnosis.primary.waterManagement)}
          </p>
        </Section>

        {/* Prevention */}
        <Section
          icon={<ShieldCheck className="w-4 h-4 text-primary-700" />}
          title="Prevention from the next season"
        >
          <p className="text-sm text-ink/85 leading-relaxed">
            {tr(diagnosis.primary.prevention)}
          </p>
        </Section>

        {/* Monitoring */}
        <Section
          icon={<Bug className="w-4 h-4 text-primary-700" />}
          title="How to monitor from here"
        >
          <Numbered items={diagnosis.monitoring} />
        </Section>

        {/* Alternates */}
        {diagnosis.alternates.length > 0 && (
          <Section
            icon={<Check className="w-4 h-4 text-primary-700" />}
            title="Also possible"
          >
            <div className="space-y-2">
              {diagnosis.alternates.map((alt) => (
                <div
                  key={alt.name}
                  className="rounded-xl border border-gray-200 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-ink">
                      {tr(alt.name)}
                    </span>
                    <span className="badge bg-gray-100 text-ink/70">
                      {alt.confidence}%
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1">{tr(alt.reason)}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={copyReport} className="btn-outline text-xs">
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? tr('Report copied') : tr('Copy full report')}
          </button>

          <button
            type="button"
            onClick={downloadReport}
            className="btn-outline text-xs"
          >
            <Download className="w-4 h-4" />
            {tr('Download as text')}
          </button>
        </div>

        <p className="mt-4 text-[11px] text-muted leading-relaxed">
          {tr("This diagnosis is generated instantly on your device from the photo or video you uploaded, compared against the site's crop disease knowledge base. It is an AI-assisted screening, not a laboratory test - if the problem keeps spreading, show this report to your local KVK or agriculture officer.")}
        </p>
      </div>
    </div>
  );
}
