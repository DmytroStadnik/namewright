import { useState } from "react";
import type { Store } from "../storage/store";
import { ThemeChoice } from "./ThemeChoice";

/** On small screens the links and themes fold away, and the button opens them below the title. */
export function TopBar({ store }: { store: Store | undefined }) {
  const [open, setOpen] = useState(false);

  return (
    <header>
      <h1>Namewright</h1>
      <button
        type="button"
        className="menu-button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen(!open)}
      >
        <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d={open ? "M3 3l10 10M13 3L3 13" : "M2 4h12M2 8h12M2 12h12"} />
        </svg>
      </button>
      <div id="menu" className={open ? "menu open" : "menu"}>
        <a href="/about.html">About</a>
        <a href="/credits.html">Credits</a>
        <ThemeChoice store={store} />
      </div>
    </header>
  );
}
