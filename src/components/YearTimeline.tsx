"use client";

import type { CSSProperties } from "react";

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

  const nudge = (delta: number) => {
    if (disabled) return;
    onChange(Math.min(max, Math.max(min, value + delta)));
  };

  return (
    <div className={`timeline ${disabled ? "timeline--locked" : ""}`}>
      <div className="timeline__head">
        <span className="timeline__label">{label}</span>
        <span className="timeline__value" aria-live="polite">
          {formatYear(value)}
        </span>
      </div>
      <div className="timeline__rail">
        <div className="timeline__nudge-col timeline__nudge-col--left">
          <button
            type="button"
            className="timeline__nudge"
            disabled={disabled || value <= min}
            onClick={() => nudge(-100)}
            aria-label="-100"
          >
            −100
          </button>
          <button
            type="button"
            className="timeline__nudge"
            disabled={disabled || value <= min}
            onClick={() => nudge(-10)}
            aria-label="-10"
          >
            −10
          </button>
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
            style={{ "--pct": `${pct}%` } as CSSProperties}
          />
          <div className="timeline__marks" aria-hidden>
            <span>4000 BCE</span>
            <span>0</span>
            <span>1000</span>
            <span>2020</span>
          </div>
        </div>
        <div className="timeline__nudge-col timeline__nudge-col--right">
          <button
            type="button"
            className="timeline__nudge"
            disabled={disabled || value >= max}
            onClick={() => nudge(10)}
            aria-label="+10"
          >
            +10
          </button>
          <button
            type="button"
            className="timeline__nudge"
            disabled={disabled || value >= max}
            onClick={() => nudge(100)}
            aria-label="+100"
          >
            +100
          </button>
        </div>
      </div>
    </div>
  );
}
