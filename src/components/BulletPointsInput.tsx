import { useRef } from 'react';
import { Plus, X } from 'lucide-react';

interface BulletPointsInputProps {
  id: string;
  questionNumber: number;
  question: string;
  placeholder: string;
  points: string[];
  onChange: (points: string[]) => void;
  multiline?: boolean;
  maxPoints?: number;
  maxPointLength?: number;
  disabled?: boolean;
}

export function BulletPointsInput({
  id,
  questionNumber,
  question,
  placeholder,
  points,
  onChange,
  multiline = false,
  maxPoints = 10,
  maxPointLength = 400,
  disabled = false,
}: BulletPointsInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | HTMLTextAreaElement | null>>(
    [],
  );

  const safePoints = points.length > 0 ? points : [''];

  const handlePointChange = (index: number, value: string) => {
    const next = [...safePoints];
    next[index] = value;
    onChange(next);
  };

  const handleAddPoint = () => {
    if (disabled || safePoints.length >= maxPoints) return;
    const nextIndex = safePoints.length;
    onChange([...safePoints, '']);
    window.requestAnimationFrame(() => {
      inputRefs.current[nextIndex]?.focus();
    });
  };

  const handleRemovePoint = (index: number) => {
    if (disabled || safePoints.length <= 1) return;
    const next = safePoints.filter((_, i) => i !== index);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <label
        htmlFor={`${id}-0`}
        className="flex items-start gap-3 text-[15px] font-semibold leading-snug text-[#162033] sm:text-base"
      >
        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0F2347] text-[11px] font-bold text-[#DFB96E] shadow-xs">
          {questionNumber}
        </span>
        <span>{question}</span>
      </label>

      <div className="space-y-2.5">
        {safePoints.map((point, index) => {
          const inputId = `${id}-${index}`;
          const canRemove = safePoints.length > 1;

          return (
            <div
              key={index}
              className="group flex items-start gap-2.5 rounded-xl border border-[#DDD8CC] bg-[#F6F4EF] px-3.5 py-2.5 transition-all duration-200 focus-within:border-[#0F2347] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C29340]/25 hover:border-[#C29340]/70"
            >
              <span
                className={[
                  'flex shrink-0 items-center justify-center text-[#C29340]',
                  multiline ? 'mt-2' : 'mt-2.5',
                ].join(' ')}
                aria-hidden="true"
              >
                <span className="h-2 w-2 rounded-full bg-[#C29340] ring-2 ring-[#C29340]/20" />
              </span>

              {multiline ? (
                <textarea
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  id={inputId}
                  name={`${id}[]`}
                  rows={2}
                  maxLength={maxPointLength}
                  disabled={disabled}
                  value={point}
                  onChange={(e) => handlePointChange(index, e.target.value)}
                  placeholder={
                    index === 0 ? placeholder : `Add point ${index + 1}...`
                  }
                  className="min-h-[48px] w-full resize-y bg-transparent py-1 text-base leading-relaxed text-[#162033] placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed sm:text-[15px]"
                />
              ) : (
                <input
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  id={inputId}
                  name={`${id}[]`}
                  type="text"
                  maxLength={maxPointLength}
                  disabled={disabled}
                  value={point}
                  onChange={(e) => handlePointChange(index, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && point.trim().length > 0) {
                      e.preventDefault();
                      handleAddPoint();
                    }
                  }}
                  placeholder={
                    index === 0 ? placeholder : `Add point ${index + 1}...`
                  }
                  className="min-h-[34px] w-full bg-transparent py-1 text-base text-[#162033] placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed sm:text-[15px]"
                />
              )}

              {canRemove && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemovePoint(index)}
                  aria-label={`Remove point ${index + 1}`}
                  className="mt-1 flex h-8 w-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}

        {safePoints.length < maxPoints && (
          <button
            type="button"
            disabled={disabled}
            onClick={handleAddPoint}
            className="inline-flex min-h-[40px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-dashed border-[#C29340]/70 bg-[#FDFCFA] px-3.5 py-2 text-xs font-semibold text-[#0F2347] transition-all duration-200 hover:border-[#0F2347] hover:bg-[#0F2347]/[0.04] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#0F2347] text-[#DFB96E]">
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            </span>
            <span>Add another point</span>
          </button>
        )}
      </div>
    </div>
  );
}
