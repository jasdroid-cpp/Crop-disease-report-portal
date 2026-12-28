
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ChangeEvent,
} from 'react';

import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  CloudUpload,
  Image as ImageIcon,
  Trash2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Video,
} from 'lucide-react';

import {
  PageHeader,
  ConfirmDialog,
  SuccessNote,
  Spinner,
} from '@/components/ui';

import DiagnosisPanel from '@/components/DiagnosisPanel';

import { useLanguage } from '@/lib/i18n';
import { growthStageLabel } from '@/lib/growthStages';
import { cropLabel } from '@/lib/cropNames';
import { stateLabel } from '@/lib/stateNames';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';

import { saveDiagnosis } from '@/lib/diagnosisStore';

import {
  analyzeMedia,
  diagnoseCrop,
  type CropDiagnosis,
  type MediaMetrics,
} from '@/lib/cropDoctor';



import {
  GROWTH_STAGES,
  STATES,
  DISTRICTS,
  CROPS,
} from '@/data/knowledge';


interface Draft {
  photo: File | null;
  photoPreview: string | null;
  cropName: string;
  variety: string;
  stage: string;
  sowingDate: string;
  affectedArea: string;
  description: string;
  problemStarted: string;
  treatments: string;
  observations: string;
  village: string;
  district: string;
  state: string;
  gps: string;
}


interface SubmittedReport {
  id: string | number;
  code: string;
  diagnosis: CropDiagnosis | null;
  warning?: string;
}


interface CreatedReport {
  id: string | number;
  report_code: string;
}


const initialDraft: Draft = {
  photo: null,
  photoPreview: null,
  cropName: '',
  variety: '',
  stage: '',
  sowingDate: '',
  affectedArea: '',
  description: '',
  problemStarted: '',
  treatments: '',
  observations: '',
  village: '',
  district: '',
  state: '',
  gps: '',
};


const STEPS = [
  'stepUpload',
  'stepDetails',
  'stepSymptoms',
  'stepLocation',
  'stepReview',
] as const;

const DRAFT_KEY = 'km-report-draft';

type SavedDraft = Omit<Draft, 'photo' | 'photoPreview'> & { step?: number };


const MAX_IMAGE_MB = 25;
const MAX_VIDEO_MB = 25;

const IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
];


const isVideoFile = (file: File | null) =>
  !!file && file.type.startsWith('video/');


