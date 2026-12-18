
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
  Trash2,
  Image as ImageIcon,
  Video,
  AlertCircle,
  CloudSun,
  Thermometer,
  Droplets,
  CloudRain,
  CalendarDays,
  Star,
  Sprout,
} from 'lucide-react';
import { CropName } from '@/lib/cropNames';

import DiagnosisPanel from '@/components/DiagnosisPanel';

import {
  Spinner,
  EmptyState,
  ErrorNote,
  Modal,
  SectionHeading,
} from '@/components/ui';

import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/lib/i18n';

import { apiUrl } from '@/lib/api';
import { CROPS } from '@/data/knowledge';

import {
  useReportsData,
  getPhotoUrl,
  deleteReport,
  uploadReportMedia,
} from '@/hooks/useReportsData';

import {
  type CropReport,
  type ExpertResponse,
} from '@/lib/reportTypes';

import {
  getDiagnosis,
  removeDiagnosis,
} from '@/lib/diagnosisStore';

// ==========================================
// EXTENDED REPORT TYPE
// ==========================================

type ReportWithMedia = CropReport & {
  media_url?: string | null;
  media_content_type?: string | null;
  photo_content_type?: string | null;
};

// ==========================================
// DATE FORMATTER
// ==========================================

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

// ==========================================
// MEDIA TYPE DETECTION
// ==========================================

function isVideoMedia(
  contentType: string,
  filename: string
) {
  return (
    contentType.toLowerCase().startsWith('video/') ||
    /\.(mp4|webm|mov)$/i.test(filename)
  );
}

function isImageMedia(
  contentType: string,
  filename: string
) {
  return (
    contentType.toLowerCase().startsWith('image/') ||
    /\.(jpg|jpeg|png)$/i.test(filename)
  );
}

// ==========================================
// DASHBOARD
// ==========================================

