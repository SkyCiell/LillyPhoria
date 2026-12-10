import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  helperText?: string;
  error?: string;
  disabled?: boolean;
}

export function QuantitySelector({
  id,
  label,
  value,
  min = 1,
  max = 1,
  onChange,
  helperText,
  error,
  disabled = false,
}: QuantitySelectorProps) {
  const safeMax = Math.max(min, max);
  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && value < safeMax;

  const clampAndSet = (raw: number) => {
    if (Number.isNaN(raw)) {
      onChange(min);
      return;
    }
    const clamped = Math.max(min, Math.min(safeMax, Math.trunc(raw)));
    onChange(clamped);
  };

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#303242]">
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="inline-flex min-h-11 items-center rounded-lg border border-[#9884B7]/55 bg-[#F7EAF7] p-1">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={!canDecrement}
            onClick={() => clampAndSet(value - 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#303242] transition-colors hover:bg-[#E6C5E6]/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <input
            id={id}
            type="number"
            min={min}
            max={safeMax}
            step={1}
            disabled={disabled}
            value={value}
            onChange={(e) => clampAndSet(Number(e.target.value))}
            className="w-12 bg-transparent text-center text-sm font-semibold text-[#303242] tabular-nums focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={!canIncrement}
            onClick={() => clampAndSet(value + 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#303242] transition-colors hover:bg-[#E6C5E6]/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        {helperText ? (
          <span className="text-xs text-[#595279]">{helperText}</span>
        ) : null}
      </div>
      {error ? (
        <p className="mt-1 text-xs font-medium text-[#8F1D3A]">{error}</p>
      ) : null}
    </div>
  );
}
