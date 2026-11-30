import type { Phase, SeasonState } from "@/lib/types";

export type PhaseMarker = { phase: Phase; step: string };
const PHASES: Phase[] = ["intro", "staff", "cap", "fa", "trade", "draft", "camp", "regular", "playoffs", "recap", "fired"];

export function phaseNavigationMarker(season: SeasonState): PhaseMarker {
  let step = "main";
  if (season.phase === "staff") step = `hire-${season.staffStep + 1}`;
  if (season.phase === "fa") step = `wave-${season.faWave}-${season.faNegotiation?.status ?? "board"}`;
  if (season.phase === "trade") step = season.shop ? "shop-offer" : `calls-${season.tradeOffers.length}`;
  if (season.phase === "draft") step = `pick-${season.draftCursor + 1}`;
  if (season.phase === "camp") step = "cuts";
  if (season.phase === "regular") step = `week-${season.week}-${season.activeDecision?.id ?? `games-${season.results.length}`}`;
  if (season.phase === "playoffs") step = `games-${season.results.length}`;
  return { phase: season.phase, step: step.replace(/[^a-z0-9-]/gi, "-").slice(0, 80) };
}

export function phaseMarkerFromSearch(search: string): PhaseMarker | null {
  const params = new URLSearchParams(search);
  const phase = params.get("phase");
  const step = params.get("step");
  if (!phase || !PHASES.includes(phase as Phase) || !step || !/^[a-z0-9-]{1,80}$/i.test(step)) return null;
  return { phase: phase as Phase, step };
}

export function phaseMarkerUrl(marker: PhaseMarker) {
  return `/play/?phase=${encodeURIComponent(marker.phase)}&step=${encodeURIComponent(marker.step)}#game`;
}

export function samePhaseMarker(first: PhaseMarker | null, second: PhaseMarker) {
  return Boolean(first && first.phase === second.phase && first.step === second.step);
}
