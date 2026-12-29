import type { GroupId } from "@namegen/core";
import { MAX_GROUPS, type Controls } from "../storage/controls";
import { AVAILABLE, LABELS } from "../logic/groups";
import { addGroup, moveSlider, toPercents } from "../logic/sliders";
import { Slider } from "./Slider";

type Mix = Pick<Controls, "groups" | "percents">;

/** The linked sliders, with a button to remove each group and a menu to add one. */
export function MixFields(props: Mix & { onChange: (changes: Partial<Mix>) => void }) {
  const { groups, percents, onChange } = props;

  function remove(id: GroupId) {
    const rest = groups.filter((group) => group !== id);

    onChange({ groups: rest, percents: toPercents(percents, rest) });
  }

  return (
    <fieldset className="mix">
      <legend>Mix</legend>
      {groups.map((id) => (
        <div key={id} className="group">
          <Slider
            label={LABELS[id]}
            value={percents[id]}
            text={`${percents[id]}%`}
            onChange={(value) => onChange({ percents: moveSlider(percents, groups, id, value) })}
          />
          {groups.length > 1 && (
            <button
              type="button"
              className="remove"
              aria-label={`Remove ${LABELS[id]}`}
              onClick={() => remove(id)}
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

            onChange({ groups: [...groups, id], percents: addGroup(percents, groups, id) });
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
