"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { phaseMarkerFromSearch, phaseMarkerUrl, samePhaseMarker, type PhaseMarker } from "@/lib/phase-navigation";

const LOCATION_EVENT = "rtr-phase-location";

function subscribeLocation(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener(LOCATION_EVENT, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(LOCATION_EVENT, listener);
  };
}

function locationSnapshot() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function PhaseNavigation({ marker, currentLabel }: { marker: PhaseMarker; currentLabel: string }) {
  const location = useSyncExternalStore(subscribeLocation, locationSnapshot, () => "/play/#game");
  const lastGameMarker = useRef(marker);
  const mounted = useRef(false);

  useEffect(() => {
    const requested = phaseMarkerFromSearch(window.location.search);
    if (!mounted.current) {
      mounted.current = true;
      lastGameMarker.current = marker;
      if (!requested) window.history.replaceState(null, "", phaseMarkerUrl(marker));
      window.dispatchEvent(new Event(LOCATION_EVENT));
      return;
    }
    if (samePhaseMarker(lastGameMarker.current, marker)) return;
    lastGameMarker.current = marker;
    window.history.pushState(null, "", phaseMarkerUrl(marker));
    window.dispatchEvent(new Event(LOCATION_EVENT));
  }, [marker]);

  const requested = phaseMarkerFromSearch(location.includes("?") ? `?${location.split("?")[1]?.split("#")[0] ?? ""}` : "");
  if (!requested || samePhaseMarker(requested, marker)) return null;

  return (
    <aside className="rounded-xl border border-amber-300/40 bg-amber-300/10 p-3 text-sm" data-testid="stale-phase-marker" role="status">
      <p><strong>Navigation marker:</strong> {requested.phase} · {requested.step}. Your live save remains at {currentLabel}; Back and deep links never replay or undo a game action.</p>
      <Button type="button" variant="outline" className="mt-2" onClick={() => {
        window.history.replaceState(null, "", phaseMarkerUrl(marker));
        window.dispatchEvent(new Event(LOCATION_EVENT));
      }}>Return to current phase</Button>
    </aside>
  );
}
