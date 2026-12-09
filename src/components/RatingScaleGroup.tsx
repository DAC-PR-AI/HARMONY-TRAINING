import { RATING_SCALE } from '../config/event';

interface RatingScaleGroupProps {
  id: string;
  questionNumber: number;
  question: string;
  lowLabel: string;
  highLabel: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function RatingScaleGroup({
  id,
  questionNumber,
  question,
  lowLabel,
  highLabel,
  value,
  onChange,
  error,
  disabled = false,
}: RatingScaleGroupProps) {
  return (
    <fieldset
      id={id}
      className="scroll-mt-24 space-y-3"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="flex w-full items-start gap-2.5 text-[15px] font-semibold leading-snug text-slate-900 sm:text-base">
        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1D3C8F]/10 text-xs font-bold text-[#132B66]">
          {questionNumber}
        </span>
        <span>
          {question}
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        </span>
      </legend>

      <div className="pt-1">
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {RATING_SCALE.map((rating) => {
            const isSelected = value === rating;
            const optionId = `${id}-${rating}`;

            return (
              <label
                key={rating}
                htmlFor={optionId}
                className={[
                  'group relative flex min-h-[54px] cursor-pointer touch-manipulation flex-col items-center justify-center rounded-xl border text-center transition-all duration-200 select-none active:scale-[0.97]',
                  disabled ? 'pointer-events-none opacity-65' : '',
                  isSelected
                    ? 'border-[#1D3C8F] bg-[#1D3C8F] text-white shadow-[0_6px_14px_-6px_rgba(29,60,143,0.55)]'
                    : error
                      ? 'border-rose-200 bg-[#F8FAFC] text-slate-800 hover:border-[#1D3C8F]/50 hover:bg-white'
                      : 'border-slate-200/90 bg-[#F8FAFC] text-slate-800 hover:border-[#1D3C8F]/50 hover:bg-white',
                  'focus-within:ring-2 focus-within:ring-[#1D3C8F]/25 focus-within:ring-offset-1',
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
                <span className="text-lg font-bold leading-none sm:text-xl">
                  {rating}
                </span>
              </label>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-500 sm:text-xs">
          <span>1 · {lowLabel}</span>
          <span>5 · {highLabel}</span>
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
