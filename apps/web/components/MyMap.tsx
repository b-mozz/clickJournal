"use client";

// NYC map of the current user's posts. Pins are DOM <button> markers so they
// are keyboard-focusable. Spec: docs/specs/map/my-map.md
import Link from "next/link";
import { PlacesList } from "./PlacesList";
import { FriendsPanel } from "./FriendsPanel";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as MaplibreMap, Marker as MaplibreMarker } from "maplibre-gl";
import { PostCard } from "./PostCard";
import { formatPostDate } from "./format-date";
import { applyMapTheme } from "./map-theme";



export type MapPin = {
  id: string;
  caption: string | null;
  latitude: number;
  longitude: number;
  createdAt: string;
  isOwner?: boolean;
  authorName?: string;
  visibility?: "PUBLIC" | "FRIENDS";
};

type Bounds = { west: number; south: number; east: number; north: number };

// One base style, repainted by applyMapTheme (same in light and dark mode).
const BASE_STYLE = "https://tiles.openfreemap.org/styles/positron";
const WORKER_PATH = "/maplibre-worker.mjs";

// MapLibre positions a marker by writing `transform` on the marker element, so
// that element (the 44px hit target) must never set transform itself. Only the
// inner frame scales on hover, focus, or while its card is open.
const PIN_BUTTON_CLASS = "group flex size-11 cursor-pointer items-center justify-center rounded-sm";
// A 40px photo frame: white border, crisp shadow, ice tile behind the photo
// (which is all that shows if the photo is missing).
const PIN_FRAME_CLASS =
  "flex size-10 items-center justify-center overflow-hidden rounded-sm border-2 border-white bg-ice shadow-[0_2px_8px_rgb(11_21_32/0.5)] transition-transform duration-150 group-hover:scale-125 group-focus-visible:scale-125 group-aria-pressed:scale-150 motion-reduce:transition-none";

function cameraMark(): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "size-4 text-night/50");
  svg.innerHTML =
    '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 8h3l2-2.5h6L17 8h3v11H4z"/>' +
    '<circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>';
  return svg;
}



