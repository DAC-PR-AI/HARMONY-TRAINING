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
      <div className="luxury-card overflow-hidden rounded-3xl">
        {/* Top brand ribbon */}
        <div className="border-b border-[#E5E0D5] bg-[#FDFCFA] px-5 py-4 sm:px-9 sm:py-5">
          <CompanyLogo centered />
        </div>

        {/* Celebratory executive navy hero */}
        <div className="hero-banner-surface relative px-5 py-8 text-center text-white sm:px-9 sm:py-10">
          <div className="animate-scale-pop mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#DFB96E]/40 bg-white/10 backdrop-blur-sm">
            <CheckCircle2 className="h-8 w-8 text-[#E5C57B]" />
          </div>

          <p className="text-[11px] font-bold tracking-[0.26em] text-[#DFB96E] uppercase">
            {EVENT_CONFIG.companyName}
          </p>

          <h1 className="font-editorial mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Feedback Recorded
          </h1>

          <p className="mx-auto mt-2.5 max-w-md text-[14px] leading-relaxed text-slate-200/90 sm:text-[15px]">
            {EVENT_CONFIG.thankYouMessage}
          </p>
        </div>

        {/* Receipt details */}
        <div className="px-5 py-6 sm:px-9 sm:py-8">
          <div className="rounded-2xl border border-[#E2DDD2] bg-[#F6F4EF] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DDD2] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F2347] text-[#DFB96E]">
                  <Hash className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                    Response ID
                  </p>
                  <p className="font-mono text-sm font-bold text-[#0F2347] sm:text-[15px]">
                    {receipt.submissionId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#162033] shadow-2xs transition-all hover:border-[#C29340] hover:bg-[#FDFCFA] active:scale-[0.97]"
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
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#C29340]" />
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Employee
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#162033]">
                    {receipt.employeeName}
                  </dd>
                  <dd className="text-xs text-slate-500">
                    ID: {receipt.employeeId} · {receipt.department}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#C29340]" />
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Submitted On
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#162033]">
                    {receipt.formattedTimestamp}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C29340]" />
                <div>
                  <dt className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Event
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#162033]">
                    {EVENT_CONFIG.eventName} — {EVENT_CONFIG.location}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-[#E6E2D8] pt-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-500">
              You may safely close this page. Your response has been saved.
            </p>
            <button
              type="button"
              onClick={onStartNewResponse}
              className="min-h-[40px] cursor-pointer touch-manipulation px-2 text-xs font-semibold text-[#0F2347] underline decoration-[#C29340] decoration-2 underline-offset-4 transition-colors hover:text-[#1B3B7B]"
            >
              Submit for another employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
