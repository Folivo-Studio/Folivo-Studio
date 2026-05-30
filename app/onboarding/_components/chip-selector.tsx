"use client";

interface ChipOption<T> {
  label: string;
  value: T;
}

interface ChipSelectorProps<T> {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export default function ChipSelector<T>({
  options,
  value,
  onChange,
}: ChipSelectorProps<T>) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            onClick={() => onChange(opt.value)}
            style={
              selected
                ? { borderColor: "#7C9E8A", backgroundColor: "#EEF5F1", color: "#4A6E5A" }
                : { borderColor: "#E5E7EB", backgroundColor: "#FFFFFF", color: "#6B7280" }
            }
            className="rounded-pill border px-3 py-1.5 text-sm font-medium transition-colors hover:border-sage-400"
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