export default function Dashboard() {

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const {
    profile,
    loading: authLoading,
  } = useAuth();

  // ==========================================
  // REPORT DATA
  // ==========================================

  const {
    reports,
    responses,
    loading,
    error,
    refetch,
  } = useReportsData(
    !authLoading && !!profile
  );

  // ==========================================
  // DASHBOARD STATE
  // ==========================================

  const { lang } = useLanguage();
  const [selected, setSelected] =
    useState<CropReport | null>(null);

  const [dashWeather, setDashWeather] = useState<{ temp: number; humidity: number; rain: number; condition: string } | null>(null);
  const [dashForecast, setDashForecast] = useState<{ date: string; max: number; min: number; rainChance: number }[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const geo = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=Pune&count=1&language=en&format=json');
        const g = await geo.json();
        const place = g?.results?.[0];
        if (!place) throw new Error('no');
        const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`);
        const d = await w.json();
        if (!cancelled && d?.current) {
          setDashWeather({ temp: Math.round(d.current.temperature_2m), humidity: Math.round(d.current.relative_humidity_2m), rain: d.current.precipitation ?? 0, condition: 'Live' });
          setDashForecast((d.daily?.time || []).map((t: string, i: number) => ({
            date: new Date(t + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' }),
            max: Math.round(d.daily.temperature_2m_max[i]),
            min: Math.round(d.daily.temperature_2m_min[i]),
            rainChance: d.daily.precipitation_probability_max?.[i] ?? 0,
          })));
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const [mediaUrl, setMediaUrl] =
    useState<string | null>(null);

  const [mediaError, setMediaError] =
    useState<string | null>(null);

  const [uploadingPhotoId, setUploadingPhotoId] =
    useState<string | null>(null);

  const [photoUploadError, setPhotoUploadError] =
    useState<{ id: string; text: string } | null>(null);

  // Bumped after an upload so the browser fetches the new image.
  const [photoVersion, setPhotoVersion] =
    useState<Record<string, number>>({});

  // ==========================================
  // DELETE STATE
  // ==========================================

  const [pendingDelete, setPendingDelete] =
    useState<CropReport | null>(null);

  const [deleting, setDeleting] = useState(false);

  const [deleteError, setDeleteError] =
    useState<string | null>(null);

  // ==========================================
  // FILTER LOGGED-IN USER REPORTS
  // ==========================================

  const myReports = useMemo(() => {

    if (!profile) {
      return [];
    }

    const currentUserId = String(
      profile.id ?? ''
    );

    if (!currentUserId) {
      return [];
    }

    return reports.filter((report) => {

      return (
        String(report.user_id ?? '') === currentUserId
      );

    });

  }, [reports, profile?.id]);

  const visible = myReports;

  const [favIds, setFavIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('krishimitra-fav-crops');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  });
  const savedCrops = CROPS.filter((c) => favIds.has(c.id));
  const currentMonth = new Date().getMonth() + 1;
  const seasonalRecs = CROPS.filter((c) => c.months.includes(currentMonth)).slice(0, 4);

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const cropsMonitored = new Set(
    visible
      .map((report) => report.crop_name)
      .filter(Boolean)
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

  // ==========================================
  // LOCAL DIAGNOSIS DATA
  // ==========================================

  const diagnosisByReport = useMemo(() => {

    const map = new Map<
      string,
      ReturnType<typeof getDiagnosis>
    >();

    for (const report of visible) {

      map.set(
        String(report.id),
        getDiagnosis(String(report.id))
      );

    }

    return map;

  }, [visible]);

  // ==========================================
  // LEGACY RESPONSE COMPATIBILITY
  // ==========================================

  const responsesByReport = useMemo(() => {

    const map = new Map<string, ExpertResponse>();

    for (const response of responses) {

      map.set(
        String(response.report_id),
        response
      );

    }

    return map;

  }, [responses]);

  // ==========================================
  // SELECTED REPORT MEDIA INFORMATION
  // ==========================================

  const selectedMedia =
    selected as ReportWithMedia | null;

  const selectedMediaReference = selectedMedia
    ? (
        selectedMedia.media_url ||
        selectedMedia.photo_url ||
        null
      )
    : null;

  const selectedMediaType =
    selectedMedia?.media_content_type ||
    selectedMedia?.photo_content_type ||
    '';

  // A report that has media but no stored content type is treated as a photo:
  // the browser still renders a valid image and shows an error for anything else.
  const selectedIsVideo = selectedMediaReference
    ? isVideoMedia(selectedMediaType, selectedMediaReference)
    : false;

  // Reports are shown in the list with their uploaded photo as a thumbnail.
  const mediaReferenceOf = (report: CropReport): string | null => {
    const media = report as ReportWithMedia;
    return media.media_url || media.photo_url || null;
  };

  // ==========================================
  // LOAD PHOTO OR VIDEO URL
  // ==========================================

  useEffect(() => {

    let cancelled = false;

    setMediaUrl(null);
    setMediaError(null);

    if (!selectedMediaReference) {
      return () => {
        cancelled = true;
      };
    }

    getPhotoUrl(selectedMediaReference)

      .then((url) => {

        if (cancelled) return;

        if (!url) {

          setMediaError(
            'Could not load the uploaded media.'
          );

          return;
        }

        setMediaUrl(url);

      })

      .catch((error) => {

        console.error(
          'Media URL loading error:',
          error
        );

        if (!cancelled) {

          setMediaError(
            'Unable to prepare the uploaded media.'
          );

        }

      });

    return () => {
      cancelled = true;
    };

  }, [selectedMediaReference]);

  // ==========================================
  // DELETE REPORT
  // ==========================================

  const confirmDelete = async () => {

    if (!pendingDelete || deleting) {
      return;
    }

    const report = pendingDelete;

    setDeleting(true);
    setDeleteError(null);

    const failure = await deleteReport(
      String(report.id)
    );

    setDeleting(false);

    if (failure) {

      setDeleteError(failure);
      return;

    }

    removeDiagnosis(String(report.id));

    if (
      selected &&
      String(selected.id) === String(report.id)
    ) {
      setSelected(null);
    }

    setPendingDelete(null);

    await refetch();

  };

  // ==========================================
  // ADD A PHOTO TO AN EXISTING REPORT
  // ==========================================

  const addPhoto = async (
    report: CropReport,
    file: File | null
  ) => {

    if (!file) {
      return;
    }

    const id = String(report.id);

    setPhotoUploadError(null);
    setUploadingPhotoId(id);

    const failure = await uploadReportMedia(id, file);

    setUploadingPhotoId(null);

    if (failure) {
      setPhotoUploadError({ id, text: failure });
      return;
    }

    setPhotoVersion((previous) => ({
      ...previous,
      [id]: Date.now(),
    }));

    await refetch();
  };

  // ==========================================
  // AUTHENTICATION LOADING
  // ==========================================

  if (authLoading) {

    return (
      <div className="container-page py-20">
        <Spinner label="Checking your session..." />
      </div>
    );

  }

  // ==========================================
  // LOGIN REQUIRED
  // ==========================================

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

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (

    <div>

      {/* ================================== */}
      {/* DASHBOARD HEADER */}
      {/* ================================== */}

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

      {/* ================================== */}
      {/* DASHBOARD CONTENT */}
      {/* ================================== */}

      <div className="container-page py-10">

        {/* API ERROR */}

        {error && (

          <div className="mb-6">
            <ErrorNote message={error} />
          </div>

        )}

        {/* STATISTICS */}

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

                {/* WEATHER WIDGET */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          <div className="card p-6 lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <CloudSun className="w-5 h-5 text-primary-700" />
              <h3 className="font-semibold text-ink">Current weather</h3>
            </div>
            {dashWeather ? (
              <div className="space-y-3">
                <div className="text-3xl font-bold text-ink">{dashWeather.temp}°C</div>
                <div className="text-sm text-muted">{dashWeather.condition}</div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div className="rounded-xl bg-cream p-3">
                    <div className="text-xs text-muted flex items-center gap-1"><Droplets className="w-3.5 h-3.5" /> Humidity</div>
                    <div className="font-semibold text-ink">{dashWeather.humidity}%</div>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <div className="text-xs text-muted flex items-center gap-1"><CloudRain className="w-3.5 h-3.5" /> Rainfall</div>
                    <div className="font-semibold text-ink">{dashWeather.rain} mm</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted">Loading weather...</div>
            )}
          </div>
          <div className="card p-6 lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <CalendarDays className="w-5 h-5 text-primary-700" />
              <h3 className="font-semibold text-ink">7-day forecast</h3>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {dashForecast.map((d, i) => (
                <div key={d.date + i} className="text-center rounded-xl bg-cream p-2">
                  <div className="text-[11px] text-muted">{d.date}</div>
                  <div className="text-sm font-bold text-ink mt-1">{d.max}°</div>
                  <div className="text-[11px] text-muted">{d.min}°</div>
                  <div className="text-[10px] text-primary-700 mt-1">{d.rainChance}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Seasonal recommendations + saved crops */}
        <div className="grid lg:grid-cols-2 gap-6 mb-10">
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sprout className="w-5 h-5 text-primary-700" />
              <h3 className="font-semibold text-ink">Seasonal recommendations</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {seasonalRecs.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl bg-cream p-3">
                  <img src={c.image} alt={c.name} className="w-10 h-10 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink truncate"><CropName name={c.name} lang={lang} /></div>
                    <div className="text-[11px] text-muted truncate">{c.sowingPeriod}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Star className="w-5 h-5 text-accent-500" />
              <h3 className="font-semibold text-ink">Saved crops</h3>
            </div>
            {savedCrops.length === 0 ? (
              <p className="text-sm text-muted">No saved crops yet. Star crops in the Season Crop calendar to save them here.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {savedCrops.map((c) => (
                  <span key={c.id} className="badge bg-primary-50 text-primary-900"><CropName name={c.name} lang={lang} /></span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Farming notifications */}
        <div className="card p-6 mb-10">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-5 h-5 text-primary-700" />
            <h3 className="font-semibold text-ink">Farming notifications</h3>
          </div>
          {visible.length === 0 ? (
            <p className="text-sm text-muted">No new notifications. Your reports and seasonal tips will appear here.</p>
          ) : (
            <ul className="space-y-2">
              {visible.slice(0, 3).map((r) => (
                <li key={r.id} className="text-sm text-ink flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary-700" />
                  Report {r.report_code} - {r.crop_name} ({formatDate(r.created_at)})
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ================================== */}
        {/* MY REPORTS */}
        {/* ================================== */}

        <SectionHeading
          title="My Reports"
          subtitle="View your submitted crop problems, uploaded photos and videos."
        />

        {loading ? (

          <Spinner label="Loading your reports..." />

        ) : visible.length === 0 ? (

          <EmptyState

            icon={
              <FileUp className="w-7 h-7 text-primary-600" />
            }

            title="Nothing here yet"

            message="You have not submitted any crop problems yet. Use Report a Problem to submit your first report."

          />

        ) : (

          <div className="space-y-4">

            {visible.map((report) => {

              const response = responsesByReport.get(
                String(report.id)
              );

              const diagnosis = diagnosisByReport.get(
                String(report.id)
              );

              return (

                <div
                  key={report.id}
                  className="card p-5"
                >

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">

                    {/* REPORT INFORMATION + UPLOADED MEDIA PREVIEW */}

                    <div className="flex items-center gap-4 min-w-0">

                      {mediaReferenceOf(report) && (

                        <div className="shrink-0">

                          {isVideoMedia(
                            (report as ReportWithMedia).media_content_type ||
                              (report as ReportWithMedia).photo_content_type ||
                              '',
                            mediaReferenceOf(report)!
                          ) ? (

                            <span
                              className="w-16 h-16 rounded-xl bg-primary-900 flex items-center justify-center"
                              title="Uploaded video"
                            >
                              <Video className="w-6 h-6 text-white" />
                            </span>

                          ) : (

                            <img
                              src={
                                photoVersion[String(report.id)]
                                  ? `${apiUrl(mediaReferenceOf(report)!)}?v=${photoVersion[String(report.id)]}`
                                  : apiUrl(mediaReferenceOf(report)!)
                              }
                              alt="Uploaded crop photo"
                              loading="lazy"
                              className="w-16 h-16 rounded-xl object-cover bg-cream border border-gray-100"
                            />

                          )}

                        </div>

                      )}

                      {/* Reports saved without a photo can get one later. */}

                      {!mediaReferenceOf(report) && (

                        <label
                          className={
                            'shrink-0 w-16 h-16 rounded-xl border border-dashed border-primary-300 bg-primary-50 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-primary-700 ' +
                            (uploadingPhotoId === String(report.id)
                              ? 'opacity-60'
                              : 'cursor-pointer hover:bg-primary-100')
                          }
                          title="Add a photo or video to this report"
                        >

                          {uploadingPhotoId === String(report.id) ? (
                            <Spinner />
                          ) : (
                            <>
                              <ImageIcon className="w-4 h-4" />
                              Add photo
                            </>
                          )}

                          <input
                            type="file"
                            className="hidden"
                            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                            disabled={uploadingPhotoId === String(report.id)}
                            onChange={(event) => {
                              void addPhoto(
                                report,
                                event.target.files?.[0] ?? null
                              );
                              event.target.value = '';
                            }}
                          />

                        </label>

                      )}

                    <div className="min-w-0">

                      <div className="flex items-center gap-3 flex-wrap">

                        <h3 className="font-semibold text-ink truncate">

                          {report.title ||
                            `${report.crop_name} problem`}

                        </h3>

                        <span className="badge bg-emerald-100 text-emerald-800">

                          <CheckCircle2 className="w-3.5 h-3.5" />

                          Report submitted

                        </span>

                      </div>

                      <p className="text-xs text-muted mt-1">

                        {report.report_code}

                        {' • '}

                        {report.crop_name || 'Unknown crop'}

                        {' • '}

                        {formatDate(report.created_at)}

                      </p>

                                            <p className="text-xs text-muted mt-1">
                        {[report.village, report.district, report.state]
                          .filter(Boolean)
                          .join(', ')}
                      </p>

                      {photoUploadError?.id === String(report.id) && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                          {photoUploadError.text}
                        </p>
                      )}

                      {diagnosis && (

                        <p className="mt-2 text-xs font-semibold text-primary-900">

                          Likely: {diagnosis.primary.name}

                          {' · '}

                          {diagnosis.confidence}% match

                          {' · '}

                          {diagnosis.severity} severity

                        </p>

                      )}

                    </div>

                    </div>

                    {/* REPORT ACTIONS */}

                    <div className="flex flex-col gap-2 shrink-0">

                      <button

                        type="button"

                        onClick={() => setSelected(report)}

                        className="btn-outline !px-4 !py-2 text-xs"

                      >

                        <Eye className="w-4 h-4" />

                        View Details

                      </button>

                      <button

                        type="button"

                        onClick={() => {

                          setDeleteError(null);
                          setPendingDelete(report);

                        }}

                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"

                      >

                        <Trash2 className="w-4 h-4" />

                        Delete

                      </button>

                    </div>

                  </div>

                  {/* LEGACY GUIDANCE RESPONSE */}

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

        {/* ================================== */}
        {/* DISEASE LIBRARY */}
        {/* ================================== */}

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

      {/* ================================== */}
      {/* REPORT DETAILS MODAL */}
      {/* ================================== */}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
      >

        {selected && (

          <div className="p-6 sm:p-8">

            {/* REPORT TITLE */}

            <h3 className="text-xl font-bold text-ink pr-10">

              {selected.title ||
                `${selected.crop_name} problem`}

            </h3>

            <p className="text-xs text-muted mt-1">

              {selected.report_code}

              {' • '}

              {formatDate(selected.created_at)}

            </p>

            {/* DIAGNOSIS */}

            {diagnosisByReport.get(String(selected.id)) && (

              <div className="mt-5">

                <DiagnosisPanel
                  diagnosis={
                    diagnosisByReport.get(
                      String(selected.id)
                    )!
                  }
                />

              </div>

            )}

            <div className="mt-5 space-y-4 text-sm">

              {/* PROBLEM DESCRIPTION */}

              <div className="rounded-xl bg-cream p-4">

                <div className="text-xs text-muted">
                  Problem description
                </div>

                <p className="text-ink mt-1 whitespace-pre-wrap">
                  {selected.description}
                </p>

              </div>

              {/* CROP INFORMATION */}

              <div className="rounded-xl bg-cream p-4 space-y-2">

                <div className="text-xs font-semibold text-ink">
                  Crop and location details
                </div>

                <p className="text-muted">
                  Crop: {selected.crop_name || 'Not provided'}
                </p>

                <p className="text-muted">
                  Variety: {selected.crop_variety || 'Not provided'}
                </p>

                <p className="text-muted">
                  Growth stage: {selected.growth_stage || 'Not provided'}
                </p>

                <p className="text-muted">
                  Village: {selected.village || 'Not provided'}
                </p>

                <p className="text-muted">
                  District: {selected.district || 'Not provided'}
                </p>

                <p className="text-muted">
                  State: {selected.state || 'Not provided'}
                </p>

              </div>

              {/* ================================== */}
              {/* UPLOADED PHOTO OR VIDEO */}
              {/* ================================== */}

              {selectedMediaReference && (

                <div className="rounded-xl bg-cream p-4">

                  <div className="flex items-center justify-between gap-2 mb-3">

                    <div className="text-sm font-semibold text-ink">
                      Uploaded Crop Media
                    </div>

                    {selectedIsVideo ? (

                      <span className="inline-flex items-center gap-1 text-xs text-primary-700">

                        <Video className="w-4 h-4" />

                        Video

                      </span>

                    ) : (

                      <span className="inline-flex items-center gap-1 text-xs text-primary-700">

                        <ImageIcon className="w-4 h-4" />

                        Photograph

                      </span>

                    )}

                  </div>

                  {/* MEDIA LOADING */}

                  {!mediaUrl && !mediaError && (

                    <div className="py-10 text-center">

                      <Spinner label="Loading uploaded media..." />

                    </div>

                  )}

                  {/* MEDIA ERROR */}

                  {mediaError && (

                    <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">

                      <div className="flex items-center gap-2 font-semibold">

                        <AlertCircle className="w-4 h-4" />

                        Media could not be loaded

                      </div>

                      <p className="mt-2">
                        {mediaError}
                      </p>

                      <button

                        type="button"

                        onClick={() => {

                          setMediaError(null);
                          setMediaUrl(null);

                          if (selectedMediaReference) {

                            getPhotoUrl(selectedMediaReference)
                              .then((url) => {

                                if (url) {
                                  setMediaUrl(url);
                                } else {
                                  setMediaError(
                                    'No media URL was returned.'
                                  );
                                }

                              })
                              .catch(() => {

                                setMediaError(
                                  'Could not retrieve the uploaded media.'
                                );

                              });

                          }

                        }}

                        className="mt-3 underline font-semibold"

                      >
                        Try again
                      </button>

                    </div>

                  )}

                  {/* VIDEO PLAYER */}

                  {mediaUrl && selectedIsVideo && (

                    <div className="space-y-3">

                      <video

                        key={mediaUrl}

                        controls

                        playsInline

                        preload="metadata"

                        crossOrigin="use-credentials"

                        className="w-full max-h-[420px] rounded-xl bg-black"

                        onError={(event) => {

                          const video =
                            event.currentTarget;

                          console.error(
                            'Video playback error:',
                            video.error
                          );

                          setMediaError(
                            'The video could not be played. Check the media response, browser codec support and server connection.'
                          );

                          setMediaUrl(null);

                        }}

                      >

                        <source
                          src={mediaUrl}
                          type={
                            selectedMediaType || 'video/mp4'
                          }
                        />

                        Your browser does not support video playback.

                      </video>

                      <p className="text-xs text-muted">
                        Uploaded crop video. Use the player controls to play or pause.
                      </p>

                    </div>

                  )}

                  {/* IMAGE VIEWER */}

                  {mediaUrl && !selectedIsVideo && (

                    <div className="space-y-3">

                      <img

                        src={mediaUrl}

                        crossOrigin="use-credentials"

                        alt="Uploaded crop photograph"

                        loading="lazy"

                        className="rounded-xl max-h-[420px] object-contain w-full bg-white"

                        onError={(event) => {

                          console.error(
                            'Image loading error:',
                            event.currentTarget.src
                          );

                          setMediaError(
                            'The uploaded photograph could not be displayed.'
                          );

                          setMediaUrl(null);

                        }}

                      />

                      <p className="text-xs text-muted">
                        Uploaded crop photograph.
                      </p>

                    </div>

                  )}

                  {/* UNKNOWN FILE TYPE */}

                </div>

              )}

              {!selectedMediaReference && (

                <div className="rounded-xl bg-cream p-4 text-sm text-muted">

                  No photo or video is saved with this report. If you attached a
                  photo when submitting, it may not have uploaded - open Report a
                  Problem and submit the report again with the photo (JPG, PNG or
                  WEBP up to 25 MB).

                </div>

              )}

              {/* LEGACY GUIDANCE RESPONSE */}

              {responsesByReport.get(String(selected.id)) && (

                <div className="rounded-xl bg-primary-50 border border-primary-100 p-4">

                  <div className="text-xs font-semibold text-primary-900">
                    Guidance Response
                  </div>

                  <p className="text-ink/85 mt-2">

                    {responsesByReport.get(
                      String(selected.id)
                    )!.diagnosis}

                  </p>

                  {responsesByReport.get(
                    String(selected.id)
                  )!.solution && (

                    <p className="text-ink/85 mt-2">

                      <strong>Suggested solution:</strong>

                      {' '}

                      {responsesByReport.get(
                        String(selected.id)
                      )!.solution}

                    </p>

                  )}

                </div>

              )}

            </div>

          </div>

        )}

      </Modal>

      {/* ================================== */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ================================== */}

      <Modal

        open={!!pendingDelete}

        onClose={() => {

          if (deleting) return;

          setPendingDelete(null);
          setDeleteError(null);

        }}

      >

        {pendingDelete && (

          <div className="p-6 sm:p-8">

            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">

              <Trash2 className="w-6 h-6 text-red-600" />

            </div>

            <h3 className="text-xl font-bold text-ink">
              Delete this report?
            </h3>

            <p className="text-sm text-muted mt-2">

              <strong className="text-ink">

                {pendingDelete.title ||
                  `${pendingDelete.crop_name} problem`}

              </strong>

              {' '}({pendingDelete.report_code}) and its uploaded photo or video
              will be permanently removed. This cannot be undone.

            </p>

            {deleteError && (

              <div className="mt-4">
                <ErrorNote message={deleteError} />
              </div>

            )}

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-end">

              <button

                type="button"

                onClick={() => {

                  setPendingDelete(null);
                  setDeleteError(null);

                }}

                disabled={deleting}

                className="btn-outline !px-5 !py-2.5 text-sm disabled:opacity-60"

              >
                Keep report
              </button>

              <button

                type="button"

                onClick={confirmDelete}

                disabled={deleting}

                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-60"

              >

                <Trash2 className="w-4 h-4" />

                {deleting
                  ? 'Deleting...'
                  : 'Delete permanently'}

              </button>

            </div>

          </div>

        )}

      </Modal>

    </div>

  );

}