export default function ReportProblem() {

  const { profile, loading: authLoading, refreshProfile } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [restoredDraft, setRestoredDraft] = useState(false);

  const [step, setStep] = useState(0);

  const [draft, setDraft] = useState<Draft>(initialDraft);

  const [dragOver, setDragOver] = useState(false);

  const [mediaError, setMediaError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(false);

  const [submitted, setSubmitted] =
    useState<SubmittedReport | null>(null);

  // Instant diagnosis state - filled in as soon as media is uploaded.
  const [metrics, setMetrics] = useState<MediaMetrics | null>(null);

  const [diagnosis, setDiagnosis] = useState<CropDiagnosis | null>(null);

  const [scanning, setScanning] = useState(false);

  const [scanError, setScanError] = useState<string | null>(null);

  const [scanMs, setScanMs] = useState(0);

  const scanId = useRef(0);

  const fileInput = useRef<HTMLInputElement>(null);


  // Update individual form fields.
  const set = <K extends keyof Draft>(
    key: K,
    value: Draft[K]
  ) => {
    setDraft((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // Restore a saved draft and any prefilled crop from the disease library.
  useEffect(() => {
    const cropParam = searchParams.get('crop');
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as SavedDraft;
        const { step: savedStep, ...fields } = saved;
        setDraft((previous) => ({ ...previous, ...fields, photo: null, photoPreview: null }));
        if (typeof savedStep === 'number') setStep(Math.min(Math.max(savedStep, 0), 4));
        setRestoredDraft(true);
      }
    } catch {
      // Ignore corrupt or blocked storage.
    }
    if (cropParam) {
      setDraft((previous) => ({ ...previous, cropName: cropParam }));
    }
    // Only run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save the text fields and current step as a draft on every change.
  useEffect(() => {
    const fields: Omit<Draft, 'photo' | 'photoPreview'> = {
      cropName: draft.cropName,
      variety: draft.variety,
      stage: draft.stage,
      sowingDate: draft.sowingDate,
      affectedArea: draft.affectedArea,
      description: draft.description,
      problemStarted: draft.problemStarted,
      treatments: draft.treatments,
      observations: draft.observations,
      village: draft.village,
      district: draft.district,
      state: draft.state,
      gps: draft.gps,
    };
    const hasContent = Object.values(fields).some((v) => typeof v === 'string' && v.trim() !== '');
    if (!hasContent) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...fields, step }));
    } catch {
      // Ignore blocked storage.
    }
  }, [draft, step]);

  const clearSavedDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore blocked storage.
    }
  };

  // Keep the login session warm while the report form is open. Filling the
  // form can take a long time, and a server that goes idle drops the session.
  // A quiet check every 4 minutes stops that surprise logout on submit.
  useEffect(() => {
    if (!profile || submitted) return;
    const id = window.setInterval(() => {
      void apiRequest('/auth/me').catch(() => {
        // A failed check is not a logout. Submit reports a real expiry.
      });
    }, 4 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [profile, submitted]);


  // Runs the on-device scan. The crop name is required to name a disease,
  // so the result is produced as soon as both are available.
  const scan = async (file: File) => {
    const current = ++scanId.current;

    setScanning(true);
    setScanError(null);

    const startedAt = performance.now();

    try {
      const measured = await analyzeMedia(file);

      if (current !== scanId.current) return;

      const analysisMs = Math.round(performance.now() - startedAt);

      // Keep the progress state readable on very fast machines, then store
      // the measurements - the report below renders from them immediately.
      if (analysisMs < 350) {
        await new Promise((resolve) =>
          setTimeout(resolve, 350 - analysisMs)
        );
      }

      if (current !== scanId.current) return;

      setScanMs(analysisMs);

      setMetrics(measured);

    } catch (err) {
      if (current !== scanId.current) return;

      setScanError(
        err instanceof Error
          ? err.message
          : 'That file could not be scanned. Try another photo or video.'
      );

    } finally {
      if (current === scanId.current) {
        setScanning(false);
      }
    }
  };


  // Accept and validate uploaded media.
  const acceptMedia = (file: File) => {

    setMediaError(null);

    const video = file.type.startsWith('video/');

    if (
      !IMAGE_TYPES.includes(file.type) &&
      !VIDEO_TYPES.includes(file.type) &&
      !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)
    ) {
      setMediaError(
        'Only JPG/PNG/WEBP photos or MP4/WebM/MOV videos are supported.'
      );
      return;
    }

    const maxMb = video ? MAX_VIDEO_MB : MAX_IMAGE_MB;

    if (file.size > maxMb * 1024 * 1024) {
      setMediaError(
        `File is too large. Maximum size is ${maxMb} MB for ${
          video ? 'videos' : 'photos'
        }.`
      );
      return;
    }

    const preview = URL.createObjectURL(file);

    setDraft((previous) => ({
      ...previous,
      photo: file,
      photoPreview: preview,
    }));

    setDiagnosis(null);
    setMetrics(null);
    setScanMs(0);

    void scan(file);
  };


  // Drag and drop.
  const onDrop = (e: DragEvent<HTMLDivElement>) => {

    e.preventDefault();

    setDragOver(false);

    const file = e.dataTransfer.files?.[0];

    if (file) {
      acceptMedia(file);
    }
  };


  // File selection.
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0];

    if (file) {
      acceptMedia(file);
    }

    // Allows selecting the same file again.
    e.target.value = '';
  };


  // Re-run the diagnosis instantly when the crop or the described symptoms
  // change, using the already measured image data.
  useEffect(() => {

    if (!metrics || !draft.cropName.trim()) {
      setDiagnosis(null);
      return;
    }

    setDiagnosis(
      diagnoseCrop({
        cropName: draft.cropName.trim(),
        notes: draft.description,
        metrics,
        elapsedMs: scanMs,
      })
    );

  }, [metrics, scanMs, draft.cropName, draft.description]);


  // Remove uploaded media.
  const removePhoto = () => {

    scanId.current += 1;

    setDraft((previous) => ({
      ...previous,
      photo: null,
      photoPreview: null,
    }));

    setDiagnosis(null);
    setMetrics(null);
    setScanning(false);
    setScanError(null);
    setMediaError(null);

    if (fileInput.current) {
      fileInput.current.value = '';
    }
  };


  // Clean up temporary preview URLs.
  useEffect(() => {

    const preview = draft.photoPreview;

    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };

  }, [draft.photoPreview]);


  // Validate the current step.
  const validateStep = (): string | null => {

    if (step === 1 && !draft.cropName.trim()) {
      return 'Please enter the crop name.';
    }

    if (step === 2 && draft.description.trim().length < 10) {
      return 'Please describe the problem in at least 10 characters.';
    }

    if (
      step === 3 &&
      (!draft.state.trim() || !draft.district.trim())
    ) {
      return 'Please provide your district and state.';
    }

    return null;
  };


  // Validate all required information before submitting.
  const validateAll = (): { step: number; message: string } | null => {

    if (!draft.cropName.trim()) {
      return {
        step: 1,
        message: 'Please enter the crop name.',
      };
    }

    if (draft.description.trim().length < 10) {
      return {
        step: 2,
        message: 'Please describe the problem in at least 10 characters.',
      };
    }

    if (!draft.state.trim() || !draft.district.trim()) {
      return {
        step: 3,
        message: 'Please provide your district and state.',
      };
    }

    return null;
  };


  // Move to the next step.
  const next = () => {

    const validationError = validateStep();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    setStep((previous) => Math.min(previous + 1, 4));
  };


  // Move to the previous step.
  const back = () => {

    setError(null);

    setStep((previous) => Math.max(previous - 1, 0));
  };


  // Submit the crop report.
  const submit = async () => {

    if (busy) return;

    setError(null);

    // Validate all required information first, even before login.
    const validationError = validateAll();

    if (validationError) {

      setStep(validationError.step);

      setError(validationError.message);

      return;
    }

    // Logged-out visitors keep their draft saved and log in only at submit.
    if (!profile) {
      const { photo: _photo, photoPreview: _preview, ...fields } = draft;
      void _photo;
      void _preview;
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...fields, step: 4 }));
      } catch {
        // Ignore blocked storage.
      }
      navigate('/login', { state: { from: '/report' } });
      return;
    }

    setBusy(true);

    try {

      // Report data.
      const payload = {

        farmer_name: profile.full_name,

        title:
          draft.description.trim().split(/[.!?]/)[0].slice(0, 80) ||
          `Problem in ${draft.cropName}`,

        crop_name: draft.cropName.trim(),

        crop_variety: draft.variety.trim(),

        growth_stage: draft.stage,

        sowing_date: draft.sowingDate || null,

        affected_area: draft.affectedArea.trim(),

        description: draft.description.trim(),

        problem_started: draft.problemStarted.trim(),

        previous_treatments: draft.treatments.trim(),

        observations: draft.observations.trim(),

        village: draft.village.trim(),

        district: draft.district.trim(),

        state: draft.state.trim(),

        gps_location: draft.gps.trim(),

        // The instant solution is saved with the report, so View Details
        // shows the same solution on any device.
        diagnosis: diagnosis ?? null,

      };


      // Save report in Java backend.
      const created = await apiRequest<CreatedReport>(
        '/reports',
        {
          method: 'POST',

          body: JSON.stringify(payload),
        }
      );


      // Verify backend response.
      if (
        !created ||
        created.id === undefined ||
        created.id === null ||
        !created.report_code
      ) {
        throw new Error(
          'The server did not return a valid report ID. Please check the backend response.'
        );
      }


      let uploadWarning: string | undefined;


      // Upload photograph or video separately.
      if (draft.photo) {

        const form = new FormData();

        form.append('photo', draft.photo);

        try {

          await apiRequest(
            `/reports/${created.id}/photo`,
            {
              method: 'POST',
              body: form,
            }
          );

        } catch (uploadError) {

          const reason =
            uploadError instanceof Error
              ? uploadError.message
              : 'Unknown upload error';

          // The report itself was already saved.
          // Keep its report ID and avoid accidental duplicate submission.
          uploadWarning =
            `Your report was saved successfully, but the photo/video upload failed: ${reason}. You can still view your saved report.`;
        }
      }


      // Keep the instant diagnosis attached to this report so the
      // dashboard shows the same report later.
      if (diagnosis) {
        saveDiagnosis(String(created.id), diagnosis);
      }


      clearSavedDraft();

      // Display successful submission.
      setSubmitted({

        id: created.id,

        code: created.report_code,

        diagnosis,

        warning: uploadWarning,

      });

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });

    } catch (err) {

      // A reloaded backend or an expired cookie logs the browser out while
      // the form is still open. Say so instead of showing a raw 401.
      if (err instanceof ApiError && err.status === 401) {

        setError(
          'Your login has expired, so the report could not be saved. Please log in again - your entries on this page are kept.'
        );

        void refreshProfile();

        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );

    } finally {

      setBusy(false);

    }
  };


  // Clear the instant diagnosis with the rest of the form.
  const resetScan = () => {
    scanId.current += 1;

    setMetrics(null);
    setDiagnosis(null);
    setScanning(false);
    setScanError(null);
    setScanMs(0);
  };


  // Cancel report creation.
  const doCancel = () => {

    clearSavedDraft();
    setRestoredDraft(false);

    setDraft({ ...initialDraft });

    setStep(0);

    setError(null);

    setMediaError(null);

    resetScan();

    setConfirmCancel(false);
  };


  // Reset form after successful submission.
  const submitAnother = () => {

    clearSavedDraft();
    setRestoredDraft(false);

    setSubmitted(null);

    setDraft({ ...initialDraft });

    setStep(0);

    setError(null);

    setMediaError(null);

    resetScan();
  };


  // Districts belonging to the selected state.
  const districts = draft.state
    ? DISTRICTS[draft.state] ?? []
    : [];


  // Wait for authentication restoration.
  if (authLoading) {

    return (
      <div>

        <PageHeader
          title={t('reportTitle')}
          subtitle={t('reportSubtitle')}
        />

        <div className="container-page py-16">
          <Spinner label="Checking your account..." />
        </div>

      </div>
    );
  }


  // Successful submission screen.
  if (submitted) {

    return (

      <div>

        <PageHeader
          title={t('reportTitle')}
          subtitle={t('reportSubtitle')}
        />

        <div className="container-page py-16 max-w-2xl">

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card p-8 text-center"
          >

            <span className="mx-auto w-16 h-16 rounded-full bg-primary-50 flex items-center justify-center mb-5">

              <CheckCircle2 className="w-9 h-9 text-primary-700" />

            </span>


            <h2 className="text-2xl font-bold text-ink">
              <span className="notranslate" translate="no">{t('successTitle')}</span>
            </h2>


            <SuccessNote
              message="Your report is saved and the full diagnosis below was generated instantly from your upload - nothing is waiting for anyone's approval."
            />


            {submitted.warning && (

              <div
                role="alert"
                className="mt-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 text-left"
              >

                {submitted.warning}

              </div>

            )}


            <div className="mt-5 rounded-xl bg-cream p-5 text-left">

              <div className="flex items-center justify-between flex-wrap gap-3">

                <div>

                  <div className="text-xs text-muted">
                    Report ID
                  </div>

                  <div className="text-xl font-bold text-primary-900">
                    {submitted.code}
                  </div>

                </div>


                <span className="badge bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Diagnosed instantly
                </span>

              </div>

            </div>


            {submitted.diagnosis && (

              <div className="mt-6 text-left">
                <DiagnosisPanel diagnosis={submitted.diagnosis} />
              </div>

            )}


            <div className="mt-7 flex flex-wrap justify-center gap-3">

              <Link
                to="/dashboard"
                className="btn-primary"
              >
                View My Reports
              </Link>


              <button
                type="button"
                onClick={submitAnother}
                className="btn-outline"
              >
                Submit Another Report
              </button>

            </div>

          </motion.div>

        </div>

      </div>
    );
  }


  return (

    <div>

      {/* Page heading */}

      <PageHeader
        title={t('reportTitle')}
        subtitle={t('reportSubtitle')}
      >

        <div className="flex flex-wrap items-center gap-3 mt-6">

          {profile ? (

            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/30 px-4 py-1.5 text-xs text-primary-100">

              <CheckCircle2 className="w-3.5 h-3.5 text-accent-400" />

              Logged in as {profile.full_name || 'User'}.
              Reports will be saved to your account.

            </span>

          ) : (

            <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/40 px-4 py-1.5 text-xs text-amber-100">

              <Info className="w-3.5 h-3.5" />

                            You can fill the whole form now. Log in only when you submit.
              <Link
                to="/login"
                className="underline font-semibold"
              >
                Login
              </Link>

            </span>

          )}

        </div>

      </PageHeader>



      <div className="container-page py-12 max-w-3xl">


        {/* Step indicator: one row on every screen size. */}

        <div className="mb-8 notranslate" translate="no">
          <ol className="flex items-center flex-nowrap gap-1.5 sm:gap-2" aria-label="Report steps">
            {STEPS.map((stepKey, index) => (
              <li key={stepKey} className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 last:flex-none">
                <span
                  aria-current={index === step ? 'step' : undefined}
                  aria-label={`Step ${index + 1}: ${t(stepKey)}`}
                  className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    index < step
                      ? 'bg-primary-700 text-white'
                      : index === step
                        ? 'bg-accent-500 text-ink ring-2 ring-primary-700/20'
                        : 'bg-white text-muted border border-gray-200'
                  }`}
                >
                  {index < step ? <CheckCircle2 className="w-4 h-4" /> : index + 1}
                </span>
                <span
                  className={`hidden lg:block min-w-0 truncate text-xs font-medium ${
                    index === step ? 'text-ink font-semibold' : 'text-muted'
                  }`}
                >
                  {t(stepKey)}
                </span>
                {index < STEPS.length - 1 && (
                  <span className="flex-1 min-w-[6px] h-0.5 bg-gray-200 rounded" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <p className="lg:hidden mt-3 text-sm font-semibold text-ink text-center">
            {t(STEPS[step])}
          </p>
          <div
            className="mt-3 h-2 w-full rounded-full bg-gray-100 overflow-hidden"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuenow={step + 1}
            aria-label={`Step ${step + 1} of ${STEPS.length}`}
          >
            <div
              className="h-full rounded-full bg-primary-700 transition-all duration-300"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
        </div>

        {restoredDraft && profile && (
          <div className="mb-5 rounded-xl bg-primary-50 border border-primary-200 text-primary-900 text-sm px-4 py-3" role="status">
            Your saved draft was restored. Review the details and submit your report.
          </div>
        )}



        {/* Report form */}

        <div className="card p-6 sm:p-8">

          {error && (

            <div
              className="mb-5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3"
              role="alert"
            >

              {error}

            </div>

          )}



          {/* STEP 1: UPLOAD MEDIA */}

          {step === 0 && (

            <div>

              <h2 className="text-lg font-semibold text-ink mb-1 notranslate" translate="no">
                {t('uploadHeading')}
              </h2>

              <p className="text-sm text-muted mb-5 notranslate" translate="no">
                {t('uploadHelp')}
              </p>


              {/* Crop + symptom hint used by the instant scan */}
              <div className="grid sm:grid-cols-2 gap-4 mb-5">

                <div>

                  <label htmlFor="scanCrop" className="input-label">
                    Which crop? *
                  </label>

                  <select
                    id="scanCrop"
                    className="input-field"
                    value={draft.cropName}
                    onChange={(e) => set('cropName', e.target.value)}
                  >
                    <option value="">
                      Select your crop
                    </option>

                    {[
                      ...new Set(CROPS.map((crop) => crop.category)),
                    ].map((category) => (

                      <optgroup key={category} label={category}>
                        {CROPS.filter(
                          (crop) => crop.category === category
                        ).map((crop) => (
                          <option key={crop.id} value={crop.name} className="notranslate" translate="no">
                            {cropLabel(crop.name, lang)}
                          </option>
                        ))}
                      </optgroup>

                    ))}

                  </select>

                </div>


                <div>

                  <label htmlFor="scanNotes" className="input-label">
                    What do you see?
                    <span className="text-muted font-normal">
                      {' '}(optional, sharpens the result)
                    </span>
                  </label>

                  <input
                    id="scanNotes"
                    className="input-field"
                    placeholder="e.g. yellow leaves with brown spots"
                    value={draft.description}
                    onChange={(e) => set('description', e.target.value)}
                  />

                </div>

              </div>


              {draft.photoPreview ? (

                <div className="relative rounded-2xl overflow-hidden border border-gray-200">

                  {isVideoFile(draft.photo) ? (

                    <video
                      src={draft.photoPreview}
                      controls
                      className="w-full max-h-80 bg-black"
                    />

                  ) : (

                    <img
                      src={draft.photoPreview}
                      alt="Crop preview"
                      className="w-full max-h-80 object-contain bg-cream"
                    />

                  )}


                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-gray-200 flex items-center justify-center text-red-600 hover:bg-red-50"
                    aria-label="Remove uploaded media"
                  >

                    <Trash2 className="w-4 h-4" />

                  </button>


                  <div className="absolute bottom-0 inset-x-0 bg-ink/70 text-white text-xs px-4 py-2 flex items-center justify-between">

                    <span className="truncate">
                      {draft.photo?.name}
                    </span>

                    <button
                      type="button"
                      onClick={removePhoto}
                      className="underline shrink-0 ml-3"
                    >
                      Remove
                    </button>

                  </div>

                </div>

              ) : (

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                  onClick={() => fileInput.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInput.current?.click();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Upload crop photo or video"
                  className={`rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
                    dragOver
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-gray-300 bg-cream/60 hover:border-primary-500 hover:bg-primary-50/50'
                  }`}
                >

                  <span className="mx-auto w-14 h-14 rounded-2xl bg-white shadow-card flex items-center justify-center mb-4">

                    <CloudUpload className="w-7 h-7 text-primary-700" />

                  </span>


                  <p className="font-semibold text-ink">
                    Drag and drop your photo or video here
                  </p>

                  <p className="text-xs text-muted mt-1">
                    <span className="notranslate" translate="no">{t('uploadHint')}</span>
                  </p>

                  <p className="text-xs text-muted mt-1">
                    For the sharpest result, fill the frame with one affected
                    leaf and keep it in focus - or upload a short video
                    panning slowly over the damaged plants.
                  </p>


                  <span className="btn-primary mt-5 inline-flex">

                    <ImageIcon className="w-4 h-4" />

                    Upload Photo

                    <Video className="w-4 h-4" />

                    Video

                  </span>

                </div>

              )}


              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={onPick}
                aria-hidden="true"
              />


              {mediaError && (

                <p
                  className="mt-3 text-sm text-red-600"
                  role="alert"
                >
                  {mediaError}
                </p>

              )}


              {scanning && (

                <div className="mt-5 rounded-xl bg-primary-50 border border-primary-100 p-4 flex items-center gap-3 text-sm text-ink">

                  <span className="w-4 h-4 rounded-full border-2 border-primary-300 border-t-primary-700 animate-spin shrink-0" />

                  Examining your{' '}
                  {isVideoFile(draft.photo) ? 'video frames' : 'photo'} on
                  this device - no server, no waiting for approval...

                </div>

              )}


              {scanError && (

                <p className="mt-3 text-sm text-red-600" role="alert">
                  {scanError}
                </p>

              )}


              {!scanning &&
                !diagnosis &&
                metrics &&
                !draft.cropName.trim() && (

                  <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4">
                    Your media has been examined. Choose the crop above and the
                    full disease report appears instantly.
                  </div>

                )}


              {diagnosis && (

                <div className="mt-6">
                  <DiagnosisPanel diagnosis={diagnosis} />
                </div>

              )}

            </div>

          )}



          {/* STEP 2: CROP DETAILS */}

          {step === 1 && (

            <div>

              <h2 className="text-lg font-semibold text-ink mb-5 notranslate" translate="no">
                {t('stepDetails')}
              </h2>


              <div className="grid sm:grid-cols-2 gap-4">

                <div>

                  <label htmlFor="cropName" className="input-label">
                    Crop name *
                  </label>

                  <input
                    id="cropName"
                    list="cropNames"
                    className="input-field"
                    placeholder="e.g. Tomato"
                    value={draft.cropName}
                    onChange={(e) => set('cropName', e.target.value)}
                  />

                  <datalist id="cropNames">

                    {CROPS.map((crop) => (

                      <option
                        key={crop.id}
                        value={crop.name.replace(/ \(.*\)/, '')}
                      />

                    ))}

                  </datalist>

                </div>


                <div>

                  <label htmlFor="variety" className="input-label">
                    Crop variety
                  </label>

                  <input
                    id="variety"
                    className="input-field"
                    placeholder="e.g. Pusa Ruby"
                    value={draft.variety}
                    onChange={(e) => set('variety', e.target.value)}
                  />

                </div>


                <div>

                  <label htmlFor="stage" className="input-label">
                    Crop growth stage
                  </label>

                  <select
                    id="stage"
                    className="input-field"
                    value={draft.stage}
                    onChange={(e) => set('stage', e.target.value)}
                  >

                    <option value="">
                      <span className="notranslate" translate="no">{t('fertSelectStage')}</span>
                    </option>

                    {GROWTH_STAGES.map((stage) => (

                      <option key={stage} value={stage} className="notranslate" translate="no">
                        {growthStageLabel(stage, lang)}
                      </option>

                    ))}

                  </select>

                </div>


                <div>

                  <label htmlFor="sowing" className="input-label">
                    Sowing date
                  </label>

                  <input
                    id="sowing"
                    type="date"
                    className="input-field"
                    value={draft.sowingDate}
                    onChange={(e) => set('sowingDate', e.target.value)}
                  />

                </div>


                <div className="sm:col-span-2">

                  <label htmlFor="area" className="input-label">
                    Affected area
                  </label>

                  <input
                    id="area"
                    className="input-field"
                    placeholder="e.g. 1 acre, about half of the field"
                    value={draft.affectedArea}
                    onChange={(e) => set('affectedArea', e.target.value)}
                  />

                </div>

              </div>

            </div>

          )}



          {/* STEP 3: SYMPTOMS AND DESCRIPTION */}

          {step === 2 && (

            <div>

              <h2 className="text-lg font-semibold text-ink mb-5 notranslate" translate="no">
                {t('stepSymptoms')}
              </h2>


              <div>

                <label htmlFor="desc" className="input-label">
                  What is the problem? *
                </label>

                <textarea
                  id="desc"
                  rows={5}
                  className="input-field resize-y"
                  placeholder="Example: Leaves are turning yellow and brown spots are appearing."
                  value={draft.description}
                  onChange={(e) => set('description', e.target.value)}
                />

              </div>


              <div className="mt-4 grid sm:grid-cols-2 gap-4">

                <div>

                  <label htmlFor="started" className="input-label">
                    When did the problem start?

                    <span className="text-muted font-normal">
                      {' '}(optional)
                    </span>
                  </label>

                  <input
                    id="started"
                    className="input-field"
                    placeholder="e.g. about a week ago"
                    value={draft.problemStarted}
                    onChange={(e) => set('problemStarted', e.target.value)}
                  />

                </div>


                <div>

                  <label htmlFor="treat" className="input-label">
                    Previous treatments

                    <span className="text-muted font-normal">
                      {' '}(optional)
                    </span>
                  </label>

                  <input
                    id="treat"
                    className="input-field"
                    placeholder="e.g. previous treatment"
                    value={draft.treatments}
                    onChange={(e) => set('treatments', e.target.value)}
                  />

                </div>


                <div className="sm:col-span-2">

                  <label htmlFor="obs" className="input-label">
                    Additional observations

                    <span className="text-muted font-normal">
                      {' '}(optional)
                    </span>
                  </label>

                  <textarea
                    id="obs"
                    rows={3}
                    className="input-field resize-y"
                    placeholder="Describe any other observations, such as weather, irrigation changes or how the problem is spreading."
                    value={draft.observations}
                    onChange={(e) => set('observations', e.target.value)}
                  />

                </div>

              </div>

            </div>

          )}



          {/* STEP 4: LOCATION */}

          {step === 3 && (

            <div>

              <h2 className="text-lg font-semibold text-ink mb-5 notranslate" translate="no">
                {t('stepLocation')}
              </h2>


              <div className="grid sm:grid-cols-2 gap-4">

                <div>

                  <label htmlFor="village" className="input-label">
                    Village
                  </label>

                  <input
                    id="village"
                    className="input-field"
                    placeholder="e.g. Khandala"
                    value={draft.village}
                    onChange={(e) => set('village', e.target.value)}
                  />

                </div>


                <div>

                  <label htmlFor="rState" className="input-label">
                    State *
                  </label>

                  <select
                    id="rState"
                    className="input-field"
                    value={draft.state}
                    onChange={(e) => {
                      set('state', e.target.value);
                      set('district', '');
                    }}
                  >

                    <option value="">
                      Select state
                    </option>

                    {STATES.map((state) => (

                      <option key={state} value={state} className="notranslate" translate="no">
                        {stateLabel(state, lang)}
                      </option>

                    ))}

                  </select>

                </div>


                <div>

                  <label htmlFor="rDistrict" className="input-label">
                    District *
                  </label>

                  <select
                    id="rDistrict"
                    className="input-field"
                    value={draft.district}
                    onChange={(e) => set('district', e.target.value)}
                    disabled={!draft.state}
                  >

                    <option value="">
                      {draft.state
                        ? 'Select district'
                        : 'Select state first'}
                    </option>

                    {districts.map((district) => (

                      <option key={district} value={district}>
                        {district}
                      </option>

                    ))}

                  </select>

                </div>


                <div>

                  <label htmlFor="gps" className="input-label">
                    GPS location

                    <span className="text-muted font-normal">
                      {' '}(optional)
                    </span>
                  </label>


                  <div className="flex gap-2">

                    <input
                      id="gps"
                      className="input-field"
                      placeholder="lat, lng"
                      value={draft.gps}
                      onChange={(e) => set('gps', e.target.value)}
                    />


                    <button
                      type="button"
                      className="btn-outline !px-4 shrink-0 text-xs"
                      onClick={() => {

                        if (!navigator.geolocation) {

                          setError(
                            'GPS is not supported on this device. Please enter your location manually.'
                          );

                          return;
                        }

                        navigator.geolocation.getCurrentPosition(

                          (position) => {

                            set(
                              'gps',
                              `${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`
                            );

                            setError(null);

                          },

                          () => {

                            setError(
                              'Could not read your location. Please enter it manually.'
                            );

                          },

                          {
                            enableHighAccuracy: true,
                            timeout: 10000,
                            maximumAge: 60000,
                          }

                        );

                      }}
                    >
                      Detect
                    </button>

                  </div>

                </div>

              </div>

            </div>

          )}



          {/* STEP 5: REVIEW */}

          {step === 4 && (

            <div>

              <h2 className="text-lg font-semibold text-ink mb-1 notranslate" translate="no">
                {t('stepReview')}
              </h2>

              <p className="text-sm text-muted mb-5">
                Please confirm your details before submitting.
              </p>


              <div className="rounded-2xl border border-gray-200 overflow-hidden">

                {draft.photoPreview && (

                  isVideoFile(draft.photo) ? (

                    <video
                      src={draft.photoPreview}
                      controls
                      className="w-full max-h-64 bg-black border-b border-gray-200"
                    />

                  ) : (

                    <img
                      src={draft.photoPreview}
                      alt="Crop preview"
                      className="w-full max-h-64 object-contain bg-cream border-b border-gray-200"
                    />

                  )

                )}


                <dl className="divide-y divide-gray-100 text-sm">

                  {[
                    [
                      'Crop',
                      [draft.cropName, draft.variety]
                        .filter(Boolean)
                        .join(' - ') || '-',
                    ],
                    [
                      'Growth stage',
                      draft.stage ? growthStageLabel(draft.stage, 'en') : '-',
                    ],
                    ['Sowing date', draft.sowingDate || '-'],
                    ['Affected area', draft.affectedArea || '-'],
                    ['Problem', draft.description || '-'],
                    ['Started', draft.problemStarted || '-'],
                    ['Previous treatments', draft.treatments || '-'],
                    ['Observations', draft.observations || '-'],
                    [
                      'Location',
                      [draft.village, draft.district, stateLabel(draft.state, 'en')]
                        .filter(Boolean)
                        .join(', ') || '-',
                    ],
                    ['GPS', draft.gps || '-'],
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="grid grid-cols-3 sm:grid-cols-4 gap-2 px-4 py-3"
                    >

                      <dt className="text-muted col-span-1">
                        {label}
                      </dt>

                      <dd className="text-ink col-span-2 sm:col-span-3 break-words">
                        {value}
                      </dd>

                    </div>

                  ))}

                </dl>

              </div>


              {!profile && (

                <div
                  role="status"
                  className="mt-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4"
                >
                  Your draft is saved on this device. Log in when you press Submit Report, and you will come back here with your draft restored.
                </div>

              )}


              <div className="mt-5 flex items-start gap-2 text-xs text-muted">

                <Info className="w-4 h-4 shrink-0 mt-0.5" />

                Your instant diagnosis is already ready. Saving simply keeps
                this report and its report ID in your dashboard - nothing is
                sent for review or approval.

              </div>

            </div>

          )}



          {/* FORM NAVIGATION */}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-6">


            {/* Back button */}

            {step > 0 ? (

              <button
                type="button"
                onClick={back}
                disabled={busy}
                className="btn-outline"
              >

                <ArrowLeft className="w-4 h-4" />

                <span className="notranslate" translate="no">{t('back')}</span>

              </button>

            ) : (

              <span />

            )}


            <div className="flex flex-wrap gap-3">


              {/* Cancel */}

              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                disabled={busy}
                className="btn !bg-transparent !text-muted hover:!text-red-600 hover:!bg-red-50 text-sm"
              >

                <span className="notranslate" translate="no">{t('cancel')}</span>

              </button>


              {/* Next */}

              {step < 4 ? (

                <button
                  type="button"
                  onClick={next}
                  className="btn-primary"
                >

                  <span className="notranslate" translate="no">{t('next')}</span>

                  <ArrowRight className="w-4 h-4" />

                </button>

              ) : (

                /* Submit report */

                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="btn-primary disabled:opacity-60"
                >

                  {busy ? (

                    <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />

                  ) : (

                    <CheckCircle2 className="w-4 h-4" />

                  )}

                  {busy ? 'Submitting...' : <span className="notranslate" translate="no">{t('submitReport')}</span>}

                </button>

              )}

            </div>

          </div>

        </div>



        {/* Cancel confirmation */}

        <ConfirmDialog

          open={confirmCancel}

          title="Cancel this report?"

          message="All entered details and the uploaded media will be cleared. This cannot be undone."

          confirmLabel="Yes, cancel report"

          danger

          onConfirm={doCancel}

          onCancel={() => setConfirmCancel(false)}

        />


      </div>

    </div>
  );
}
