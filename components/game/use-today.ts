"use client";

import { useSyncExternalStore } from "react";
import { challengeForDate, utcDay } from "@/lib/engine/daily";

export type TodayPuzzle = {
  day: string;
  puzzle: number;
  challengeId: string;
};

let cached: TodayPuzzle | null = null;

export function todayPuzzleAt(now: Date): TodayPuzzle {
  const { challenge, puzzle } = challengeForDate(now);
  return { day: utcDay(now), puzzle, challengeId: challenge.id };
}

function readToday(): TodayPuzzle {
  const next = todayPuzzleAt(new Date());
  if (!cached || cached.day !== next.day || cached.challengeId !== next.challengeId) cached = next;
  return cached;
}

function subscribe(onStoreChange: () => void) {
  let timer = 0;
  let lastDay = readToday().day;

  const refresh = () => {
    const next = readToday();
    if (next.day !== lastDay) {
      lastDay = next.day;
      onStoreChange();
    }
    scheduleMidnight();
  };
  const scheduleMidnight = () => {
    window.clearTimeout(timer);
    const now = new Date();
    const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    timer = window.setTimeout(refresh, Math.max(50, nextUtcMidnight - now.getTime() + 50));
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") refresh();
  };

  scheduleMidnight();
  window.addEventListener("focus", refresh);
  window.addEventListener("rtr:daily-refresh", refresh);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("focus", refresh);
    window.removeEventListener("rtr:daily-refresh", refresh);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export function useTodayPuzzle(): TodayPuzzle | null {
  return useSyncExternalStore(subscribe, readToday, () => null);
}
