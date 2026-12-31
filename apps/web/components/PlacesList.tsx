import { useEffect, useRef, useState } from "react";
import type { MapPin } from "./MyMap";
import { formatPostDate } from "./format-date";

type PlacesListProps = {
  pins: MapPin[];
  onSelect: (pin: MapPin) => void;
  onClose: () => void;
  view?: "mine" | "friends";
};

function PlaceThumbnail({ pin }: { pin: MapPin }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-night/60">
      <div
        style={{
            width: 64,
            height: 64,
            minWidth: 64,
            flexShrink: 0,
        }}
            className="flex items-center justify-center overflow-hidden rounded-lg bg-night/60"
        ></div>
      {photoFailed ? (
        <svg
          viewBox="0 0 24 24"
          className="size-6 text-white/60"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
          <circle cx="12" cy="13" r="3.2" />
        </svg>
      ) : (
        <img
          src={`/api/posts/${encodeURIComponent(pin.id)}/photo`}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setPhotoFailed(true)}
          className="h-full w-full object-cover"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            }}
        />
      )}
    </div>
  );
}

export function PlacesList({
  pins,
  onSelect,
  onClose,
  view = "mine",
}: PlacesListProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const query = search.trim().toLowerCase();

  const filteredPins = pins.filter((pin) => {
    const caption = pin.caption ?? "";
    const date = formatPostDate(pin.createdAt);

    return `${caption} ${date}`
      .toLowerCase()
      .includes(query);
  });

  return (
    <section
      aria-labelledby="places-list-title"
      className="glass absolute inset-x-0 bottom-0 z-20 flex max-h-[75svh] flex-col rounded-t-lg text-white md:inset-x-auto md:top-20 md:right-4 md:bottom-auto md:w-96 md:max-h-[calc(100svh-6rem)] md:rounded-lg"
    >
      <div className="flex items-center justify-between border-b border-white/15 p-4">
        <div>
          <h2
            id="places-list-title"
            className="text-xl font-semibold"
          >
          {view === "mine" ? "My Places" : "Friends' Places"}
          </h2>

          <p className="text-sm text-white/70">
            {pins.length} {pins.length === 1 ? "place" : "places"} explored
          </p>
        </div>

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close places list"
          className="flex size-11 items-center justify-center rounded-full text-2xl hover:bg-white/10"
        >
          ×
        </button>
      </div>

      <div className="p-4">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={
            view === "mine"
              ? "Search your places..."
              : "Search friends' places..."
          }
          aria-label={
            view === "mine"
              ? "Search your places"
              : "Search friends' places"
          }
          className="w-full rounded-lg border border-white/25 bg-white/10 px-4 py-3 text-base text-white placeholder:text-white/50"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {pins.length === 0 ? (
          <p className="p-5 text-center text-sm text-white/70">
            No places yet. Get out there!
          </p>
        ) : filteredPins.length === 0 ? (
          <p className="p-5 text-center text-sm text-white/70">
            No matching places found.
          </p>
        ) : (
          <ul className="space-y-1">
            {filteredPins.map((pin) => (
              <li key={pin.id}>
                <button
                  type="button"
                  onClick={() => onSelect(pin)}
                  className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-white/10"
                >
                  <PlaceThumbnail pin={pin} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {pin.caption?.trim() || "Untitled place"}
                    </p>

                    <time
                      dateTime={pin.createdAt}
                      className="text-sm text-white/70"
                    >
                      {formatPostDate(pin.createdAt)}
                    </time>
                  </div>

                  <span
                    aria-hidden="true"
                    className="text-xl text-white/60"
                  >
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}