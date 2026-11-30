"use client";

import { useEffect, useRef, useState } from "react";
import { capHealth, capSpace, usesSimulatedTeamBudget } from "@/lib/engine/cap";
import { FIRING_THRESHOLD } from "@/lib/engine/season";
import { formatMoney } from "@/lib/format";
import type { SeasonState } from "@/lib/types";

function Bar({ label, shortLabel, value, hint }: { label: string; shortLabel?: string; value: number; hint?: string }) {
  const tone = value >= 70 ? "bg-emerald-400" : value >= 40 ? "bg-primary" : "bg-red-400";
  return (
    <div className="min-w-0">
      <div className="flex flex-col items-center gap-0 text-[9px] uppercase tracking-wide text-muted-foreground sm:mb-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2 sm:text-[11px] sm:tracking-wider">
        <span className="sm:hidden">{shortLabel ?? label}</span>
        <span className="hidden sm:inline">{label}</span>
        <span className="font-display text-sm tracking-wide text-foreground">{Math.round(value)}</span>
      </div>
      <div
        className="hidden h-1.5 overflow-hidden rounded-full bg-white/10 sm:block"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
      >
        <div className={`h-full rounded-full ${tone} motion-safe:transition-[width] motion-safe:duration-300`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      {hint ? <p className="mt-1 hidden text-[11px] text-muted-foreground sm:block">{hint}</p> : null}
    </div>
  );
}

export function Meters({ season }: { season: SeasonState }) {
  const budgetMode = usesSimulatedTeamBudget(season);
  const health = capHealth(season);
  const space = capSpace(season);
  const owner = Math.round(season.meters.owner);
  const fans = Math.round(season.meters.fans);
  const locker = Math.round(season.meters.locker);
  const cap = Math.round(health);
  const previous = useRef({ owner, fans, locker, cap });
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const labels = { owner: "Owner", fans: "Fans", locker: "Locker", cap: budgetMode ? "Budget flexibility" : "Cap flexibility" } as const;
    const current = { owner, fans, locker, cap };
    const changes = (Object.keys(current) as Array<keyof typeof current>)
      .filter((key) => previous.current[key] !== current[key])
      .map((key) => `${labels[key]} ${previous.current[key]} to ${current[key]}`);
    if (changes.length) setAnnouncement(changes.join(". "));
    previous.current = current;
  }, [budgetMode, cap, fans, locker, owner]);
  const capHint = season.capMode === "hard" && space < -0.05
    ? `Over the hard cap by ${formatMoney(Math.abs(space))} · clear the deficit before opening the season · ${formatMoney(season.deadMoney)} current dead`
    : `${formatMoney(space)} room · ${formatMoney(season.deadMoney)} current dead${season.futureDead ? ` · ${formatMoney(season.futureDead)} pushed to next year` : ""}`;
  return (
    <div className="grid grid-cols-4 gap-1 sm:gap-3">
      <p className="sr-only" aria-live="polite" aria-atomic="true" data-testid="meter-announcement">{announcement}</p>
      <Bar
        label="Owner"
        shortLabel="Owner"
        value={season.meters.owner}
        hint={season.meters.owner >= 96
          ? `Ceiling reached · confidence stops at 96 so no job becomes risk-free · job ends at ${FIRING_THRESHOLD} or lower`
          : season.meters.owner <= 35
            ? `Hot seat · job ends at ${FIRING_THRESHOLD} or lower`
            : `Job ends at ${FIRING_THRESHOLD} or lower`}
      />
      <Bar label="Fans" shortLabel="Fans" value={season.meters.fans} />
      <Bar label="Locker" shortLabel="Locker" value={season.meters.locker} />
      <Bar
        label={budgetMode ? "Budget flexibility" : "Cap flexibility"}
        shortLabel={budgetMode ? "Budget" : "Cap"}
        value={health}
        hint={season.capMode === "payroll"
          ? `${budgetMode ? "Simulated team budget" : "Payroll guide"} · ${capHint}`
          : capHint}
      />
    </div>
  );
}
