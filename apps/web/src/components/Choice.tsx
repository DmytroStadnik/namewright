import type { ReactNode } from "react";

/** A row of buttons of which one is chosen. */
export function Choice<T extends string>(props: {
  label: string;
  options: readonly T[];
  /** Texts to show in place of the options themselves. */
  labels?: Record<T, string>;
  /** Pictures to show in place of the texts, which stay as tooltips and for screen readers. */
  icons?: Record<T, ReactNode>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const { label, options, labels, icons, value, onChange, disabled } = props;

  const textOf = (option: T) => labels?.[option] ?? option;

  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>{label}</legend>
      <div className="options">
        {options.map((option) => (
          <label key={option} title={icons && textOf(option)}>
            <input
              type="radio"
              name={label}
              aria-label={icons && textOf(option)}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <span>{icons?.[option] ?? textOf(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
