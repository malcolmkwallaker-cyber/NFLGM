"use client";

import { HISTORICAL } from "@/lib/data/historical";
import { ProGate } from "@/components/game/pro-gate";
import { TeamMark } from "@/components/game/team-mark";
import { useGame } from "@/components/profile";
import { teamById } from "@/lib/data/teams";
import { CLASSIC_HISTORICAL_ROSTER_PROVENANCE } from "@/lib/data/historical-rosters";
import { classicMastery, CLASSIC_MASTERY_TIERS } from "@/lib/progression";
import { Badge } from "@/components/ui/badge";

export default function HistoricalPage() {
  const { startSeason, profile } = useGame();
  const mastery = classicMastery(profile);

  return (
    <ProGate
      title="Historical season mode"
      body="Play a season with a selected historical roster and modeled game data."
    >
      <div className="space-y-3">
        <header>
          <h1 className="font-display text-4xl tracking-wide">Pick a year that already happened</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Featured rosters use selected real player names and positions. Ages, ratings, contracts, and other game attributes
            are modeled; opponents, coaches, free agents, and draft classes are incomplete or synthetic. One season, then you are done unless you start another.
          </p>
        </header>
        <section className="rounded-xl border border-primary/30 bg-primary/5 p-4" data-testid="classic-mastery">
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Optional local mastery</p>
          <h2 className="mt-1 font-display text-2xl tracking-wide">{mastery.distinct} distinct classic setup{mastery.distinct === 1 ? "" : "s"} completed</h2>
          <p className="mt-2 text-sm text-muted-foreground">Every classic team below remains free and playable. Badges are cosmetic, stay on this device, and count only newly recorded completed Historical or Historic Turnaround setups.</p>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Classic mastery badge criteria">
            {CLASSIC_MASTERY_TIERS.map((tier) => <Badge key={tier.id} variant={mastery.distinct >= tier.required ? "default" : "outline"}>{tier.name}: {tier.required} distinct</Badge>)}
          </div>
        </section>
        {HISTORICAL.map((pack) => {
          const team = pack.teams.find((item) => item.id === pack.teamId);
          const modern = teamById(pack.teamId);
          const provenance = CLASSIC_HISTORICAL_ROSTER_PROVENANCE[pack.id];
          return (
            <section key={pack.id} className="rounded-2xl border border-white/10 bg-card p-4">
              <button type="button" data-testid={`team-card-${pack.id}`} className="flex w-full items-start gap-3 text-left" onClick={() => startSeason(pack.teamId, pack.id)}>
                <TeamMark team={team ? { ...modern, ...team } : modern} size="lg" />
                <span>
                  <span className="block font-display text-2xl tracking-wide">{pack.title}</span>
                  <span className="mt-1 block text-xs uppercase tracking-wider text-muted-foreground">{pack.capMode === "hard" ? `Cap ${pack.capLimit}M` : `Payroll guide ${pack.capLimit}M`} · {pack.weeks} weeks</span>
                  <span className="mt-1 block text-xs font-medium text-primary">Available to everyone · no badge required</span>
                  <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{pack.summary}</span>
                  <span className="mt-2 block text-xs text-muted-foreground">{provenance?.convention}</span>
                </span>
              </button>
              {provenance?.sources[0] ? <a className="mt-3 inline-block text-xs text-primary underline underline-offset-4" href={provenance.sources[0]} target="_blank" rel="noreferrer">Roster source</a> : null}
            </section>
          );
        })}
      </div>
    </ProGate>
  );
}
