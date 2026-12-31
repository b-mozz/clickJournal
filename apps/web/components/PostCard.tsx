
// Post card: photograph, caption, author, likes and owner-only deletion.
// Spec: docs/specs/map/my-map.md

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LikeButton } from "./LikeButton";
import type { MapPin } from "./MyMap";
import { formatPostDate } from "./format-date";

export function PostCard({
  pin,
  onClose,
}: {
  pin: MapPin;
  onClose: () => void;
}) {
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);

  const [photoFailed, setPhotoFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const date = formatPostDate(pin.createdAt);

  async function handleDelete() {
    if (pin.isOwner !== true || deleting) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(
        `/api/posts/${encodeURIComponent(pin.id)}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Unable to delete this post.");
      }

      onClose();
      router.refresh();
    } catch {
      setDeleteError(
        "Unable to delete this post. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      aria-label={`Post from ${date}`}
      className="absolute inset-x-0 bottom-0 glass rounded-t-lg md:inset-x-auto md:top-20 md:right-4 md:bottom-auto md:w-96 md:rounded-lg"
      style={{
        maxHeight: "65svh",
        zIndex: 30,
        overflowY: "auto",
      }}
    >
      <div
        className="relative w-full bg-night/60"
        style={{
          height: "min(35svh, 320px)",
        }}
      >
        {photoFailed ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
            Photo unavailable
          </p>
        ) : (
          <img
            src={`/api/posts/${encodeURIComponent(pin.id)}/photo`}
            alt={pin.caption ?? `Photo from ${date}`}
            className="h-full w-full object-cover"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
            onError={() => setPhotoFailed(true)}
          />
        )}

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close post"
          className="absolute top-2 right-2 z-10 flex size-11 items-center justify-center rounded-full bg-black/70 text-2xl text-white shadow-lg hover:bg-black/90"
        >
          ×
        </button>
      </div>

      <div className="space-y-3 p-5">
        {!pin.isOwner && pin.authorName && (
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 font-semibold">
              {pin.authorName.charAt(0).toUpperCase()}
            </div>

            <div>
              <p className="font-medium">
                {pin.authorName}
              </p>

              <p className="text-xs text-white/70">
                {pin.visibility === "FRIENDS"
                  ? "Friends only"
                  : "Public post"}
              </p>
            </div>
          </div>
        )}

        {pin.caption && (
          <p className="text-lg leading-snug">
            {pin.caption}
          </p>
        )}

        <p className="text-sm text-white/80">
          <time dateTime={pin.createdAt}>{date}</time>
        </p>

        <LikeButton postId={pin.id} />

        {pin.isOwner === true && (
          <div className="space-y-3 border-t border-white/15 pt-3">
            {confirmDelete ? (
              <>
                <p className="font-medium">
                  Delete this post?
                </p>

                <p className="text-sm text-white/70">
                  This post will be removed from your map
                  and will no longer be accessible to other users.
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      setConfirmDelete(false);
                      setDeleteError(null);
                    }}
                    className="min-h-11 flex-1 rounded-lg border border-white/30 px-3 hover:bg-white/10"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="min-h-11 flex-1 rounded-lg bg-signal px-3 font-medium text-white disabled:opacity-50"
                  >
                    {deleting ? "Deleting..." : "Delete post"}
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-signal-soft hover:bg-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5"
                  aria-hidden="true"
                >
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 10v6M14 10v6" />
                </svg>

                Delete post
              </button>
            )}

            {deleteError && (
              <p role="alert" className="text-sm text-signal-soft">
                {deleteError}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}