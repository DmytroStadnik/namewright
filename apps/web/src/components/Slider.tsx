import type { CSSProperties } from "react";

/** A slider from 0 to 100. `text` is the value as shown and read aloud. */
export function Slider(props: {
  label: string;
  value: number;
  text: string;
  onChange: (value: number) => void;
}) {
  const { label, value, text, onChange } = props;

  return (
    <label className="slider">
      <span>{label}</span>
      <output>{text}</output>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        style={{ "--value": `${value}%` } as CSSProperties}
        aria-valuetext={text}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  );
}
