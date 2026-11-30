import { teamById, teamLabel } from "@/lib/data/teams";
import type { GameResult, SeasonState } from "@/lib/types";

export type SeasonReport = {
  biggestWin: string | null;
  biggestLoss: string | null;
  freeAgentSignings: string[];
  draftSelections: string[];
};

function userResult(season: SeasonState, game: GameResult) {
  const home = game.home === season.teamId;
  const opponentId = home ? game.away : game.home;
  const scored = home ? game.homeScore : game.awayScore;
  const allowed = home ? game.awayScore : game.homeScore;
  return { game, opponentId, scored, allowed, margin: scored - allowed };
}

function resultLine(season: SeasonState, result: ReturnType<typeof userResult>): string {
  const opponent = teamLabel(teamById(result.opponentId, season.directory));
  return `Week ${result.game.week}: ${result.scored}–${result.allowed} ${result.margin > 0 ? "over" : "against"} ${opponent}`;
}

export function seasonReport(season: SeasonState): SeasonReport {
  const regular = season.results
    .filter((game) => game.round === "regular" && (game.home === season.teamId || game.away === season.teamId))
    .map((game) => userResult(season, game));
  const wins = regular.filter((result) => result.margin > 0).sort((a, b) => b.margin - a.margin || a.game.week - b.game.week);
  const losses = regular.filter((result) => result.margin < 0).sort((a, b) => a.margin - b.margin || a.game.week - b.game.week);
  return {
    biggestWin: wins[0] ? resultLine(season, wins[0]) : null,
    biggestLoss: losses[0] ? resultLine(season, losses[0]) : null,
    freeAgentSignings: season.decisions.filter((decision) => decision.title === "Free agency" && decision.log.startsWith("Signed ")).map((decision) => decision.log),
    draftSelections: season.decisions.filter((decision) => decision.title === "Draft" && /^Round \d+:/.test(decision.log)).map((decision) => decision.log),
  };
}
