"use client";

import { useSyncExternalStore } from "react";
import { HISTORIC_TURNAROUNDS } from "@/lib/data/historic-turnarounds";
import { historicScenarioForDate, historicTurnaroundRulesForDate, type HistoricTurnaroundRulesVersion } from "@/lib/engine/historic-turnaround";

export type TodayTurnaround = ReturnType<typeof historicScenarioForDate> & { day: string; rulesVersion: HistoricTurnaroundRulesVersion };

let cached: TodayTurnaround | null = null;

function readToday(): TodayTurnaround {
  if (!cached) {
    const now = new Date();
    const rulesVersion = historicTurnaroundRulesForDate(now);
    cached = { ...historicScenarioForDate(now, HISTORIC_TURNAROUNDS, rulesVersion), day: now.toISOString().slice(0, 10), rulesVersion };
  }
  return cached;
}

function subscribe() {
  return () => {};
}

export function useTodayTurnaround(): TodayTurnaround | null {
  return useSyncExternalStore(subscribe, readToday, () => null);
}