export function MyMap({
  pins: myPins,
  friendPins = [],
  bounds,
  signOutAction,
}: {
  pins: MapPin[];
  friendPins?: MapPin[];
  bounds: Bounds;
  signOutAction?: () => Promise<void>;
}) {
  const [mapView, setMapView] =
    useState<"mine" | "friends">("mine");

  const pins =
    mapView === "mine" ? myPins : friendPins;
  const containerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const pinEls = useRef(new Map<string, HTMLButtonElement>());
  const mapRef = useRef<MaplibreMap | null>(null);
  const locationMarkerRef = useRef<MaplibreMarker | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const hasCenteredOnLocationRef = useRef(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const friendsButtonRef = useRef<HTMLButtonElement>(null);
  const placesButtonRef = useRef<HTMLButtonElement>(null);
  const [mapReady, setMapReady] = useState(false);
  const [consentOpen, setConsentOpen] = useState(true);
  const [locationStatus, setLocationStatus] = useState<"idle" | "tracking">("idle");
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const consentDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = consentDialogRef.current;
    if (!dialog) return;
    if (consentOpen && !dialog.open) dialog.showModal();
    if (!consentOpen && dialog.open) dialog.close();
  }, [consentOpen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: MaplibreMap | null = null;
    let cancelled = false;

    // Import on the client only: maplibre needs window and WebGL.
    import("maplibre-gl").then((maplibregl) => {
      if (cancelled) return;
      // Same-origin worker; see app/maplibre-worker.mjs/route.ts.
      if (!maplibregl.getWorkerUrl().endsWith(WORKER_PATH)) {
        maplibregl.setWorkerUrl(new URL(WORKER_PATH, window.location.origin).href);
      }
      const box: [[number, number], [number, number]] = [
        [bounds.west, bounds.south],
        [bounds.east, bounds.north],
      ];
      const m = new maplibregl.Map({
        container,
        style: BASE_STYLE,
        bounds: box,
        maxBounds: box,
        attributionControl: { compact: true },
      });
      map = m;
      mapRef.current = m;
      setMapReady(true);
      m.on("style.load", () => applyMapTheme(m));
      m.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right"
      );

      m.getContainer()
        .querySelector<HTMLElement>(".maplibregl-ctrl-top-right")
        ?.classList.add("mt-32", "md:mt-0");
      const locationEl = document.createElement("div");
      locationEl.className = "flex size-11 items-center justify-center";
      locationEl.setAttribute("role", "img");
      locationEl.setAttribute("aria-label", "Your current location");
      locationEl.hidden = true;
      const locationDot = document.createElement("span");
      locationDot.className =
        "size-5 rounded-full border-[3px] border-white bg-signal shadow-[0_1px_8px_rgb(0_0_0/0.65)]";
      locationEl.appendChild(locationDot);
      locationMarkerRef.current = new maplibregl.Marker({
        element: locationEl,
        anchor: "center",
      })
        .setLngLat([0, 0])
        .addTo(m);

      for (const pin of pins) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = PIN_BUTTON_CLASS;
        const frame = document.createElement("span");
        frame.className = PIN_FRAME_CLASS;
        const img = document.createElement("img");
        img.src = `/api/posts/${encodeURIComponent(pin.id)}/photo`;
        img.alt = ""; // the button's aria-label names the pin
        img.loading = "lazy";
        img.decoding = "async";
        img.className = "size-full object-cover";
        // No photo: an empty ice frame with a small camera mark, so it reads as
        // "no photo" rather than a rendering glitch.
        img.addEventListener("error", () => img.replaceWith(cameraMark()), { once: true });
        frame.appendChild(img);
        el.appendChild(frame);
        el.setAttribute("aria-label", `Post from ${formatPostDate(pin.createdAt)}`);
        el.setAttribute("aria-pressed", "false");
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setPlacesOpen(false);
          setFriendsOpen(false);
          openerRef.current = el;
          setSelectedId(pin.id);
        });
        pinEls.current.set(pin.id, el);
        new maplibregl.Marker({ element: el }).setLngLat([pin.longitude, pin.latitude]).addTo(m);
      }

      if (pins.length > 0) {
        const fit = new maplibregl.LngLatBounds();
        for (const p of pins) fit.extend([p.longitude, p.latitude]);
        m.fitBounds(fit, { padding: 80, maxZoom: 15, animate: false });
      }
    });

    return () => {
      cancelled = true;
      pinEls.current.clear();
      mapRef.current = null;
      locationMarkerRef.current = null;
      setMapReady(false);
      map?.remove();
    };
  }, [pins, bounds]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = locationMarkerRef.current;
    if (!map || !marker) return;

    if (!location) {
      marker.getElement().hidden = true;
      return;
    }

    map.setMaxBounds(null);
    marker.setLngLat([location.longitude, location.latitude]);
    marker.getElement().hidden = false;
    if (!hasCenteredOnLocationRef.current) {
      hasCenteredOnLocationRef.current = true;
      map.flyTo({
        center: [location.longitude, location.latitude],
        zoom: 14,
      });
    }
  }, [location, mapReady]);

  // Reflect the open card on its pin.
  useEffect(() => {
    for (const [id, el] of pinEls.current) {
      el.setAttribute("aria-pressed", String(id === selectedId));
      el.style.zIndex = id === selectedId ? "1" : ""; // open pin sits above its neighbors
    }
  }, [selectedId]);

  const selected = pins.find((p) => p.id === selectedId) ?? null;

  const closeCard = useCallback(() => {
    setSelectedId(null);
    openerRef.current?.focus();
  }, []);

  const togglePlaces = useCallback(() => {
    setSelectedId(null);
    setFriendsOpen(false);
    setPlacesOpen((open) => !open);
  }, []);

  const toggleFriends = useCallback(() => {
    setSelectedId(null);
    setPlacesOpen(false);
    setFriendsOpen((open) => !open);
  }, []);

  const closeFriends = useCallback(() => {
    setFriendsOpen(false);
    friendsButtonRef.current?.focus();
  }, []);

  const closePlaces = useCallback(() => {
    setPlacesOpen(false);
    placesButtonRef.current?.focus();
  }, []);

  const selectPlace = useCallback((pin: MapPin) => {
    setPlacesOpen(false);

    openerRef.current = placesButtonRef.current;

    // Prevent a pending first location fix from overriding this selection.
    hasCenteredOnLocationRef.current = true;

    setSelectedId(pin.id);

    mapRef.current?.flyTo({
      center: [pin.longitude, pin.latitude],
      zoom: Math.max(mapRef.current.getZoom(), 16),
      essential: false,
    });
  }, []);

  const stopTracking = useCallback((message: string | null = null) => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    hasCenteredOnLocationRef.current = false;
    setLocation(null);
    setLocationStatus("idle");
    setLocationMessage(message);
  }, []);

  const startTracking = useCallback(() => {
    setConsentOpen(false);
    setLocationMessage(null);

    if (!navigator.geolocation) {
      setLocationStatus("idle");
      setLocationMessage("Location is not available in this browser.");
      return;
    }

    setLocationStatus("tracking");
    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocationMessage(null);
        },
        (error) => {
          const message =
            error.code === error.PERMISSION_DENIED
              ? "Location access was denied. Check your browser permissions to try again."
              : error.code === error.POSITION_UNAVAILABLE
                ? "Your location is unavailable right now. Try again in a moment."
                : "Finding your location took too long. Try again.";
          stopTracking(message);
        },
        { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 },
      );
    } catch {
      stopTracking("Your browser couldn't access your location. Check permissions and try again.");
    }
  }, [stopTracking]);

  useEffect(
    () => () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation?.clearWatch(watchIdRef.current);
      }
    },
    [],
  );

  const centerOnLocation = useCallback(() => {
    if (!location || !mapRef.current) return;
    mapRef.current.flyTo({
      center: [location.longitude, location.latitude],
      zoom: Math.max(mapRef.current.getZoom(), 14),
    });
  }, [location]);

  return (
    <>

<header className="glass absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full p-1 text-sm">
  <Link
    href="/"
    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-medium uppercase tracking-[0.1em] hover:bg-white/10 sm:px-3"
  >
    <img
      src="/logo.svg"
      alt=""
      width={26}
      height={26}
      className="size-6 shrink-0 rounded-lg"
    />
    <span>ClickJournal</span>
  </Link>

  <span aria-hidden="true" className="h-4 w-px bg-white/25" />

  <button
    ref={placesButtonRef}
    type="button"
    onClick={togglePlaces}
    aria-expanded={placesOpen}
    aria-label={
      mapView === "mine"
        ? "Open My Places list"
        : "Open Friends' Places list"
    }
    className="flex min-h-11 items-center justify-center gap-1 rounded-full px-2 text-white/80 hover:bg-white/10 sm:px-3"
  >
    <span>{pins.length}</span>

    <span className="hidden sm:inline">
      {pins.length === 1 ? "place" : "places"}
    </span>

    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className={`size-4 transition-transform ${
        placesOpen ? "rotate-180" : ""
      }`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  </button>

  <span aria-hidden="true" className="h-4 w-px bg-white/25" />

  <button
    ref={friendsButtonRef}
    type="button"
    onClick={toggleFriends}
    aria-label="Friends"
    title="Friends"
    aria-expanded={friendsOpen}
    className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2 text-white/80 hover:bg-white/10 sm:px-3"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>

    <span className="hidden sm:inline">Friends</span>
  </button>

  {signOutAction && (
    <>
      <span aria-hidden="true" className="h-4 w-px bg-white/25" />

      <form action={signOutAction}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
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
            <path d="M10 17l5-5-5-5M15 12H3M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
        </button>
      </form>
    </>
  )}
</header>

      <div className="glass absolute top-20 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full p-1 text-sm">
        <button
          type="button"
          aria-pressed={mapView === "mine"}
          onClick={() => {
            setSelectedId(null);
            setPlacesOpen(false);
            setFriendsOpen(false);
            setMapView("mine");
          }}
          className={`min-h-11 rounded-full px-4 font-medium transition-colors ${
            mapView === "mine"
              ? "bg-signal text-white"
              : "text-white/80 hover:bg-white/10"
          }`}
        >
          My Places
        </button>

        <button
          type="button"
          aria-pressed={mapView === "friends"}
          onClick={() => {
            setSelectedId(null);
            setPlacesOpen(false);
            setFriendsOpen(false);
            setMapView("friends");
          }}
          className={`min-h-11 rounded-full px-4 font-medium transition-colors ${
            mapView === "friends"
              ? "bg-signal text-white"
              : "text-white/80 hover:bg-white/10"
          }`}
        >
          Friends&apos; Places
        </button>
      </div>
      {/* MapLibre sets position:relative on its container, so it gets an inner
          div that fills a positioned wrapper instead of being positioned itself. */}
      <div className="absolute inset-0 bg-paper">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      {pins.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4">
          <p className="rounded-lg bg-paper/90 px-6 py-4 text-center text-2xl font-semibold tracking-[-0.02em] text-ink shadow-md">
            {mapView === "mine"
            ? "No places yet. Get out there."
            : "No shared memories from friends yet."}
          </p>
        </div>
      )}
      <div
  className="glass absolute bottom-16 left-4 z-10 flex max-w-[calc(100%-2rem)] flex-col items-center gap-1 rounded-xl p-2 text-sm md:right-4 md:bottom-4 md:left-auto md:flex-row md:gap-2 md:px-4"
  style={{
    display: placesOpen || friendsOpen || selected ? "none" : undefined,
  }}
>
        <p aria-live="polite">
          {locationMessage ??
            (locationStatus === "tracking"
              ? location
                ? "Location on"
                : "Finding your location..."
              : "")}
        </p>
        {locationStatus === "tracking" && location ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={centerOnLocation}
              className="min-h-11 rounded-md px-3 font-medium hover:bg-white/10"
            >
              Center on me
            </button>
            <button
              type="button"
              onClick={() => stopTracking("Location sharing stopped.")}
              className="min-h-11 rounded-md px-3 font-medium hover:bg-white/10"
            >
              Stop sharing
            </button>
          </div>
        ) : locationStatus === "tracking" ? (
          <button
            type="button"
            onClick={() => stopTracking("Location sharing stopped.")}
            className="min-h-11 rounded-md px-3 font-medium hover:bg-white/10"
          >
            Stop sharing
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConsentOpen(true)}
            aria-label="Share location"
            title="Share location"
            className="flex size-11 items-center justify-center rounded-full hover:bg-white/10 md:w-auto md:gap-2 md:px-3"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-6"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.5" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>

            <span className="hidden md:inline">
              Share location
            </span>
          </button>
        )}
      </div>

      <dialog
        ref={consentDialogRef}
        aria-labelledby="location-consent-title"
        aria-describedby="location-consent-description"
        onCancel={(event) => {
          event.preventDefault();
          setConsentOpen(false);
        }}
        className="glass m-auto w-[min(90vw,28rem)] rounded-lg p-6 text-white backdrop:bg-black/50"
      >
        <h2 id="location-consent-title" className="text-xl font-semibold">
          Share your location?
        </h2>
        <p id="location-consent-description" className="mt-2 text-sm text-white/80">
          Your location is used only while this map is open and is not saved by ClickJournal. The
          map provider receives requests for the area shown.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => setConsentOpen(false)}
            className="min-h-11 rounded-md px-4 font-medium hover:bg-white/10"
          >
            No
          </button>
          <button
            type="button"
            onClick={startTracking}
            className="min-h-11 rounded-md bg-signal px-5 font-medium text-on-signal hover:bg-signal-strong"
          >
            Yes
          </button>
        </div>
      </dialog>
      {!placesOpen && !friendsOpen && !selected && (
        <Link
          href="/create-post"
          className="absolute bottom-16 md:bottom-24 right-4 z-10 flex min-h-11 items-center gap-2 rounded-full bg-signal px-5 py-3 font-medium text-on-signal shadow-lg transition-colors hover:bg-signal-strong"
        >
          <span aria-hidden="true" className="text-xl">+</span>
          Create post
        </Link>
      )}
      {placesOpen && (
        <PlacesList
          pins={pins}
          onSelect={selectPlace}
          onClose={closePlaces}
          view={mapView}
        />
      )}
      {friendsOpen && (
        <FriendsPanel onClose={closeFriends} />
      )}
      {selected && <PostCard key={selected.id} pin={selected} onClose={closeCard} />}
    </>
  );
}
