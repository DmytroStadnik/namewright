import { LENGTHS, NAME_TYPES, SOUNDS, type Controls } from "../storage/controls";
import { Choice } from "./Choice";
import { MixFields } from "./MixFields";
import { Slider } from "./Slider";

function realismLabel(realism: number): string {
  if (realism <= 33) {
    return "strange";
  }

  return realism <= 66 ? "believable" : "close to real";
}

export function SettingsForm(props: {
  controls: Controls;
  onChange: (changes: Partial<Controls>) => void;
  onGenerate: () => void;
}) {
  const { controls, onChange, onGenerate } = props;
  const { groups, percents, type, length, sound, realism } = controls;

  return (
    <form
      className="window controls"
      onSubmit={(event) => {
        event.preventDefault();
        onGenerate();
      }}
    >
      <h2 className="title">Settings</h2>
      <div className="fields">
        <MixFields groups={groups} percents={percents} onChange={onChange} />
        <Choice
          label="Type"
          options={NAME_TYPES}
          value={type}
          onChange={(value) => onChange({ type: value })}
        />
        <Choice
          label="Length"
          options={LENGTHS}
          value={length}
          onChange={(value) => onChange({ length: value })}
        />
        <Choice
          label="Sound"
          options={SOUNDS}
          value={sound}
          onChange={(value) => onChange({ sound: value })}
          disabled={type !== "character"}
        />
        <Slider
          label="Realism"
          value={realism}
          text={realismLabel(realism)}
          onChange={(value) => onChange({ realism: value })}
        />
        <button type="submit" className="primary">
          Generate names
        </button>
      </div>
    </form>
  );
}
