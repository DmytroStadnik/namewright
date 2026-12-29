import type { CSSProperties } from "react";

/** A slider from 0 to `max`. `text` is the value as shown and read aloud. */
export function Slider(props: {
  label: string;
  value: number;
  max: number;
  step: number;
  text: string;
  onChange: (value: number) => void;
}) {
  const { label, value, max, step, text, onChange } = props;

  return (
    <label className="slider">
      <span>{label}</span>
      <output>{text}</output>
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        style={{ "--value": `${(value / max) * 100}%` } as CSSProperties}
        aria-valuetext={text}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  );
}
