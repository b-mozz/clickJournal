
"use client";

import { useEffect, useRef, useState } from "react";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function CreatePostForm() {
  const [caption, setCaption] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [locating, setLocating] = useState(false);
  const [visibility, setVisibility] = useState<"PRIVATE" | "FRIENDS" | "PUBLIC">("PRIVATE");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(photo);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function handlePhotoChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    setError(null);
    setSuccess(false);
    setPhoto(null);

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size === 0 || file.size > MAX_PHOTO_BYTES) {
      setError("Choose a non-empty photograph under 5 MB.");
      event.target.value = "";
      return;
    }

    setPhoto(file);
  }


  function handleCurrentLocation() {
    setError(null);
    setSuccess(false);

    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setError("Location permission denied. Enter coordinates manually.");
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setError("Your location is unavailable.");
        } else {
          setError("Finding your location took too long. Try again or enter coordinates manually.");
        }

        setLocating(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  }


const coordinatesEntered =
  latitude.trim() !== "" &&
  longitude.trim() !== "";

const validCoordinates =
  coordinatesEntered &&
  Number.isFinite(Number(latitude)) &&
  Number.isFinite(Number(longitude)) &&
  Number(latitude) >= 40.49 &&
  Number(latitude) <= 40.92 &&
  Number(longitude) >= -74.26 &&
  Number(longitude) <= -73.7;

  const isReady =
    caption.trim() !== "" &&
    photo !== null &&
    validCoordinates;

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!isReady || !photo || submitting || locating) return;

    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();

      formData.append("caption", caption.trim());
      formData.append("photo", photo);
      formData.append("latitude", latitude);
      formData.append("longitude", longitude);
      formData.append("visibility", visibility);

      const response = await fetch("/api/post", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message ?? "Unable to create post."
        );
      }

      setCaption("");
      setPhoto(null);
      setLatitude("");
      setLongitude("");
      setVisibility("PRIVATE");
      setSuccess(true);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create post. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset disabled={submitting} className="space-y-5">
        <div>
          <label htmlFor="caption" className="block font-medium">
            Caption
          </label>

          <textarea
            id="caption"
            value={caption}
            onChange={(event) => {
              setCaption(event.target.value);
              setSuccess(false);
            }}
            className="w-full rounded-lg border p-3"
            placeholder="Tell us about this place..."
            required
          />
        </div>

        <div>
          <label htmlFor="photo" className="block font-medium">
            Photograph
          </label>

          <input
            ref={fileInputRef}
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="w-full rounded-lg border border-dashed p-4"
            required
          />

          <p className="mt-2 text-sm text-gray-500">
            JPG, PNG or WebP. Maximum 5 MB.
          </p>

          {preview && (
            <img
              src={preview}
              alt="Selected photograph preview"
              className="mt-4 max-h-80 w-full rounded-lg object-contain"
            />
          )}
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Location</h2>

          <button
            type="button"
            onClick={handleCurrentLocation}
            disabled={locating || submitting}
            className="w-full rounded-full border px-5 py-3 font-medium transition-colors hover:bg-gray-100 disabled:opacity-50"
          >
            {locating
              ? "Finding your location..."
              : "Use my current location"}
          </button>

          <p className="text-sm text-gray-500">
            Use your current location or enter coordinates manually.
            Your selected location will be saved with your post.
          </p>
        </div>
        <div>
          <label htmlFor="latitude" className="block font-medium">
            Latitude
          </label>

          <input
            id="latitude"
            type="number"
            step="any"
            min="-90"
            max="90"
            value={latitude}
            disabled={locating}
            onChange={(event) => setLatitude(event.target.value)}
            className="w-full rounded-lg border p-3"
            required
          />
        </div>

        <div>
          <label htmlFor="longitude" className="block font-medium">
            Longitude
          </label>

          <input
            id="longitude"
            type="number"
            step="any"
            min="-180"
            max="180"
            value={longitude}
            disabled={locating}
            onChange={(event) => setLongitude(event.target.value)}
            className="w-full rounded-lg border p-3"
            required
          />
        </div>
        {coordinatesEntered && !validCoordinates && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            Please select a location within the supported NYC map area.
            ClickJournal currently supports New York City and its
            surrounding map area.
          </p>
        )}
        <fieldset className="space-y-3">
          <legend className="font-medium">Post visibility</legend>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
            <input
              type="radio"
              name="visibility"
              value="PRIVATE"
              checked={visibility === "PRIVATE"}
              onChange={() => setVisibility("PRIVATE")}
              className="accent-signal"
            />

            <span>
              <span className="block font-medium">Private</span>
              <span className="block text-sm opacity-70">
                Only you can access this post.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
            <input
              type="radio"
              name="visibility"
              value="FRIENDS"
              checked={visibility === "FRIENDS"}
              onChange={() => setVisibility("FRIENDS")}
              className="accent-signal"
            />

            <span>
              <span className="block font-medium">
                Friends only
              </span>
              <span className="block text-sm opacity-70">
                Only you and your accepted friends can access this post.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
            <input
              type="radio"
              name="visibility"
              value="PUBLIC"
              checked={visibility === "PUBLIC"}
              onChange={() => setVisibility("PUBLIC")}
              className="accent-signal" />
            <span>
              <span className="block font-medium">Public</span>
              <span className="block text-sm opacity-70">
                Other users can access this post.
              </span>
            </span>
          </label>
        </fieldset>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-green-700">
          Post successfully created! Return to the map to see your photo.
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || locating || !isReady}
        className="rounded-full bg-signal px-6 py-3 font-medium text-on-signal transition-colors hover:bg-signal-strong disabled:opacity-50"
      >
        {submitting ? "Uploading..." : "Create post"}
      </button>
    </form>
  );
}