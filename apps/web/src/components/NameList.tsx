import type { GeneratedName, LockedPart } from "@namegen/core";
import { NameRow } from "./NameRow";

/** The generated names, under a bar with the locked parts. */
export function NameList(props: {
  names: GeneratedName[];
  locked: LockedPart[];
  isFavorite: (text: string) => boolean;
  onLock: (part: LockedPart) => void;
  onCopy: (text: string) => void;
  onStar: (text: string) => void;
}) {
  const { names, locked, isFavorite, onLock, onCopy, onStar } = props;

  return (
    <>
      <div className="bar">
        {locked.length === 0 ? (
          <span>Tap part of a name to keep it in the next list.</span>
        ) : (
          <>
            <span>Keeping</span>
            {locked.map((lock) => (
              <button
                key={lock.index}
                type="button"
                className="chip"
                aria-label={`Unlock ${lock.text.trim()}`}
                onClick={() => onLock(lock)}
              >
                {lock.text} <span aria-hidden="true">×</span>
              </button>
            ))}
          </>
        )}
      </div>
      {names.length === 0 ? (
        <p className="empty">
          No names fit these settings. Unlock a part, or move the mix closer to it.
        </p>
      ) : (
        <ul>
          {names.map((name) => (
            <NameRow
              key={name.text}
              name={name}
              locked={locked}
              starred={isFavorite(name.text)}
              onLock={onLock}
              onCopy={() => onCopy(name.text)}
              onStar={() => onStar(name.text)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
