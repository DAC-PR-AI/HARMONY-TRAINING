import { Check } from 'lucide-react';

interface RadioQuestionGroupProps {
  id: string;
  questionNumber: number;
  question: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function RadioQuestionGroup({
  id,
  questionNumber,
  question,
  options,
  value,
  onChange,
  error,
  disabled = false,
}: RadioQuestionGroupProps) {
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

      <div className="grid grid-cols-1 gap-2.5 pt-0.5">
        {options.map((option) => {
          const isSelected = value === option;
          const optionId = `${id}-${option.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

          return (
            <label
              key={option}
              htmlFor={optionId}
              className={[
                'group relative flex min-h-[50px] cursor-pointer touch-manipulation items-center justify-between rounded-xl border px-3.5 py-3 transition-all duration-200 select-none active:scale-[0.99] sm:px-4 sm:py-3.5',
                disabled ? 'pointer-events-none opacity-65' : '',
                isSelected
                  ? 'border-[#1D3C8F] bg-[#1D3C8F]/[0.06] shadow-[0_1px_3px_rgba(19,43,102,0.08)]'
                  : error
                    ? 'border-rose-200 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white'
                    : 'border-slate-200/90 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white',
                'focus-within:border-[#1D3C8F] focus-within:ring-2 focus-within:ring-[#1D3C8F]/20',
              ].join(' ')}
            >
              <input
                id={optionId}
                type="radio"
                name={id}
                value={option}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onChange(option)}
                className="sr-only"
              />

              <span className="flex items-center gap-3">
                <span
                  className={[
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200',
                    isSelected
                      ? 'border-[#1D3C8F] bg-[#1D3C8F] text-white'
                      : 'border-slate-300 bg-white group-hover:border-[#1D3C8F]/50',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                </span>

                <span
                  className={[
                    'text-[15px] leading-snug transition-colors',
                    isSelected
                      ? 'font-semibold text-[#132B66]'
                      : 'font-medium text-slate-700 group-hover:text-slate-900',
                  ].join(' ')}
                >
                  {option}
                </span>
              </span>
            </label>
          );
        })}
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
