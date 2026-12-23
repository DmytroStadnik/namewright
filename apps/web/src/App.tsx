import { GROUP_IDS } from "@namegen/core";
import { dataset } from "@namegen/data";

export function App() {
  return (
    <main>
      <h1>Fantasy name generator</h1>
      <p>
        {dataset.parts.length} parts loaded. Planned groups: {GROUP_IDS.join(", ")}.
      </p>
    </main>
  );
}
