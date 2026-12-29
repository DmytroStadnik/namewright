import type { Favorite } from "../storage/favorites";

export function FavoriteList(props: {
  favorites: Favorite[];
  onCopy: (text: string) => void;
  onCopyAll: () => void;
  onRemove: (text: string) => void;
}) {
  const { favorites, onCopy, onCopyAll, onRemove } = props;

  return (
    <>
      <div className="bar">
        {favorites.length === 0 ? (
          <span>Star a name to save it in this browser.</span>
        ) : (
          <>
            <span>Clearing browser data deletes these.</span>
            <button type="button" className="quiet" onClick={onCopyAll}>
              Copy all
            </button>
          </>
        )}
      </div>
      <ul>
        {favorites.map(({ id, text }) => (
          <li key={id} className="row">
            <span className="name">{text}</span>
            <button
              type="button"
              className="quiet"
              aria-label={`Copy ${text}`}
              onClick={() => onCopy(text)}
            >
              Copy
            </button>
            <button
              type="button"
              className="quiet"
              aria-label={`Remove ${text}`}
              onClick={() => onRemove(text)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
