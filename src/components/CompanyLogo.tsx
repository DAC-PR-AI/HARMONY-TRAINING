export function CompanyLogo() {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-center gap-4 sm:mb-6 sm:justify-start sm:gap-5">
      <img
        src="/dac-logo.png"
        alt="DAC Developers"
        className="h-10 w-auto max-w-[140px] object-contain mix-blend-multiply sm:h-12 sm:max-w-[170px]"
      />
      <span
        className="h-8 w-px bg-slate-200 sm:h-10"
        aria-hidden="true"
      />
      <img
        src="/arruyir-logo.png"
        alt="Arruyir – Rediscover Life"
        className="h-14 w-auto max-w-[175px] object-contain mix-blend-multiply sm:h-16 sm:max-w-[220px]"
      />
    </div>
  );
}
