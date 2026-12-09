import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  MapPin,
  SendHorizontal,
} from 'lucide-react';
import { CompanyLogo } from './components/CompanyLogo';
import { RatingScaleGroup } from './components/RatingScaleGroup';
import { ThankYouScreen } from './components/ThankYouScreen';
import { getDepartmentOptions } from './config/departments';
import { EVENT_CONFIG } from './config/event';
import {
  generateIdempotencyKey,
  INITIAL_FORM_DATA,
  validateFeedbackForm,
} from './lib/validation';
import type {
  FeedbackFieldKey,
  FeedbackFormData,
  FeedbackFormErrors,
  FeedbackSubmissionReceipt,
  SubmitFeedbackApiResponse,
} from './types/feedback';

const RECEIPT_STORAGE_KEY = 'dac_vendataa_feedback_receipt_v3';
const MAX_SHORT_ANSWER_LENGTH = 300;
const MAX_PARAGRAPH_LENGTH = 2000;
const MANDATORY_FIELDS: readonly FeedbackFieldKey[] = [
  'employeeName',
  'employeeId',
  'department',
  'trainingUsefulness',
  'pitchConfidence',
];

function loadStoredReceipt(): FeedbackSubmissionReceipt | null {
  try {
    const raw = window.sessionStorage.getItem(RECEIPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FeedbackSubmissionReceipt;
    if (parsed && typeof parsed.submissionId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function App() {
  const departmentOptions = useMemo(() => getDepartmentOptions(), []);
  const [formData, setFormData] = useState<FeedbackFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FeedbackFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<FeedbackSubmissionReceipt | null>(() =>
    loadStoredReceipt(),
  );

  // Prevents accidental duplicate submissions on rapid clicks or retries
  const submissionLockRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const completedRequiredCount = useMemo(() => {
    return MANDATORY_FIELDS.filter((field) => formData[field].trim().length > 0)
      .length;
  }, [formData]);

  const progressPercent = Math.round(
    (completedRequiredCount / MANDATORY_FIELDS.length) * 100,
  );

  const updateField = (field: FeedbackFieldKey, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const scrollToFirstError = (validationErrors: FeedbackFormErrors) => {
    const firstKey = MANDATORY_FIELDS.find((key) =>
      Boolean(validationErrors[key]),
    );
    if (!firstKey) return;

    const target = document.getElementById(firstKey);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) {
        target.focus({ preventScroll: true });
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submissionLockRef.current || isSubmitting || receipt) {
      return;
    }

    const validationErrors = validateFeedbackForm(formData, departmentOptions);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError('Please complete all mandatory fields before submitting.');
      scrollToFirstError(validationErrors);
      return;
    }

    submissionLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setErrors({});

    try {
      const response = await fetch('/api/submit-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employeeName: formData.employeeName.trim(),
          employeeId: formData.employeeId.trim(),
          department: formData.department.trim(),
          trainingUsefulness: formData.trainingUsefulness,
          pitchConfidence: formData.pitchConfidence,
          mostUsefulTakeaway: formData.mostUsefulTakeaway.trim(),
          topicNeedingClarity: formData.topicNeedingClarity.trim(),
          customerObjections: formData.customerObjections.trim(),
          queries: formData.queries.trim(),
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const payload = (await response.json()) as SubmitFeedbackApiResponse;

      if (!response.ok || !payload.success) {
        if (!payload.success && payload.fieldErrors) {
          setErrors(payload.fieldErrors);
          scrollToFirstError(payload.fieldErrors);
        }
        setSubmitError(
          !payload.success && payload.error
            ? payload.error
            : 'We could not record your feedback right now. Please try again.',
        );
        submissionLockRef.current = false;
        setIsSubmitting(false);
        return;
      }

      try {
        window.sessionStorage.setItem(
          RECEIPT_STORAGE_KEY,
          JSON.stringify(payload.data),
        );
      } catch {
        // Ignore storage quota / private mode errors
      }

      setReceipt(payload.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError(
        'A network error occurred while submitting your feedback. Please check your connection and try again.',
      );
      submissionLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleStartNewResponse = () => {
    try {
      window.sessionStorage.removeItem(RECEIPT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    submissionLockRef.current = false;
    idempotencyKeyRef.current = generateIdempotencyKey();
    setFormData(INITIAL_FORM_DATA);
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
    setReceipt(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen pb-[env(safe-area-inset-bottom)] text-slate-900">
      {/* Subtle DAC corporate top accent bar & progress indicator */}
      <div className="sticky top-0 z-30 bg-[#EEF1F6]/90 backdrop-blur-md">
        <div className="h-1 w-full bg-gradient-to-r from-[#132B66] via-[#1D3C8F] to-[#D9A31E]" />
        {!receipt && (
          <div className="border-b border-slate-200/80">
            <div className="mx-auto flex max-w-[740px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <span className="text-[11px] font-semibold tracking-wide text-slate-600">
                {completedRequiredCount} of {MANDATORY_FIELDS.length} required
                completed
              </span>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200/90 sm:w-40">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1D3C8F] to-[#F26522] transition-all duration-300 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <main className="mx-auto w-full max-w-[740px] px-3.5 py-5 sm:px-6 sm:py-10">
        {receipt ? (
          <ThankYouScreen
            receipt={receipt}
            onStartNewResponse={handleStartNewResponse}
          />
        ) : (
          <div className="animate-fade-slide-up">
            {/* Header Card */}
            <header className="mb-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-[#FCFDFE] shadow-[0_2px_6px_rgba(19,43,102,0.04),0_14px_30px_-18px_rgba(19,43,102,0.1)] sm:mb-7">
              <div className="px-5 py-6 text-center sm:px-9 sm:py-8 sm:text-left">
                <CompanyLogo />

                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="text-[11px] font-bold tracking-[0.22em] text-[#1D3C8F] uppercase sm:text-xs">
                    {EVENT_CONFIG.companyName}
                  </span>
                  <span
                    className="h-1 w-1 rounded-full bg-[#F26522]"
                    aria-hidden="true"
                  />
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1D3C8F]/[0.07] px-2.5 py-0.5 text-[11px] font-semibold text-[#132B66] sm:text-xs">
                    <MapPin className="h-3 w-3 text-[#F26522]" />
                    {EVENT_CONFIG.location}
                  </span>
                </div>

                <h1 className="mt-2.5 text-[21px] font-bold leading-snug tracking-tight text-[#132B66] sm:mt-3 sm:text-[28px] sm:leading-tight">
                  {EVENT_CONFIG.formTitle}
                </h1>

                <p className="mt-2.5 text-[14px] leading-relaxed text-slate-600 sm:mt-3 sm:text-[15px]">
                  {EVENT_CONFIG.description}
                </p>

                <p className="mt-3.5 text-xs font-medium text-slate-400">
                  Fields marked with <span className="text-rose-600">*</span>{' '}
                  are mandatory.
                </p>
              </div>
            </header>

            {/* Feedback Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-5 sm:space-y-6"
            >
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 shadow-xs"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Section 1: Employee Information */}
              <section className="rounded-2xl border border-slate-200/90 bg-[#FCFDFE] px-5 py-6 shadow-[0_2px_6px_rgba(19,43,102,0.035)] sm:px-9 sm:py-8">
                <div className="mb-5 border-b border-slate-200/70 pb-3.5 sm:mb-6 sm:pb-4">
                  <p className="text-[11px] font-bold tracking-[0.18em] text-[#F26522] uppercase">
                    Section 01
                  </p>
                  <h2 className="mt-0.5 text-[17px] font-bold text-[#132B66] sm:text-lg">
                    Employee Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                  {/* Employee Name */}
                  <div className="sm:col-span-1">
                    <label
                      htmlFor="employeeName"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Employee Name{' '}
                      <span className="text-rose-600" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      id="employeeName"
                      name="employeeName"
                      type="text"
                      required
                      autoComplete="name"
                      disabled={isSubmitting}
                      value={formData.employeeName}
                      onChange={(e) =>
                        updateField('employeeName', e.target.value)
                      }
                      placeholder="Enter your full name"
                      aria-invalid={Boolean(errors.employeeName)}
                      aria-describedby={
                        errors.employeeName ? 'employeeName-error' : undefined
                      }
                      className={[
                        'min-h-[48px] w-full rounded-xl border bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:bg-white focus:outline-none focus:ring-2 sm:text-[15px]',
                        errors.employeeName
                          ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:ring-[#1D3C8F]/15',
                        'disabled:cursor-not-allowed disabled:bg-slate-100',
                      ].join(' ')}
                    />
                    {errors.employeeName && (
                      <p
                        id="employeeName-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-rose-600"
                      >
                        {errors.employeeName}
                      </p>
                    )}
                  </div>

                  {/* Employee ID */}
                  <div className="sm:col-span-1">
                    <label
                      htmlFor="employeeId"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Employee ID{' '}
                      <span className="text-rose-600" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <input
                      id="employeeId"
                      name="employeeId"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={formData.employeeId}
                      onChange={(e) =>
                        updateField('employeeId', e.target.value)
                      }
                      placeholder="Enter your Employee ID"
                      aria-invalid={Boolean(errors.employeeId)}
                      aria-describedby={
                        errors.employeeId ? 'employeeId-error' : undefined
                      }
                      className={[
                        'min-h-[48px] w-full rounded-xl border bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:bg-white focus:outline-none focus:ring-2 sm:text-[15px]',
                        errors.employeeId
                          ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                          : 'border-slate-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:ring-[#1D3C8F]/15',
                        'disabled:cursor-not-allowed disabled:bg-slate-100',
                      ].join(' ')}
                    />
                    {errors.employeeId && (
                      <p
                        id="employeeId-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-rose-600"
                      >
                        {errors.employeeId}
                      </p>
                    )}
                  </div>

                  {/* Department */}
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="department"
                      className="mb-1.5 block text-sm font-semibold text-slate-800"
                    >
                      Department{' '}
                      <span className="text-rose-600" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <div className="relative">
                      <select
                        id="department"
                        name="department"
                        required
                        disabled={isSubmitting}
                        value={formData.department}
                        onChange={(e) =>
                          updateField('department', e.target.value)
                        }
                        aria-invalid={Boolean(errors.department)}
                        aria-describedby={
                          errors.department ? 'department-error' : undefined
                        }
                        className={[
                          'min-h-[48px] w-full appearance-none rounded-xl border bg-[#F8FAFC] py-3 pr-11 pl-4 text-base transition-all duration-200 focus:bg-white focus:outline-none focus:ring-2 sm:text-[15px]',
                          formData.department
                            ? 'text-slate-900'
                            : 'text-slate-400',
                          errors.department
                            ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15'
                            : 'border-slate-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:ring-[#1D3C8F]/15',
                          'disabled:cursor-not-allowed disabled:bg-slate-100',
                        ].join(' ')}
                      >
                        <option value="" disabled>
                          Select your department
                        </option>
                        {departmentOptions.map((dept) => (
                          <option
                            key={dept}
                            value={dept}
                            className="text-slate-900"
                          >
                            {dept}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
                        aria-hidden="true"
                      />
                    </div>
                    {errors.department && (
                      <p
                        id="department-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-rose-600"
                      >
                        {errors.department}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Section 2: Session Feedback & Queries */}
              <section className="rounded-2xl border border-slate-200/90 bg-[#FCFDFE] px-5 py-6 shadow-[0_2px_6px_rgba(19,43,102,0.035)] sm:px-9 sm:py-8">
                <div className="mb-6 border-b border-slate-200/70 pb-3.5 sm:mb-7 sm:pb-4">
                  <p className="text-[11px] font-bold tracking-[0.18em] text-[#F26522] uppercase">
                    Section 02
                  </p>
                  <h2 className="mt-0.5 text-[17px] font-bold text-[#132B66] sm:text-lg">
                    Session Feedback &amp; Queries
                  </h2>
                </div>

                <div className="space-y-7 sm:space-y-8">
                  {/* Q1: How useful was the training? (1-5) */}
                  <RatingScaleGroup
                    id="trainingUsefulness"
                    questionNumber={1}
                    question="How useful was the training?"
                    lowLabel="Not useful"
                    highLabel="Extremely useful"
                    value={formData.trainingUsefulness}
                    onChange={(val) => updateField('trainingUsefulness', val)}
                    error={errors.trainingUsefulness}
                    disabled={isSubmitting}
                  />

                  <hr className="border-slate-200/70" />

                  {/* Q2: How confident are you now in pitching Arruyir? (1-5) */}
                  <RatingScaleGroup
                    id="pitchConfidence"
                    questionNumber={2}
                    question="How confident are you now in pitching Arruyir?"
                    lowLabel="Not confident"
                    highLabel="Very confident"
                    value={formData.pitchConfidence}
                    onChange={(val) => updateField('pitchConfidence', val)}
                    error={errors.pitchConfidence}
                    disabled={isSubmitting}
                  />

                  <hr className="border-slate-200/70" />

                  {/* Q3: Most useful takeaway (short answer) */}
                  <div className="space-y-2.5">
                    <label
                      htmlFor="mostUsefulTakeaway"
                      className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-slate-900 sm:text-base"
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1D3C8F]/10 text-xs font-bold text-[#132B66]">
                        3
                      </span>
                      <span>
                        What was the most useful takeaway from the session?
                      </span>
                    </label>
                    <input
                      id="mostUsefulTakeaway"
                      name="mostUsefulTakeaway"
                      type="text"
                      maxLength={MAX_SHORT_ANSWER_LENGTH}
                      disabled={isSubmitting}
                      value={formData.mostUsefulTakeaway}
                      onChange={(e) =>
                        updateField('mostUsefulTakeaway', e.target.value)
                      }
                      placeholder="Write your key takeaway..."
                      className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3C8F]/15 disabled:cursor-not-allowed disabled:bg-slate-100 sm:text-[15px]"
                    />
                  </div>

                  {/* Q4: Which topic needs more clarity? (short answer) */}
                  <div className="space-y-2.5">
                    <label
                      htmlFor="topicNeedingClarity"
                      className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-slate-900 sm:text-base"
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1D3C8F]/10 text-xs font-bold text-[#132B66]">
                        4
                      </span>
                      <span>Which topic needs more clarity?</span>
                    </label>
                    <input
                      id="topicNeedingClarity"
                      name="topicNeedingClarity"
                      type="text"
                      maxLength={MAX_SHORT_ANSWER_LENGTH}
                      disabled={isSubmitting}
                      value={formData.topicNeedingClarity}
                      onChange={(e) =>
                        updateField('topicNeedingClarity', e.target.value)
                      }
                      placeholder="Mention any topic you would like covered in more detail..."
                      className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3C8F]/15 disabled:cursor-not-allowed disabled:bg-slate-100 sm:text-[15px]"
                    />
                  </div>

                  <hr className="border-slate-200/70" />

                  {/* Q5: Customer questions or objections (paragraph) */}
                  <div className="space-y-2.5">
                    <label
                      htmlFor="customerObjections"
                      className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-slate-900 sm:text-base"
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1D3C8F]/10 text-xs font-bold text-[#132B66]">
                        5
                      </span>
                      <span>
                        What questions or objections do you expect from
                        customers about senior living that you&apos;re unsure
                        how to answer?
                      </span>
                    </label>
                    <textarea
                      id="customerObjections"
                      name="customerObjections"
                      rows={4}
                      maxLength={MAX_PARAGRAPH_LENGTH}
                      disabled={isSubmitting}
                      value={formData.customerObjections}
                      onChange={(e) =>
                        updateField('customerObjections', e.target.value)
                      }
                      placeholder="Share expected customer questions or objections..."
                      className="w-full resize-y rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3C8F]/15 disabled:cursor-not-allowed disabled:bg-slate-100 sm:text-[15px]"
                    />
                  </div>

                  {/* Q6: Queries (paragraph) */}
                  <div className="space-y-2.5">
                    <label
                      htmlFor="queries"
                      className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug text-slate-900 sm:text-base"
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1D3C8F]/10 text-xs font-bold text-[#132B66]">
                        6
                      </span>
                      <span>
                        Write your queries here – about the product, pricing,
                        senior living services, or anything else. We will answer
                        them shortly.
                      </span>
                    </label>
                    <textarea
                      id="queries"
                      name="queries"
                      rows={4}
                      maxLength={MAX_PARAGRAPH_LENGTH}
                      disabled={isSubmitting}
                      value={formData.queries}
                      onChange={(e) => updateField('queries', e.target.value)}
                      placeholder="Write your questions about the product, pricing, senior living services, or anything else..."
                      className="w-full resize-y rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:border-[#1D3C8F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D3C8F]/15 disabled:cursor-not-allowed disabled:bg-slate-100 sm:text-[15px]"
                    />
                  </div>
                </div>
              </section>

              {/* Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group inline-flex min-h-[54px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#132B66] to-[#1D3C8F] px-6 py-4 text-sm font-bold tracking-[0.12em] text-white uppercase shadow-[0_10px_22px_-10px_rgba(19,43,102,0.55)] transition-all duration-200 hover:from-[#0F2354] hover:to-[#17327A] hover:shadow-[0_14px_26px_-10px_rgba(19,43,102,0.6)] focus:outline-none focus:ring-2 focus:ring-[#1D3C8F]/35 focus:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting Feedback...</span>
                    </>
                  ) : (
                    <>
                      <span>SUBMIT FEEDBACK</span>
                      <SendHorizontal className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Minimal Corporate Footer */}
            <footer className="mt-8 pb-4 text-center text-xs text-slate-500">
              <p>
                {EVENT_CONFIG.companyName} · {EVENT_CONFIG.eventName} (
                {EVENT_CONFIG.location})
              </p>
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
