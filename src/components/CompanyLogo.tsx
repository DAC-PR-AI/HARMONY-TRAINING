interface CompanyLogoProps {
  centered?: boolean;
}

export function CompanyLogo({ centered = false }: CompanyLogoProps) {
  return (
    <div
      className={[
        'flex items-center gap-4 sm:gap-6',
        centered ? 'justify-center' : 'justify-center sm:justify-start',
      ].join(' ')}
    >
      <img
        src="/dac-logo.png"
        alt="DAC Developers"
        className="h-9 w-auto max-w-[130px] object-contain mix-blend-multiply sm:h-11 sm:max-w-[165px]"
      />
      <span
        className="h-8 w-px bg-gradient-to-b from-transparent via-[#C29340]/60 to-transparent sm:h-10"
        aria-hidden="true"
      />
      <img
        src="/arruyir-logo.png"
        alt="Arruyir – Rediscover Life"
        className="h-13 w-auto max-w-[165px] object-contain mix-blend-multiply sm:h-16 sm:max-w-[215px]"
      />
    </div>
  );
}
