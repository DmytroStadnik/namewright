/** A row of buttons of which one is chosen. */
export function Choice<T extends string>(props: {
  label: string;
  options: readonly T[];
  /** Texts to show in place of the options themselves. */
  labels?: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const { label, options, labels, value, onChange, disabled } = props;

  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>{label}</legend>
      <div className="options">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={label}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <span>{labels?.[option] ?? option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
