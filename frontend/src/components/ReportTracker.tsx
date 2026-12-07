import { Check } from 'lucide-react';
import { STATUS_FLOW, STATUS_LABELS, type ReportStatus } from '@/lib/reportTypes';

export default function ReportTracker({ status }: { status: ReportStatus }) {
  const activeIdx = STATUS_FLOW.indexOf(status);
  return (
    <div className="w-full" role="list" aria-label="Report progress">
      <div className="flex items-center">
        {STATUS_FLOW.map((s, i) => {
          const done = i <= activeIdx;
          const isLast = i === STATUS_FLOW.length - 1;
          return (
            <div key={s} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                    done
                      ? 'bg-primary-700 border-primary-700 text-white'
                      : 'bg-white border-gray-300 text-muted'
                  }`}
                  aria-current={i === activeIdx ? 'step' : undefined}
                >
                  {done ? <Check className="w-4 h-4" /> : i + 1}
                </span>
                <span className={`mt-1.5 text-[10px] sm:text-xs font-semibold whitespace-nowrap ${done ? 'text-primary-900' : 'text-muted'}`}>
                  {STATUS_LABELS[s]}
                </span>
              </div>
              {!isLast && (
                <div className={`flex-1 h-0.5 mx-1 mb-5 rounded ${i < activeIdx ? 'bg-primary-700' : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
