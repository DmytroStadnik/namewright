import type { ReactNode } from "react";
import type { Theme } from "../storage/theme";

function icon(shapes: ReactNode) {
  return (
    <svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
      {shapes}
    </svg>
  );
}

/** Half light and half dark, a sun and a moon. */
export const THEME_ICONS: Record<Theme, ReactNode> = {
  auto: icon(
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" />
    </>,
  ),
  light: icon(
    <>
      <circle cx="8" cy="8" r="2.75" fill="currentColor" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M3 13l1.5-1.5M11.5 4.5L13 3" />
    </>,
  ),
  dark: icon(<path d="M6.5 2a6 6 0 1 0 7.5 7.5A5 5 0 0 1 6.5 2z" fill="currentColor" />),
};
