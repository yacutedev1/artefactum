"use client";

type Props = {
  value: number;
  onChange: (year: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
  label: string;
  formatYear: (y: number) => string;
};

export default function YearTimeline({
  value,
  onChange,
  disabled,
  min = -4000,
  max = 2020,
  label,
  formatYear,
}: Props) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className={`timeline ${disabled ? "timeline--locked" : ""}`}>
      <div className="timeline__head">
        <span className="timeline__label">{label}</span>
        <span className="timeline__value">{formatYear(value)}</span>
      </div>
      <div className="timeline__track-wrap">
        <input
          type="range"
          className="timeline__range"
          min={min}
          max={max}
          step={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
          style={{ "--pct": `${pct}%` } as React.CSSProperties}
        />
        <div className="timeline__marks" aria-hidden>
          <span>4000 BCE</span>
          <span>0</span>
          <span>1000</span>
          <span>2020</span>
        </div>
      </div>
    </div>
  );
}
