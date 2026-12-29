import {
  LENGTHS,
  NAME_TYPES,
  REALISM_STAGES,
  realismStage,
  SOUNDS,
  TYPE_LABELS,
  type Controls,
} from "../storage/controls";
import { Choice } from "./Choice";
import { MixFields } from "./MixFields";
import { Slider } from "./Slider";

export function SettingsForm(props: {
  controls: Controls;
  onChange: (changes: Partial<Controls>) => void;
  onGenerate: () => void;
}) {
  const { controls, onChange, onGenerate } = props;
  const { groups, amounts, type, length, sound, realism } = controls;
  const stage = realismStage(realism);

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
        <MixFields groups={groups} amounts={amounts} onChange={onChange} />
        <Choice
          label="Type"
          options={NAME_TYPES}
          labels={TYPE_LABELS}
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
          value={stage}
          max={REALISM_STAGES.length - 1}
          step={1}
          text={REALISM_STAGES[stage]!.label}
          onChange={(value) => onChange({ realism: REALISM_STAGES[value]!.realism })}
        />
        <button type="submit" className="primary">
          Generate names
        </button>
      </div>
    </form>
  );
}
