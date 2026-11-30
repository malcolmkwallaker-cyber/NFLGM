import type { Action, Profile, SeasonState } from "@/lib/types";

export type GameplayTutorial = NonNullable<Profile["settings"]["gameplayTutorial"]>;

export function tutorialForNewRun(current: GameplayTutorial | undefined, seasonId: string): GameplayTutorial {
  if (current?.status === "completed" || current?.status === "dismissed") return current;
  return { status: "pending", seasonId };
}

export function tutorialActionCompleted(before: SeasonState, after: SeasonState, action: Action): boolean {
  if (action.type === "cap" && action.choice === "cut") {
    return before.teams[before.teamId].roster.length > after.teams[after.teamId].roster.length;
  }
  if (action.type === "camp" && action.cutIds.length > 0) {
    return before.teams[before.teamId].roster.length > after.teams[after.teamId].roster.length;
  }
  if (action.type === "sign" || action.type === "fa-offer") {
    const playerId = action.playerId;
    const hadPlayer = before.teams[before.teamId].roster.some((player) => player.id === playerId);
    const hasPlayer = after.teams[after.teamId].roster.some((player) => player.id === playerId);
    return !hadPlayer && hasPlayer;
  }
  return false;
}
