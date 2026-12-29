import type { GroupId } from "@namegen/core";
import { MAX_GROUPS, type Controls } from "../storage/controls";
import { AVAILABLE, LABELS } from "../logic/groups";
import { NEW_AMOUNT, toMix } from "../logic/sliders";
import { Slider } from "./Slider";

type Mix = Pick<Controls, "groups" | "amounts">;

/**
 * A slider per group, with a button to remove it, and a menu to add another. The number above
 * a slider is the group's share of the mix, not where the slider stands.
 */
export function MixFields(props: Mix & { onChange: (changes: Partial<Mix>) => void }) {
  const { groups, amounts, onChange } = props;
  const mix = toMix(amounts, groups);

  return (
    <fieldset className="mix">
      <legend>Mix</legend>
      {groups.map((id) => (
        <div key={id} className="group">
          <Slider
            label={LABELS[id]}
            value={amounts[id] ?? 0}
            max={1}
            step={0.01}
            text={`${Math.round(mix[id] * 100)}%`}
            onChange={(value) => onChange({ amounts: { ...amounts, [id]: value } })}
          />
          {groups.length > 1 && (
            <button
              type="button"
              className="remove"
              aria-label={`Remove ${LABELS[id]}`}
              onClick={() => onChange({ groups: groups.filter((group) => group !== id) })}
            >
              ×
            </button>
          )}
        </div>
      ))}
      {groups.length < MAX_GROUPS && (
        <select
          className="add"
          aria-label="Add a group"
          value=""
          onChange={(event) => {
            const id = event.target.value as GroupId;

            onChange({ groups: [...groups, id], amounts: { ...amounts, [id]: NEW_AMOUNT } });
          }}
        >
          <option value="" disabled>
            Add a group
          </option>
          {AVAILABLE.filter((id) => !groups.includes(id)).map((id) => (
            <option key={id} value={id}>
              {LABELS[id]}
            </option>
          ))}
        </select>
      )}
    </fieldset>
  );
}
