import { motion } from 'framer-motion';
import { GraduationCap, Bug, AlertTriangle, ShieldCheck, FlaskConical, Droplets, Sparkles } from 'lucide-react';
import type { ExpertSolution } from '@/lib/expertSolution';
import { useLanguage } from '@/lib/i18n';

const ROWS = [
  { key: 'symptoms', icon: Bug, labelKey: 'expertSymptoms', cls: 'bg-red-50 border-red-100' },
  { key: 'cause', icon: AlertTriangle, labelKey: 'expertCause', cls: 'bg-amber-50 border-amber-100' },
  { key: 'prevention', icon: ShieldCheck, labelKey: 'expertPrevention', cls: 'bg-primary-50 border-primary-100' },
  { key: 'fertilizer', icon: FlaskConical, labelKey: 'expertFertilizer', cls: 'bg-emerald-50 border-emerald-100' },
  { key: 'water', icon: Droplets, labelKey: 'expertWater', cls: 'bg-blue-50 border-blue-100' },
] as const;

export default function ExpertSolutionCard({ solution }: { solution: ExpertSolution }) {
  const { t } = useLanguage();
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 rounded-2xl border border-primary-100 bg-white overflow-hidden"
    >
      <div className="bg-primary-900 px-5 py-4 flex items-start gap-3">
        <span className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5 text-accent-400" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white flex items-center gap-1.5 flex-wrap">
            {t('expertTitle')}
            {solution.diseaseName && (
              <span className="badge bg-accent-400 text-ink !text-[10px]">{solution.diseaseName}</span>
            )}
          </div>
          <div className="text-xs text-primary-100 mt-0.5">
            {solution.cropName ? `Brief guidance for ${solution.cropName}` : 'Brief preliminary guidance'}
            {!solution.matched && ' - add crop details for a closer match'}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        {ROWS.map(({ key, icon: Icon, labelKey, cls }) => (
          <div key={key} className={`rounded-xl border p-3.5 flex gap-3 ${cls}`}>
            <Icon className="w-5 h-5 shrink-0 mt-0.5 text-primary-800" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-primary-900 notranslate" translate="no">{t(labelKey)}</div>
              <p className="text-sm text-ink/85 mt-1 leading-relaxed">{solution[key]}</p>
            </div>
          </div>
        ))}

        <p className="text-xs text-muted flex items-start gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="notranslate" translate="no">{t('expertDisclaimer')}</span>
        </p>
      </div>
    </motion.div>
  );
}
