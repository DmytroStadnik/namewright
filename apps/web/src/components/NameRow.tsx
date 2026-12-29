import type { GeneratedName, LockedPart } from "@namegen/core";
import { isLocked } from "../logic/locks";

/** One name. Each part is a button that locks it. */
export function NameRow(props: {
  name: GeneratedName;
  locked: LockedPart[];
  starred: boolean;
  onLock: (part: LockedPart) => void;
  onCopy: () => void;
  onStar: () => void;
}) {
  const { name, locked, starred, onLock, onCopy, onStar } = props;

  return (
    <li className="row">
      <span className="name" role="group" aria-label={name.text}>
        {name.segments.map(({ text, part }) => {
          // The lock keeps the part as it was before repair.
          const lock = { index: part, text: name.parts[part]! };

          return (
            <button
              key={part}
              type="button"
              className="part"
              aria-pressed={isLocked(locked, lock)}
              aria-label={`Lock ${lock.text.trim()}`}
              onClick={() => onLock(lock)}
            >
              {text}
            </button>
          );
        })}
      </span>
      <button type="button" className="quiet" aria-label={`Copy ${name.text}`} onClick={onCopy}>
        Copy
      </button>
      <button
        type="button"
        className="star"
        aria-pressed={starred}
        aria-label={`Favorite ${name.text}`}
        onClick={onStar}
      >
        {starred ? "★" : "☆"}
      </button>
    </li>
  );
}
