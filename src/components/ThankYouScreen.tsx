import { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Hash,
  MapPin,
  User,
} from 'lucide-react';
import { EVENT_CONFIG } from '../config/event';
import type { FeedbackSubmissionReceipt } from '../types/feedback';
import { CompanyLogo } from './CompanyLogo';

interface ThankYouScreenProps {
  receipt: FeedbackSubmissionReceipt;
  onStartNewResponse: () => void;
}

export function ThankYouScreen({
  receipt,
  onStartNewResponse,
}: ThankYouScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(receipt.submissionId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="animate-fade-slide-up mx-auto w-full max-w-[660px]">
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-[#FCFDFE] shadow-[0_2px_6px_rgba(19,43,102,0.04),0_18px_38px_-18px_rgba(19,43,102,0.12)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#132B66] via-[#1D3C8F] to-[#D9A31E]" />

        <div className="px-5 py-8 sm:px-9 sm:py-11">
          <div className="flex flex-col items-center text-center">
            <CompanyLogo />

            <div className="animate-scale-pop mb-5 flex h-15 w-15 items-center justify-center rounded-2xl bg-emerald-50 ring-1 ring-emerald-200/80">
              <CheckCircle2 className="h-8 w-8 text-emerald-700" />
            </div>

            <p className="text-[11px] font-bold tracking-[0.2em] text-[#1D3C8F] uppercase">
              {EVENT_CONFIG.companyName}
            </p>

            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#132B66] sm:text-3xl">
              Feedback Recorded
            </h1>

            <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-slate-600 sm:text-base">
              {EVENT_CONFIG.thankYouMessage}
            </p>
          </div>

          <div className="mt-7 rounded-xl border border-slate-200/80 bg-[#F4F6FA] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
              <div className="flex items-center gap-2.5">
                <Hash className="h-4 w-4 text-[#F26522]" />
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    Response ID
                  </p>
                  <p className="font-mono text-sm font-semibold text-[#132B66] sm:text-[15px]">
                    {receipt.submissionId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Employee
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {receipt.employeeName}
                  </dd>
                  <dd className="text-xs text-slate-500">
                    ID: {receipt.employeeId} · {receipt.department}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Submitted On
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {receipt.formattedTimestamp}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-xs font-medium text-slate-500">Event</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {EVENT_CONFIG.eventName} — {EVENT_CONFIG.location}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-slate-200/70 pt-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-500">
              You may safely close this page. Your response has been saved.
            </p>
            <button
              type="button"
              onClick={onStartNewResponse}
              className="min-h-[40px] touch-manipulation px-2 text-xs font-semibold text-[#1D3C8F] underline-offset-4 transition-colors hover:text-[#132B66] hover:underline"
            >
              Submit for another employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
