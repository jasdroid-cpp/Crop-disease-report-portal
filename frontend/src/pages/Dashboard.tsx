import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, FileUp, Clock, MessageSquareHeart, CheckCircle2, Eye, LogIn, Wrench,
} from 'lucide-react';
import ReportTracker from '@/components/ReportTracker';
import { Spinner, EmptyState, ErrorNote, Modal, SectionHeading } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useReportsData, getPhotoUrl, setReportStatus } from '@/hooks/useReportsData';
import { STATUS_LABELS, statusColor, type CropReport, type ExpertResponse } from '@/lib/reportTypes';
import { useEffect } from 'react';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Dashboard() {
  const { profile, loading: authLoading } = useAuth();
  const { reports, responses, loading, error, refetch } = useReportsData();
  const [selected, setSelected] = useState<CropReport | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [resolveErr, setResolveErr] = useState<string | null>(null);

  const isExpert = profile?.role === 'expert';
  const myReports = useMemo(() => (profile ? reports.filter((r) => r.user_id === profile.id) : []), [reports, profile]);
  const visible = isExpert ? reports : myReports;
  const pending = visible.filter((r) => r.status === 'submitted' || r.status === 'under_review');
  const answered = visible.filter((r) => r.status === 'answered');
  const resolved = visible.filter((r) => r.status === 'resolved');
  const responsesByReport = useMemo(() => {
    const map = new Map<string, ExpertResponse>();
    for (const r of responses) map.set(r.report_id, r);
    return map;
  }, [responses]);

  useEffect(() => {
    let cancelled = false;
    setPhotoUrl(null);
    if (selected?.photo_url) getPhotoUrl(selected.photo_url).then((u) => { if (!cancelled) setPhotoUrl(u); });
    return () => { cancelled = true; };
  }, [selected]);

  if (authLoading) return <div className="container-page py-20"><Spinner label="Checking your session..." /></div>;

  if (!profile) {
    return (
      <div className="container-page py-20 max-w-lg">
        <EmptyState
          icon={<LogIn className="w-7 h-7 text-primary-600" />}
          title="Login required"
          message="Dashboards are available to registered users. Log in as a farmer to track your reports, or as an expert to answer them."
        />
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/login" className="btn-primary">Login</Link>
          <Link to="/register" className="btn-outline">Register</Link>
        </div>
      </div>
    );
  }

  const expertPending = isExpert && profile.expert_status !== 'approved';

  const stats = [
    { label: isExpert ? 'New Reports' : 'My Reports', value: visible.length, icon: FileUp },
    { label: isExpert ? 'Reports Under Review' : 'Pending Questions', value: pending.length, icon: Clock },
    { label: isExpert ? 'Answered Reports' : 'Expert Responses', value: answered.length, icon: MessageSquareHeart },
    { label: 'Resolved Problems', value: resolved.length, icon: CheckCircle2 },
  ];

  return (
    <div>
      <section className="page-header">
        <div className="container-page py-10 sm:py-12">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <LayoutDashboard className="w-8 h-8 text-accent-400" />
            {isExpert ? 'Expert Dashboard' : 'Farmer Dashboard'}
          </h1>
          <p className="mt-2 text-primary-100">
            {isExpert ? 'Review farmer reports and provide official recommendations.' : 'Track your reports and expert guidance.'}
            {' '}Welcome, {profile.full_name || 'User'}.
          </p>
          {expertPending && (
            <div className="mt-4 rounded-xl bg-amber-400/20 border border-amber-300/40 px-4 py-3 text-sm text-amber-100 flex items-start gap-2 max-w-2xl">
              <Wrench className="w-5 h-5 shrink-0 mt-0.5" />
              Your expert account is awaiting administrator approval. You can explore, but you cannot submit official responses yet.
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-10">
        {error && <div className="mb-6"><ErrorNote message={error} /></div>}
        {resolveErr && <div className="mb-6"><ErrorNote message={resolveErr} /></div>}

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {stats.map((s) => (
            <div key={s.label} className="card p-5 flex items-center gap-4">
              <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <s.icon className="w-5 h-5 text-primary-700" />
              </span>
              <div>
                <div className="text-2xl font-bold text-ink">{loading ? '-' : s.value}</div>
                <div className="text-xs text-muted">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <SectionHeading title={isExpert ? 'Assigned Farmer Questions' : 'My Reports'} subtitle={
          isExpert ? 'Reports submitted by farmers - open one to review the photo and respond.' : 'Your submitted problems with live status tracking.'
        } />

        {loading ? (
          <Spinner label="Loading reports..." />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<FileUp className="w-7 h-7 text-primary-600" />}
            title="Nothing here yet"
            message={isExpert
              ? 'No farmer reports have been submitted yet. They will appear here as soon as farmers report problems.'
              : 'You have not submitted any crop problems yet. Use Report a Problem to get expert guidance.'}
          />
        ) : (
          <div className="space-y-4">
            {visible.map((r) => {
              const resp = responsesByReport.get(r.id);
              return (
                <div key={r.id} className="card p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-semibold text-ink truncate">{r.title || `${r.crop_name} problem`}</h3>
                        <span className={`badge ${statusColor(r.status)}`}>{STATUS_LABELS[r.status]}</span>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        {r.report_code} • {r.crop_name || 'Unknown crop'} • {formatDate(r.created_at)}
                        {isExpert && r.farmer_name && <> • Farmer: {r.farmer_name}{r.district ? `, ${r.district}` : ''}</>}
                      </p>
                      <div className="mt-3 max-w-md hidden sm:block"><ReportTracker status={r.status} /></div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button onClick={() => setSelected(r)} className="btn-outline !px-4 !py-2 text-xs"><Eye className="w-4 h-4" /> View Details</button>
                      {!isExpert && r.status === 'answered' && (
                        <button
                          onClick={async () => {
                            const err = await setReportStatus(r.id, 'resolved');
                            if (err) setResolveErr(err); else refetch();
                          }}
                          className="btn-primary !px-4 !py-2 text-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                  {resp && (
                    <div className="mt-4 rounded-xl bg-primary-50 border border-primary-100 p-4 text-sm">
                      <p className="font-semibold text-ink">Expert response - {resp.expert_name || 'Expert'}</p>
                      <p className="text-muted mt-1">{resp.diagnosis}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-10 card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-primary-50/60 border-primary-100">
          <p className="text-sm text-ink">
            {isExpert
              ? 'Need to look at disease reference material while reviewing? Open the Crop Disease Library.'
              : 'Not sure what is wrong with your crop? Browse the Crop Disease Library while you wait.'}
          </p>
          <Link to="/disease" className="btn-outline shrink-0 text-xs">Open Disease Library</Link>
        </div>
      </div>

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)}>
        {selected && (
          <div className="p-6 sm:p-8">
            <h3 className="text-xl font-bold text-ink pr-10">{selected.title || `${selected.crop_name} problem`}</h3>
            <p className="text-xs text-muted mt-1">{selected.report_code} • {formatDate(selected.created_at)}</p>
            <div className="mt-4"><ReportTracker status={selected.status} /></div>
            <div className="mt-5 space-y-3 text-sm">
              <div className="rounded-xl bg-cream p-4">
                <div className="text-xs text-muted">Problem description</div>
                <p className="text-ink mt-1">{selected.description}</p>
              </div>
              {selected.photo_url && (
                <div className="rounded-xl bg-cream p-4">
                  <div className="text-xs text-muted mb-2">Uploaded crop photo</div>
                  {photoUrl ? <img src={photoUrl} alt="Crop" className="rounded-lg max-h-64 object-contain w-full bg-white" /> : <div className="text-muted text-sm py-4 text-center">Loading photo...</div>}
                </div>
              )}
              {responsesByReport.get(selected.id) && (
                <div className="rounded-xl bg-primary-50 border border-primary-100 p-4">
                  <div className="text-xs font-semibold text-primary-900">Expert response - {responsesByReport.get(selected.id)!.expert_name}</div>
                  <p className="text-ink/85 mt-1">{responsesByReport.get(selected.id)!.diagnosis}</p>
                  {responsesByReport.get(selected.id)!.solution && (
                    <p className="text-ink/85 mt-2"><strong>Solution:</strong> {responsesByReport.get(selected.id)!.solution}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
