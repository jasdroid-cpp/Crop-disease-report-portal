import { useEffect, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout, ChevronRight, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/lib/i18n';

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const { t } = useLanguage();

  return (
    <Link to="/" className={`flex items-center gap-2.5 group notranslate ${compact ? 'justify-center' : ''}`} translate="no">
      <span className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${light ? 'bg-white/15' : 'bg-primary-900'} transition-transform group-hover:scale-105`}>
        <Sprout className={`w-6 h-6 ${light ? 'text-white' : 'text-accent-400'}`} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-primary-900'}`}>
            {t('brandName')}
          </span>
          <span className={`text-[11px] font-medium ${light ? 'text-primary-100' : 'text-muted'}`}>
            {t('brandTagline')}
          </span>
        </span>
      )}
    </Link>
  );
}

export function PageHeader({ title, subtitle, children, translatable = false }: { title: string; subtitle: string; children?: ReactNode; translatable?: boolean }) {
  return (
    <header className="page-header">
      <div className="container-page py-12 sm:py-16">
        {/* Titles passed through the site translator are already in the
            visitor's language, so keep them out of the page translator.
            Hardcoded English titles opt in to page translation instead. */}
        <motion.div
          className={translatable ? undefined : 'notranslate'}
          translate={translatable ? undefined : 'no'}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl sm:text-4xl font-bold">{title}</h1>
          <p className="mt-3 text-base sm:text-lg text-primary-100 max-w-2xl">{subtitle}</p>
          {children}
        </motion.div>
      </div>
    </header>
  );
}

export function SectionHeading({ title, subtitle, translatable = false }: { title: string; subtitle?: string; translatable?: boolean }) {
  return (
    <div className={translatable ? 'mb-8' : 'mb-8 notranslate'} translate={translatable ? undefined : 'no'}>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="mt-2 text-muted max-w-3xl">{subtitle}</p>}
    </div>
  );
}

export function EmptyState({ title, message, icon, action }: { title: ReactNode; message: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card p-10 text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-primary-50 flex items-center justify-center mb-4">
        {icon ?? <Sprout className="w-7 h-7 text-primary-600" />}
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm text-muted max-w-md mx-auto">{message}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function SampleDataNote({ label = 'Sample data for demonstration' }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-accent-100 px-3 py-1 text-[11px] font-semibold text-accent-800 border border-accent-200">
      {label}
    </span>
  );
}

export function CTARow({ primary, secondary }: { primary: { label: string; to: string }; secondary?: { label: string; to: string } }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link to={primary.to} className="btn-primary">
        {primary.label} <ArrowRight className="w-4 h-4" />
      </Link>
      {secondary && (
        <Link to={secondary.to} className="btn-outline">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}

export function Modal({ open, onClose, children, wide = false }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        className={`relative bg-white rounded-t-3xl sm:rounded-2xl shadow-card-hover w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} max-h-[92vh] overflow-y-auto`}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-gray-200 flex items-center justify-center text-muted hover:text-ink hover:border-primary-600 transition-colors"
        >
          ✕
        </button>
        {children}
      </motion.div>
    </div>
  );
}

export function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, danger = false,
}: {
  open: boolean; title: string; message: string; confirmLabel?: string;
  onConfirm: () => void; onCancel: () => void; danger?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onCancel} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative bg-white rounded-2xl shadow-card-hover p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} className="btn-outline !px-4 !py-2 text-xs">Cancel</button>
          <button onClick={onConfirm} className={`btn ${danger ? 'bg-red-600 hover:bg-red-700 text-white' : 'btn-primary'} !px-4 !py-2 text-xs`}>
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3" role="status" aria-live="polite">
      <span className="w-10 h-10 rounded-full border-4 border-primary-100 border-t-primary-700 animate-spin" />
      {label && <span className="text-sm text-muted">{label}</span>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-xl bg-primary-100/70 animate-pulse ${className}`}
    />
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3" role="alert">
      {message}
    </div>
  );
}

export function SuccessNote({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-primary-50 border border-primary-200 text-primary-900 text-sm px-4 py-3" role="status">
      {message}
    </div>
  );
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  const nav = useNavigate();
  return (
    <nav className="flex items-center gap-1 text-sm" aria-label="Breadcrumb">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-muted" />}
          {item.to ? (
            <button onClick={() => nav(item.to!)} className="text-primary-700 hover:underline">{item.label}</button>
          ) : (
            <span className="text-muted">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
