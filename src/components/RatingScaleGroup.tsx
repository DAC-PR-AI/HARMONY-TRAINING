import { RATING_SCALE } from '../config/event';

interface RatingScaleGroupProps {
  id: string;
  questionNumber: number;
  question: string;
  scaleLabels: readonly [string, string, string, string, string];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function RatingScaleGroup({
  id,
  questionNumber,
  question,
  scaleLabels,
  value,
  onChange,
  error,
  disabled = false,
}: RatingScaleGroupProps) {
  const selectedIndex = value ? Number(value) - 1 : -1;
  const activeLabel =
    selectedIndex >= 0 && selectedIndex < scaleLabels.length
      ? scaleLabels[selectedIndex]
      : null;

  return (
    <fieldset
      id={id}
      className="scroll-mt-24 space-y-3.5"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <legend className="flex flex-1 items-start gap-3 text-[15px] font-semibold leading-snug text-[#162033] sm:text-base">
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0F2347] text-[11px] font-bold text-[#DFB96E] shadow-xs">
            {questionNumber}
          </span>
          <span>
            {question}
            <span className="ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          </span>
        </legend>

        {activeLabel && (
          <span className="animate-scale-pop inline-flex items-center rounded-full border border-[#C29340]/35 bg-[#C29340]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#8A631D]">
            {value}/5 · {activeLabel}
          </span>
        )}
      </div>

      <div className="pt-0.5">
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {RATING_SCALE.map((rating, index) => {
            const isSelected = value === rating;
            const optionId = `${id}-${rating}`;

            return (
              <label
                key={rating}
                htmlFor={optionId}
                className={[
                  'group relative flex min-h-[58px] cursor-pointer touch-manipulation flex-col items-center justify-center overflow-hidden rounded-xl border text-center transition-all duration-200 select-none active:scale-[0.96] sm:min-h-[64px]',
                  disabled ? 'pointer-events-none opacity-65' : '',
                  isSelected
                    ? 'border-[#0F2347] bg-gradient-to-b from-[#16346B] to-[#0F2347] text-white shadow-[0_10px_20px_-8px_rgba(15,35,71,0.55)] -translate-y-0.5'
                    : error
                      ? 'border-rose-300/90 bg-[#F6F4EF] text-[#162033] hover:border-[#C29340] hover:bg-white'
                      : 'border-[#DDD8CC] bg-[#F6F4EF] text-[#162033] hover:border-[#C29340]/80 hover:bg-white hover:shadow-xs',
                  'focus-within:ring-2 focus-within:ring-[#C29340]/40 focus-within:ring-offset-1',
                ].join(' ')}
              >
                <input
                  id={optionId}
                  type="radio"
                  name={id}
                  value={rating}
                  checked={isSelected}
                  disabled={disabled}
                  onChange={() => onChange(rating)}
                  className="sr-only"
                />

                {isSelected && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#C29340] via-[#E5C57B] to-[#C29340]"
                    aria-hidden="true"
                  />
                )}

                <span className="text-lg font-bold leading-none sm:text-xl">
                  {rating}
                </span>
                <span
                  className={[
                    'mt-1 hidden text-[10px] font-medium tracking-tight sm:block',
                    isSelected ? 'text-[#E8CFA0]' : 'text-slate-500',
                  ].join(' ')}
                >
                  {scaleLabels[index].split(' ')[0]}
                </span>
              </label>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-500 sm:text-xs">
          <span>1 · {scaleLabels[0]}</span>
          <span>5 · {scaleLabels[4]}</span>
        </div>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-rose-600"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
