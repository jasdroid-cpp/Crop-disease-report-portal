
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  LayoutDashboard,
  FileUp,
  Leaf,
  Sparkles,
  CheckCircle2,
  Eye,
  LogIn,
} from 'lucide-react';

import DiagnosisPanel from '@/components/DiagnosisPanel';

import {
  Spinner,
  EmptyState,
  ErrorNote,
  Modal,
  SectionHeading,
} from '@/components/ui';

import { useAuth } from '@/context/AuthContext';

import {
  useReportsData,
  getPhotoUrl,
} from '@/hooks/useReportsData';

import {
  type CropReport,
  type ExpertResponse,
} from '@/lib/reportTypes';

import { getDiagnosis } from '@/lib/diagnosisStore';


function formatDate(iso: string) {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}


export default function Dashboard() {
  // Authentication
  const {
    profile,
    loading: authLoading,
  } = useAuth();

  // Load reports only after authentication is ready.
  const { reports, responses, loading, error } = useReportsData(
    !authLoading && !!profile
  );

  // Dashboard state
  const [selected, setSelected] = useState<CropReport | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  // Display only the logged-in user's reports.
  const myReports = useMemo(() => {
    if (!profile) return [];

    return reports.filter(
      (report) => report.user_id === profile.id
    );
  }, [reports, profile?.id]);

  const visible = myReports;

  // Every upload is diagnosed on the spot, so reports are never "pending"
  // or waiting for an authority. These figures describe the farming work
  // itself instead of an approval queue.
  const cropsMonitored = new Set(
    visible.map((report) => report.crop_name).filter(Boolean)
  ).size;

  const instantDiagnoses = visible.length;

  const thisMonth = visible.filter((report) => {
    const created = new Date(report.created_at);
    const now = new Date();

    return (
      !Number.isNaN(created.getTime()) &&
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear()
    );
  }).length;

  // Instant diagnoses saved on this device when each report was uploaded.
  const diagnosisByReport = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getDiagnosis>>();

    for (const report of visible) {
      map.set(report.id, getDiagnosis(report.id));
    }

    return map;
  }, [visible]);


  // Find responses belonging to each report.
  const responsesByReport = useMemo(() => {
    const map = new Map<string, ExpertResponse>();

    for (const response of responses) {
      map.set(response.report_id, response);
    }

    return map;
  }, [responses]);

  // Load the selected report's photograph.
  useEffect(() => {
    let cancelled = false;

    setPhotoUrl(null);

    if (selected?.photo_url) {
      getPhotoUrl(selected.photo_url)
        .then((url) => {
          if (!cancelled) {
            setPhotoUrl(url);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPhotoUrl(null);
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [selected]);

  // Authentication loading screen.
  if (authLoading) {
    return (
      <div className="container-page py-20">
        <Spinner label="Checking your session..." />
      </div>
    );
  }

  // Redirect unauthenticated users towards login.
  if (!profile) {
    return (
      <div className="container-page py-20 max-w-lg">
        <EmptyState
          icon={
            <LogIn className="w-7 h-7 text-primary-600" />
          }
          title="Login required"
          message="Please log in to access your dashboard and track your crop reports."
        />

        <div className="mt-6 flex justify-center gap-3">
          <Link to="/login" className="btn-primary">
            Login
          </Link>

          <Link to="/register" className="btn-outline">
            Register
          </Link>
        </div>
      </div>
    );
  }

  // Dashboard statistics.
  const stats = [
    {
      label: 'My Scans',
      value: visible.length,
      icon: FileUp,
    },
    {
      label: 'Instant Diagnoses',
      value: instantDiagnoses,
      icon: Sparkles,
    },
    {
      label: 'Crops Monitored',
      value: cropsMonitored,
      icon: Leaf,
    },
    {
      label: 'Scanned This Month',
      value: thisMonth,
      icon: CheckCircle2,
    },
  ];

  return (
    <div>
      {/* Dashboard heading */}
      <section className="page-header">
        <div className="container-page py-10 sm:py-12">

          <h1 className="text-3xl font-bold flex items-center gap-3">
            <LayoutDashboard className="w-8 h-8 text-accent-400" />

            {profile.role === 'farmer'
              ? 'Farmer Dashboard'
              : 'User Dashboard'}
          </h1>

          <p className="mt-2 text-primary-100">
            Track your crop reports and receive guidance.

            {' '}Welcome, {profile.full_name || 'User'}.
          </p>

        </div>
      </section>


      {/* Dashboard content */}
      <div className="container-page py-10">

        {/* Error messages */}
        {error && (
          <div className="mb-6">
            <ErrorNote message={error} />
          </div>
        )}



        {/* Statistics cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">

          {stats.map((stat) => (
            <div
              key={stat.label}
              className="card p-5 flex items-center gap-4"
            >
              <span className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <stat.icon className="w-5 h-5 text-primary-700" />
              </span>

              <div>
                <div className="text-2xl font-bold text-ink">
                  {loading ? '-' : stat.value}
                </div>

                <div className="text-xs text-muted">
                  {stat.label}
                </div>
              </div>
            </div>
          ))}

        </div>


        {/* Reports section */}
        <SectionHeading
          title="My Reports"
          subtitle="Every upload is diagnosed instantly - the full report is available right away."
        />


        {/* Loading state */}
        {loading ? (
          <Spinner label="Loading your reports..." />

        ) : visible.length === 0 ? (

          /* Empty state */
          <EmptyState
            icon={
              <FileUp className="w-7 h-7 text-primary-600" />
            }
            title="Nothing here yet"
            message="You have not submitted any crop problems yet. Use Report a Problem to submit your first report and receive guidance."
          />

        ) : (

          /* Report cards */
          <div className="space-y-4">

            {visible.map((report) => {

              const response = responsesByReport.get(report.id);

              return (
                <div key={report.id} className="card p-5">

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">

                    {/* Report information */}
                    <div className="min-w-0">

                      <div className="flex items-center gap-3 flex-wrap">

                        <h3 className="font-semibold text-ink truncate">
                          {report.title ||
                            `${report.crop_name} problem`}
                        </h3>

                        <span className="badge bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Diagnosed instantly
                        </span>

                      </div>

                      <p className="text-xs text-muted mt-1">
                        {report.report_code}
                        {' • '}
                        {report.crop_name || 'Unknown crop'}
                        {' • '}
                        {formatDate(report.created_at)}
                      </p>

                      {diagnosisByReport.get(report.id) && (

                        <p className="mt-2 text-xs font-semibold text-primary-900">
                          Likely:{' '}
                          {diagnosisByReport.get(report.id)!.primary.name}
                          {' · '}
                          {diagnosisByReport.get(report.id)!.confidence}% match
                          {' · '}
                          {diagnosisByReport.get(report.id)!.severity}{' '}
                          severity
                        </p>

                      )}

                    </div>


                    {/* Report actions */}
                    <div className="flex flex-col gap-2 shrink-0">

                      <button
                        onClick={() => setSelected(report)}
                        className="btn-outline !px-4 !py-2 text-xs"
                      >
                        <Eye className="w-4 h-4" />
                        View Details
                      </button>

                    </div>

                  </div>


                  {/* Guidance response */}
                  {response && (
                    <div className="mt-4 rounded-xl bg-primary-50 border border-primary-100 p-4 text-sm">

                      <p className="font-semibold text-ink">
                        Guidance Response
                      </p>

                      <p className="text-muted mt-1">
                        {response.diagnosis}
                      </p>

                      {response.solution && (
                        <p className="text-ink mt-2">
                          <strong>Suggested solution:</strong>
                          {' '}
                          {response.solution}
                        </p>
                      )}

                    </div>
                  )}

                </div>
              );

            })}

          </div>

        )}


        {/* Crop disease library link */}
        <div className="mt-10 card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-primary-50/60 border-primary-100">

          <p className="text-sm text-ink">
            Not sure what is wrong with your crop?
            Browse the Crop Disease Library to learn more about crop diseases.
          </p>

          <Link
            to="/disease"
            className="btn-outline shrink-0 text-xs"
          >
            Open Disease Library
          </Link>

        </div>

      </div>


      {/* Report details modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
      >

        {selected && (

          <div className="p-6 sm:p-8">

            <h3 className="text-xl font-bold text-ink pr-10">
              {selected.title ||
                `${selected.crop_name} problem`}
            </h3>

            <p className="text-xs text-muted mt-1">
              {selected.report_code}
              {' • '}
              {formatDate(selected.created_at)}
            </p>


            {/* Instant diagnosis generated at upload time */}
            {diagnosisByReport.get(selected.id) && (

              <div className="mt-5">
                <DiagnosisPanel
                  diagnosis={diagnosisByReport.get(selected.id)!}
                />
              </div>

            )}


            <div className="mt-5 space-y-3 text-sm">

              {/* Description */}
              <div className="rounded-xl bg-cream p-4">

                <div className="text-xs text-muted">
                  Problem description
                </div>

                <p className="text-ink mt-1">
                  {selected.description}
                </p>

              </div>


              {/* Uploaded photograph */}
              {selected.photo_url && (

                <div className="rounded-xl bg-cream p-4">

                  <div className="text-xs text-muted mb-2">
                    Uploaded crop photograph
                  </div>

                  {photoUrl ? (

                    <img
                      src={photoUrl}
                      alt="Uploaded crop"
                      className="rounded-lg max-h-64 object-contain w-full bg-white"
                    />

                  ) : (

                    <div className="text-muted text-sm py-4 text-center">
                      Loading photograph...
                    </div>

                  )}

                </div>

              )}


              {/* Guidance response */}
              {responsesByReport.get(selected.id) && (

                <div className="rounded-xl bg-primary-50 border border-primary-100 p-4">

                  <div className="text-xs font-semibold text-primary-900">
                    Guidance Response
                  </div>

                  <p className="text-ink/85 mt-1">
                    {responsesByReport.get(selected.id)!.diagnosis}
                  </p>

                  {responsesByReport.get(selected.id)!.solution && (

                    <p className="text-ink/85 mt-2">
                      <strong>Suggested solution:</strong>
                      {' '}
                      {responsesByReport.get(selected.id)!.solution}
                    </p>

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
