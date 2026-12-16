import rosterFile from "@/lib/data/rosters.json";
import { TEAMS, teamById, teamLabel } from "@/lib/data/teams";
import { historicalById } from "@/lib/data/historical";
import { staffMarket } from "@/lib/data/staff";
import { FICTIONAL_FIRST_NAMES, FICTIONAL_LAST_NAMES } from "@/lib/data/fictional-names";
import { capHealth, capSpace, committedPayroll, financialLimitLabel, marketAsk, offerYears, payroll, salaryScale } from "@/lib/engine/cap";
import { makeHeadlines, resultHeadlines } from "@/lib/engine/headlines";
import { recordUserPlayerStats } from "@/lib/engine/player-stats";
import { effectiveOvr, rotationSlots, teamRatings } from "@/lib/engine/ratings";
import { buildSchedule } from "@/lib/engine/schedule";
import { clamp, hashSeed, makeRng, shuffle } from "@/lib/engine/rng";
import { articleFor, formatContractYears, formatMoney, formatPlayoffRound } from "@/lib/format";
import { gmSubject, normalizeGmName } from "@/lib/gm-name";
import type {
  Action,
  BuyTradeProposal,
  Choice,
  Conf,
  Decision,
  DraftPick,
  GameResult,
  Identity,
  Player,
  PlayoffRound,
  PlayoffState,
  Pos,
  Prospect,
  SeasonState,
  StaffMember,
  StaffRole,
  TeamInfo,
  TeamSeason,
  TradeOffer,
} from "@/lib/types";

const ROSTERS = rosterFile as {
  capAssumption: number;
  teams: Record<string, { dead: number; players: Player[] }>;
};

export const LEAGUE_YEAR = 2027;
export const PROJECTED_CAP = 322;
export const MIN_ROSTER = 22;
export const FIRING_THRESHOLD = 20;
const OUTSIDE_BOARD_SIZE = 6;

const OWNERS = [
  "Dana Crowe",
  "Ellis Ward",
  "Priya Shah",
  "Marcus Bell",
  "Helen Cho",
  "Owen Briggs",
  "Lila Hart",
  "Chris Adelman",
  "Noor Hassan",
  "Sam Ivers",
];

const PRIORITIES = ["win", "youth", "stars", "fiscal", "culture"] as const;

const FIRSTS = FICTIONAL_FIRST_NAMES;
const LASTS = FICTIONAL_LAST_NAMES;
const COLLEGES = ["Georgia", "Ohio State", "Alabama", "Michigan", "Oregon", "Texas", "Penn State", "LSU", "Notre Dame", "Clemson", "USC", "Florida", "Iowa", "Utah", "Washington"];
const POS_CYCLE: Pos[] = ["QB", "EDGE", "WR", "OL", "CB", "DL", "RB", "LB", "TE", "S", "WR", "OL", "CB", "EDGE"];

const ROLES: StaffRole[] = ["hc", "oc", "dc", "scout"];
export const STAFF_BUDGET_LIMIT = 10;
export const STAFF_BUDGET_FIT_VERSION = "staff-budget-fit-v1";

export function usesStaffBudgetAndFit(state: SeasonState): boolean {
  return state.flags?.staffModelVersion === STAFF_BUDGET_FIT_VERSION;
}

export function ensureStaffBudget(state: SeasonState): void {
  if (state.staffBudget) return;
  const spent = Object.values(state.staff).reduce((total, member) => total + (member?.cost ?? 0), 0);
  const remainingRoles = ROLES.slice(state.staffStep);
  const minimumRemaining = remainingRoles.reduce((total, role) => {
    const lowest = Math.min(...(state.market[role] ?? []).map((member) => member.cost));
    return total + (Number.isFinite(lowest) ? lowest : 0);
  }, 0);
  state.staffBudget = {
    season: state.year,
    limit: Math.max(STAFF_BUDGET_LIMIT, spent + minimumRemaining),
    spent,
  };
}

export function staffBudgetRemaining(state: SeasonState): number {
  ensureStaffBudget(state);
  return Math.max(0, state.staffBudget!.limit - state.staffBudget!.spent);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function uid(prefix: string, seed: number): string {
  return `${prefix}-${seed.toString(36)}`;
}

export function findPlayer(roster: Player[], id: string): Player | undefined {
  return roster.find((p) => p.id === id);
}

export function yourRoster(state: SeasonState): Player[] {
  return state.teams[state.teamId]?.roster ?? [];
}

export function visiblePlayerOverall(state: SeasonState, player: Player): number {
  if (state.phase === "draft" && player.drafted && typeof player.perceived === "number" && player.perceived > 0) {
    return player.perceived;
  }
  return player.ovr;
}

export function playerRatingLabel(state: SeasonState, player: Player): string {
  if (!player.drafted || typeof player.perceived !== "number" || player.perceived <= 0) {
    return `${player.ovr} OVR`;
  }
  if (state.phase === "draft") return `scout ${player.perceived}`;
  if (state.phase === "camp") return `actual ${player.ovr} · scout ${player.perceived}`;
  return `current ${player.ovr} · draft scout ${player.perceived}`;
}

export function scoutingRevealLabel(player: Player): string | null {
  if (!player.drafted || typeof player.perceived !== "number" || player.perceived <= 0) return null;
  const difference = player.perceived - player.ovr;
  if (difference > 0) return `Your scouts were ${difference} point${difference === 1 ? "" : "s"} high.`;
  if (difference < 0) return `Your scouts were ${Math.abs(difference)} point${difference === -1 ? "" : "s"} low.`;
  return "Your scouts matched the actual grade.";
}

export function playerContractLabel(state: SeasonState, player: Player): string {
  if (player.years <= 0 && state.phase === "fa" && state.faWave > 1) {
    return "Unsigned · on market until free agency closes";
  }
  return formatContractYears(player.years);
}

export function rosterForDisplay(state: SeasonState): Player[] {
  return yourRoster(state).slice().sort((a, b) => visiblePlayerOverall(state, b) - visiblePlayerOverall(state, a));
}

function persistActiveCapLiabilities(state: SeasonState): void {
  state.teamCapLiabilities ??= {};
  state.teamCapLiabilities[state.teamId] = {
    deadMoney: Math.round(state.deadMoney * 10) / 10,
    futureDead: Math.round(state.futureDead * 10) / 10,
  };
}

export function activateTeamCapLiabilities(state: SeasonState, teamId: string): SeasonState {
  if (!state.teams[teamId]) throw new Error("That team is no longer available");
  persistActiveCapLiabilities(state);
  state.teamId = teamId;
  const liability = state.teamCapLiabilities?.[teamId] ?? { deadMoney: 0, futureDead: 0 };
  state.deadMoney = liability.deadMoney;
  state.futureDead = liability.futureDead;
  persistActiveCapLiabilities(state);
  return state;
}

export function prepareNewJob(state: SeasonState, teamId: string, previousTeamId: string): SeasonState {
  const previousOwnerName = state.owner.name;
  activateTeamCapLiabilities(state, teamId);
  const rng = makeRng(hashSeed(state.seed, "new-job", state.year, teamId));
  const ownerName = rng.pick(OWNERS.filter((name) => name !== previousOwnerName));
  const ownerPriority = rng.pick(PRIORITIES);
  const strength = teamRatings(state, teamId);
  state.phase = "intro";
  state.staff = {};
  state.staffStep = 0;
  state.staffBudget = { season: state.year, limit: STAFF_BUDGET_LIMIT, spent: 0 };
  state.owner = { name: ownerName, priority: ownerPriority, note: ownerNote(ownerPriority, state.year) };
  state.market = staffMarket(rng, [], [ownerName]);
  state.meters = {
    owner: 58,
    fans: clamp(58 + (strength.off - 78) * 0.4, 45, 78),
    locker: 64,
  };
  delete state.flags.plan;
  const oldTeam = teamById(previousTeamId, state.directory).abbr;
  const newTeam = teamById(teamId, state.directory);
  state.log = [
    `${state.gmName} was hired by ${teamLabel(newTeam)} after leaving ${oldTeam}.`,
    `New-team cap ledger: ${formatMoney(state.deadMoney)} current dead money and ${formatMoney(state.futureDead)} pushed forward. Old-team liabilities stayed with ${oldTeam}.`,
  ];
  state.headlines = makeHeadlines(state, "neutral", {
    beat: `${teamLabel(newTeam)} have a new GM. ${ownerName} wants a ${priorityLabel(ownerPriority).toLowerCase()} plan.`,
    national: `${gmSubject(state.gmName)} took another call. This is a new building and a new ledger.`,
    analytics: `Inherited roster rates ${strength.off.toFixed(0)} on offense and ${strength.def.toFixed(0)} on defense. Current dead ${formatMoney(state.deadMoney)}; pushed dead ${formatMoney(state.futureDead)}. Owner confidence starts at 58.`,
  });
  return state;
}

export { capSpace, capHealth, payroll };

export function createSeason(input: {
  teamId: string;
  seed?: number;
  gmName: string;
  mode?: SeasonState["mode"];
  historicalId?: string;
}): SeasonState {
  const seed = input.seed ?? hashSeed(input.teamId, input.gmName, Date.now() % 100000);
  const rng = makeRng(seed);
  const historical = input.historicalId ? historicalById(input.historicalId) : undefined;
  if (input.historicalId && !historical) throw new Error("Unknown historical team");

  const directory: TeamInfo[] = historical
    ? historical.teams.map((team) => ({
        id: team.id,
        city: team.city,
        name: team.name,
        abbr: team.abbr,
        color: team.color,
        text: team.text,
        conf: team.conf,
        div: team.div,
      }))
    : TEAMS.map((t) => ({ ...t }));

  const teamId = historical?.teamId ?? input.teamId;
  if (!directory.some((t) => t.id === teamId)) throw new Error("Unknown team");

  const teams: Record<string, TeamSeason> = {};
  if (historical) {
    for (const team of historical.teams) {
      teams[team.id] = {
        id: team.id,
        roster: clone(team.roster ?? []),
        wins: 0,
        losses: 0,
        pf: 0,
        pa: 0,
        lockOff: team.roster?.length ? undefined : team.off,
        lockDef: team.roster?.length ? undefined : team.def,
      };
    }
  } else {
    for (const info of TEAMS) {
      const block = ROSTERS.teams[info.id];
      teams[info.id] = {
        id: info.id,
        roster: clone(block?.players ?? []),
        wins: 0,
        losses: 0,
        pf: 0,
        pa: 0,
      };
    }
  }

  const year = historical?.year ?? LEAGUE_YEAR;
  const seasonLength = historical?.weeks ?? 17;
  const ownerPriority = PRIORITIES[rng.int(PRIORITIES.length)] ?? "win";
  const ownerName = OWNERS[rng.int(OWNERS.length)] ?? "Dana Crowe";
  const strength = teamRatings(
    {
      teamId,
      staff: {},
      meters: { owner: 70, fans: 60, locker: 65 },
      identity: "balanced",
      teamMod: 0,
      teams,
      directory,
    } as SeasonState,
    teamId,
  );

  const state: SeasonState = {
    version: 1,
    id: uid("season", seed),
    seed,
    year,
    gmName: normalizeGmName(input.gmName),
    mode: input.mode ?? (historical ? "historical" : "season"),
    historicalId: historical?.id ?? null,
    historicalTitle: historical?.title ?? null,
    teamId,
    phase: "intro",
    staffStep: 0,
    week: 1,
    seasonLength,
    identity: "balanced",
    meters: {
      owner: 68,
      fans: clamp(58 + (strength.off - 78) * 0.4, 45, 78),
      locker: 66,
    },
    meterHistory: [],
    owner: {
      name: ownerName,
      priority: ownerPriority,
      note: ownerNote(ownerPriority, year),
    },
    staff: {},
    market: staffMarket(rng, historical?.legends ?? [], [ownerName]),
    staffBudget: { season: year, limit: STAFF_BUDGET_LIMIT, spent: 0 },
    directory,
    teams,
    capLimit: historical?.capLimit ?? PROJECTED_CAP,
    capMode: historical?.capMode ?? "hard",
    deadMoney: historical?.deadMoney ?? ROSTERS.teams[teamId]?.dead ?? 12,
    futureDead: 0,
    teamCapLiabilities: Object.fromEntries(directory.map((team) => [
      team.id,
      {
        deadMoney: team.id === teamId && historical ? historical.deadMoney : ROSTERS.teams[team.id]?.dead ?? 0,
        futureDead: 0,
      },
    ])),
    extraPicks: [],
    sentPicks: [],
    restructuredIds: [],
    franchiseTagUsed: false,
    faWave: 1,
    faBoard: [],
    faPool: [],
    faNegotiation: null,
    faNegotiatedIds: [],
    walked: [],
    tradeOffers: [],
    shop: null,
    shopUsed: false,
    buyProposal: null,
    prospects: [],
    draftPicks: [],
    draftCursor: 0,
    pendingDraftTrade: null,
    campCutIds: [],
    schedule: buildSchedule(
      directory.map((t) => t.id),
      seasonLength,
      seed,
    ),
    results: [],
    playerStats: {},
    statsTrackingStartedWeek: 1,
    decisions: [],
    headlines: [],
    activeDecision: null,
    ripples: [],
    playoff: null,
    firedReason: null,
    grade: null,
    log: [],
    flags: { marketModelVersion: "need-aware-market-v1", staffModelVersion: "staff-budget-fit-v1", rookieDevelopmentVersion: 1, draftGradeVersion: 2 },
    teamMod: 0,
  };

  state.headlines = makeHeadlines(state, "neutral", {
    beat: `${teamLabel(teamById(teamId, directory))} have a new GM. ${state.owner.name} wants a ${priorityLabel(ownerPriority).toLowerCase()} plan.`,
    national: `Another building, another binder. ${gmSubject(state.gmName)} gets the chair.`,
    analytics: `Inherited roster rates ${strength.off.toFixed(0)} on offense and ${strength.def.toFixed(0)} on defense before a single hire.`,
  });
  state.log.push(state.gmName === "GM" ? "The GM is introduced." : `${state.gmName} is introduced as GM.`);
  seedEraRipples(state);
  return state;
}

export function ownerNote(priority: string, year: number, previous?: { wins: number; losses: number; round: PlayoffRound }): string {
  const finish = previous
    ? previous.round === "missed"
      ? "missed the playoffs"
      : previous.round === "champion"
        ? "won the championship"
        : previous.round === "superbowl"
          ? "reached the Super Bowl"
          : `exited in the ${formatPlayoffRound(previous.round)}`
    : "";
  const context = previous
    ? `After ${articleFor(String(previous.wins))} ${previous.wins}-${previous.losses} season that ${finish} in ${year - 1}, the ${year} brief is specific: `
    : `The ${year} brief is clear: `;
  const alternate = year % 2 === 0;
  switch (priority) {
    case "win":
      return `${context}${alternate ? "turn last year's lessons into a championship push." : "the owner wants a championship push, not a pamphlet about the future."}`;
    case "youth":
      return `${context}${alternate ? "give young players real roles without abandoning the season." : "draft, develop, and stop paying for other people's primes."}`;
    case "stars":
      return `${context}${alternate ? "add a difference-maker the city recognizes and the cap can support." : "bring in a name the city knows without hollowing out the roster."}`;
    case "fiscal":
      return `${context}${alternate ? "create flexibility without leaving useful money idle." : "the cap sheet must stay credible even if February is quiet."}`;
    default:
      return `${context}${alternate ? "make discipline and weekly buy-in visible, not ceremonial." : "protect the locker room; talent that poisons the week is not talent."}`;
  }
}

export function priorityLabel(priority: string): string {
  switch (priority) {
    case "win":
      return "Win now";
    case "youth":
      return "Build young";
    case "stars":
      return "Chase stars";
    case "fiscal":
      return "Cap discipline";
    default:
      return "Culture";
  }
}

export function ownerPriorityProgress(priority: string): string {
  switch (priority) {
    case "win": return "Win games and choose aggressive, short-term moves when the weekly tradeoff supports them.";
    case "youth": return "Hire development staff, give young players roles, and value draft assets at the deadline.";
    case "stars": return "Add or retain a headline player whose contract fits without hollowing out the roster.";
    case "fiscal": return "Choose lower-cost staff, keep the cap sheet credible, and close the cap phase with room.";
    default: return "Choose high-culture staff and protect locker-room trust in weekly and personnel decisions.";
  }
}

function seedEraRipples(state: SeasonState) {
  if (state.historicalId === "1999-rams") {
    const trentGreen = yourRoster(state).find((player) => player.name === "Trent Green");
    if (trentGreen) {
      trentGreen.injured = true;
      state.flags[`return-${trentGreen.id}`] = state.seasonLength + 1;
    }
    state.ripples.push({
      week: 1,
      decision: {
        id: "warner",
        kicker: "Preseason",
        title: "Trent Green is hurt",
        body: "The quarterback you paid is out for the season. Kurt Warner knows the offense and has never been the guy. The conservative move is a run-heavy bridge. The other move is to hand him the season.",
        options: [
          { id: "warner", label: "Start Kurt Warner", detail: "The cheap backup gets the keys.", owner: 1, fans: 2, locker: 2, log: "Named Kurt Warner the starter.", tag: "mod:2", swing: 4 },
          { id: "bridge", label: "Build a run-heavy bridge", detail: "Do not rebuild the offense around a backup.", owner: 2, fans: -2, locker: -1, log: "Kept the offense on the ground after Green was lost for the season.", swing: -1 },
        ],
      },
    });
  }
  if (state.historicalId === "1989-niners") {
    state.ripples.push({
      week: 6,
      decision: {
        id: "young-montana",
        kicker: "Quarterbacks",
        title: "Steve Young wants a series",
        body: "Joe Montana is the offense. Steve Young is already good enough to start somewhere else, and he is tired of holding a clipboard. The locker room will pick a side.",
        options: [
          { id: "joe", label: "Montana is the starter. Period.", detail: "One voice, one offense.", owner: 2, fans: 3, locker: 2, log: "Backed Joe Montana publicly.", swing: 3 },
          { id: "split", label: "Give Young a scripted series", detail: "Keep him happy without a controversy. Maybe.", owner: -1, fans: 0, locker: -4, log: "Split the quarterback job for a week.", swing: -3 },
          { id: "steve", label: "Start Young", detail: "The future is in the building. Use it.", owner: -2, fans: -3, locker: -2, log: "Benched Montana for Steve Young.", tag: "mod:1", swing: -2 },
        ],
      },
    });
  }
}

export function applyAction(state: SeasonState, action: Action): SeasonState {
  const next = clone(state);
  switch (action.type) {
    case "intro":
      return doIntro(next, action.choice, action.text);
    case "hire":
      return doHire(next, action.id);
    case "cap":
      return doCap(next, action.choice, action.playerId);
    case "sign":
      return doSign(next, action.playerId);
    case "fa-negotiate":
      return doStartFreeAgentNegotiation(next, action.playerId);
    case "fa-cancel-negotiation":
      return doCancelFreeAgentNegotiation(next);
    case "fa-offer":
      return doFreeAgentOffer(next, action.playerId, action.strategy);
    case "fa-counter":
      return doFreeAgentCounter(next, action.accept);
    case "fa-second-counter":
      return doFreeAgentSecondCounter(next);
    case "tag":
      return doTag(next, action.playerId);
    case "next-wave":
      return doNextWave(next);
    case "trade":
      return doTrade(next, action.offerId, action.accept);
    case "shop":
      return doShop(next, action.playerId);
    case "shop-resolve":
      return doShopResolve(next, action.accept);
    case "buy-quote":
      return doBuyQuote(next, action.playerId, action.offerRound);
    case "buy-cancel":
      next.buyProposal = null;
      return next;
    case "buy-complete":
      return doCompleteBuyTrade(next, action.signature);
    case "trade-done":
      return beginDraft(next);
    case "draft":
      return doDraft(next, action);
    case "draft-trade":
      return doDraftTrade(next, action.accept);
    case "draft-pass":
      return doDraftPass(next);
    case "draft-staff-finish":
      return doDraftStaffFinish(next);
    case "draft-finish":
      return confirmDraftFinish(next, action.confirmedOverage);
    case "camp-selection":
      return doCampSelection(next, action.cutIds);
    case "camp":
      return doCamp(next, action.cutIds);
    case "decide":
      return doDecide(next, action.choiceId);
    case "play-week":
      return doPlayWeek(next);
    case "playoff":
      return doPlayoff(next);
    case "coach-sim":
      return runCoachPlan(next).state;
    case "sim":
      return simulateUntil(next, action.until, { stopAtDecision: true });
    default:
      return next;
  }
}

function bump(state: SeasonState, owner = 0, fans = 0, locker = 0) {
  state.meterHistory ??= [{
    year: state.year,
    week: state.week,
    phase: state.phase,
    owner: state.meters.owner,
    fans: state.meters.fans,
    locker: state.meters.locker,
    label: "History begins from this saved value",
  }];
  const before = { ...state.meters };
  if (owner !== 0) state.meters.owner = clamp(Math.round(state.meters.owner + owner), 0, 96);
  if (fans !== 0) state.meters.fans = clamp(Math.round(state.meters.fans + fans), 0, 100);
  if (locker !== 0) state.meters.locker = clamp(Math.round(state.meters.locker + locker), 0, 96);
  if (before.owner !== state.meters.owner || before.fans !== state.meters.fans || before.locker !== state.meters.locker) {
    const label = state.phase === "regular" || state.phase === "playoffs"
      ? `${state.phase === "playoffs" ? "Playoffs" : `Week ${state.week}`} meter change`
      : `${state.phase[0]?.toUpperCase()}${state.phase.slice(1)} meter change`;
    state.meterHistory.push({
      year: state.year,
      week: state.week,
      phase: state.phase,
      owner: state.meters.owner,
      fans: state.meters.fans,
      locker: state.meters.locker,
      label,
    });
    state.meterHistory = state.meterHistory.slice(-60);
  }
  if (state.meters.owner <= FIRING_THRESHOLD && state.phase !== "fired" && state.phase !== "recap") {
    fire(state, "Owner confidence collapsed. The chair is already someone else's problem.");
  }
}

function meterChanges(
  before: SeasonState["meters"],
  after: SeasonState["meters"],
): string {
  return (["owner", "fans", "locker"] as const)
    .map((meter) => `${meter === "owner" ? "Owner" : meter === "fans" ? "Fans" : "Locker"} ${before[meter]} → ${after[meter]} (${formatSigned(after[meter] - before[meter])})`)
    .join("; ");
}

function possessive(label: string): string {
  return label.endsWith("s") ? `${label}'` : `${label}'s`;
}

function pushDecision(state: SeasonState, title: string, choice: string, log: string, swing: number) {
  state.decisions.push({ week: state.week, title, choice, log, swing });
  state.log.push(log);
}

function resolvedIntroPath(choice: string): string {
  return choice;
}

export function introChoicePreview(state: SeasonState, choice: string, text?: string) {
  // The optional note is quoted in the owner's reply; it never changes the
  // explicit button the player chose or the meters that button previews.
  void text;
  const path = resolvedIntroPath(choice);
  const changes = path === "embrace" || path === state.owner.priority
    ? { owner: 8, fans: 1, locker: 1 }
    : path === "balance"
      ? { owner: 2, fans: 3, locker: 1 }
      : { owner: -6, fans: 3, locker: 0 };
  return { path, ...meterImpactPreview(state, changes) };
}

function doIntro(state: SeasonState, choice: string, text?: string): SeasonState {
  if (state.phase !== "intro") throw new Error("No owner meeting on the desk");
  const ownerBefore = state.meters.owner;
  let ownerRequested = 0;
  const path = resolvedIntroPath(choice);
  const savedNote = text?.trim().slice(0, 240);
  if (savedNote && savedNote.length > 8) {
    state.flags.freeText = savedNote;
  }
  if (path === "embrace" || path === state.owner.priority) {
    ownerRequested = 8;
    bump(state, 8, 1, 1);
    state.flags.plan = state.owner.priority;
    pushDecision(state, "Owner meeting", "Embrace the brief", `Told ${state.owner.name} the plan matches the brief.`, 8);
  } else if (path === "balance") {
    ownerRequested = 2;
    bump(state, 2, 3, 1);
    state.flags.plan = "balance";
    pushDecision(state, "Owner meeting", "Split the difference", "Promised a balanced year and left the door open.", 2);
  } else {
    ownerRequested = -6;
    bump(state, -6, 3, 0);
    state.flags.plan = path === "defy" ? "defy" : path;
    pushDecision(state, "Owner meeting", "Pushed back", "Told the owner the brief was wrong.", -6);
  }
  state.phase = state.staff.hc ? "cap" : "staff";
  const ownerReply = path === "embrace" || path === state.owner.priority
    ? "That matches the brief. Show me in the next decision."
    : path === "balance"
      ? "I hear the balance. I will judge whether it still serves the brief."
      : "I heard the pushback. The results now have to carry the argument.";
  state.flags["owner-note-reply"] = savedNote
    ? `Your note: “${savedNote}” Owner reply: “${ownerReply}”`
    : `Owner reply: “${ownerReply}”`;
  state.headlines = makeHeadlines(state, state.meters.owner >= 70 ? "positive" : "negative", {
    beat: `${state.owner.name} leaves the meeting ${state.meters.owner >= 70 ? "nodding" : "already second-guessing"}. ${state.flags["owner-note-reply"]}`,
    national: `${gmSubject(state.gmName)} just told the building what kind of GM this is going to be.`,
    analytics: `Owner confidence ${ownerBefore} → ${state.meters.owner} (${meterEffect(ownerBefore, state.meters.owner, ownerRequested, 96)}). That is the only poll that can end the job.`,
  });
  if (state.phase === "cap") openCap(state);
  return state;
}

function doHire(state: SeasonState, id: string): SeasonState {
  if (state.phase !== "staff") throw new Error("Staff is not on the clock");
  const role = ROLES[state.staffStep] ?? "hc";
  const member = state.market[role].find((s) => s.id === id);
  if (!member) throw new Error("That candidate already left");
  const budgetEnabled = usesStaffBudgetAndFit(state);
  const remaining = budgetEnabled ? staffBudgetRemaining(state) : null;
  if (budgetEnabled && member.cost > remaining!) throw new Error(`That hire costs ${member.cost} staff points; only ${remaining} remain`);
  state.staff[role] = member;
  if (budgetEnabled) state.staffBudget!.spent += member.cost;
  const impact = staffImpactPreview(state, member);
  const owner = impact.owner.requested;
  const fans = impact.fans.requested;
  const locker = impact.locker.requested;
  const before = { ...state.meters };
  bump(state, owner, fans, locker);
  pushDecision(state, `Hire ${role.toUpperCase()}`, member.name, `Hired ${member.name} as ${role.toUpperCase()}. ${meterChanges(before, state.meters)}`, owner);
  state.staffStep += 1;
  const completedStaff = state.staffStep >= ROLES.length;
  if (completedStaff) openCap(state);
  state.headlines = makeHeadlines(state, owner >= 0 ? "positive" : "negative", {
    beat: `${member.name} gets the ${role === "hc" ? "headset" : "office"}. ${member.blurb}`,
    national: member.legend
      ? `${gmSubject(state.gmName)} paid for a known name in ${member.name}.${budgetEnabled ? " The hire still has to fit the roster." : " The press conference is only the start."}`
      : role === "hc"
        ? `${member.name} gets the headset. Authority is useful only if the staff follows it.`
        : role === "scout"
          ? `${member.name} will shape the board. A quiet hire can still decide the loudest weekend.`
          : `${member.name} brings a ${member.scheme.toLowerCase()} plan.${budgetEnabled ? " Scheme fit matters more than the press conference." : " The install starts now."}`,
    analytics: `${member.scheme} is the tell. Leadership ${member.leadership}/5, development ${member.development}/5.${budgetEnabled ? ` Staff budget ${staffBudgetRemaining(state)}/${state.staffBudget!.limit}.` : ""} ${meterChanges(before, state.meters)}${completedStaff ? ` Cap room now ${formatMoney(capSpace(state))}.` : ""}`,
  });
  return state;
}

export function staffImpactPreview(state: SeasonState, member: StaffMember) {
  const priority = String(state.flags.plan ?? state.owner.priority);
  let owner = 1;
  const locker = member.culture >= 4 ? 3 : member.culture <= 2 ? -2 : 0;
  const fans = member.aggression >= 4 ? 2 : 0;
  if (priority === "fiscal") owner += member.cost === 1 ? 3 : member.cost === 3 ? -3 : 0;
  if (priority === "youth") owner += member.development >= 4 ? 3 : -1;
  if (priority === "win") owner += member.aggression >= 4 ? 2 : 0;
  if (priority === "culture") owner += member.culture >= 4 ? 3 : -2;
  if (priority === "stars") owner += member.cost === 3 ? 2 : 0;
  const effect = (before: number, requested: number, ceiling: number) => ({
    requested,
    applied: requested === 0 ? 0 : clamp(Math.round(before + requested), 0, ceiling) - before,
  });
  return {
    owner: effect(state.meters.owner, owner, 96),
    fans: effect(state.meters.fans, fans, 100),
    locker: effect(state.meters.locker, locker, 96),
  };
}

function openCap(state: SeasonState) {
  state.phase = "cap";
  const space = capSpace(state);
  state.headlines = makeHeadlines(state, space >= 0 ? "neutral" : "negative", {
    beat: space >= 0 ? `The cap sheet has ${formatMoney(space)} of room before anyone is signed.` : `The cap sheet is ${formatMoney(space)}. Something has to give before free agency.`,
    national: "Cap day is not content. It is still how GMs get fired in March.",
    analytics: `Under-contract charges ${committedPayroll(yourRoster(state)).toFixed(1)} plus ${state.deadMoney.toFixed(1)} dead against a ${state.capLimit.toFixed(1)} ${financialLimitLabel(state).toLowerCase()}. Expired deals are not charged unless renewed.`,
  });
}

function doCap(state: SeasonState, choice: "restructure" | "cut" | "hold", playerId?: string): SeasonState {
  if (state.phase !== "cap") throw new Error("Cap moves are closed");
  const roster = yourRoster(state);
  if (choice === "hold") {
    if (state.capMode === "hard" && capSpace(state) < 0) {
      throw new Error("You cannot leave a hard cap in the red");
    }
    const before = { ...state.meters };
    const ownerDelta = state.owner.priority === "fiscal" ? 2 : 0;
    bump(state, ownerDelta, 0, 0);
    const explanation = ownerDelta
      ? `Cap-sheet review: ${priorityLabel(state.owner.priority)} brief; ${meterChanges(before, state.meters)}.`
      : `Cap-sheet review: ${meterChanges(before, state.meters)}.`;
    state.flags["last-cap-meter-change"] = explanation;
    pushDecision(state, "Cap", "Closed the cap sheet", explanation, ownerDelta);
    return openFreeAgency(state);
  }
  const eligible = roster.filter((candidate) => candidate.years > 0);
  const player = playerId ? eligible.find((p) => p.id === playerId) : biggestCap(eligible);
  if (!player) {
    const selected = playerId ? roster.find((candidate) => candidate.id === playerId) : undefined;
    if (choice === "restructure" && selected?.years === 0) throw new Error("Expired contracts must be re-signed or tagged in free agency");
    throw new Error(playerId ? "That player has no active contract to change" : "No contract to touch");
  }
  if (choice === "restructure") {
    if (player.years <= 1) throw new Error("A contract in its final season cannot be restructured");
    if (state.restructuredIds?.includes(player.id)) throw new Error("That contract was already restructured this year");
    const saved = Math.round(player.cap * 0.3 * 10) / 10;
    player.cap = Math.round((player.cap - saved) * 10) / 10;
    state.futureDead = Math.round((state.futureDead + saved) * 10) / 10;
    persistActiveCapLiabilities(state);
    state.restructuredIds = [...(state.restructuredIds ?? []), player.id];
    const impact = capActionImpactPreview(state, "restructure", player);
    bump(state, impact.owner.requested, impact.fans.requested, impact.locker.requested);
    pushDecision(state, "Cap", `Restructured ${player.name}`, `Restructured ${player.name}, saving $${saved.toFixed(1)}M now and pushing it forward. Owner 0; locker ${formatSigned(impact.locker.applied)}.`, 0);
    state.headlines = makeHeadlines(state, "neutral", {
      beat: `${player.name}'s number drops this year. The bill does not disappear.`,
      national: "A restructure moves a cap charge into next year. It does not erase salary.",
      analytics: `About ${formatMoney(saved)} moved into future dead money. Space is now ${formatMoney(capSpace(state))}. Restructuring creates no owner-approval bump; locker ${formatSigned(impact.locker.applied)}.`,
    });
    return state;
  }
  roster.splice(roster.indexOf(player), 1);
  const dead = capCutDeadMoney(player);
  state.deadMoney = Math.round((state.deadMoney + dead) * 10) / 10;
  persistActiveCapLiabilities(state);
  const impact = capActionImpactPreview(state, "cut", player);
  bump(state, impact.owner.requested, impact.fans.requested, impact.locker.requested);
  pushDecision(state, "Cap", `Cut ${player.name}`, `Cut ${player.name}. Dead money $${dead.toFixed(1)}M.`, -3);
  if (player.ovr >= 82) queueRipple(state, 5, veteranRipple(player));
  state.headlines = makeHeadlines(state, "negative", {
    beat: `${player.name} is out. The locker room noticed which direction the standard points.`,
    national: `Cutting ${player.name} is a choice you will hear about on the next show.`,
    analytics: `Cap space moves to ${formatMoney(capSpace(state))}. Dead money is ${formatMoney(state.deadMoney)}.`,
  });
  return state;
}

export function capCutDeadMoney(player: Player): number {
  return Math.round(player.cap * 0.45 * 10) / 10;
}

export function capActionImpactPreview(state: SeasonState, choice: "restructure" | "cut" | "hold", player?: Player) {
  if (choice === "hold") return meterImpactPreview(state, { owner: state.owner.priority === "fiscal" ? 2 : 0 });
  if (choice === "restructure") return meterImpactPreview(state, { owner: 0, fans: 0, locker: -1 });
  return meterImpactPreview(state, {
    owner: 0,
    fans: player && player.ovr >= 80 ? -5 : -2,
    locker: player && player.ovr >= 80 ? -4 : -2,
  });
}

function biggestCap(roster: Player[]): Player | undefined {
  return roster.slice().sort((a, b) => b.cap - a.cap)[0];
}

function veteranRipple(player: Player): Decision {
  return {
    id: `vet-${player.id}`,
    kicker: "Locker room",
    title: `${player.name.split(" ").slice(-1)} still has friends here`,
    body: `Cutting ${player.name} is still the topic in the position room. A captain asks, in front of people, whether stars are safe.`,
    options: [
      { id: "own", label: "Own it in the meeting", detail: "The standard applies to everyone.", owner: 1, fans: 0, locker: 2, log: "Faced the locker room about the cut.", swing: 2 },
      { id: "fines", label: "Fine the loudest voice", detail: "Meetings are not group texts.", owner: 2, fans: -1, locker: -4, log: "Fined a captain for the meeting.", swing: -3 },
      { id: "apology", label: "Soften it and promise a role for veterans", detail: "You buy the room back.", owner: -1, fans: 1, locker: 3, log: "Promised the veterans they still matter.", swing: 1 },
    ],
  };
}

function queueRipple(state: SeasonState, week: number, decision: Decision) {
  if (state.ripples.some((r) => r.decision.id === decision.id)) return;
  state.ripples.push({ week: Math.min(week, state.seasonLength), decision });
}

function openFreeAgency(state: SeasonState): SeasonState {
  state.phase = "fa";
  state.faWave = 1;
  state.faNegotiation = null;
  state.faNegotiatedIds = [];
  state.faPool = freeAgentPool(state);
  state.flags.faMarketNames = state.faPool.map((player) => player.name).join("|");
  state.flags.faShown = "";
  state.faBoard = buildBoard(state, 1);
  if (state.faBoard.length === 0) {
    state.flags["retention-skip"] = "No expiring contracts require a retention decision. The desk opened the first outside-market wave automatically.";
    state.faWave = 2;
    state.faBoard = buildBoard(state, 2);
    state.headlines = makeHeadlines(state, "neutral", {
      beat: "Nobody from your roster reached the retention desk. The outside market is already open.",
      national: "No ceremonial step. The first outside wave is on the board.",
      analytics: `${typeof state.flags["last-cap-meter-change"] === "string" ? `${state.flags["last-cap-meter-change"]} ` : ""}${state.flags["retention-skip"]} Space ${formatMoney(capSpace(state))}.`,
    });
    return state;
  }
  delete state.flags["retention-skip"];
  state.headlines = makeHeadlines(state, "neutral", {
    beat: "Your expiring contracts come first. Re-sign a player, use one franchise tag, or let him reach the market.",
    national: "Every GM says they will be disciplined. The tape from March says otherwise.",
    analytics: `${typeof state.flags["last-cap-meter-change"] === "string" ? `${state.flags["last-cap-meter-change"]} ` : ""}You enter with ${formatMoney(capSpace(state))}. Asking prices are estimates, not filings.`,
  });
  return state;
}

function freeAgentPool(state: SeasonState): Player[] {
  const pool: Player[] = [];
  for (const [id, team] of Object.entries(state.teams)) {
    if (id === state.teamId) continue;
    const departures = new Set<string>();
    for (const player of team.roster) {
      if (player.years > 0) continue;
      const rng = makeRng(hashSeed(state.seed, state.year, "cpu-retention", id, player.id));
      const elite = player.ovr >= 90;
      const quarterbackPremium = player.pos === "QB" && player.ovr >= 82 ? 0.08 : 0;
      const ageDiscount = player.age >= 33 ? 0.22 : player.age >= 31 ? 0.1 : 0;
      const retentionChance = clamp(
        (elite ? 0.92 : player.ovr >= 86 ? 0.82 : player.ovr >= 82 ? 0.7 : player.ovr >= 76 ? 0.52 : player.ovr >= 70 ? 0.3 : 0.14) + quarterbackPremium - ageDiscount,
        0.08,
        0.98,
      );
      if (rng.next() < retentionChance) {
        player.cap = Math.round(marketAsk(player, salaryScale(state.capLimit)) * (elite ? 1.08 : 1) * 10) / 10;
        player.years = player.age >= 33 ? 1 : 2 + rng.int(3);
        continue;
      }
      const scarcity = 1.12 + Math.max(0, player.ovr - 82) * 0.018 + (player.pos === "QB" ? 0.1 : 0);
      pool.push({ ...player, origin: id, cap: Math.round(marketAsk(player, salaryScale(state.capLimit)) * scarcity * 10) / 10 });
      departures.add(player.id);
    }
    if (departures.size) team.roster = team.roster.filter((player) => !departures.has(player.id));
    ensureMinimumRoster(state, id);
  }
  const historicalMarket = Boolean(state.historicalId || state.flags.historicalRosterScenarioId);
  if (historicalMarket && pool.length < OUTSIDE_BOARD_SIZE * 2) {
    const rng = makeRng(hashSeed(state.seed, state.year, "modeled-historical-market"));
    const scenario = String(state.flags.historicalRosterScenarioId ?? state.historicalId ?? "historical");
    const needed = OUTSIDE_BOARD_SIZE * 2 - pool.length;
    for (let index = 0; index < needed; index += 1) {
      const pos = POS_CYCLE[(pool.length + index) % POS_CYCLE.length] ?? "LB";
      const ovr = 68 + rng.int(16);
      const age = 24 + rng.int(10);
      const player: Player = {
        id: `modeled-historical-fa-${scenario}-${state.year}-${index}`,
        name: `${FIRSTS[rng.int(FIRSTS.length)]} ${LASTS[rng.int(LASTS.length)]}`,
        pos,
        ovr,
        age,
        cap: 0,
        years: 0,
        potential: Math.min(88, ovr + (age <= 26 ? 3 : 1)),
        real: false,
        drafted: false,
        origin: "modeled-historical-market",
      };
      player.cap = Math.round(marketAsk(player, salaryScale(state.capLimit)) * 1.08 * 10) / 10;
      pool.push(player);
    }
  }
  const hasKickerUnderContract = yourRoster(state).some((player) => player.pos === "K" && player.years > 0);
  if (!hasKickerUnderContract && !pool.some((player) => player.pos === "K")) {
    const rng = makeRng(hashSeed(state.seed, state.year, "modeled-kicker-market"));
    const existingNames = new Set([
      ...Object.values(state.teams).flatMap((team) => team.roster.map((player) => player.name)),
      ...pool.map((player) => player.name),
    ]);
    let name = "Market Kicker";
    for (let attempt = 0; attempt < FIRSTS.length * 2; attempt += 1) {
      const candidate = `${FIRSTS[rng.int(FIRSTS.length)]} ${LASTS[rng.int(LASTS.length)]}`;
      if (!existingNames.has(candidate)) {
        name = candidate;
        break;
      }
    }
    const kicker: Player = {
      id: `modeled-kicker-${state.year}-${state.seed}`,
      name,
      pos: "K",
      ovr: 68 + rng.int(8),
      age: 24 + rng.int(8),
      cap: 0,
      years: 0,
      potential: 76,
      real: false,
      drafted: false,
      origin: historicalMarket ? "modeled-historical-market" : "modeled-open-market",
    };
    kicker.cap = Math.round(marketAsk(kicker, salaryScale(state.capLimit)) * 10) / 10;
    pool.push(kicker);
  }
  if (state.flags.marketModelVersion !== "need-aware-market-v1") {
    return pool.sort((a, b) => b.ovr - a.ovr);
  }
  const contracted = yourRoster(state).filter((player) => player.years > 0);
  const shortagePositions = [...needs(contracted)].filter((pos) => pos !== "K");
  const modeledRng = makeRng(hashSeed(state.seed, state.year, "modeled-need-market-v1"));
  const usedNames = new Set([
    ...Object.values(state.teams).flatMap((team) => team.roster.map((player) => player.name)),
    ...pool.map((player) => player.name),
  ]);
  const modeledName = () => {
    for (let attempt = 0; attempt < FIRSTS.length * LASTS.length; attempt += 1) {
      const candidate = `${FIRSTS[modeledRng.int(FIRSTS.length)]} ${LASTS[modeledRng.int(LASTS.length)]}`;
      if (!usedNames.has(candidate)) {
        usedNames.add(candidate);
        return candidate;
      }
    }
    return `Market Prospect ${usedNames.size + 1}`;
  };
  for (const pos of shortagePositions.slice(0, 4)) {
    if (pool.some((player) => player.pos === pos)) continue;
    const ovr = 72 + modeledRng.int(8);
    const age = 25 + modeledRng.int(6);
    const player: Player = {
      id: `modeled-need-${state.year}-${state.seed}-${pos}`,
      name: modeledName(), pos, ovr, age, cap: 0, years: 0,
      potential: Math.min(84, ovr + 3), real: false, drafted: false, origin: historicalMarket ? "modeled-historical-market" : "modeled-open-market",
    };
    player.cap = Math.round(marketAsk(player, salaryScale(state.capLimit)) * 1.04 * 10) / 10;
    pool.push(player);
  }
  const starBrief = String(state.flags.plan ?? state.owner.priority) === "stars";
  const availableRoom = capSpace(state);
  const affordableStar = pool.some((player) => player.ovr >= 86 && (state.capMode !== "hard" || player.cap <= availableRoom + 0.05));
  if (starBrief && !affordableStar) {
    const pos = shortagePositions[0] ?? "WR";
    const ovr = 88;
    const player: Player = {
      id: `modeled-star-${state.year}-${state.seed}-${pos}`,
      name: modeledName(), pos, ovr, age: 28, cap: 0, years: 0,
      potential: 90, real: false, drafted: false, origin: historicalMarket ? "modeled-historical-market" : "modeled-owner-brief-market",
    };
    player.cap = Math.round(marketAsk(player, salaryScale(state.capLimit)) * 1.12 * 10) / 10;
    if (state.capMode !== "hard" || player.cap <= availableRoom + 0.05) pool.push(player);
  }
  return pool.sort((a, b) => b.ovr - a.ovr);
}

export function freeAgencyNeedPositions(state: SeasonState): Pos[] {
  return [...needs(yourRoster(state).filter((player) => player.years > 0))];
}

export function freeAgencyMarketStatus(state: SeasonState) {
  const positions = freeAgencyNeedPositions(state);
  const space = capSpace(state);
  const fits = (player: Player) => state.capMode !== "hard" || player.cap <= space + 0.05;
  const needMatches = state.faBoard.filter((player) => positions.includes(player.pos));
  const affordableNeedMatches = needMatches.filter(fits);
  const starBrief = String(state.flags.plan ?? state.owner.priority) === "stars";
  const stars = state.faBoard.filter((player) => player.ovr >= 86);
  const affordableStars = stars.filter(fits);
  return { positions, needMatches, affordableNeedMatches, starBrief, stars, affordableStars, space };
}

function buildBoard(state: SeasonState, wave: number): Player[] {
  if (wave === 1) {
    return yourRoster(state)
      .filter((p) => p.years <= 0)
      .sort((a, b) => b.ovr - a.ovr)
      .map((p) => ({ ...p, cap: Math.round(marketAsk(p, salaryScale(state.capLimit)) * 0.95 * 10) / 10, origin: state.teamId }));
  }
  const pool = state.faPool?.length ? state.faPool : freeAgentPool(state);
  state.faPool = pool;
  const shown = new Set(String(state.flags.faShown ?? "").split(",").filter(Boolean));
  const available = pool.filter((player) => !shown.has(player.id));
  if (!available.some((player) => player.pos === "QB")) {
    available.push({
      id: `wave-backup-qb-${state.year}-${state.seed}-${wave}`,
      name: wave === 2 ? "Casey Harlow" : "Drew Langford",
      pos: "QB", ovr: 64, age: 26, cap: Math.round(1.1 * salaryScale(state.capLimit) * 10) / 10,
      years: 0, potential: 68, real: false, drafted: false, origin: state.historicalId || state.flags.historicalRosterScenarioId ? "modeled-historical-market" : "modeled-open-market",
    });
  }
  if (state.flags.marketModelVersion !== "need-aware-market-v1") {
    const needsKicker = !yourRoster(state).some((player) => player.pos === "K" && player.years > 0);
    const quarterback = available.find((player) => player.pos === "QB");
    const kicker = needsKicker ? available.find((player) => player.pos === "K") : undefined;
    const reserved = [quarterback, kicker].filter((player): player is Player => Boolean(player));
    const space = capSpace(state);
    const preferred = available.filter((player) => !reserved.some((held) => held.id === player.id));
    const selected = [...preferred.slice(0, OUTSIDE_BOARD_SIZE - reserved.length), ...reserved];
    if (state.capMode === "hard" && !selected.some((player) => player.cap <= space + 0.05)) {
      const affordable = preferred.find((player) => player.cap <= space + 0.05);
      const replace = selected.findLastIndex((player) => !reserved.some((held) => held.id === player.id));
      if (affordable && replace >= 0) selected[replace] = affordable;
    }
    state.flags.faShown = [...shown, ...selected.map((player) => player.id)].join(",");
    return selected;
  }
  const needPositions = freeAgencyNeedPositions(state);
  const needsKicker = needPositions.includes("K");
  const space = capSpace(state);
  const fits = (player: Player) => state.capMode !== "hard" || player.cap <= space + 0.05;
  if (state.capMode === "hard" && !available.some(fits)) {
    const affordableRepeat = pool
      .filter(fits)
      .sort((a, b) => b.ovr - a.ovr || a.cap - b.cap)[0];
    if (affordableRepeat) available.push(affordableRepeat);
  }
  const best = (players: Player[]) => players.slice().sort((a, b) => Number(fits(b)) - Number(fits(a)) || b.ovr - a.ovr || a.cap - b.cap)[0];
  const selected: Player[] = [];
  const reserve = (player?: Player) => {
    if (player && selected.length < OUTSIDE_BOARD_SIZE && !selected.some((held) => held.id === player.id)) selected.push(player);
  };
  reserve(best(available.filter((player) => player.pos === "QB")));
  if (needsKicker) reserve(best(available.filter((player) => player.pos === "K")));
  if (String(state.flags.plan ?? state.owner.priority) === "stars") reserve(best(available.filter((player) => player.ovr >= 86 && fits(player))));
  for (const pos of needPositions) {
    reserve(best(available.filter((player) => player.pos === pos && fits(player))));
  }
  const preferred = available
    .filter((player) => !selected.some((held) => held.id === player.id))
    .sort((a, b) => Number(fits(b)) - Number(fits(a)) || Number(needPositions.includes(b.pos)) - Number(needPositions.includes(a.pos)) || b.ovr - a.ovr || a.cap - b.cap);
  selected.push(...preferred.slice(0, OUTSIDE_BOARD_SIZE - selected.length));
  if (state.capMode === "hard" && !selected.some((player) => player.cap <= space + 0.05)) {
    const affordable = preferred.find((player) => player.cap <= space + 0.05);
    const replace = selected.findLastIndex((player) => player.pos !== "QB");
    if (affordable && replace >= 0) selected[replace] = affordable;
  }
  state.flags.faShown = [...shown, ...selected.map((player) => player.id)].join(",");
  return selected;
}

export function freeAgentNegotiationPreview(state: SeasonState, deal: Player) {
  const askAnnual = deal.cap;
  const askYears = offerYears(deal);
  const ownPlayer = deal.origin === state.teamId;
  const rosterNeed = needs(yourRoster(state).filter((player) => player.years > 0)).has(deal.pos);
  const leveragePoints =
    (deal.ovr >= 88 ? 2 : deal.ovr >= 82 ? 1 : 0) +
    (deal.pos === "QB" && deal.ovr >= 82 ? 1 : 0) +
    (ownPlayer && deal.ovr >= 80 ? 1 : 0) -
    (deal.age >= 34 ? 2 : deal.age >= 31 ? 1 : 0) -
    (state.faWave === 3 ? 1 : 0);
  const leverage = leveragePoints >= 2 ? "strong" : leveragePoints <= -1 ? "limited" : "standard";
  const securityYears = Math.min(4, askYears + 1);
  const securityAnnual = Math.round(askAnnual * 0.94 * 10) / 10;
  const teamAnnual = Math.round(askAnnual * 0.86 * 10) / 10;
  const demandReason = leverage === "strong"
    ? `${deal.name} has strong leverage because of ${deal.ovr >= 88 ? "top-tier play" : "position value"}${ownPlayer ? " and your retention interest" : ""}.`
    : leverage === "limited"
      ? `${deal.name}'s age and this stage of the market limit the alternatives.`
      : `${deal.name} has a competitive market at this rating, age, and position.`;
  const fitReason = rosterNeed
    ? `Your roster has a clear need at ${deal.pos}, which strengthens the pitch.`
    : `Your roster does not show an urgent ${deal.pos} need, so price and security carry the pitch.`;
  return {
    askAnnual,
    askYears,
    leverage,
    rosterNeed,
    demandReason,
    fitReason,
    securityAnnual,
    securityYears,
    teamAnnual,
    teamYears: askYears,
  } as const;
}

export function freeAgentSigningImpactPreview(state: SeasonState, deal: Player, annual = deal.cap) {
  const over = state.capMode === "payroll" && capSpace(state) - annual < -0.05;
  return meterImpactPreview(state, {
    owner: over ? -6 : deal.ovr >= 88 ? 2 : 0,
    fans: deal.ovr >= 85 ? 4 : 1,
    locker: deal.age >= 31 ? -1 : 1,
  });
}

function doSign(state: SeasonState, playerId: string): SeasonState {
  if (state.phase !== "fa") throw new Error("Free agency is closed");
  if (state.faNegotiation) throw new Error("Finish or leave the open negotiation first");
  if ((state.faNegotiatedIds ?? []).includes(playerId)) throw new Error("That player's camp ended talks for this market window");
  const deal = state.faBoard.find((p) => p.id === playerId);
  if (!deal) throw new Error("That player is off the board");
  return completeFreeAgentSigning(state, deal, deal.cap, offerYears(deal), "met the asking price");
}

function doStartFreeAgentNegotiation(state: SeasonState, playerId: string): SeasonState {
  if (state.phase !== "fa") throw new Error("Free agency is closed");
  if (state.faNegotiation) throw new Error("Finish or leave the open negotiation first");
  if ((state.faNegotiatedIds ?? []).includes(playerId)) throw new Error("That player's camp ended talks for this market window");
  const deal = state.faBoard.find((player) => player.id === playerId);
  if (!deal) throw new Error("That player is off the board");
  state.faNegotiation = { playerId, status: "open" };
  return state;
}

function doCancelFreeAgentNegotiation(state: SeasonState): SeasonState {
  if (state.phase !== "fa" || !state.faNegotiation) throw new Error("No negotiation is open");
  if (state.faNegotiation.status === "counter") throw new Error("Answer the counteroffer or walk away");
  state.faNegotiation = null;
  return state;
}

function doFreeAgentOffer(
  state: SeasonState,
  playerId: string,
  strategy: "ask" | "security" | "team",
): SeasonState {
  if (state.phase !== "fa") throw new Error("Free agency is closed");
  if (!state.faNegotiation || state.faNegotiation.playerId !== playerId || state.faNegotiation.status !== "open") {
    throw new Error("Open this player's negotiation before making an offer");
  }
  if ((state.faNegotiatedIds ?? []).includes(playerId)) throw new Error("That player's camp already answered an offer");
  const deal = state.faBoard.find((player) => player.id === playerId);
  if (!deal) throw new Error("That player is off the board");
  const preview = freeAgentNegotiationPreview(state, deal);
  const annual = strategy === "ask" ? preview.askAnnual : strategy === "security" ? preview.securityAnnual : preview.teamAnnual;
  const years = strategy === "security" ? preview.securityYears : strategy === "team" ? preview.teamYears : preview.askYears;
  if (state.capMode === "hard" && annual > capSpace(state) + 0.05) throw new Error("That offer does not fit under the cap");
  state.faNegotiatedIds = [...(state.faNegotiatedIds ?? []), playerId];
  if (strategy === "ask") return completeFreeAgentSigning(state, deal, annual, years, "met the asking price");

  const fitBonus = preview.rosterNeed ? 0.04 : 0;
  const returnBonus = deal.origin === state.teamId ? 0.01 : 0;
  const securityBonus = Math.max(0, years - preview.askYears) * (deal.age >= 31 ? 0.025 : 0.035);
  const offerScore = annual / Math.max(0.1, preview.askAnnual) + fitBonus + returnBonus + securityBonus;
  const threshold = preview.leverage === "strong" ? 1 : preview.leverage === "limited" ? 0.9 : 0.95;
  const gap = threshold - offerScore;
  const offerLabel = strategy === "security" ? "security offer" : "team-friendly offer";
  if (gap <= 0.0001) {
    return completeFreeAgentSigning(state, deal, annual, years, `accepted the ${offerLabel}`);
  }
  if (gap <= 0.12) {
    const neededRatio = Math.max(0.9, threshold - fitBonus - returnBonus - securityBonus);
    const counterAnnual = Math.min(preview.askAnnual, Math.round(preview.askAnnual * neededRatio * 10) / 10);
    const message = `${preview.demandReason} ${preview.fitReason} The camp countered instead of ending talks.`;
    state.faNegotiation = {
      playerId,
      status: "counter",
      counterAnnual,
      counterYears: years,
      submittedAnnual: annual,
      submittedYears: years,
      message,
    };
    state.log.push(`Offered ${deal.name} ${formatMoney(annual)} per year for ${years} years; the camp countered at ${formatMoney(counterAnnual)} for ${years} years.`);
    state.headlines = makeHeadlines(state, "neutral", {
      beat: `${deal.name}'s camp sent back one number.`,
      national: "A counteroffer is a decision, not an invitation to click forever.",
      analytics: `The counter is ${formatMoney(counterAnnual)} per year for ${years} years.`,
    });
    return state;
  }
  const message = `${preview.demandReason} ${preview.fitReason} The offer was too far below the market for a counter.`;
  state.faNegotiation = null;
  state.flags[`fa-negotiation:${playerId}`] = message;
  state.log.push(`Offered ${deal.name} ${formatMoney(annual)} per year for ${years} years; talks ended without a counter.`);
  state.headlines = makeHeadlines(state, "negative", {
    beat: `${deal.name}'s camp ended the conversation.`,
    national: "A low offer can save cap room. It can also save the player a return call.",
    analytics: message,
  });
  return state;
}

function doFreeAgentCounter(state: SeasonState, accept: boolean): SeasonState {
  if (state.phase !== "fa" || !state.faNegotiation || state.faNegotiation.status !== "counter") {
    throw new Error("No counteroffer is waiting");
  }
  const negotiation = state.faNegotiation;
  const deal = state.faBoard.find((player) => player.id === negotiation.playerId);
  if (!deal) throw new Error("That player is off the board");
  if (!accept) {
    const message = negotiation.message ?? "You walked away from the counteroffer.";
    state.flags[`fa-negotiation:${deal.id}`] = `${message} You walked away.`;
    state.log.push(`Walked away from ${deal.name}'s counteroffer.`);
    state.faNegotiation = null;
    state.headlines = makeHeadlines(state, "neutral", {
      beat: `You walked away from ${deal.name}'s counter.`,
      national: "Discipline is still a choice, even after the agent calls back.",
      analytics: `No contract was added. Space remains ${formatMoney(capSpace(state))}.`,
    });
    return state;
  }
  const annual = negotiation.counterAnnual ?? deal.cap;
  const years = negotiation.counterYears ?? offerYears(deal);
  if (state.capMode === "hard" && annual > capSpace(state) + 0.05) throw new Error("The counteroffer does not fit under the cap");
  return completeFreeAgentSigning(state, deal, annual, years, "accepted the camp's counteroffer");
}

export function freeAgentSecondCounterPreview(state: SeasonState, deal: Player) {
  const negotiation = state.faNegotiation;
  if (!negotiation || negotiation.status !== "counter" || negotiation.playerId !== deal.id) return null;
  const first = freeAgentNegotiationPreview(state, deal);
  const campAnnual = negotiation.counterAnnual ?? deal.cap;
  const submittedAnnual = negotiation.submittedAnnual ?? Math.round(campAnnual * 0.94 * 10) / 10;
  const annual = Math.min(campAnnual - 0.1, Math.max(submittedAnnual, Math.round(campAnnual * 0.97 * 10) / 10));
  const years = negotiation.counterYears ?? negotiation.submittedYears ?? offerYears(deal);
  const contracted = yourRoster(state).filter((player) => player.years > 0);
  const rosterNeed = needs(contracted).has(deal.pos);
  const ownPlayer = deal.origin === state.teamId;
  const security = Math.max(0, years - first.askYears);
  const acceptChance = clamp(80 + (rosterNeed ? 5 : 0) + (ownPlayer ? 5 : 0) + (security > 0 ? 5 : 0) - (first.leverage === "strong" ? 5 : 0), 80, 90);
  return {
    annual: Math.round(Math.max(0.1, annual) * 10) / 10,
    years,
    acceptChance,
    walkChance: 100 - acceptChance,
    reason: `${rosterNeed ? `Need at ${deal.pos} helps` : `No urgent ${deal.pos} need`} · ${ownPlayer ? "incumbent relationship helps" : "outside signing"} · ${first.leverage} player leverage`,
  };
}

function doFreeAgentSecondCounter(state: SeasonState): SeasonState {
  if (state.phase !== "fa" || !state.faNegotiation || state.faNegotiation.status !== "counter") {
    throw new Error("No counteroffer is waiting");
  }
  const negotiation = state.faNegotiation;
  const deal = state.faBoard.find((player) => player.id === negotiation.playerId);
  if (!deal) throw new Error("That player is off the board");
  const preview = freeAgentSecondCounterPreview(state, deal);
  if (!preview) throw new Error("A second counter is not available");
  if (state.capMode === "hard" && preview.annual > capSpace(state) + 0.05) throw new Error("The second counter does not fit under the cap");
  const rng = makeRng(hashSeed(state.seed, "fa-second-counter", deal.id, state.year, state.faWave));
  if (rng.next() < preview.acceptChance / 100) {
    return completeFreeAgentSigning(state, deal, preview.annual, preview.years, "accepted your one final counter");
  }
  const message = `Your final counter at ${formatMoney(preview.annual)} per year carried a ${preview.walkChance}% walk-away risk. The seeded result ended talks.`;
  state.flags[`fa-negotiation:${deal.id}`] = message;
  state.log.push(`Countered ${deal.name}'s camp once at ${formatMoney(preview.annual)} per year; the player walked away.`);
  state.faNegotiation = null;
  state.headlines = makeHeadlines(state, "negative", {
    beat: `${deal.name}'s camp ended the conversation after your final counter.`,
    national: "One last ask can create room. It can also end the call.",
    analytics: `${message} No contract was added. Space remains ${formatMoney(capSpace(state))}.`,
  });
  return state;
}

function completeFreeAgentSigning(
  state: SeasonState,
  deal: Player,
  annual: number,
  years: number,
  negotiationResult: string,
): SeasonState {
  if (state.capMode === "hard" && annual > capSpace(state) + 0.05) throw new Error("Not enough cap room");
  if (deal.origin && deal.origin !== state.teamId) {
    const old = state.teams[deal.origin];
    if (old) old.roster = old.roster.filter((p) => p.id !== deal.id);
  }
  const roster = yourRoster(state);
  const existing = roster.find((p) => p.id === deal.id);
  if (existing) {
    existing.cap = annual;
    existing.years = years;
  } else {
    roster.push({ ...deal, cap: annual, years, origin: deal.origin, drafted: false });
  }
  state.flags[`signed:${deal.id}`] = state.year;
  state.faBoard = state.faBoard.filter((p) => p.id !== deal.id);
  state.faNegotiation = null;
  const over = state.capMode === "payroll" && capSpace(state) < 0;
  const preview = freeAgentSigningImpactPreview(state, deal, 0);
  const ownerChange = preview.owner.requested;
  const fanChange = preview.fans.requested;
  const lockerChange = preview.locker.requested;
  const reactionReasons = [
    ownerChange === -6 ? "payroll-guide overage: owner −6" : ownerChange === 2 ? "headline player: owner +2" : "owner 0",
    deal.ovr >= 85 ? "star arrival: fans +4" : "roster addition: fans +1",
    deal.age >= 31 ? "veteran competition: locker −1" : "younger addition: locker +1",
  ].join("; ");
  const before = { ...state.meters };
  bump(state, ownerChange, fanChange, lockerChange);
  pushDecision(state, "Free agency", `Signed ${deal.name}`, `Signed ${deal.name} for ${formatMoney(annual)} per year over ${years} ${years === 1 ? "year" : "years"}; ${negotiationResult}. Reactions: ${reactionReasons}. ${meterChanges(before, state.meters)}`, deal.ovr >= 85 ? 3 : 1);
  if (over) queueRipple(state, 3, payrollRipple());
  state.headlines = makeHeadlines(state, "positive", {
    beat: `${deal.name} is yours. ${formatMoney(annual)} a year, ${years} ${years === 1 ? "year" : "years"} on the sheet.`,
    national: deal.ovr >= 88 ? `${gmSubject(state.gmName)} just bought a headline.` : `${deal.name} is a fit, not a parade.`,
    analytics: `${negotiationResult[0]?.toUpperCase()}${negotiationResult.slice(1)}. Space after the deal: ${formatMoney(capSpace(state))}. ${over ? "The owner will read this number." : "The cap still closes."} Reactions: ${reactionReasons}. ${meterChanges(before, state.meters)}`,
  });
  return state;
}

function doTag(state: SeasonState, playerId: string): SeasonState {
  if (state.phase !== "fa" || state.faWave !== 1) throw new Error("The franchise-tag window is closed");
  if (state.faNegotiation) throw new Error("Finish or leave the open negotiation first");
  if (state.franchiseTagUsed) throw new Error("The franchise tag was already used this season");
  const deal = state.faBoard.find((player) => player.id === playerId && player.origin === state.teamId);
  if (!deal) throw new Error("Only your own expiring player can be tagged");
  const tag = Math.round(marketAsk(deal, salaryScale(state.capLimit)) * 1.08 * 10) / 10;
  if (state.capMode === "hard" && tag > capSpace(state) + 0.05) throw new Error("Not enough cap room for the franchise tag");
  const player = yourRoster(state).find((candidate) => candidate.id === playerId);
  if (!player) throw new Error("That player is no longer on your roster");
  player.cap = tag;
  player.years = 1;
  state.franchiseTagUsed = true;
  state.faBoard = state.faBoard.filter((candidate) => candidate.id !== playerId);
  bump(state, 0, player.ovr >= 85 ? 2 : 0, -2);
  pushDecision(state, "Free agency", `Tagged ${player.name}`, `Used the one-year franchise tag at $${tag.toFixed(1)}M.`, 0);
  state.headlines = makeHeadlines(state, "neutral", {
    beat: `${player.name} stays for one year on the franchise tag.`,
    national: "The tag keeps the player. It does not settle the contract.",
    analytics: `Tag charge ${formatMoney(tag)}. Space after the move: ${formatMoney(capSpace(state))}.`,
  });
  return state;
}

export function franchiseTagImpactPreview(state: SeasonState, player: Player) {
  return meterImpactPreview(state, {
    owner: 0,
    fans: player.ovr >= 85 ? 2 : 0,
    locker: -2,
  });
}

export function closeFreeAgencyImpactPreview(state: SeasonState) {
  const unsignedCorePlayer = yourRoster(state).some((player) => player.years <= 0 && player.ovr >= 84);
  return meterImpactPreview(state, unsignedCorePlayer
    ? { owner: -1, fans: -4, locker: -3 }
    : { owner: 0, fans: 0, locker: 0 });
}

function payrollRipple(): Decision {
  return {
    id: "payroll-heat",
    kicker: "Owner",
    title: "The payroll leaked",
    body: "You spent past the number the owner thought was the plan. A reporter has the sheet. You can defend the stars or cut a smaller deal loose.",
    options: [
      { id: "defend", label: "Defend the spending", detail: "The names are why the building is relevant.", owner: -2, fans: 3, locker: 1, log: "Defended the payroll in public.", swing: -1 },
      { id: "trim", label: "Promise a cut before camp", detail: "You buy the owner back.", owner: 4, fans: -2, locker: -2, log: "Promised to trim the payroll before camp.", tag: "trim", swing: 2 },
    ],
  };
}

function doNextWave(state: SeasonState): SeasonState {
  if (state.phase !== "fa") throw new Error("Free agency is closed");
  if (state.faNegotiation) throw new Error("Finish or leave the open negotiation before advancing the market");
  if (state.faWave < 3) {
    state.faWave += 1;
    state.faBoard = buildBoard(state, state.faWave);
    state.headlines = makeHeadlines(state, "neutral", {
      beat: state.faWave === 2 ? "Your unsigned players are now on the market. The first outside wave is on the board." : "The last outside wave is thinner. The mistakes are cheaper, too.",
      national: state.faWave === 2
        ? "The outside market is open. The first offers will set the pace."
        : "The market always feels slower on day two. It is not kinder.",
      analytics: `Outside market · Wave ${state.faWave - 1} of 2. Space ${formatMoney(capSpace(state))}.`,
    });
    return state;
  }
  const roster = yourRoster(state);
  const walking = roster.filter((p) => p.years <= 0);
  state.teams[state.teamId].roster = roster.filter((p) => p.years > 0);
  state.walked.push(...walking.map((p) => p.name));
  const cpuSignings = allocateRemainingFreeAgents(state, walking);
  state.faPool = [];
  if (walking.some((p) => p.ovr >= 84)) bump(state, -1, -4, -3);
  state.phase = "trade";
  state.tradeOffers = makeOffers(state);
  state.headlines = makeHeadlines(state, walking.length ? "negative" : "neutral", {
    beat: walking.length ? `${walking.map((p) => p.name).join(", ")} hit the market unsigned.` : "None of your players hit free agency.",
    national: "The phones start. Three teams think you are a seller.",
    analytics: `${cpuSignings} remaining outside free agent${cpuSignings === 1 ? "" : "s"} joined CPU teams. Trade values weigh rating, age, position, contract control, cap cost, and draft-pick value.`,
  });
  return state;
}

function allocateRemainingFreeAgents(state: SeasonState, newlyAvailable: Player[] = []): number {
  const rostered = new Set(Object.values(state.teams).flatMap((team) => team.roster.map((player) => player.id)));
  const candidates = [...(state.faPool ?? []), ...newlyAvailable.map((player) => ({
    ...player,
    origin: state.teamId,
    cap: Math.round(marketAsk(player, salaryScale(state.capLimit)) * 1.12 * 10) / 10,
  }))]
    .filter((player) => !rostered.has(player.id) && player.ovr >= 70)
    .sort((a, b) => b.ovr - a.ovr);
  const signings = new Map<string, number>();
  let placed = 0;
  for (const player of candidates) {
    const destination = Object.values(state.teams)
      .filter((team) => team.id !== state.teamId)
      .filter((team) => (signings.get(team.id) ?? 0) < 2)
      .filter((team) => committedPayroll(team.roster) + player.cap <= state.capLimit)
      .map((team) => {
        const positionalCount = team.roster.filter((candidate) => candidate.pos === player.pos).length;
        const rating = teamRatings(state, team.id);
        const needBonus = needs(team.roster).has(player.pos) ? 18 : Math.max(0, 3 - positionalCount) * 3;
        return { team, score: needBonus + (170 - rating.off - rating.def) };
      })
      .sort((a, b) => b.score - a.score || a.team.id.localeCompare(b.team.id))[0]?.team;
    if (!destination) continue;
    destination.roster.push({ ...player, years: offerYears(player), drafted: false });
    signings.set(destination.id, (signings.get(destination.id) ?? 0) + 1);
    placed += 1;
  }
  if (placed) state.log.push(`${placed} remaining outside free agents signed with CPU teams after your market closed.`);
  return placed;
}

function makeOffers(state: SeasonState): TradeOffer[] {
  const rng = makeRng(hashSeed(state.seed, "trades", state.year));
  const roster = yourRoster(state).filter((p) => p.pos !== "K");
  const qbs = roster.filter((p) => p.pos === "QB");
  const eligible = roster.filter((p) =>
    p.ovr >= 74 &&
    p.ovr <= 90 &&
    (p.pos !== "QB" || qbs.length > 1) &&
    state.flags[`signed:${p.id}`] !== state.year &&
    !tradeContactedRecently(state, p.id)
  );
  const recentTargets = new Set(state.recentTradeTargets ?? []);
  const freshTargets = shuffle(eligible.filter((player) => !recentTargets.has(player.id)), rng);
  const fallbackTargets = shuffle(eligible.filter((player) => recentTargets.has(player.id)), rng);
  const candidates = [...freshTargets, ...fallbackTargets].slice(0, 3);
  const others = state.directory.filter((t) => t.id !== state.teamId);
  const recentTeams = new Set(state.recentTradeTeams ?? []);
  const callers = [...shuffle(others.filter((team) => !recentTeams.has(team.id)), rng), ...shuffle(others.filter((team) => recentTeams.has(team.id)), rng)];
  const valueCopy: Record<TradeOffer["fair"], string[]> = {
    bargain: [
      "{TEAM} is paying above the chart. The extra value is real; the roster cost is yours to judge.",
      "{TEAM} pushed the offer past fair value. This is the kind of call that tests attachment.",
      "{TEAM} wants the player enough to pay a premium. The decision is value versus continuity.",
    ],
    fair: [
      "{TEAM} is in the right neighborhood. The return and the player carry similar modeled value.",
      "{TEAM} put a balanced offer on the table. This comes down to roster direction.",
      "{TEAM} met the market without overreaching. Either answer is defensible.",
    ],
    fleece: [
      "{TEAM} wants {PLAYER} for less than the chart says he is worth.",
      "{TEAM} is asking you to sell low on {PLAYER}. The cap relief does not erase the value gap.",
      "{TEAM} opened below market for {PLAYER}. Accepting would need a reason beyond the return.",
    ],
  };
  const offers = candidates.map((player, index) => {
    const from = callers[index % Math.max(1, callers.length)] ?? others[0];
    const targetFactor = index === 0 ? 1.08 : index === 1 ? 0.9 : 0.62;
    const outgoingValue = playerTradeValue(player);
    const pickRound = pickRoundClosestToValue(outgoingValue * (index === 0 ? 0.9 : index === 1 ? 0.65 : 0.4));
    const pickValue = pickTradeValue(pickRound);
    const sourceRoster = state.teams[from.id]?.roster ?? [];
    const sourceQuarterbacks = sourceRoster.filter((candidate) => candidate.pos === "QB").sort((a, b) => b.ovr - a.ovr);
    const incomingPool = sourceRoster
      .filter((candidate) => candidate.pos === player.pos || candidate.ovr <= player.ovr - 4)
      .filter((candidate) => {
        const protectedYoungQuarterback = candidate.pos === "QB" && candidate.age <= 27 && candidate.ovr >= 82;
        if (protectedYoungQuarterback && (player.pos !== "QB" || player.age > 27 || player.ovr < candidate.ovr - 2)) return false;
        if (candidate.pos === "QB" && sourceQuarterbacks[0]?.id === candidate.id && sourceQuarterbacks.length <= 2) return false;
        return playerTradeValue(candidate) + pickValue <= outgoingValue * targetFactor;
      })
      .sort((a, b) => playerTradeValue(b) - playerTradeValue(a));
    const incoming = index === 2 ? null : incomingPool[0] ? { ...incomingPool[0] } : null;
    const returnValue = pickValue + (incoming ? playerTradeValue(incoming) : 0);
    const fair = tradeFairness(returnValue, outgoingValue);
    return {
      id: `offer-${player.id}`,
      fromTeamId: from.id,
      wantId: player.id,
      wantName: player.name,
      incoming,
      pickRound,
      pickYear: pickRound ? state.year + 1 : null,
      blurb: rng.pick(valueCopy[fair]).replace("{TEAM}", from.abbr).replace("{PLAYER}", player.name),
      fair,
    };
  });
  state.recentTradeTargets = [...(state.recentTradeTargets ?? []), ...offers.map((offer) => offer.wantId)].slice(-12);
  state.recentTradeTeams = [...(state.recentTradeTeams ?? []), ...offers.map((offer) => offer.fromTeamId)].slice(-12);
  for (const offer of offers) state.flags[`trade-contact:${offer.wantId}`] = state.year;
  return offers;
}

function tradeContactedRecently(state: SeasonState, playerId: string): boolean {
  const lastContact = state.flags[`trade-contact:${playerId}`];
  return typeof lastContact === "number" && lastContact >= state.year - 1;
}

export function tradeValueLabel(fair: TradeOffer["fair"]): string {
  if (fair === "bargain") return "Good value for you";
  if (fair === "fleece") return "Poor value for you";
  return "Fair value for you";
}

export function tradeFairness(returnValue: number, outgoingValue: number): TradeOffer["fair"] {
  const ratio = returnValue / Math.max(1, outgoingValue);
  if (ratio >= 0.92) return "bargain";
  if (ratio >= 0.55) return "fair";
  return "fleece";
}

export function tradeIncomingName(player: Player): string {
  return player.origin === "replacement" || /\bReplacement\b/i.test(player.name)
    ? `depth ${player.pos}`
    : `${player.name} · ${player.pos}`;
}

export function tradeOutgoingLabel(state: SeasonState, offer: TradeOffer): string {
  const player = yourRoster(state).find((candidate) => candidate.id === offer.wantId);
  return player
    ? `${player.pos} ${player.name} · ${player.ovr} OVR · ${formatMoney(player.cap)}`
    : offer.wantName;
}

export function meterImpactPreview(state: SeasonState, changes: Partial<SeasonState["meters"]>) {
  const effect = (before: number, requested: number, ceiling: number) => {
    const after = requested === 0 ? before : clamp(Math.round(before + requested), 0, ceiling);
    const result = { requested, applied: after - before } as {
      requested: number;
      applied: number;
      before: number;
      after: number;
    };
    // Keep the long-standing enumerable preview contract stable for callers
    // and snapshots while giving the UI enough context to distinguish a true
    // boundary cap from ordinary whole-point meter rounding.
    Object.defineProperties(result, {
      before: { value: before },
      after: { value: after },
    });
    return result;
  };
  return {
    owner: effect(state.meters.owner, changes.owner ?? 0, 96),
    fans: effect(state.meters.fans, changes.fans ?? 0, 100),
    locker: effect(state.meters.locker, changes.locker ?? 0, 96),
  };
}

export function tradeImpactPreview(state: SeasonState, offer: TradeOffer) {
  const sent = yourRoster(state).find((player) => player.id === offer.wantId);
  return {
    ...meterImpactPreview(state, {
      owner: offer.fair === "bargain" ? 4 : offer.fair === "fair" ? 1 : -4,
      fans: offer.fair === "fleece" ? -3 : 0,
      locker: sent && sent.ovr >= 85 ? -2 : 0,
    }),
    capRoomChange: Math.round(((sent?.cap ?? 0) - (offer.incoming?.cap ?? 0)) * 10) / 10,
  };
}

function shopTradeOffer(offer: TradeOffer): TradeOffer {
  return { ...offer, fair: offer.fair === "fleece" ? "fleece" : "fair" };
}

export function shopTradeImpactPreview(state: SeasonState, offer: TradeOffer) {
  return tradeImpactPreview(state, shopTradeOffer(offer));
}

const TRADE_POSITION_MULTIPLIER: Record<Pos, number> = {
  QB: 1.65, EDGE: 1.18, WR: 1.08, CB: 1.02, OL: 1, DL: 0.96,
  LB: 0.88, S: 0.84, TE: 0.78, RB: 0.65, K: 0.18,
};

export function playerTradeValue(player: Player): number {
  const ageFactor = player.age <= 24 ? 1.2 : player.age <= 28 ? 1.08 : player.age <= 30 ? 0.94 : player.age <= 32 ? 0.76 : player.age <= 34 ? 0.54 : 0.34;
  const controlFactor = player.years <= 0 ? 0.68 : player.years === 1 ? 0.86 : player.years >= 3 ? 1.1 : 1;
  const market = Math.max(1, marketAsk(player));
  const contractFactor = clamp(market / Math.max(1, player.cap), 0.72, 1.22);
  const quality = Math.pow(Math.max(1, player.ovr - 58), 1.45);
  return Math.round(quality * TRADE_POSITION_MULTIPLIER[player.pos] * ageFactor * controlFactor * contractFactor);
}

export function pickTradeValue(round: number): number {
  return ({ 1: 82, 2: 48, 3: 29, 4: 18, 5: 11, 6: 7, 7: 4 } as Record<number, number>)[round] ?? 0;
}

export type BuyTradeQuote = BuyTradeProposal;

export function buyTradeTargets(state: SeasonState): Player[] {
  return Object.entries(state.teams)
    .filter(([teamId]) => teamId !== state.teamId)
    .flatMap(([, team]) => team.roster)
    .filter((player) => player.pos !== "K" && player.years > 0 && player.ovr >= 70 && player.ovr <= 88)
    .sort((a, b) => playerTradeValue(a) - playerTradeValue(b) || b.ovr - a.ovr || a.id.localeCompare(b.id));
}

export function buyTradeTargetTeam(state: SeasonState, targetPlayerId: string): string | null {
  return Object.entries(state.teams)
    .filter(([teamId]) => teamId !== state.teamId)
    .find(([, team]) => team.roster.some((player) => player.id === targetPlayerId))?.[0] ?? null;
}

export function rosterNeedPositions(state: SeasonState): Pos[] {
  return [...needs(yourRoster(state))].sort();
}

export function buyTradeQuote(state: SeasonState, targetPlayerId: string, offerRound: number): BuyTradeQuote {
  if (state.phase !== "trade") throw new Error("The trade window is shut");
  if (!Number.isInteger(offerRound) || offerRound < 1 || offerRound > 7) throw new Error("Choose a valid draft round");
  const targetTeam = Object.entries(state.teams)
    .filter(([teamId]) => teamId !== state.teamId)
    .find(([, team]) => team.roster.some((player) => player.id === targetPlayerId));
  const target = targetTeam?.[1].roster.find((player) => player.id === targetPlayerId);
  if (!targetTeam || !target) throw new Error("That player is not available from another club");
  const offerYear = state.year + 1;
  const alreadySent = (state.sentPicks ?? []).some((pick) => pick.year === offerYear && pick.round === offerRound);
  const pickValue = pickTradeValue(offerRound);
  const playerValue = playerTradeValue(target);
  const capRoomChange = Math.round(-target.cap * 10) / 10;
  const projectedCapRoom = Math.round((capSpace(state) + capRoomChange) * 10) / 10;
  const enoughValue = pickValue >= playerValue * 0.72;
  const capFits = state.capMode !== "hard" || projectedCapRoom >= -0.05;
  const accepted = !alreadySent && enoughValue && capFits;
  const reason = alreadySent
    ? `Your ${offerYear} round-${offerRound} pick is already committed.`
    : !capFits
      ? `The contract would put the club ${formatMoney(Math.abs(projectedCapRoom))} over the hard cap.`
      : !enoughValue
        ? "The other club wants a stronger draft asset."
        : "The other club accepts the draft compensation; the roster will change only if you complete the trade.";
  const unsigned = {
    targetTeamId: targetTeam[0], targetPlayerId, targetName: target.name, offerRound, offerYear,
    pickValue, playerValue, capRoomChange, projectedCapRoom, accepted, reason,
  };
  return { ...unsigned, signature: JSON.stringify(unsigned) };
}

export function buyTradeProposalStatus(state: SeasonState): { quote: BuyTradeQuote; stale: boolean } | null {
  const saved = state.buyProposal;
  if (!saved) return null;
  try {
    const quote = buyTradeQuote(state, saved.targetPlayerId, saved.offerRound);
    return { quote, stale: quote.signature !== saved.signature };
  } catch {
    return { quote: saved, stale: true };
  }
}

function doBuyQuote(state: SeasonState, targetPlayerId: string, offerRound: number): SeasonState {
  state.buyProposal = buyTradeQuote(state, targetPlayerId, offerRound);
  return state;
}

export function completeAcceptedBuyTrade(state: SeasonState, quote: BuyTradeQuote): SeasonState {
  const current = buyTradeQuote(state, quote.targetPlayerId, quote.offerRound);
  if (!current.accepted) throw new Error(current.reason);
  if (current.targetTeamId !== quote.targetTeamId || current.offerYear !== quote.offerYear) throw new Error("That buy-side quote is stale");
  const next = clone(state);
  const seller = next.teams[current.targetTeamId];
  const targetIndex = seller.roster.findIndex((player) => player.id === current.targetPlayerId);
  if (targetIndex < 0) throw new Error("That player is no longer available");
  const [target] = seller.roster.splice(targetIndex, 1);
  next.teams[next.teamId].roster.push({ ...target, origin: current.targetTeamId });
  next.sentPicks ??= [];
  next.sentPicks.push({ round: current.offerRound, year: current.offerYear, toTeamId: current.targetTeamId });
  pushDecision(next, "Trade", `Acquired ${target.name}`, `Acquired ${target.name} from ${teamById(current.targetTeamId, next.directory).city} for the ${current.offerYear} round-${current.offerRound} pick.`, 0);
  return next;
}

function doCompleteBuyTrade(state: SeasonState, signature: string): SeasonState {
  if (!state.buyProposal) throw new Error("Request a fresh buy-side quote first");
  const status = buyTradeProposalStatus(state);
  if (!status || status.stale || signature !== state.buyProposal.signature || signature !== status.quote.signature) {
    state.buyProposal = status?.quote ?? null;
    throw new Error("Those terms changed. Review a fresh quote before completing the trade");
  }
  if (!status.quote.accepted) throw new Error(status.quote.reason);
  const completed = completeAcceptedBuyTrade(state, status.quote);
  completed.buyProposal = null;
  return completed;
}

function pickRoundClosestToValue(value: number): number {
  return [1, 2, 3, 4, 5, 6, 7]
    .sort((a, b) => Math.abs(pickTradeValue(a) - value) - Math.abs(pickTradeValue(b) - value) || a - b)[0] ?? 7;
}

function doTrade(state: SeasonState, offerId: string, accept: boolean): SeasonState {
  if (state.phase !== "trade") throw new Error("The trade window is shut");
  const offer = state.tradeOffers.find((o) => o.id === offerId);
  if (!offer) throw new Error("That offer expired");
  if (accept) {
    const capRoomChange = tradeImpactPreview(state, offer).capRoomChange;
    const projectedSpace = Math.round((capSpace(state) + capRoomChange) * 10) / 10;
    if (state.capMode === "hard" && projectedSpace < -0.05 && capRoomChange < -0.05) {
      throw new Error(`That trade would put the club ${formatMoney(Math.abs(projectedSpace))} over the hard cap`);
    }
    applyOffer(state, offer);
  }
  else {
    const caller = teamById(offer.fromTeamId, state.directory).city;
    pushDecision(state, "Trade", `Passed on ${offer.wantName}`, `Declined the ${caller} call about ${offer.wantName}.`, 0);
    state.headlines = makeHeadlines(state, "neutral", {
      beat: `${caller}'s offer for ${offer.wantName} is off the table. No roster move was made.`,
      national: `${gmSubject(state.gmName)} passed on the call. The player and pick sheet stay where they were.`,
      analytics: `Declined ${tradeValueLabel(offer.fair).toLowerCase()}. Owner ${state.meters.owner} → ${state.meters.owner} (0), fans ${state.meters.fans} → ${state.meters.fans} (0), locker ${state.meters.locker} → ${state.meters.locker} (0).`,
    });
  }
  state.tradeOffers = state.tradeOffers.filter((o) => o.id !== offerId);
  return state;
}

function applyOffer(state: SeasonState, offer: TradeOffer) {
  const roomBefore = capSpace(state);
  const beforeMeters = { ...state.meters };
  const impact = tradeImpactPreview(state, offer);
  const roster = yourRoster(state);
  const idx = roster.findIndex((p) => p.id === offer.wantId);
  if (idx < 0) throw new Error("That player is not on the roster");
  const sent = roster[idx];
  roster.splice(idx, 1);
  const from = state.teams[offer.fromTeamId];
  if (!from) throw new Error("The offering team no longer exists");
  from.roster.push({ ...sent, origin: state.teamId });
  if (offer.incoming) {
    from.roster = from.roster.filter((p) => p.id !== offer.incoming?.id);
    const internalPlaceholder = /\bReplacement\b/i.test(offer.incoming.name);
    const caller = teamById(offer.fromTeamId, state.directory).city;
    const baseDisplayName = `${caller} depth player`;
    const displayName = roster.some((player) => player.name === baseDisplayName)
      ? `${caller} depth ${offer.incoming.pos}`
      : baseDisplayName;
    roster.push({
      ...offer.incoming,
      name: internalPlaceholder ? displayName : offer.incoming.name,
      origin: offer.fromTeamId,
    });
  }
  if (offer.pickRound && offer.pickYear) {
    state.extraPicks.push({
      round: offer.pickRound,
      year: offer.pickYear,
      source: `Trade with ${teamById(offer.fromTeamId, state.directory).city}`,
    });
  }
  const swing = impact.owner.requested;
  bump(state, swing, impact.fans.requested, impact.locker.requested);
  const got = offer.incoming ? tradeIncomingName(offer.incoming) : offer.pickRound ? `a ${offer.pickYear} round ${offer.pickRound}` : "nothing you wanted";
  const roomAfter = capSpace(state);
  const roomDelta = Math.round((roomAfter - roomBefore) * 10) / 10;
  const roomExplanation = `Cap room ${formatMoney(roomBefore)} → ${formatMoney(roomAfter)} (${roomDelta > 0 ? `increased by ${formatMoney(roomDelta)}` : roomDelta < 0 ? `decreased by ${formatMoney(Math.abs(roomDelta))}` : "unchanged"}) from the annual charges exchanged.`;
  pushDecision(state, "Trade", `Moved ${sent.name}`, `Traded ${sent.name} to ${teamById(offer.fromTeamId, state.directory).city} for ${got}. ${roomExplanation}`, swing);
  state.headlines = makeHeadlines(state, swing >= 0 ? "positive" : "negative", {
    beat: `${sent.name} is gone. Coming back: ${got}.`,
    national: offer.fair === "fleece" ? "That is how you lose a locker room and the trade chart." : "The calls are getting sharper.",
    analytics: `Trade chart: ${tradeValueLabel(offer.fair)}. ${roomExplanation} ${meterChanges(beforeMeters, state.meters)}.`,
  });
}

function doShop(state: SeasonState, playerId: string): SeasonState {
  if (state.phase !== "trade") throw new Error("The trade window is shut");
  if (state.shopUsed) throw new Error("You already shopped a name");
  const player = findPlayer(yourRoster(state), playerId);
  if (!player) throw new Error("Not on the roster");
  const rng = makeRng(hashSeed(state.seed, "shop", playerId));
  const from = state.directory.filter((t) => t.id !== state.teamId)[rng.int(state.directory.length - 1)];
  const outgoingValue = playerTradeValue(player);
  const pickRound = pickRoundClosestToValue(outgoingValue * 0.72);
  const fair = tradeFairness(pickTradeValue(pickRound), outgoingValue);
  state.shop = {
    id: `shop-${player.id}`,
    fromTeamId: from?.id ?? "SF",
    wantId: player.id,
    wantName: player.name,
    incoming: null,
    pickRound,
    pickYear: state.year + 1,
    blurb: `${from?.city ?? "A rival"} will give you a round ${pickRound} next year. No player coming back. Age, position, contract control, and draft value all shape the return. The chart calls this ${tradeValueLabel(fair).toLowerCase()}.`,
    fair,
  };
  state.shopUsed = true;
  return state;
}

function doShopResolve(state: SeasonState, accept: boolean): SeasonState {
  if (!state.shop) throw new Error("Nobody is bidding");
  const offer = state.shop;
  state.shop = null;
  if (accept) applyOffer(state, shopTradeOffer(offer));
  else pushDecision(state, "Trade", `Kept ${offer.wantName}`, `Shopped ${offer.wantName} and kept him.`, 0);
  return state;
}

function beginDraft(state: SeasonState): SeasonState {
  if (state.phase !== "trade") throw new Error("Draft is not open");
  state.phase = "draft";
  state.buyProposal = null;
  state.prospects = makeProspects(state);
  if (state.flags.draftGradeVersion === 2) state.draftBoardVersion = 2;
  state.draftPicks = makeDraftOrder(state);
  state.extraPicks = state.extraPicks.filter((pick) => pick.year > state.year || (pick.year === state.year && pick.round >= 4));
  state.draftCursor = 0;
  advanceCpu(state);
  state.headlines = makeHeadlines(state, "neutral", {
    beat: "The board is up. Your scout's grades and the truth are not the same list.",
    national: "Mock drafts are a hobby. This one counts.",
    analytics: "Perceived grades include scout error. Camp will show the real number.",
  });
  return state;
}

export function prospectCardDetails(prospect: Prospect): { measurable: string; strength: string } {
  const rng = makeRng(hashSeed("prospect-card-v1", prospect.id, prospect.pos));
  const measurable = prospect.measurable ?? (() => {
    if (prospect.pos === "QB") return `Throw velocity ${(54 + rng.float(0, 7)).toFixed(1)} mph`;
    if (["OL", "DL"].includes(prospect.pos)) return `Bench ${24 + rng.int(14)} reps`;
    if (prospect.pos === "K") return `Workout range ${52 + rng.int(10)} yd`;
    return `40-yard dash ${(4.36 + rng.float(0, prospect.pos === "TE" || prospect.pos === "LB" || prospect.pos === "EDGE" ? 0.55 : 0.34)).toFixed(2)} sec`;
  })();
  const strengths: Record<Pos, string[]> = {
    QB: ["Pocket timing", "Play-action touch", "Movement throws"],
    RB: ["Contact balance", "Pass protection", "One-cut burst"],
    WR: ["Release package", "Ball tracking", "Separation underneath"],
    TE: ["Inline blocking", "Seam routes", "Catch radius"],
    OL: ["Anchor strength", "Second-level angles", "Hand placement"],
    DL: ["First-step power", "Run leverage", "Interior counters"],
    EDGE: ["Cornering burst", "Long-arm rush", "Backside pursuit"],
    LB: ["Zone awareness", "Open-field tackling", "Pressure timing"],
    CB: ["Press footwork", "Recovery speed", "Route recognition"],
    S: ["Range over the top", "Box tackling", "Pattern matching"],
    K: ["Kickoff hang time", "Hash consistency", "Late-game routine"],
  };
  return { measurable, strength: prospect.strength ?? rng.pick(strengths[prospect.pos]) };
}

export function ensureProspectDetails(state: SeasonState): void {
  state.prospects = state.prospects.map((prospect) => ({ ...prospect, ...prospectCardDetails(prospect) }));
}

export function scoutGrade(prospect: Prospect): number {
  return prospect.boardGrade ?? prospect.perceived;
}

export function draftScoutTier(prospect: Prospect): string {
  if (prospect.scoutTier) return prospect.scoutTier;
  const grade = scoutGrade(prospect);
  if (grade >= 86) return "First-round grade";
  if (grade >= 68) return "Day-two grade";
  if (grade >= 51) return "Rotation grade";
  return "Developmental grade";
}

function applyDraftGradeCurve(prospects: Prospect[]): Prospect[] {
  return prospects
    .map((prospect, index) => {
      const boardGrade = index < 10
        ? 95 - index
        : index < 32
          ? 84 - Math.floor((index - 10) * 0.8)
          : index < 70
            ? 67 - Math.floor((index - 32) * 0.45)
            : 50 - Math.floor((index - 70) * 0.3);
      const curved = { ...prospect, boardGrade };
      return { ...curved, scoutTier: draftScoutTier(curved), blurb: `${curved.pos} · ${curved.college} · scout grade ${boardGrade}` };
    });
}

function makeProspects(state: SeasonState): Prospect[] {
  const rng = makeRng(hashSeed(state.seed, "draft", state.year));
  const scout = state.staff.scout;
  const accuracy = scout ? scout.development / 5 : 0.45;
  const error = Math.round((1 - accuracy) * 8);
  const prospects: Prospect[] = [];
  const nameCount = FIRSTS.length * LASTS.length;
  const nameOffset = makeRng(hashSeed(state.seed, "draft-names", state.year)).int(nameCount);
  const usedNames = new Set([
    ...Object.values(state.teams).flatMap((team) => team.roster),
    ...(state.faPool ?? []),
    ...state.faBoard,
  ].map((player) => player.name.toLocaleLowerCase()));
  for (const name of String(state.flags.faMarketNames ?? "").split("|").filter(Boolean)) {
    usedNames.add(name.toLocaleLowerCase());
  }
  for (let i = 0; i < 110; i++) {
    const pos = POS_CYCLE[i % POS_CYCLE.length] ?? "WR";
    let trueOvr = 64 + rng.int(8);
    if (i < 10) trueOvr = 82 + rng.int(8);
    else if (i < 32) trueOvr = 75 + rng.int(8);
    else if (i < 70) trueOvr = 68 + rng.int(8);
    const noise = rng.int(error * 2 + 1) - error;
    const perceived = clamp(trueOvr + noise, 58, 99);
    let nameIndex = (nameOffset + i * 37) % nameCount;
    let name = `${FIRSTS[Math.floor(nameIndex / LASTS.length)]} ${LASTS[nameIndex % LASTS.length]}`;
    for (let attempt = 0; usedNames.has(name.toLocaleLowerCase()) && attempt < nameCount; attempt += 1) {
      nameIndex = (nameIndex + 1) % nameCount;
      name = `${FIRSTS[Math.floor(nameIndex / LASTS.length)]} ${LASTS[nameIndex % LASTS.length]}`;
    }
    usedNames.add(name.toLocaleLowerCase());
    // Keep the legacy draft RNG sequence stable so existing seeds retain ratings, ages, and colleges.
    rng.int(FIRSTS.length);
    rng.int(LASTS.length);
    prospects.push({
      id: `p-${state.year}-${i}-${name.replace(/\s/g, "")}`,
      name,
      pos,
      age: 21 + rng.int(3),
      college: COLLEGES[rng.int(COLLEGES.length)] ?? "State",
      trueOvr,
      perceived,
      blurb: `${pos} from ${COLLEGES[0]}. Scout card ${perceived}.`,
      ...prospectCardDetails({ id: `p-${state.year}-${i}-${name.replace(/\s/g, "")}`, name, pos, age: 0, college: "", trueOvr: 0, perceived, blurb: "" }),
    });
  }
  prospects.forEach((p) => {
    p.blurb = `${p.pos} · ${p.college} · scout grade ${p.perceived}`;
  });
  const sorted = prospects.sort((a, b) => b.perceived - a.perceived);
  return state.flags.draftGradeVersion === 2 ? applyDraftGradeCurve(sorted) : sorted;
}

function makeDraftOrder(state: SeasonState): DraftPick[] {
  const rng = makeRng(hashSeed(state.seed, "order", state.year));
  const ids = state.directory.map((t) => t.id);
  const ranked = ids
    .map((id) => ({
      id,
      power: teamRatings(state, id).off + teamRatings(state, id).def + rng.float(0, 1),
      priorWins: typeof state.flags[`draftWins:${id}`] === "number" ? Number(state.flags[`draftWins:${id}`]) : null,
      priorDiff: typeof state.flags[`draftDiff:${id}`] === "number" ? Number(state.flags[`draftDiff:${id}`]) : 0,
    }))
    .sort((a, b) => {
      if (a.priorWins !== null && b.priorWins !== null) return a.priorWins - b.priorWins || a.priorDiff - b.priorDiff || a.power - b.power;
      return a.power - b.power;
    })
    .map((t) => t.id);
  const picks: DraftPick[] = [];
  let overall = 1;
  for (let round = 1; round <= 3; round++) {
    ranked.forEach((teamId, slot) => {
      const sent = teamId === state.teamId
        ? (state.sentPicks ?? []).find((pick) => pick.year === state.year && pick.round === round)
        : undefined;
      picks.push({
        round,
        slot: slot + 1,
        overall,
        teamId: sent?.toTeamId ?? teamId,
        note: sent ? `Acquired from ${teamById(state.teamId, state.directory).city}` : undefined,
      });
      overall += 1;
    });
    for (const extra of state.extraPicks.filter((p) => p.year === state.year && p.round === round)) {
      picks.push({
        round,
        slot: ranked.length + 1,
        overall,
        teamId: state.teamId,
        note: extra.source ? `Acquired for ${extra.year} draft · ${extra.source}` : `Acquired for ${extra.year} draft in an earlier trade`,
      });
      overall += 1;
    }
  }
  return picks;
}

function availableProspects(state: SeasonState): Prospect[] {
  const taken = new Set(state.draftPicks.map((p) => p.prospectId).filter(Boolean));
  return state.prospects.filter((p) => !taken.has(p.id) && p.perceived > 0);
}

const ROSTER_NEED_TARGETS: Partial<Record<Pos, number>> = { QB: 2, RB: 2, WR: 3, TE: 1, OL: 4, DL: 2, EDGE: 2, LB: 2, CB: 2, S: 2, K: 1 };

export function rosterNeeds(roster: Player[]) {
  const count: Partial<Record<Pos, number>> = {};
  for (const player of roster) count[player.pos] = (count[player.pos] ?? 0) + 1;
  return (Object.keys(ROSTER_NEED_TARGETS) as Pos[])
    .map((pos) => ({ pos, count: count[pos] ?? 0, target: ROSTER_NEED_TARGETS[pos] ?? 1 }))
    .filter((entry) => entry.count < entry.target);
}

function needs(roster: Player[]): Set<Pos> {
  const out = new Set<Pos>();
  rosterNeeds(roster).forEach(({ pos }) => out.add(pos));
  return out;
}

export function prospectRosterFit(state: SeasonState, prospect: Prospect): { label: string; detail: string } {
  const roster = yourRoster(state);
  const count = roster.filter((player) => player.pos === prospect.pos).length;
  const need = needs(roster).has(prospect.pos);
  const coach = ["QB", "RB", "WR", "TE", "OL"].includes(prospect.pos) ? state.staff.oc : state.staff.dc;
  const scheme = coach?.scheme;
  if (need) return { label: "Priority need", detail: `${count} ${prospect.pos} on the current roster` };
  if (scheme) return { label: "Scheme competition", detail: `${scheme} staff · ${count} ${prospect.pos} already rostered` };
  return { label: "Depth competition", detail: `${count} ${prospect.pos} already rostered` };
}

function cpuSelect(state: SeasonState, teamId: string): Prospect {
  const roster = state.teams[teamId]?.roster ?? [];
  const need = needs(roster);
  const pool = availableProspects(state);
  return (
    pool.slice().sort((a, b) => b.perceived + (need.has(b.pos) ? 3 : 0) - (a.perceived + (need.has(a.pos) ? 3 : 0)))[0] ??
    pool[0]
  );
}

function advanceCpu(state: SeasonState) {
  while (state.draftCursor < state.draftPicks.length && state.draftPicks[state.draftCursor]?.teamId !== state.teamId) {
    const pick = state.draftPicks[state.draftCursor];
    if (!pick) break;
    const prospect = cpuSelect(state, pick.teamId);
    if (prospect) assignPick(state, pick, prospect);
    state.draftCursor += 1;
  }
  if (state.draftCursor >= state.draftPicks.length) {
    finishDraft(state);
    return;
  }
  const pick = state.draftPicks[state.draftCursor];
  const already = state.flags[`trade-round-${pick?.round}`];
  if (!already && pick) {
    const rng = makeRng(hashSeed(state.seed, "dtrade", pick.overall));
    const later = state.draftPicks.filter((candidate) => candidate.round === pick.round && candidate.overall > pick.overall && candidate.teamId !== state.teamId);
    if (later.length > 0 && rng.next() < 0.55) {
      const target = later[Math.min(3 + rng.int(6), later.length - 1)];
      if (!target) return;
      const fromTeam = teamById(target.teamId, state.directory);
      state.pendingDraftTrade = {
        offer: `${fromTeam.abbr} wants your pick`,
        from: fromTeam.abbr,
        fromTeamId: target.teamId,
        targetOverall: target.overall,
        slotsBack: target.overall - pick.overall,
      };
    }
  }
}

function assignPick(state: SeasonState, pick: DraftPick, prospect: Prospect) {
  pick.prospectId = prospect.id;
  pick.prospectName = prospect.name;
  const team = state.teams[pick.teamId];
  if (team) {
    const player: Player = {
      id: `draft-${prospect.id}`,
      name: prospect.name,
      pos: prospect.pos,
      ovr: prospect.trueOvr,
      age: prospect.age,
      cap: rookieCapHit(state, pick.round),
      years: 4,
      potential: clamp(prospect.trueOvr + (prospect.age <= 22 ? 6 : 3), 60, 99),
      real: false,
      perceived: scoutGrade(prospect),
      drafted: true,
    };
    team.roster.push(player);
  }
}

function rookieCapHit(state: SeasonState, round: number): number {
  const base = round >= 4 ? 0.9 : 0.7 + (4 - round) * 0.8;
  return Math.round(base * salaryScale(state.capLimit) * 10) / 10;
}

function draftRoomAfterMinimumRoster(state: SeasonState, pick?: { round: number; pos: Pos }): number {
  const roster = yourRoster(state);
  const hasQuarterback = pick?.pos === "QB" || roster.some((player) => player.pos === "QB");
  const countAfterPick = roster.length + Number(Boolean(pick));
  const requiredReplacements = Math.max(MIN_ROSTER - countAfterPick, hasQuarterback ? 0 : 1);
  const charges = (pick ? rookieCapHit(state, pick.round) : 0) + requiredReplacements * rookieCapHit(state, 4);
  return Math.round((state.capLimit - committedPayroll(roster) - state.deadMoney - charges) * 10) / 10;
}

export function draftCapImpact(state: SeasonState, round: number, pos: Pos) {
  const capHit = rookieCapHit(state, round);
  const projectedRoom = draftRoomAfterMinimumRoster(state, { round, pos });
  return { capHit, projectedRoom, overage: state.capMode === "hard" ? Math.max(0, -projectedRoom) : 0 };
}

export function draftFinishOverage(state: SeasonState): number {
  return state.capMode === "hard" ? Math.max(0, -draftRoomAfterMinimumRoster(state)) : 0;
}

function doDraftTrade(state: SeasonState, accept: boolean): SeasonState {
  if (state.phase !== "draft" || !state.pendingDraftTrade) throw new Error("No trade on the clock");
  const offer = state.pendingDraftTrade;
  const pick = state.draftPicks[state.draftCursor];
  state.pendingDraftTrade = null;
  if (pick) state.flags[`trade-round-${pick.round}`] = true;
  if (!accept || !pick) {
    pushDecision(state, "Draft", "Stayed on the clock", "Declined a draft-day trade down.", 0);
    return state;
  }
  const jumps = state.draftPicks.filter((p) => p.round === pick.round && p.overall > pick.overall && p.teamId !== state.teamId);
  const target = offer.targetOverall
    ? jumps.find((candidate) => candidate.overall === offer.targetOverall)
    : jumps[Math.min(Math.max(0, offer.slotsBack - 1), jumps.length - 1)];
  if (target) {
    const theirTeam = target.teamId;
    target.teamId = state.teamId;
    pick.teamId = theirTeam;
    state.extraPicks.push({
      round: Math.min(3, pick.round + 1),
      year: state.year + 1,
      source: `Draft-day trade with ${offer.from}`,
    });
    pushDecision(state, "Draft", "Traded down", `Moved from pick ${pick.overall} to pick ${target.overall} in round ${pick.round} with ${offer.from} and added a future pick.`, 2);
  } else {
    pushDecision(state, "Draft", "Trade unavailable", "The trade-down partner no longer owned a later pick in this round, so no pick changed hands.", 0);
  }
  advanceCpu(state);
  return state;
}

function currentUserDraftPick(state: SeasonState): DraftPick {
  if (state.phase !== "draft") throw new Error("You are not on the clock");
  if (state.pendingDraftTrade) throw new Error("Answer the trade offer first");
  const pick = state.draftPicks[state.draftCursor];
  if (!pick || pick.teamId !== state.teamId) throw new Error("It is not your pick");
  return pick;
}

function doDraft(state: SeasonState, action: Extract<Action, { type: "draft" }>): SeasonState {
  const pick = currentUserDraftPick(state);
  const prospect = availableProspects(state).find((p) => p.id === action.prospectId);
  if (!prospect) throw new Error("That prospect is gone");
  const { overage } = draftCapImpact(state, pick.round, prospect.pos);
  if (overage > 0) {
    if (action.capConfirmation?.overall !== pick.overall || action.capConfirmation.overage !== overage) {
      throw new Error(`Confirm this pick before going ${formatMoney(overage)} over the hard cap`);
    }
    state.flags["draft-cap-confirmed-overage"] = overage;
  }
  assignPick(state, pick, prospect);
  const displayedGrade = scoutGrade(prospect);
  const gap = prospect.trueOvr - prospect.perceived;
  bump(state, 0, gap >= 4 ? 1 : 0, 0);
  pushDecision(
    state,
    "Draft",
    prospect.name,
    `Round ${pick.round}: ${prospect.name}, ${prospect.pos}. Scout grade ${displayedGrade}; the full grade reveals at camp.`,
    gap,
  );
  state.draftCursor += 1;
  state.headlines = makeHeadlines(state, gap >= 0 ? "positive" : "neutral", {
    beat: `${prospect.name} is a ${state.directory.find((t) => t.id === state.teamId)?.name ?? "team"} ${prospect.pos}.`,
    national: gap < -4 ? "The building clapped. The grade may not." : "A clean pick, at least on the card you can see.",
    analytics: `Scout grade ${displayedGrade}. The full grade reveals at camp.`,
  });
  advanceCpu(state);
  return state;
}

export function draftPickImpactPreview() {
  return {
    owner: { min: 0, max: 0 },
    fans: { min: 0, max: 1 },
    locker: { min: 0, max: 0 },
    explanation: "Fans 0 to +1 after camp reveals whether the hidden grade beat the scout card by at least 4 points.",
  };
}

function doDraftPass(state: SeasonState): SeasonState {
  const pick = currentUserDraftPick(state);
  pick.note = pick.note ? `${pick.note} · Passed` : "Passed";
  pushDecision(state, "Draft", "Passed on a pick", `Passed on round ${pick.round}, pick ${pick.overall}.`, 0);
  state.draftCursor += 1;
  advanceCpu(state);
  return state;
}

function doDraftStaffFinish(state: SeasonState): SeasonState {
  if (state.phase !== "draft") throw new Error("The draft is not open");
  if (state.pendingDraftTrade) throw new Error("Answer the trade offer before handing the board to staff");
  const startedAt = state.draftPicks[state.draftCursor];
  let selected = 0;
  let passed = 0;
  for (let guard = 0; state.phase === "draft" && state.draftCursor < state.draftPicks.length && guard < 120; guard += 1) {
    if (state.pendingDraftTrade) {
      const pick = state.draftPicks[state.draftCursor];
      if (pick) state.flags[`trade-round-${pick.round}`] = true;
      state.pendingDraftTrade = null;
    }
    const pick = state.draftPicks[state.draftCursor];
    if (!pick || pick.teamId !== state.teamId) {
      advanceCpu(state);
      continue;
    }
    const need = needs(yourRoster(state));
    const prospect = availableProspects(state)
      .slice()
      .sort((a, b) => b.perceived + (need.has(b.pos) ? 3 : 0) - (a.perceived + (need.has(a.pos) ? 3 : 0)))
      .find((candidate) => draftCapImpact(state, pick.round, candidate.pos).overage === 0);
    if (prospect) {
      assignPick(state, pick, prospect);
      pushDecision(state, "Draft", prospect.name, `Staff selected ${prospect.name}, ${prospect.pos}, in round ${pick.round} with no hidden-rating reveal.`, 0);
      selected += 1;
    } else {
      pick.note = pick.note ? `${pick.note} · Staff passed for cap safety` : "Staff passed for cap safety";
      pushDecision(state, "Draft", "Staff passed", `Staff passed on round ${pick.round}, pick ${pick.overall}; no available rookie contract fit the hard-cap projection.`, 0);
      passed += 1;
    }
    state.draftCursor += 1;
    advanceCpu(state);
  }
  state.flags["draft-staff-handoff"] = `Staff took over from round ${startedAt?.round ?? "current"}: ${selected} featured pick${selected === 1 ? "" : "s"}, ${passed} cap-safety pass${passed === 1 ? "" : "es"}.`;
  return state;
}

function finishDraft(state: SeasonState) {
  const need = needs(yourRoster(state));
  const late: string[] = [];
  const staffPicks = [4, 5, 6, 7].map((round) => ({ round, note: "Staff auto-pick", acquired: false }));
  for (const pick of state.extraPicks) {
    if (pick.year !== state.year || pick.round < 4 || pick.round > 7) continue;
    staffPicks.push({
      round: pick.round,
      note: `Acquired for ${pick.year} draft · ${pick.source ?? "earlier trade"} · staff auto-pick`,
      acquired: true,
    });
  }
  for (const { round, note, acquired } of staffPicks) {
    const pool = availableProspects(state).sort(
      (a, b) => b.perceived + (need.has(b.pos) ? 3 : 0) - (a.perceived + (need.has(a.pos) ? 3 : 0)),
    );
    if (!pool.length) break;
    const prospect = pool.find((candidate) => draftCapImpact(state, round, candidate.pos).overage === 0);
    if (!prospect) {
      state.flags["draft-staff-cap-stop"] = `Staff stopped before round ${round} because another rookie contract would exceed the hard cap.`;
      break;
    }
    prospect.perceived = -1;
    yourRoster(state).push({
      id: `draft-${prospect.id}`,
      name: prospect.name,
      pos: prospect.pos,
      ovr: prospect.trueOvr,
      age: prospect.age,
      cap: rookieCapHit(state, round),
      years: 4,
      potential: prospect.trueOvr + 4,
      real: false,
      perceived: prospect.trueOvr,
      drafted: true,
    });
    state.draftPicks.push({
      round,
      slot: acquired ? state.draftPicks.filter((pick) => pick.round === round).length + 1 : round - 3,
      overall: Math.max(0, ...state.draftPicks.map((pick) => pick.overall)) + 1,
      teamId: state.teamId,
      prospectId: prospect.id,
      prospectName: prospect.name,
      note,
    });
    late.push(`${acquired ? "Acquired round" : "Round"} ${round}: ${prospect.name} (${prospect.pos})`);
    need.delete(prospect.pos);
  }
  state.extraPicks = state.extraPicks.filter((pick) => pick.year > state.year);
  state.draftCursor = state.draftPicks.length;
  const stop = state.flags["draft-staff-cap-stop"];
  if (typeof stop === "string") state.log.push(stop);
  state.log.push(`Later rounds: ${late.join(", ") || "no staff picks"}.`);
  if (draftFinishOverage(state) <= Number(state.flags["draft-cap-confirmed-overage"] ?? 0)) {
    openDraftCamp(state);
  }
}

function confirmDraftFinish(state: SeasonState, confirmedOverage: number): SeasonState {
  if (state.phase !== "draft" || state.draftCursor < state.draftPicks.length) {
    throw new Error("The draft is still in progress");
  }
  if (draftFinishOverage(state) !== confirmedOverage) throw new Error("Review the updated cap projection before opening camp");
  return openDraftCamp(state);
}

function openDraftCamp(state: SeasonState): SeasonState {
  for (const team of Object.values(state.teams)) ensureMinimumRoster(state, team.id);
  state.phase = "camp";
  state.campCutIds = [];
  state.headlines = makeHeadlines(state, "neutral", {
    beat: "Camp opens. Set the roster and clear the hard cap before Week 1.",
    national: "Cuts are where GMs find out which veterans have group chats.",
    analytics: typeof state.flags["draft-staff-cap-stop"] === "string"
      ? String(state.flags["draft-staff-cap-stop"])
      : "The complete draft class is listed at camp.",
  });
  return state;
}

const CAMP_DEPTH_TARGETS: Partial<Record<Pos, number>> = {
  QB: 2, RB: 2, WR: 3, TE: 1, OL: 3,
  DL: 2, EDGE: 2, LB: 2, CB: 3, S: 2, K: 1,
};

export function campCutProtections(state: SeasonState, player: Player): string[] {
  const protections: string[] = [];
  if (player.id.startsWith(`draft-p-${state.year}-`) || state.draftPicks.some((pick) => (
    pick.teamId === state.teamId && pick.prospectId && player.id === `draft-${pick.prospectId}`
  ))) protections.push("Drafted this year");
  if (state.flags[`signed:${player.id}`] === state.year) protections.push("Signed this year");
  if (player.ovr >= 80) protections.push("80+ overall");
  return protections;
}

function campReleaseCharge(state: SeasonState, player: Player): number {
  if (player.origin === "replacement" || player.cap <= 1) return 0;
  if (state.flags[`signed:${player.id}`] === state.year) return player.cap * 0.45;
  return player.cap * (player.drafted ? 0.15 : 0.3);
}

export function suggestedCuts(state: SeasonState): string[] {
  return campSuggestionPlan(state).cutIds;
}

export type CampSuggestionPlan = {
  cutIds: string[];
  ready: boolean;
  capShortfall: number;
  rosterExcess: number;
  depthWarnings: { pos: Pos; count: number; target: number }[];
};

export function campSuggestionPlan(state: SeasonState): CampSuggestionPlan {
  const roster = yourRoster(state);
  const counts = new Map<Pos, number>();
  for (const { pos } of roster) counts.set(pos, (counts.get(pos) ?? 0) + 1);
  const safeFloors = new Map<Pos, number>(
    (Object.entries(CAMP_DEPTH_TARGETS) as [Pos, number][])
      .map(([pos, target]) => [pos, Math.min(counts.get(pos) ?? 0, target)]),
  );

  const candidates = roster.map((player) => ({
    player,
    protections: campCutProtections(state, player),
    dead: campReleaseCharge(state, player),
    savings: Math.round(((player.years > 0 ? player.cap : 0) - campReleaseCharge(state, player)) * 10) / 10,
  }));
  const cuts = new Set<string>();
  let room = capSpace(state);
  while (roster.length - cuts.size > MIN_ROSTER) {
    const needRosterSpace = roster.length - cuts.size > 26;
    const deficit = state.capMode === "hard" ? Math.max(0, -room) : 0;
    if (!needRosterSpace && deficit === 0) break;

    const available = candidates.filter(({ player, savings, protections }) => !cuts.has(player.id)
      && protections.length === 0
      && (counts.get(player.pos) ?? 0) > (safeFloors.get(player.pos) ?? 1)
      && (needRosterSpace || savings > 0));
    const next = available
      .sort((a, b) => {
        const aSurplus = (counts.get(a.player.pos) ?? 0) - (safeFloors.get(a.player.pos) ?? 1);
        const bSurplus = (counts.get(b.player.pos) ?? 0) - (safeFloors.get(b.player.pos) ?? 1);
        if (deficit === 0) return bSurplus - aSurplus || a.dead - b.dead || a.player.ovr - b.player.ovr;
        if (deficit > 0) {
          const aClearsCap = a.savings >= deficit;
          const bClearsCap = b.savings >= deficit;
          const capFit = Number(bClearsCap) - Number(aClearsCap)
            || (aClearsCap ? a.dead - b.dead || a.savings - b.savings : a.dead / a.savings - b.dead / b.savings || b.savings - a.savings);
          if (capFit) return capFit;
        }
        return bSurplus - aSurplus || a.player.ovr - b.player.ovr || b.player.age - a.player.age || b.savings - a.savings;
      })[0];
    if (!next) break;

    const { id, pos } = next.player;
    cuts.add(id);
    counts.set(pos, (counts.get(pos) ?? 1) - 1);
    room = campCapSpaceAfterCuts(state, [...cuts]);
  }
  // Remove redundant cuts once the roster and cap fit, even if they were selected earlier on the way to that fit.
  for (const id of [...cuts].reverse()) {
    if (roster.length - cuts.size >= 26 || roster.length - cuts.size < MIN_ROSTER) continue;
    const smaller = [...cuts].filter((cutId) => cutId !== id);
    if (state.capMode === "hard" && campCapSpaceAfterCuts(state, smaller) < -0.05) continue;
    cuts.delete(id);
  }
  const cutIds = [...cuts];
  const capShortfall = state.capMode === "hard" ? Math.max(0, -campCapSpaceAfterCuts(state, cutIds)) : 0;
  const rosterExcess = Math.max(0, roster.length - cutIds.length - 26);
  const depthWarnings = rosterDepthWarnings(roster, cutIds);
  const worsenedDepth = depthWarnings.some(({ pos, count }) => count < (safeFloors.get(pos) ?? 0));
  return {
    cutIds,
    ready: capShortfall <= 0.05 && rosterExcess === 0 && !worsenedDepth,
    capShortfall: Math.round(capShortfall * 10) / 10,
    rosterExcess,
    depthWarnings,
  };
}

// Non-interactive audits and legacy simulations retain the pre-safety completion
// policy. The player-facing suggestion button never calls this fallback.
function legacyAutomatedCampCuts(state: SeasonState): string[] {
  const roster = yourRoster(state);
  const counts = new Map<Pos, number>();
  for (const { pos } of roster) counts.set(pos, (counts.get(pos) ?? 0) + 1);
  const safeFloors = new Map<Pos, number>(
    (Object.entries(CAMP_DEPTH_TARGETS) as [Pos, number][])
      .map(([pos, target]) => [pos, Math.min(counts.get(pos) ?? 0, target)]),
  );
  const cuts = new Set<string>();
  while (roster.length - cuts.size > MIN_ROSTER) {
    const needRosterSpace = roster.length - cuts.size > 26;
    const deficit = state.capMode === "hard" ? Math.max(0, -campCapSpaceAfterCuts(state, [...cuts])) : 0;
    if (!needRosterSpace && deficit <= 0.05) break;
    const next = roster
      .filter((player) => !cuts.has(player.id)
        && (counts.get(player.pos) ?? 0) > (safeFloors.get(player.pos) ?? 1)
        && (needRosterSpace || (player.years > 0 ? player.cap : 0) - campReleaseCharge(state, player) > 0))
      .sort((a, b) => {
        const aProtected = Number(campCutProtections(state, a).length > 0);
        const bProtected = Number(campCutProtections(state, b).length > 0);
        const aSavings = (a.years > 0 ? a.cap : 0) - campReleaseCharge(state, a);
        const bSavings = (b.years > 0 ? b.cap : 0) - campReleaseCharge(state, b);
        return aProtected - bProtected || a.ovr - b.ovr || bSavings - aSavings;
      })[0];
    if (!next) break;
    cuts.add(next.id);
    counts.set(next.pos, (counts.get(next.pos) ?? 1) - 1);
  }
  return [...cuts];
}

export function rosterDepthWarnings(roster: Player[], cutIds: string[] = []): { pos: Pos; count: number; target: number }[] {
  const cut = new Set(cutIds);
  const counts = new Map<Pos, number>();
  for (const player of roster) {
    if (!cut.has(player.id)) counts.set(player.pos, (counts.get(player.pos) ?? 0) + 1);
  }
  return (Object.entries(CAMP_DEPTH_TARGETS) as [Pos, number][])
    .map(([pos, target]) => ({ pos, target, count: counts.get(pos) ?? 0 }))
    .filter(({ count, target }) => count < target);
}

function doCampSelection(state: SeasonState, cutIds: string[]): SeasonState {
  if (state.phase !== "camp") throw new Error("Camp cuts are not open");
  const rosterIds = new Set(yourRoster(state).map((player) => player.id));
  state.campCutIds = [...new Set(cutIds)].filter((id) => rosterIds.has(id));
  return state;
}

export function campCutDeadMoney(state: SeasonState, cutIds: string[]): number {
  const selected = new Set(cutIds);
  return Math.round(yourRoster(state)
    .filter((player) => selected.has(player.id))
    .reduce((total, player) => total + campReleaseCharge(state, player), 0) * 10) / 10;
}

export function campCapSpaceAfterCuts(state: SeasonState, cutIds: string[]): number {
  const selected = new Set(cutIds);
  const remaining = yourRoster(state).filter((player) => !selected.has(player.id));
  const projectedDead = state.deadMoney + campCutDeadMoney(state, cutIds);
  return Math.round((state.capLimit - committedPayroll(remaining) - projectedDead) * 10) / 10;
}

export function campCutImpactPreview(state: SeasonState, cutIds: string[]) {
  const selected = new Set(cutIds);
  const coreCuts = yourRoster(state).filter((player) => selected.has(player.id) && player.ovr >= 80).length;
  return meterImpactPreview(state, {
    owner: 0,
    fans: -2 * coreCuts,
    locker: -2 * coreCuts,
  });
}

function doCamp(state: SeasonState, cutIds: string[]): SeasonState {
  if (state.phase !== "camp") throw new Error("Camp cuts are done");
  const roster = yourRoster(state);
  const unique = [...new Set(cutIds)];
  const remaining = roster.filter((p) => !unique.includes(p.id));
  const qbs = remaining.filter((p) => p.pos === "QB");
  if (remaining.length > 26 || remaining.length < 22 || qbs.length < 1) {
    throw new Error("The camp roster has to land between 22 and 26, with a quarterback");
  }
  const projectedSpace = campCapSpaceAfterCuts(state, unique);
  if (state.capMode === "hard" && projectedSpace < -0.05) {
    throw new Error(`Clear ${formatMoney(Math.abs(projectedSpace))} more cap room before opening the season`);
  }
  const cut = roster.filter((p) => unique.includes(p.id));
  const addedDead = campCutDeadMoney(state, unique);
  state.teams[state.teamId].roster = remaining;
  state.deadMoney = Math.round((state.deadMoney + addedDead) * 10) / 10;
  persistActiveCapLiabilities(state);
  for (const player of cut) {
    if (player.ovr >= 84) queueRipple(state, Math.min(6, state.seasonLength), veteranRipple(player));
    if (player.ovr >= 80) bump(state, 0, -2, -2);
  }
  const names = cut.map((player) => player.name).join(", ");
  const summary = cut.length ? `Cut ${names}.` : "No cuts.";
  pushDecision(state, "Camp", `Cut ${cut.length}`, `${summary} Added ${formatMoney(addedDead)} in dead money.`, cut.some((p) => p.ovr >= 84) ? -2 : 0);
  state.phase = "regular";
  state.week = 1;
  prepareWeek(state);
  state.headlines = makeHeadlines(state, "neutral", {
    beat: `The roster is set at ${remaining.length}. Week 1 is a real game.`,
    national: "Camp reports are over. The standings start doing the talking.",
    analytics: `Camp releases added ${formatMoney(addedDead)} in dead money. Cap health ${capHealth(state)}. Chemistry ${state.meters.locker}.`,
  });
  return state;
}

function prepareWeek(state: SeasonState) {
  const rippleIndex = state.ripples.findIndex((r) => r.week === state.week);
  if (rippleIndex >= 0) {
    const [ripple] = state.ripples.splice(rippleIndex, 1);
    state.activeDecision = weeklyTradeoffs(ripple?.decision ?? weeklyDecision(state));
    return;
  }
  state.activeDecision = weeklyTradeoffs(scriptedDecision(state) ?? weeklyDecision(state));
}

// Event cards still take the week's single slot. Stored cards from older saves
// keep their option IDs and tags, including any trade or historical event.
function weeklyTradeoffs(decision: Decision): Decision {
  const amendments: Record<string, Partial<Choice>> = {
    "identity:balanced": { fans: -1, detail: "Take the points and take the shots when the math is real. Aggressive fans wanted a stronger statement." },
    "identity:aggressive": { owner: -1, detail: "Fourth-and-short is a play, not a punt. The owner worries about the extra risk." },
    "injury:play": { locker: -1, detail: "Play at reduced effectiveness and accept the reinjury risk. Teammates question pushing an injured player." },
    "injury:sit": { detail: "Protect the player and sit him for several weeks. Fans lose a star and teammates see you prioritize health." },
    "owner-check:push": { locker: -1, detail: "Promise to chase wins. The room feels the extra pressure." },
    "owner-check:standard": { owner: -1, detail: "Protect the locker room. The owner wanted a more immediate commitment." },
    "deadline:keep": { owner: -1, detail: "Keep the player to win now, but pass on the draft asset and cap relief." },
    "extension:pay": { ...(decision.options.find((option) => option.id === "pay")?.owner !== -3 ? { owner: -1 } : {}),
      detail: `${decision.options.find((option) => option.id === "pay")?.detail.split(" Owner ")[0] ?? ""} The owner takes on a longer commitment.` },
    "rest:play": { locker: -1, detail: "Play for a better seed, but the veterans lose their break." },
    "warner:warner": { owner: -1, detail: "Hand the cheap backup the keys. The owner is nervous about putting the season in an unproven quarterback's hands." },
    "young-montana:joe": { owner: -1, detail: "Give the offense one voice. The owner worries the backup will get no development snaps." },
  };
  return {
    ...decision,
    options: decision.options.map((option) => {
      const update = amendments[`${decision.id}:${option.id}`];
      if (decision.id.startsWith("vet-") && option.id === "own") {
        return { ...option, fans: -1, detail: "The standard applies to everyone, but supporters still miss the veteran." };
      }
      if (!update || (decision.id === "injury" && decision.kicker === "Injury call")) return option;
      if (decision.id === "extension" && option.id === "pay" && option.detail.endsWith("The owner takes on a longer commitment.")) return option;
      return { ...option, ...update };
    }),
  };
}

export function restoreWeeklyDecision(state: SeasonState): void {
  if (state.phase !== "regular") return;
  if (state.activeDecision) {
    state.activeDecision = weeklyTradeoffs(state.activeDecision);
    return;
  }
  if (state.shop || state.flags[`desk-resolved:${state.week}`]) return;
  // Version 1 saves recorded completed choices in the decision log. Preseason
  // actions also use week 1, so don't mistake them for a resolved weekly desk.
  const completed = state.decisions.some((entry) => entry.week === state.week &&
    !/^(Owner meeting|Hire (HC|OC|DC|SCOUT)|Cap|Free agency|Trade|Draft|Camp)$/.test(entry.title));
  if (!completed) prepareWeek(state);
}

function weeklyDecision(state: SeasonState): Decision {
  switch ((state.week - 2) % 4) {
    case 0: return matchupFocus(state);
    case 1: return practiceFocus(state);
    case 2: return weeklyInjury(state) ?? practiceFocus(state);
    default: return rosterDecision(state);
  }
}

function matchupFocus(state: SeasonState): Decision {
  const game = weekMatchup(state);
  const opponent = game ? teamById(game.home === state.teamId ? game.away : game.home, state.directory) : null;
  return {
    id: "week-matchup",
    kicker: "Matchup focus",
    title: opponent ? `Where do you attack ${opponent.city}?` : "Where do you put the film time?",
    body: opponent
      ? `Against the ${opponent.name}, the staff can install extra looks for only one unit. This week's focus makes that unit stronger and leaves less time for the other.`
      : "Without a matchup on the board, the coaches will put the extra time into practice instead.",
    options: [
      { id: "attack", label: "Give the offense the extra install", detail: "Offense gets a one-week boost; the defense has less preparation.", owner: -1, fans: 2, locker: 0, tag: "weekly-unit:1:-0.5", log: "Gave the extra matchup install to the offense." },
      { id: "contain", label: "Build the plan around the defense", detail: "Defense gets a one-week boost; the offense has less preparation.", owner: 1, fans: -1, locker: 1, tag: "weekly-unit:-0.5:1", log: "Gave the extra matchup install to the defense." },
    ],
  };
}

function practiceFocus(state: SeasonState): Decision {
  const roster = yourRoster(state);
  const offense = roster.filter((p) => ["QB", "RB", "WR", "TE", "OL"].includes(p.pos));
  const defense = roster.filter((p) => !offense.includes(p) && p.pos !== "K");
  const offensiveGroup = offense.filter((p) => p.pos === "OL").length > 1 ? "offensive line" : "receivers";
  const defensiveGroup = defense.filter((p) => p.pos === "CB" || p.pos === "S").length > 1 ? "secondary" : "defensive front";
  return {
    id: "week-practice",
    kicker: "Practice focus",
    title: "Who gets the last full-speed period?",
    body: `The ${offensiveGroup} and the ${defensiveGroup} both asked for extra reps. There is time for only one group.`,
    options: [
      { id: "reps-offense", label: `Give the ${offensiveGroup} the reps`, detail: "The added reps sharpen the offense this week; defensive captains lose their period.", owner: 1, fans: 0, locker: -1, tag: "weekly-unit:0.7:0", log: `The ${offensiveGroup} got the last full-speed period.` },
      { id: "reps-defense", label: `Give the ${defensiveGroup} the reps`, detail: "The added reps sharpen the defense this week; the offense misses a chance to rehearse.", owner: -1, fans: 0, locker: 2, tag: "weekly-unit:0:0.7", log: `The ${defensiveGroup} got the last full-speed period.` },
    ],
  };
}

function weeklyInjury(state: SeasonState): Decision | null {
  const healthy = yourRoster(state).filter((player) => !player.injured && !player.limited && player.pos !== "K");
  const experienced = healthy.filter((player) => player.ovr >= 74).sort((a, b) => b.ovr - a.ovr).slice(0, 5);
  if (!experienced.length) return null;
  const rng = makeRng(hashSeed(state.seed, state.year, "weekly-injury", state.week));
  const player = rng.pick(experienced);
  return {
    id: "injury",
    kicker: "Injury call",
    title: `${player.name} is questionable`,
    body: `Medical staff says your ${player.pos} can dress at reduced effectiveness, but a setback could cost more games. Resting him costs his availability this week.`,
    options: [
      { id: "play", label: `Play ${player.name}`, detail: "Play at reduced effectiveness and risk aggravating the injury.", owner: 1, fans: 2, locker: -1, tag: `playhurt:${player.id}`, log: `Played ${player.name} through a questionable designation.` },
      { id: "sit", label: `Rest ${player.name} for one week`, detail: "The player is out this week and is projected back next week.", owner: 0, fans: -2, locker: 2, tag: `sitweek:${player.id}`, log: `Held ${player.name} out for one week.` },
    ],
  };
}

function weeklyStreetPlayer(state: SeasonState): Player {
  const roster = yourRoster(state);
  const order: Pos[] = ["OL", "CB", "DL", "EDGE", "LB", "WR", "S", "RB", "TE", "QB", "K"];
  const pos = [...needs(roster)][0] ?? order.sort((a, b) => roster.filter((p) => p.pos === a).length - roster.filter((p) => p.pos === b).length)[0];
  const rng = makeRng(hashSeed(state.seed, state.teamId, state.year, "weekly-signing", state.week));
  const ovr = 65 + rng.int(5);
  return {
    id: `weekly-fa-${state.teamId}-${state.year}-${state.week}`,
    name: `${rng.pick(FIRSTS)} ${rng.pick(LASTS)}`,
    pos, ovr, age: 25 + rng.int(5), cap: rookieCapHit(state, 4), years: 1,
    potential: ovr + 2, real: false,
  };
}

function canSignWeeklyPlayer(state: SeasonState, player: Player): boolean {
  const roster = yourRoster(state);
  return roster.length < 26 && !roster.some((candidate) => candidate.id === player.id) &&
    (state.capMode !== "hard" || capSpace(state) >= player.cap);
}

function rosterDecision(state: SeasonState): Decision {
  const roster = yourRoster(state);
  const street = weeklyStreetPlayer(state);
  const depth = roster.filter((p) => !p.injured && !p.limited && p.pos !== "K" &&
    roster.filter((starter) => starter.pos === p.pos && effectiveOvr(starter) > p.ovr).length >= rotationSlots[p.pos])
    .sort((a, b) => b.potential - a.potential || a.age - b.age)[0];
  const options: Choice[] = [
    { id: "stand-pat", label: "Keep the rotation as it is", detail: "Protect continuity and cap room, but leave the depth concern unanswered.", owner: 1, fans: -1, locker: 0, log: "Kept the existing roster rotation." },
  ];
  if (canSignWeeklyPlayer(state, street)) {
    options.push({ id: "street-sign", label: `Sign ${street.name} · ${street.pos}`,
      detail: `Add a depth player on a one-year deal, ${formatMoney(street.cap)} in current cap room. The room you spend here won't be available for another move.`,
      owner: -1, fans: 2, locker: 0, tag: "weekly-sign", log: `Signed ${street.name} for ${formatMoney(street.cap)} this season.` });
  }
  if (depth) {
    options.push({ id: "try-depth", label: `Give ${depth.name} a bigger role`,
      detail: "Give this player more snaps this week. The unit takes a small short-term rating hit, but depth players see a path to snaps.",
      owner: 0, fans: -1, locker: 2, tag: `weekly-promote:${depth.id}`, log: `Gave ${depth.name} a one-game rotation promotion.` });
  }
  if (options.length === 1) return practiceFocus(state);
  return {
    id: "week-roster", kicker: "Roster move", title: "Do you use your depth?",
    body: "The position coaches want another option in the rotation. Cap room, roster spots and continuity all matter.",
    options,
  };
}

function scriptedDecision(state: SeasonState): Decision | null {
  if (state.week === 1 && !state.ripples.length) return identityDecision(state);
  if (state.week === 1 && state.historicalId !== "1999-rams") return identityDecision(state);
  if (state.week === 4) return injuryDecision(state);
  if (state.week === 9) return ownerCheckpoint(state);
  if (state.week === 10) return deadlineDecision(state);
  if (state.week === 13) return extensionDecision(state);
  if (state.week === state.seasonLength - 1 && clinched(state)) return restDecision(state);
  return null;
}

function identityDecision(state: SeasonState): Decision {
  const hasKicker = yourRoster(state).some((player) => player.pos === "K");
  return {
    id: "identity",
    kicker: "Opening week",
    title: "How aggressive is the offense?",
    body: "The coaches want a rule before the first series. It will show up in close games all year.",
    options: [
      { id: "balanced", label: "Stay balanced", detail: "Take the points. Take the shots when the math is real.", owner: 1, fans: 1, locker: 1, identity: "balanced", log: "Set a balanced fourth-down rule.", swing: 1 },
      { id: "aggressive", label: "Go for it", detail: "Fourth-and-short is a play, not a punt.", owner: 0, fans: 3, locker: 1, identity: "aggressive", log: "Told the staff to be aggressive on fourth down.", tag: "mod:0.6", swing: 1 },
      { id: "conservative", label: hasKicker ? "Trust the defense and the kicker" : "Trust the defense and field position", detail: hasKicker ? "Field position over heroics." : "Manage the clock and field position through the game's abstracted special-teams unit.", owner: 2, fans: -1, locker: 0, identity: "conservative", log: "Chose a conservative close-game plan.", tag: "mod:-0.2", swing: 1 },
    ],
  };
}

function injuryDecision(state: SeasonState): Decision | null {
  const player =
    yourRoster(state)
      .filter((p) => ["QB", "RB", "WR", "TE", "EDGE", "CB"].includes(p.pos) && p.ovr >= 78 && !p.injured)
      .sort((a, b) => b.ovr - a.ovr)[0] ?? yourRoster(state)[0];
  if (!player) return null;
  return {
    id: "injury",
    kicker: "Injury",
    title: `${player.name} is questionable`,
    body: `${player.name} can play at less than full speed or sit and keep the injury from becoming the season. The coaches want a decision before the injury report hardens.`,
    options: [
      { id: "play", label: `Play ${player.name}`, detail: "You accept the reinjury risk. Owner +1; fans +2; locker +1.", owner: 1, fans: 2, locker: 1, log: `Played ${player.name} through the injury.`, tag: `playhurt:${player.id}`, swing: 1 },
      { id: "sit", label: `Sit ${player.name}`, detail: "Reduce the reinjury risk. Fans −2 for sitting a star; locker +1 for protecting him.", owner: 0, fans: -2, locker: 1, log: `Shut ${player.name} down for a few weeks.`, tag: `sit:${player.id}`, swing: 0 },
    ],
  };
}

function ownerCheckpoint(state: SeasonState): Decision {
  const record = teamRecord(state, state.teamId);
  const comfortablyAhead = record.wins >= record.losses + 2;
  const patienceOwner = state.owner.priority === "win" ? -2 : comfortablyAhead ? 1 : -1;
  return {
    id: "owner-check",
    kicker: "Midseason",
    title: `${state.owner.name} wants an answer`,
    body: `You are ${record.wins}-${record.losses}. The owner's priority is still ${priorityLabel(state.owner.priority).toLowerCase()}. This is the meeting that shows up in December if it goes badly.`,
    options: [
      { id: "patience", label: "Ask for patience", detail: "The plan needs the second half.", owner: patienceOwner, fans: -1, locker: 1, log: "Asked the owner for patience at midseason.", swing: patienceOwner },
      { id: "push", label: "Promise a harder push", detail: "You will spend and you will chase wins.", owner: state.owner.priority === "win" ? 2 : -1, fans: 2, locker: 0, log: "Promised the owner a harder second half.", tag: "mod:0.4", swing: 1 },
      { id: "standard", label: "Defend the standard, not the record", detail: "You will not torch the locker room to save a Tuesday.", owner: 0, fans: 0, locker: 2, log: "Defended the culture at the midseason meeting.", swing: 1 },
    ],
  };
}

function deadlineDecision(state: SeasonState): Decision | null {
  const roster = yourRoster(state).filter((p) =>
    p.pos !== "QB" &&
    p.ovr >= 75 &&
    p.ovr <= 88 &&
    !tradeContactedRecently(state, p.id)
  );
  const player = roster.sort((a, b) => b.cap - a.cap)[0];
  if (!player) return null;
  state.flags[`trade-contact:${player.id}`] = state.year;
  const rng = makeRng(hashSeed(state.seed, "deadline", state.year));
  const from = state.directory.filter((t) => t.id !== state.teamId)[rng.int(10)];
  const round = player.ovr >= 84 ? 2 : 3;
  const valueGrade = tradeFairness(pickTradeValue(round), playerTradeValue(player));
  const youthBrief = state.owner.priority === "youth";
  return {
    id: "deadline",
    kicker: "Trade deadline",
    title: `${from?.abbr ?? "A rival"} calls about ${player.name}`,
    body: `The deadline is this afternoon. ${from?.city ?? "A rival"} will send a ${state.year + 1} round-${round} pick for ${player.name}. Asset value: ${tradeValueLabel(valueGrade)}. Brief reaction: the owner's meter follows the ${priorityLabel(state.owner.priority).toLowerCase()} brief, not the asset grade. After today the phones are props.`,
    options: [
      { id: "keep", label: `Keep ${player.name}`, detail: "You are trying to win the games on the schedule. Owner +1, fans +2, locker +2.", owner: 1, fans: 2, locker: 2, log: `Kept ${player.name} through the deadline.`, swing: 2 },
      { id: "deal", label: `Trade ${player.name} for a round ${round}`, detail: `Asset value: ${tradeValueLabel(valueGrade)}. Brief reaction: Owner ${youthBrief ? "+4 because the brief prioritizes building young" : `−2 because the ${priorityLabel(state.owner.priority).toLowerCase()} brief does not reward this sale`}; fans −3, locker −2. The asset grade does not set these meter changes.`, owner: youthBrief ? 4 : -2, fans: -3, locker: -2, log: `Traded ${player.name} at the deadline.`, tag: `deadline:${player.id}:${round}`, swing: -1 },
    ],
  };
}

function extensionDecision(state: SeasonState): Decision | null {
  const player = yourRoster(state)
    .filter((p) => p.years <= 1 && p.ovr >= 80 && p.pos !== "K" && state.flags[`signed:${p.id}`] !== state.year)
    .sort((a, b) => b.ovr - a.ovr)[0];
  if (!player) return null;
  const ask = Math.round(marketAsk(player, salaryScale(state.capLimit)) * 1.12 * 10) / 10;
  const capRoomChange = Math.round((player.cap - ask) * 10) / 10;
  const capEffect = capRoomChange > 0
    ? `Current cap room increases by ${formatMoney(capRoomChange)}.`
    : capRoomChange < 0
      ? `Current cap room decreases by ${formatMoney(Math.abs(capRoomChange))}.`
      : "Current cap room is unchanged.";
  return {
    id: "extension",
    kicker: "Contract",
    title: `${player.name} wants it done`,
    body: `${player.name} is playing on a deal that ends soon and wants $${ask.toFixed(1)}M a year. In this model, an extension replaces the current annual cap charge immediately. Waiting is allowed. So is a trade conversation that will leak.`,
    options: [
      { id: "pay", label: `Pay $${ask.toFixed(1)}M`, detail: `Three years replace the current ${formatMoney(player.cap)} annual charge with ${formatMoney(ask)}. ${capEffect} Owner ${formatSigned(state.owner.priority === "fiscal" ? -3 : 2)}; fans +3; locker +3.`, owner: state.owner.priority === "fiscal" ? -3 : 2, fans: 3, locker: 3, log: `Extended ${player.name} for three years at ${formatMoney(ask)} annually, replacing ${formatMoney(player.cap)}. ${capEffect}`, tag: `extend:${player.id}:${ask}`, swing: 2 },
      { id: "wait", label: "Wait until the offseason", detail: "You will not negotiate against yourself in December. Owner +1; fans −1; locker −2.", owner: 1, fans: -1, locker: -2, log: `Tabled the ${player.name} extension.`, swing: 0 },
      { id: "shop", label: "Tell the agent you will listen to calls", detail: "This only requests an offer. You will review it before any trade is made. Owner 0; fans −2; locker −3.", owner: 0, fans: -2, locker: -3, log: `Asked the market for an offer on ${player.name}.`, tag: `shopstar:${player.id}`, swing: -2 },
    ],
  };
}

function restDecision(state: SeasonState): Decision {
  return {
    id: "rest",
    kicker: "Seeding",
    title: "You can rest people",
    body: `The ${state.year} postseason is in sight. Resting starters protects bodies and can cost a seed. The veterans have an opinion.`,
    options: [
      { id: "play", label: "Play the starters", detail: "Seeds matter. So does rhythm.", owner: 1, fans: 2, locker: 1, log: "Played the starters in the last push.", swing: 1 },
      { id: "rest", label: "Rest the core", detail: "January is the point of November.", owner: 0, fans: -1, locker: 2, log: "Rested starters down the stretch.", tag: "mod:-0.8", swing: 1 },
    ],
  };
}

function clinched(state: SeasonState): boolean {
  const you = teamRecord(state, state.teamId);
  return you.wins >= 10 || you.wins > you.losses + (state.seasonLength - state.week);
}

const LATE_STAKES_WEEK = 12;
const METER_SOFT_LIMIT = 85;
const PLAYOFF_READINESS = "playoff-readiness";

function modernRegularSeason(state: SeasonState) {
  return state.phase === "regular" && state.mode !== "historical";
}

function regularMeterGain(before: number, change: number) {
  if (change <= 0) return change;
  const ordinary = Math.min(change, Math.max(0, METER_SOFT_LIMIT - before));
  return ordinary + Math.floor((change - ordinary) / 2);
}

export function playoffReadiness(state: SeasonState): number {
  const value = state.flags[PLAYOFF_READINESS];
  return state.mode !== "historical" && typeof value === "number" && Number.isFinite(value)
    ? clamp(Math.trunc(value), -6, 6) : 0;
}

export function lateSeasonStakes(state: SeasonState) {
  return modernRegularSeason(state) && state.week >= LATE_STAKES_WEEK;
}

function readinessChange(decision: Decision, choice: Choice): number {
  // Protecting availability or giving depth meaningful reps prepares the
  // roster for January, even when the approval meters are already full.
  if (decision.id === "injury" || decision.id === "rest") return choice.id === "sit" || choice.id === "rest" ? 1 : -1;
  if (decision.id === "extension") return choice.id === "pay" ? 1 : choice.id === "shop" ? -1 : 0;
  if (decision.id === "week-roster") return choice.id === "stand-pat" ? -1 : 1;
  if (decision.id === "week-practice" || decision.id === "week-matchup") return 1;
  return 0;
}

export function weeklyChoicePreview(state: SeasonState, decision: Decision, choice: Choice) {
  const late = lateSeasonStakes(state);
  const before = playoffReadiness(state);
  const after = late ? clamp(before + readinessChange(decision, choice), -6, 6) : before;
  const requested = (change: number) => change * (late ? 2 : 1);
  const impact = (["owner", "fans", "locker"] as const).map((meter) => {
    const raw = requested(choice[meter] ?? 0);
    const adjusted = modernRegularSeason(state) && decision.id !== "deadline"
      ? regularMeterGain(state.meters[meter], raw) : raw;
    return { requested: raw, adjusted, applied: clamp(Math.round(state.meters[meter] + adjusted), 0, meter === "fans" ? 100 : 96) - state.meters[meter] };
  });
  return { owner: impact[0], fans: impact[1], locker: impact[2], readiness: { before, after } };
}

export function weeklyRiskPreview(state: SeasonState, choice: Choice): string | null {
  if (choice.tag?.startsWith("playhurt:")) {
    return `Medical risk: 35% chance of aggravation. If it happens, the player is projected out for the next 2 games and back Week ${state.week + 3}; otherwise there is no additional missed game. The outcome draw stays hidden until this week resolves.`;
  }
  if (choice.tag?.startsWith("sitweek:")) {
    return `Availability: out this week, projected back Week ${state.week + 1}. No aggravation draw is made.`;
  }
  if (choice.tag?.startsWith("sit:")) {
    return `Availability: out this week and the next 2 games, projected back Week ${state.week + 3}. No aggravation draw is made.`;
  }
  return null;
}

export function playoffReadinessRating(state: SeasonState): number {
  return playoffReadiness(state) * 0.35;
}

function doDecide(state: SeasonState, choiceId: string): SeasonState {
  const decision = state.activeDecision;
  if (!decision) throw new Error("Nothing to decide");
  const choice = decision.options.find((o) => o.id === choiceId);
  if (!choice) throw new Error("That is not an option");
  applyChoice(state, decision, choice);
  state.flags[`desk-resolved:${state.week}`] = true;
  state.activeDecision = null;
  return state;
}

function applyChoice(state: SeasonState, decision: Decision, choice: Choice) {
  const beforeMeters = { ...state.meters };
  const impact = weeklyChoicePreview(state, decision, choice);
  let choiceLog = choice.log;
  if (choice.identity) state.identity = choice.identity as Identity;
  if (choice.tag?.startsWith("mod:")) state.teamMod += Number(choice.tag.slice(4));
  if (choice.tag?.startsWith("playhurt:")) {
    const id = choice.tag.slice("playhurt:".length);
    const rng = makeRng(hashSeed(state.seed, "hurt", id, state.week));
    const player = findPlayer(yourRoster(state), id);
    if (player) {
      player.limited = true;
      state.flags[`aggravate-${id}`] = rng.next() < 0.35;
    }
  }
  if (choice.tag?.startsWith("sit:") || choice.tag?.startsWith("sitweek:")) {
    const oneWeek = choice.tag.startsWith("sitweek:");
    const id = choice.tag.split(":")[1] ?? "";
    const player = findPlayer(yourRoster(state), id);
    if (player) {
      player.injured = true;
      state.flags[`return-${id}`] = state.week + (oneWeek ? 1 : 3);
    }
  }
  if (choice.tag?.startsWith("weekly-unit:")) {
    const [, offense, defense] = choice.tag.split(":");
    state.flags["weekly-off"] = Number(offense);
    state.flags["weekly-def"] = Number(defense);
  }
  if (choice.tag?.startsWith("weekly-promote:")) {
    const id = choice.tag.slice("weekly-promote:".length);
    if (findPlayer(yourRoster(state), id)) state.flags["weekly-promotion"] = id;
  }
  if (choice.tag === "weekly-sign") {
    const player = weeklyStreetPlayer(state);
    if (!canSignWeeklyPlayer(state, player)) throw new Error("That signing no longer fits the roster or cap");
    state.teams[state.teamId].roster.push(player);
  }
  if (choice.tag === "trim") {
    const victim = yourRoster(state).slice().sort((a, b) => a.ovr - b.ovr)[0];
    if (victim) {
      state.teams[state.teamId].roster = yourRoster(state).filter((p) => p.id !== victim.id);
      state.deadMoney += Math.round(victim.cap * 0.3 * 10) / 10;
      persistActiveCapLiabilities(state);
    }
  }
  if (choice.tag?.startsWith("deadline:")) {
    const [, id, roundRaw] = choice.tag.split(":");
    const roster = yourRoster(state);
    const player = roster.find((p) => p.id === id);
    if (player) {
      const beforeRoom = capSpace(state);
      state.teams[state.teamId].roster = roster.filter((p) => p.id !== id);
      state.extraPicks.push({ round: Number(roundRaw), year: state.year + 1, source: `Deadline trade of ${player.name}` });
      choiceLog += ` Cap room ${formatMoney(beforeRoom)} to ${formatMoney(capSpace(state))}.`;
    }
  }
  if (choice.tag?.startsWith("extend:")) {
    const [, id, capRaw] = choice.tag.split(":");
    const player = findPlayer(yourRoster(state), id ?? "");
    if (player && capRaw) {
      player.cap = Number(capRaw);
      player.years = 3;
    }
  }
  if (choice.tag?.startsWith("shopstar:")) {
    const id = choice.tag.slice("shopstar:".length);
    const player = findPlayer(yourRoster(state), id);
    if (player) {
      const rng = makeRng(hashSeed(state.seed, "shopstar", state.year, player.id));
      const buyers = state.directory.filter((team) => team.id !== state.teamId);
      const from = buyers[rng.int(buyers.length)] ?? buyers[0];
      const round = player.ovr >= 88 ? 2 : 3;
      state.shop = {
        id: `contract-offer-${state.year}-${player.id}`,
        fromTeamId: from?.id ?? "SF",
        wantId: player.id,
        wantName: player.name,
        incoming: null,
        pickRound: round,
        pickYear: state.year + 1,
        blurb: `${from?.abbr ?? "A rival"} offers a ${state.year + 1} round ${round}. No player comes back. Accept or keep ${player.name}.`,
        fair: pickTradeValue(round) >= playerTradeValue(player) * 0.78 ? "fair" : "fleece",
      };
    }
  }
  if (impact.readiness.before !== impact.readiness.after) {
    state.flags[PLAYOFF_READINESS] = impact.readiness.after;
    choiceLog += ` Playoff readiness ${formatSigned(impact.readiness.before)} → ${formatSigned(impact.readiness.after)}.`;
  }
  bump(state, impact.owner.applied, impact.fans.applied, impact.locker.applied);
  pushDecision(state, decision.id === "deadline" ? "Trade deadline" : decision.title, choice.label, choiceLog, choice.swing ?? choice.owner ?? 0);
  state.headlines = makeHeadlines(state, (choice.owner ?? 0) + (choice.fans ?? 0) >= 0 ? "positive" : "negative", {
    beat: choice.log,
    national: weeklyNationalReaction(decision, choice, impact),
    analytics: `Owner ${beforeMeters.owner} → ${state.meters.owner} (${weeklyEffect(impact.owner, beforeMeters.owner, state.meters.owner, 96)}), fans ${beforeMeters.fans} → ${state.meters.fans} (${weeklyEffect(impact.fans, beforeMeters.fans, state.meters.fans, 100)}), locker ${beforeMeters.locker} → ${state.meters.locker} (${weeklyEffect(impact.locker, beforeMeters.locker, state.meters.locker, 96)}).${impact.readiness.before === impact.readiness.after ? "" : ` Playoff readiness ${formatSigned(impact.readiness.before)} → ${formatSigned(impact.readiness.after)}.`}`,
  });
}

function weeklyNationalReaction(
  decision: Decision,
  choice: Choice,
  impact: ReturnType<typeof weeklyChoicePreview>,
): string {
  if (decision.id === "deadline") {
    return choice.id === "deal"
      ? "Selling now is defensible only if the pick becomes a player. The receipt starts today."
      : "Keeping the player protects this season. It also keeps every contract-year risk on the desk.";
  }
  if (decision.id === "injury") {
    return choice.id === "play"
      ? "Availability is not durability. If the gamble fails, urgency will not count as a medical plan."
      : "Protecting Sunday depth can look timid until the replacement plan has to survive two weeks.";
  }
  const approval = impact.owner.applied + impact.fans.applied + impact.locker.applied;
  if (approval > 2) return "The room bought the call. Results still decide whether confidence was insight or relief.";
  if (approval < 0) return "That may be conviction. It also spent trust, and the standings will collect the bill.";
  if (impact.readiness.after > impact.readiness.before) return "The safe headline is boring. The January preparation is not.";
  return "A measured call avoids a headline today. It still has to create an advantage on Sunday.";
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0";
}

function weeklyEffect(effect: { requested: number; adjusted: number }, before: number, after: number, ceiling: number): string {
  if (effect.requested === effect.adjusted || (before === ceiling && effect.requested > 0)) {
    return meterEffect(before, after, effect.requested, ceiling);
  }
  const applied = after - before;
  const capNote = after === ceiling && applied !== effect.adjusted ? `, capped at ${ceiling}` : "";
  return `${formatSigned(applied)} applied${capNote}; ${formatSigned(effect.requested)} before high-meter slowdown`;
}

function meterEffect(before: number, after: number, requested: number, ceiling: number): string {
  const applied = after - before;
  if (applied === requested) return formatSigned(requested);
  const boundary = requested > 0 && after === ceiling
    ? `, capped at ${ceiling}`
    : requested < 0 && after === 0
      ? ", stopped at 0"
      : "";
  return `${formatSigned(applied)} applied; ${formatSigned(requested)} requested${boundary}`;
}

function heal(state: SeasonState) {
  for (const player of yourRoster(state)) {
    const back = state.flags[`return-${player.id}`];
    if (typeof back === "number" && state.week >= back) {
      player.injured = false;
      delete state.flags[`return-${player.id}`];
    }
  }
}

export function playerAvailabilityLabel(state: SeasonState, player: Player): string | null {
  if (player.limited) return "Active · reduced effectiveness";
  if (!player.injured) return null;
  const returnWeek = state.flags[`return-${player.id}`];
  if (typeof returnWeek === "number" && returnWeek <= state.seasonLength) return `Out · projected return Week ${returnWeek}`;
  return "Out for the season · no projected return this season";
}

export function pendingInjuryPlayer(state: SeasonState): Player | undefined {
  if (state.activeDecision?.id !== "injury") return undefined;
  const tag = state.activeDecision.options.find((option) => option.tag?.startsWith("playhurt:") || option.tag?.startsWith("sit:") || option.tag?.startsWith("sitweek:"))?.tag;
  const playerId = tag?.split(":")[1];
  return playerId ? findPlayer(yourRoster(state), playerId) : undefined;
}

function resolveLimitedPlayers(state: SeasonState) {
  for (const player of yourRoster(state).filter((candidate) => candidate.limited)) {
    const aggravated = state.flags[`aggravate-${player.id}`] === true;
    player.limited = false;
    delete state.flags[`aggravate-${player.id}`];
    if (aggravated) {
      player.injured = true;
      state.flags[`return-${player.id}`] = state.week + 3;
      state.log.push(`${player.name} played at reduced effectiveness and aggravated the injury; projected return Week ${state.week + 3}.`);
    } else {
      state.log.push(`${player.name} played at reduced effectiveness and came through the week without an aggravation.`);
    }
  }
}

export function developRookies(state: SeasonState): string[] {
  if (state.flags.rookieDevelopmentVersion !== 1 || ![6, 12].includes(state.week)) return [];
  const checkpointKey = `rookieDevelopment:${state.year}:${state.week}`;
  if (state.flags[checkpointKey] === true) return [];
  state.flags[checkpointKey] = true;
  delete state.flags.rookieDevelopmentLatest;
  state.flags.rookieDevelopmentWeek = state.week;
  const pickRound = new Map(state.draftPicks
    .filter((pick) => pick.prospectId)
    .map((pick) => [`draft-${pick.prospectId}`, pick.round]));
  const improved: string[] = [];
  for (const player of yourRoster(state)
    .filter((candidate) => candidate.drafted && candidate.age <= 24 && candidate.potential > candidate.ovr)
    .sort((a, b) => (pickRound.get(a.id) ?? 8) - (pickRound.get(b.id) ?? 8) || a.name.localeCompare(b.name))) {
    const round = pickRound.get(player.id) ?? 8;
    const guaranteed = round <= 2;
    const development = state.staff.hc?.development ?? 2;
    const earnedLater = state.week === 12 && makeRng(hashSeed(state.seed, state.year, "rookie-development", player.id)).next() < 0.35 + development * 0.08;
    if (!guaranteed && !earnedLater) continue;
    player.ovr = Math.min(player.potential, player.ovr + 1);
    improved.push(`${player.name} to ${player.ovr} OVR`);
  }
  if (improved.length) {
    state.flags.rookieDevelopmentLatest = improved.join(" · ");
    state.log.push(`Rookie development after Week ${state.week}: ${improved.join(", ")}.`);
  }
  return improved;
}

export function ownerGameChange(state: SeasonState, won: boolean, margin: number): { delta: number; reasons: string[] } {
  if (won) return { delta: 1, reasons: ["win +1"] };
  const reasons = ["loss −3"];
  let delta = -3;
  const bestQuarterback = yourRoster(state).filter((player) => player.pos === "QB").sort((a, b) => b.ovr - a.ovr)[0];
  if (!bestQuarterback || bestQuarterback.ovr < 70) {
    delta -= 1;
    reasons.push("unresolved QB −1");
  }
  if (margin <= -14) {
    delta -= 1;
    reasons.push("blowout −1");
  }
  return { delta, reasons };
}

function doPlayWeek(state: SeasonState): SeasonState {
  if (state.phase !== "regular") throw new Error("The regular season is not live");
  if (state.activeDecision) throw new Error("There is a decision on the desk");
  if (state.shop) throw new Error("Review the trade offer before playing the next week");
  if (state.results.some((g) => g.round === "regular" && g.week === state.week && (g.home === state.teamId || g.away === state.teamId))) {
    throw new Error("That week is already on the books");
  }
  heal(state);
  const games = state.schedule.filter((g) => g.week === state.week);
  let yours: {
    opp: string;
    score: string;
    won: boolean;
    meterBefore: SeasonState["meters"];
    fanRequested: number;
    fanReasons: string[];
    lockerRequested: number;
    lockerReasons: string[];
  } | null = null;
  for (const game of games) {
    const played = simulateMatch(state, game.home, game.away, `w${state.week}`);
    const result: GameResult = { week: state.week, round: "regular", ...played };
    const playerLeaders = recordUserPlayerStats(state, result, `regular-${state.week}`);
    if (playerLeaders) result.playerLeaders = playerLeaders;
    state.results.push(result);
    applyScore(state, played.home, played.away, played.homeScore, played.awayScore);
    if (game.home === state.teamId || game.away === state.teamId) {
      const won = game.home === state.teamId ? played.homeScore > played.awayScore : played.awayScore > played.homeScore;
      const oppId = game.home === state.teamId ? game.away : game.home;
      const yoursScore = game.home === state.teamId ? played.homeScore : played.awayScore;
      const oppScore = game.home === state.teamId ? played.awayScore : played.homeScore;
      const margin = yoursScore - oppScore;
      const ownerChange = ownerGameChange(state, won, margin);
      const meterBefore = { ...state.meters };
      const fanRequested = (won ? 2 : -2) + (margin >= 14 ? 1 : margin <= -14 ? -1 : 0);
      const lockerRequested = (won ? 1 : -1) + (margin >= 14 ? 1 : margin <= -14 ? -1 : 0);
      const fanReasons = [won ? "win +2" : "loss −2"];
      const lockerReasons = [won ? "win +1" : "loss −1"];
      if (margin >= 14) {
        fanReasons.push("decisive win +1");
        lockerReasons.push("decisive win +1");
      }
      if (margin <= -14) {
        fanReasons.push("decisive loss −1");
        lockerReasons.push("decisive loss −1");
      }
      yours = {
        opp: teamById(oppId, state.directory).abbr,
        score: `${yoursScore}-${oppScore}`,
        won,
        meterBefore,
        fanRequested,
        fanReasons,
        lockerRequested,
        lockerReasons,
      };
      const adjust = (before: number, delta: number) => modernRegularSeason(state) ? regularMeterGain(before, delta) : delta;
      bump(state, adjust(meterBefore.owner, ownerChange.delta), adjust(meterBefore.fans, fanRequested), adjust(meterBefore.locker, lockerRequested));
      state.flags[`owner-week:${state.week}`] = ownerChange.reasons.join(", ");
      state.flags[`owner-week-before:${state.week}`] = meterBefore.owner;
      state.flags[`owner-week-requested:${state.week}`] = ownerChange.delta;
    }
  }
  resolveLimitedPlayers(state);
  developRookies(state);
  delete state.flags["weekly-off"];
  delete state.flags["weekly-def"];
  delete state.flags["weekly-promotion"];
  if (yours) {
    const rng = makeRng(hashSeed(state.seed, "hl", state.week));
    state.headlines = resultHeadlines(state, yours.won, yours.score, yours.opp, rng);
    const ownerReasons = String(state.flags[`owner-week:${state.week}`] ?? "result processed");
    const ownerBeforeGame = Number(state.flags[`owner-week-before:${state.week}`] ?? state.meters.owner);
    const ownerRequested = Number(state.flags[`owner-week-requested:${state.week}`] ?? state.meters.owner - ownerBeforeGame);
    const ownerApplied = state.meters.owner - ownerBeforeGame;
    const resultEffect = (before: number, after: number, requested: number, ceiling: number) =>
      weeklyEffect({ requested, adjusted: modernRegularSeason(state) ? regularMeterGain(before, requested) : requested }, before, after, ceiling);
    const ownerExplanation = ownerApplied === ownerRequested
      ? ownerReasons
      : `${ownerReasons}; ${resultEffect(ownerBeforeGame, state.meters.owner, ownerRequested, 96)}`;
    const fanExplanation = `${yours.fanReasons.join(", ")}${state.meters.fans - yours.meterBefore.fans === yours.fanRequested ? "" : `; ${resultEffect(yours.meterBefore.fans, state.meters.fans, yours.fanRequested, 100)}`}`;
    const lockerExplanation = `${yours.lockerReasons.join(", ")}${state.meters.locker - yours.meterBefore.locker === yours.lockerRequested ? "" : `; ${resultEffect(yours.meterBefore.locker, state.meters.locker, yours.lockerRequested, 96)}`}`;
    const analytics = state.headlines.find((headline) => headline.outlet === "analytics");
    if (analytics) analytics.text = `Week ${state.week}: Owner ${ownerBeforeGame} → ${state.meters.owner}: ${ownerExplanation}. Fans ${yours.meterBefore.fans} → ${state.meters.fans}: ${fanExplanation}. Locker ${yours.meterBefore.locker} → ${state.meters.locker}: ${lockerExplanation}.`;
    state.log.push(`${yours.won ? "Beat" : "Lost to"} ${yours.opp} ${yours.score}.`);
    state.log.push(`Week ${state.week} meters: Owner ${ownerBeforeGame} → ${state.meters.owner}: ${ownerExplanation}; Fans ${yours.meterBefore.fans} → ${state.meters.fans}: ${fanExplanation}; Locker ${yours.meterBefore.locker} → ${state.meters.locker}: ${lockerExplanation}.`);
  }
  if (state.meters.owner <= FIRING_THRESHOLD) return state;
  if (state.week >= state.seasonLength) return startPlayoffs(state);
  state.week += 1;
  heal(state);
  prepareWeek(state);
  return state;
}

function expectedPoints(off: number, def: number): number {
  return clamp(15 + (off - def) * 0.58 + (off - 78) * 0.15, 8, 38);
}

const LADDER = [0, 3, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 42, 44, 45];

function snapScore(n: number): number {
  let best = 0;
  let dist = 99;
  for (const score of LADDER) {
    const d = Math.abs(score - n);
    if (d < dist) {
      dist = d;
      best = score;
    }
  }
  return best;
}

function simulateMatch(state: SeasonState, home: string, away: string, key: string) {
  const rng = makeRng(hashSeed(state.seed, state.year, key, home, away));
  const postseason = !key.startsWith("w");
  const withReadiness = (id: string) => {
    const rating = teamRatings(state, id);
    const prep = state.phase === "playoffs" && id === state.teamId ? playoffReadinessRating(state) : 0;
    return { off: rating.off + prep, def: rating.def + prep };
  };
  const hr = withReadiness(home);
  const ar = withReadiness(away);
  const variance = state.mode === "historical" ? 22 : postseason ? 12 : 18;
  const noise = () => (rng.next() + rng.next() + rng.next() - 1.5) * variance;
  let homeScore = snapScore(expectedPoints(hr.off, ar.def) + 1.6 + noise());
  let awayScore = snapScore(expectedPoints(ar.off, hr.def) + noise());
  if (postseason && state.mode !== "historical") {
    homeScore = Math.max(3, homeScore);
    awayScore = Math.max(3, awayScore);
  }
  if (homeScore === awayScore) {
    const lean = 0.5 + (hr.off + hr.def - ar.off - ar.def) / 80;
    if (rng.next() < lean) homeScore += 3;
    else awayScore += 3;
  }
  return { home, away, homeScore, awayScore };
}

function applyScore(state: SeasonState, home: string, away: string, hs: number, as: number) {
  const h = state.teams[home];
  const a = state.teams[away];
  if (!h || !a) return;
  h.pf += hs;
  h.pa += as;
  a.pf += as;
  a.pa += hs;
  if (hs > as) {
    h.wins += 1;
    a.losses += 1;
  } else {
    a.wins += 1;
    h.losses += 1;
  }
}

export function teamRecord(state: SeasonState, teamId: string) {
  const team = state.teams[teamId];
  return {
    wins: team?.wins ?? 0,
    losses: team?.losses ?? 0,
    pf: team?.pf ?? 0,
    pa: team?.pa ?? 0,
  };
}

export interface StandingRow extends TeamInfo {
  wins: number;
  losses: number;
  pf: number;
  pa: number;
}

export function standings(state: SeasonState): StandingRow[] {
  return state.directory
    .map((info) => ({ ...info, ...teamRecord(state, info.id) }))
    .sort(compareRecord);
}

function compareRecord(a: { wins: number; losses: number; pf: number; pa: number; id?: string }, b: typeof a) {
  if (a.wins !== b.wins) return b.wins - a.wins;
  const ad = a.pf - a.pa;
  const bd = b.pf - b.pa;
  if (ad !== bd) return bd - ad;
  return (a.id ?? "").localeCompare(b.id ?? "");
}

function startPlayoffs(state: SeasonState): SeasonState {
  const seeds: PlayoffState["seeds"] = { AFC: seedConf(state, "AFC"), NFC: seedConf(state, "NFC") };
  const inIt = [...seeds.AFC, ...seeds.NFC].some((s) => s.teamId === state.teamId);
  state.playoff = {
    round: "wildcard",
    seeds,
    pending: [],
    userAlive: inIt,
    champion: null,
    bye: false,
  };
  fillRound(state);
  if (!inIt) {
    state.flags.exitRound = "missed";
    simRemainingBracket(state);
    return toRecap(state);
  }
  state.phase = "playoffs";
  const seed = [...seeds.AFC, ...seeds.NFC].find((s) => s.teamId === state.teamId);
  state.headlines = makeHeadlines(state, "positive", {
    beat: `You are the ${seed?.seed} seed. The regular season is over and the building is still yours.`,
    national: "January football. Try not to waste it.",
    analytics: `Point differential ${teamRecord(state, state.teamId).pf - teamRecord(state, state.teamId).pa}.`,
  });
  return state;
}

function desiredSeeds(state: SeasonState): number {
  if (state.mode !== "historical") return 7;
  if (state.year < 1990) return 5;
  if (state.year < 2020) return 6;
  return 7;
}

function seedConf(state: SeasonState, conf: Conf): { teamId: string; seed: number }[] {
  const teams = state.directory.filter((t) => t.conf === conf);
  const divs = new Map<string, string[]>();
  for (const team of teams) {
    const list = divs.get(team.div) ?? [];
    list.push(team.id);
    divs.set(team.div, list);
  }
  const winners = [...divs.values()].map((ids) => ids.map((id) => ({ id, ...teamRecord(state, id) })).sort(compareRecord)[0]?.id).filter(Boolean) as string[];
  const rest = teams.map((t) => t.id).filter((id) => !winners.includes(id));
  const ordered = [
    ...winners.map((id) => ({ id, ...teamRecord(state, id) })).sort(compareRecord),
    ...rest.map((id) => ({ id, ...teamRecord(state, id) })).sort(compareRecord),
  ];
  const size = Math.min(desiredSeeds(state), ordered.length);
  return ordered.slice(0, size).map((row, index) => ({ teamId: row.id, seed: index + 1 }));
}

function fillRound(state: SeasonState) {
  const playoff = state.playoff;
  if (!playoff) return;
  const games: { home: string; away: string }[] = [];
  const byes = new Set<string>();
  (["AFC", "NFC"] as Conf[]).forEach((conf) => {
    const paired = pairSeeds(playoff.seeds[conf]);
    paired.byes.forEach((id) => byes.add(id));
    games.push(...paired.games);
  });
  if (playoff.seeds.AFC.length <= 1 && playoff.seeds.NFC.length <= 1) {
    const afc = playoff.seeds.AFC[0]?.teamId;
    const nfc = playoff.seeds.NFC[0]?.teamId;
    playoff.round = "superbowl";
    playoff.pending = afc && nfc ? [{ id: `sb-${afc}-${nfc}`, round: "superbowl", home: afc, away: nfc }] : [];
    playoff.bye = false;
    return;
  }
  playoff.pending = games.map((g) => ({
    id: `${playoff.round}-${g.home}-${g.away}`,
    round: playoff.round,
    home: g.home,
    away: g.away,
  }));
  playoff.bye = playoff.userAlive && !playoff.pending.some((g) => g.home === state.teamId || g.away === state.teamId);
  void byes;
}

function pairSeeds(seeds: { teamId: string; seed: number }[]): { games: { home: string; away: string }[]; byes: string[] } {
  const by = new Map(seeds.map((s) => [s.seed, s.teamId]));
  const n = seeds.length;
  const game = (better: number, worse: number) => {
    const home = by.get(better);
    const away = by.get(worse);
    return home && away ? [{ home, away }] : [];
  };
  if (n >= 7) return { byes: [by.get(1)].filter(Boolean) as string[], games: [...game(2, 7), ...game(3, 6), ...game(4, 5)] };
  if (n === 6) return { byes: [1, 2].map((s) => by.get(s)).filter(Boolean) as string[], games: [...game(3, 6), ...game(4, 5)] };
  if (n === 5) return { byes: [1, 2, 3].map((s) => by.get(s)).filter(Boolean) as string[], games: game(4, 5) };
  if (n === 4) return { byes: [], games: [...game(1, 4), ...game(2, 3)] };
  if (n === 3) return { byes: [by.get(1)].filter(Boolean) as string[], games: game(2, 3) };
  if (n === 2) return { byes: [], games: game(1, 2) };
  return { byes: [by.get(1)].filter(Boolean) as string[], games: [] };
}

function doPlayoff(state: SeasonState): SeasonState {
  if (state.phase !== "playoffs" || !state.playoff) throw new Error("You are not in the bracket");
  const playoff = state.playoff;
  for (const game of playoff.pending) {
    const before = { ...state.meters };
    const played = simulateMatch(state, game.home, game.away, game.id);
    const result: GameResult = { week: 0, round: game.round, ...played };
    const playerLeaders = recordUserPlayerStats(state, result, game.id);
    if (playerLeaders) result.playerLeaders = playerLeaders;
    state.results.push(result);
    const winner = played.homeScore > played.awayScore ? played.home : played.away;
    const loser = winner === played.home ? played.away : played.home;
    if (state.teamId === winner) bump(state, 6, 5, 2);
    if (state.teamId === loser) {
      bump(state, -2, -2, -1);
      playoff.userAlive = false;
      state.flags.exitRound = game.round;
      state.log.push(`Season ended in the ${formatPlayoffRound(game.round)}: ${played.homeScore}-${played.awayScore}.`);
    }
    if (state.teamId === winner) state.log.push(`Won the ${formatPlayoffRound(game.round)} ${Math.max(played.homeScore, played.awayScore)}-${Math.min(played.homeScore, played.awayScore)}.`);
    if (state.teamId === winner || state.teamId === loser) {
      const explanation = `${formatPlayoffRound(game.round)} meters: ${meterChanges(before, state.meters)}`;
      state.log.push(explanation);
      state.flags["last-playoff-meter-change"] = explanation;
    }
  }
  if (!playoff.userAlive) {
    simRemainingBracket(state);
    return toRecap(state);
  }
  advanceBracket(state);
  if (state.playoff?.champion) return toRecap(state);
  const next = state.playoff?.pending.find((g) => g.home === state.teamId || g.away === state.teamId);
  state.headlines = makeHeadlines(state, "positive", {
    beat: next ? `Next up: ${teamById(next.home === state.teamId ? next.away : next.home, state.directory).abbr}.` : "You have the bye. The other games will sort the path.",
    national: "Win or go home is not a metaphor this week.",
    analytics: `Still alive. ${typeof state.flags["last-playoff-meter-change"] === "string" ? `${state.flags["last-playoff-meter-change"]}. ` : ""}Owner confidence ${state.meters.owner}.`,
  });
  return state;
}

function advanceBracket(state: SeasonState) {
  const playoff = state.playoff;
  if (!playoff) return;
  if (playoff.round === "superbowl") {
    const game = state.results.find((g) => g.round === "superbowl");
    if (game) {
      playoff.champion = game.homeScore > game.awayScore ? game.home : game.away;
      playoff.round = "done";
      if (playoff.champion === state.teamId) {
        state.flags.exitRound = "champion";
        applyChampionshipMeterBonus(state);
      } else if (playoff.userAlive) {
        state.flags.exitRound = "superbowl";
      }
    }
    return;
  }
  const nextSeeds: PlayoffState["seeds"] = { AFC: [], NFC: [] };
  (["AFC", "NFC"] as Conf[]).forEach((conf) => {
    const seeds = playoff.seeds[conf];
    const pendingIds = new Set(playoff.pending.filter((g) => seeds.some((s) => s.teamId === g.home || s.teamId === g.away)).map((g) => g.id));
    const winners: string[] = [];
    for (const result of state.results) {
      if (!pendingIds.has(`${result.round}-${result.home}-${result.away}`) && result.round !== playoff.round) continue;
      if (result.round !== playoff.round) continue;
      const involved = seeds.some((s) => s.teamId === result.home || s.teamId === result.away);
      if (!involved) continue;
      winners.push(result.homeScore > result.awayScore ? result.home : result.away);
    }
    const byeIds = seeds
      .map((s) => s.teamId)
      .filter((id) => !playoff.pending.some((g) => g.home === id || g.away === id) && seeds.some((s) => s.teamId === id));
    const alive = [...new Set([...byeIds, ...winners])];
    const ranked = alive
      .map((id) => ({ id, seed: seeds.find((s) => s.teamId === id)?.seed ?? 9, ...teamRecord(state, id) }))
      .sort((a, b) => a.seed - b.seed);
    nextSeeds[conf] = ranked.map((row, index) => ({ teamId: row.id, seed: index + 1 }));
  });
  playoff.seeds = nextSeeds;
  playoff.pending = [];
  const order: PlayoffState["round"][] = ["wildcard", "divisional", "conference", "superbowl", "done"];
  const idx = order.indexOf(playoff.round);
  playoff.round = order[Math.min(order.length - 1, idx + 1)] ?? "done";
  if (nextSeeds.AFC.length === 0 || nextSeeds.NFC.length === 0) {
    playoff.champion = nextSeeds.AFC[0]?.teamId ?? nextSeeds.NFC[0]?.teamId ?? null;
    playoff.round = "done";
    return;
  }
  fillRound(state);
}

export function applyChampionshipMeterBonus(state: SeasonState): string {
  const before = { ...state.meters };
  bump(state, 10, 8, 4);
  const explanation = `Championship clinch bonus: ${meterChanges(before, state.meters)}.`;
  state.flags["championship-meter-change"] = explanation;
  state.log.push(explanation);
  return explanation;
}

function simRemainingBracket(state: SeasonState) {
  let guard = 0;
  while (state.playoff && !state.playoff.champion && guard++ < 12) {
    if (!state.playoff.pending.length) {
      advanceBracket(state);
      continue;
    }
    for (const game of state.playoff.pending) {
      if (state.results.some((r) => r.round === game.round && r.home === game.home && r.away === game.away)) continue;
      const played = simulateMatch(state, game.home, game.away, game.id);
      const result: GameResult = { week: 0, round: game.round, ...played };
      const playerLeaders = recordUserPlayerStats(state, result, game.id);
      if (playerLeaders) result.playerLeaders = playerLeaders;
      state.results.push(result);
    }
    const before = state.playoff.round;
    advanceBracket(state);
    if (state.playoff.round === before && state.playoff.round !== "done") break;
  }
}

function fire(state: SeasonState, reason: string) {
  state.phase = "fired";
  state.firedReason = reason;
  state.flags.exitRound = state.flags.exitRound ?? "missed";
  state.grade = buildGrade(state, true);
  state.headlines = makeHeadlines(state, "negative", {
    beat: `${state.owner.name} ends it. ${reason}`,
    national: `${gmSubject(state.gmName)} is out. The search will leak by dinner.`,
    analytics: `Final owner confidence ${state.meters.owner}. Record ${teamRecord(state, state.teamId).wins}-${teamRecord(state, state.teamId).losses}.`,
  });
  state.log.push("Fired.");
}

function toRecap(state: SeasonState): SeasonState {
  if (state.phase === "fired") return state;
  const record = teamRecord(state, state.teamId);
  const bestQuarterback = yourRoster(state).filter((player) => player.pos === "QB").sort((a, b) => b.ovr - a.ovr)[0];
  const ownerBeforeReview = state.meters.owner;
  const recapPenalties: string[] = [];
  if (!bestQuarterback || bestQuarterback.ovr < 70) {
    state.meters.owner = clamp(state.meters.owner - 6, 0, 100);
    recapPenalties.push("unresolved starting quarterback −6");
  }
  if (record.wins <= 6) {
    const performancePenalty = 6 + (6 - record.wins) * 2 + (state.owner.priority === "win" ? 3 : 0);
    state.meters.owner = clamp(state.meters.owner - performancePenalty, 0, 100);
    recapPenalties.push(`${record.wins}-${record.losses} performance −${performancePenalty}`);
  }
  const reviewExplanation = recapPenalties.length ? recapPenalties.join("; ") : "no additional year-end penalty";
  state.flags["owner-year-end-review"] = `Owner year-end review ${ownerBeforeReview} → ${state.meters.owner}: ${reviewExplanation}. This separate review occurs after playoff and championship meter changes.`;
  state.log.push(String(state.flags["owner-year-end-review"]));
  if (state.meters.owner <= FIRING_THRESHOLD) {
    fire(state, `A ${record.wins}-${record.losses} finish, unresolved roster needs, and lost owner confidence ended the job.`);
    return state;
  }
  state.phase = "recap";
  state.grade = buildGrade(state, false);
  const champ = state.playoff?.champion;
  state.headlines = makeHeadlines(state, state.grade.champ ? "positive" : "neutral", {
    beat: state.grade.champ ? "The building is still loud an hour after the game." : `Season over. ${state.grade.headline}`,
    national: champ
      ? champ === state.teamId
        ? `${teamLabel(teamById(champ, state.directory))} won the league title.`
        : state.grade.round === "superbowl"
          ? `${teamLabel(teamById(state.teamId, state.directory))} finished as Super Bowl runner-up to ${teamLabel(teamById(champ, state.directory))}.`
          : `League champion: ${teamLabel(teamById(champ, state.directory))}. ${
              state.grade.round === "missed"
                ? `${teamLabel(teamById(state.teamId, state.directory))} missed the playoffs.`
                : `${possessive(teamLabel(teamById(state.teamId, state.directory)))} run ended in the ${state.grade.round === "wildcard" ? "Wild Card" : state.grade.round} round.`
            }`
      : "The league title is still being decided; your season is over.",
    analytics: `GM grade ${state.grade.letter} (${state.grade.score}). ${typeof state.flags["last-playoff-meter-change"] === "string" ? `${state.flags["last-playoff-meter-change"]}. ` : ""}${typeof state.flags["championship-meter-change"] === "string" ? `${state.flags["championship-meter-change"]} ` : ""}Owner year-end review ${ownerBeforeReview} → ${state.meters.owner}: ${reviewExplanation}. This separate review occurs after playoff and championship meter changes.`,
  });
  return state;
}

function exitRound(state: SeasonState): PlayoffRound {
  const flag = state.flags.exitRound;
  if (flag === "champion" || flag === "superbowl" || flag === "conference" || flag === "divisional" || flag === "wildcard" || flag === "missed") {
    return flag;
  }
  return "missed";
}

function buildGrade(state: SeasonState, fired: boolean) {
  const record = teamRecord(state, state.teamId);
  const round = exitRound(state);
  const champ = round === "champion";
  const historical = state.mode === "historical";
  let score = (historical ? 48 : 60) + (record.wins - record.losses) * (historical ? 1.25 : 1.55);
  score += postseasonGradeBonus(round, historical);
  score += (state.meters.owner - 60) / 8;
  score += (state.meters.locker - 60) / 12;
  score += (capHealth(state) - 55) / 12;
  const bestQuarterback = yourRoster(state).filter((player) => player.pos === "QB").sort((a, b) => b.ovr - a.ovr)[0];
  if (!bestQuarterback || bestQuarterback.ovr < 70) score -= 6;
  if (historical && (!champ || record.wins < state.seasonLength)) score = Math.min(score, 92);
  if (fired) score = Math.min(score, 47);
  score = Math.round(clamp(score, 20, 99));
  const { best, worst } = recapDecisionLines(state);
  const headline = champ
    ? "A champion, and the roster still has a pulse."
    : fired
      ? "The season ended in the owner's office."
      : round === "missed"
        ? `${record.wins}-${record.losses} and a quiet January.`
        : `Out in the ${formatPlayoffRound(round)}.`;
  return {
    letter: letterFor(score),
    score,
    round,
    champ,
    wins: record.wins,
    losses: record.losses,
    pf: record.pf,
    pa: record.pa,
    headline,
    best,
    worst,
  };
}

export function recapDecisionLines(state: SeasonState): { best: string; worst: string } {
  const survivingNames = new Set(yourRoster(state).map((player) => player.name));
  const draftedNames = new Set(state.draftPicks
    .filter((pick) => pick.teamId === state.teamId && pick.prospectName)
    .map((pick) => pick.prospectName as string));
  const swings = state.decisions
    .filter((decision) => decision.title !== "Draft" || !draftedNames.has(decision.choice) || survivingNames.has(decision.choice))
    .slice()
    .sort((a, b) => b.swing - a.swing);
  const label = (decision: SeasonState["decisions"][number] | undefined) => {
    if (decision?.log.startsWith("Traded ") && (decision.title === "Trade deadline" || decision.log.includes(" at the deadline."))) {
      return `Deadline, after Week 9. ${decision.log}`;
    }
    if (decision?.title === "Trade" && decision.log.startsWith("Traded ")) {
      return `${decision.week > 1 ? `Week ${decision.week} trade` : "Offseason trade"}. ${decision.log}`;
    }
    return decision?.log;
  };
  return {
    best: label(swings[0]) ?? "You kept the building standing.",
    worst: label(swings.at(-1)) ?? "Nothing on the tape was fatal.",
  };
}

export function latestPracticeDecisionLine(state: SeasonState): string | null {
  const decision = state.decisions
    .filter((entry) => entry.title === "Who gets the last full-speed period?" || entry.log.includes("full-speed period"))
    .at(-1);
  if (!decision) return null;
  const log = decision.log.replace("got the last full-speed period", "received that week's final full-speed period");
  return `Week ${decision.week}: ${log}`;
}

function postseasonGradeBonus(round: PlayoffRound, historical: boolean): number {
  return historical
    ? { missed: 0, wildcard: 3, divisional: 5, conference: 8, superbowl: 12, champion: 18 }[round]
    : { missed: 0, wildcard: 4, divisional: 7, conference: 11, superbowl: 14, champion: 20 }[round];
}

function letterFor(score: number): string {
  if (score >= 93) return "A+";
  if (score >= 88) return "A";
  if (score >= 83) return "A-";
  if (score >= 78) return "B+";
  if (score >= 72) return "B";
  if (score >= 66) return "B-";
  if (score >= 60) return "C+";
  if (score >= 54) return "C";
  if (score >= 48) return "C-";
  if (score >= 42) return "D";
  return "F";
}

export function suggestAction(state: SeasonState): Action | null {
  if (state.phase === "recap" || state.phase === "fired") return null;
  if (state.phase === "intro") return { type: "intro", choice: "embrace" };
  if (state.phase === "staff") {
    const role = ROLES[state.staffStep] ?? "hc";
    const best = state.market[role]
      .filter((member) => !usesStaffBudgetAndFit(state) || member.cost <= staffBudgetRemaining(state))
      .slice()
      .sort((a, b) => staffScore(b, state.owner.priority) - staffScore(a, state.owner.priority))[0];
    return best ? { type: "hire", id: best.id } : null;
  }
  if (state.phase === "cap") {
    if (state.capMode === "hard" && capSpace(state) < 0) {
      const roster = yourRoster(state);
      const restructured = new Set(state.restructuredIds ?? []);
      const big = roster
        .filter((player) => player.years > 0 && !restructured.has(player.id))
        .sort((a, b) => b.cap - a.cap)[0];
      if (big && big.cap > 2) return { type: "cap", choice: "restructure", playerId: big.id };
      const cut = roster.filter((player) => player.years > 0).sort((a, b) => a.ovr - b.ovr)[0];
      return { type: "cap", choice: "cut", playerId: cut?.id };
    }
    return { type: "cap", choice: "hold" };
  }
  if (state.phase === "fa") {
    if (state.faWave === 1) {
      const contracted = yourRoster(state).filter((player) => player.years > 0);
      const need = needs(contracted);
      const ownFit = state.faBoard
        .filter((player) => player.origin === state.teamId && (state.capMode === "payroll" || player.cap <= capSpace(state) - 3))
        .sort((a, b) => {
          const aValue = a.ovr + (need.has(a.pos) ? 14 : 0) - a.cap * 0.08;
          const bValue = b.ovr + (need.has(b.pos) ? 14 : 0) - b.cap * 0.08;
          return bValue - aValue;
        });
      const core = ownFit.find((player) => need.has(player.pos) || player.ovr >= 76);
      if (core && (need.has(core.pos) || contracted.length < 24)) return { type: "sign", playerId: core.id };
    }
    const fit = state.faBoard
      .filter((p) => p.ovr >= 83 && (state.capMode === "payroll" || p.cap <= capSpace(state) - 3))
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (fit) return { type: "sign", playerId: fit.id };
    return { type: "next-wave" };
  }
  if (state.phase === "trade") {
    if (state.shop) return { type: "shop-resolve", accept: false };
    const bargain = state.tradeOffers.find((offer) => {
      if (offer.fair !== "bargain") return false;
      const projectedSpace = capSpace(state) + tradeImpactPreview(state, offer).capRoomChange;
      return state.capMode !== "hard" || projectedSpace >= -0.05;
    });
    if (bargain) return { type: "trade", offerId: bargain.id, accept: true };
    const next = state.tradeOffers[0];
    if (next) return { type: "trade", offerId: next.id, accept: false };
    return { type: "trade-done" };
  }
  if (state.phase === "draft") {
    if (state.pendingDraftTrade) return { type: "draft-trade", accept: false };
    const onClock = state.draftPicks[state.draftCursor];
    if (!onClock) return null;
    const need = needs(yourRoster(state));
    const pick = availableProspects(state).sort(
      (a, b) => b.perceived + (need.has(b.pos) ? 4 : 0) - (a.perceived + (need.has(a.pos) ? 4 : 0)),
    ).find((prospect) => draftCapImpact(state, onClock.round, prospect.pos).overage === 0);
    return pick ? { type: "draft", prospectId: pick.id } : { type: "draft-pass" };
  }
  if (state.phase === "camp") {
    const plan = campSuggestionPlan(state);
    return { type: "camp", cutIds: plan.ready ? plan.cutIds : legacyAutomatedCampCuts(state) };
  }
  if (state.phase === "regular") {
    if (state.shop) return { type: "shop-resolve", accept: false };
    if (state.activeDecision) return { type: "decide", choiceId: state.activeDecision.options[0]?.id ?? "balanced" };
    return { type: "play-week" };
  }
  if (state.phase === "playoffs") return { type: "playoff" };
  return null;
}

function staffScore(member: StaffMember, priority: string): number {
  let score = member.leadership + member.culture + member.development;
  if (priority === "win") score += member.aggression * 2;
  if (priority === "youth") score += member.development * 2;
  if (priority === "culture") score += member.culture * 2;
  if (priority === "fiscal") score += (4 - member.cost) * 2;
  if (priority === "stars") score += member.cost;
  return score;
}

export function simulateUntil(
  state: SeasonState,
  until: "playoffs" | "recap",
  options: { stopAtDecision?: boolean } = {},
): SeasonState {
  let current = state;
  for (let i = 0; i < 300; i++) {
    if (current.phase === "fired" || current.phase === "recap") return current;
    if (current.phase === "camp") {
      if (options.stopAtDecision) return current;
      const action = suggestAction(current);
      if (!action) return current;
      current = applyAction(current, action);
      continue;
    }
    if (until === "playoffs" && current.phase === "playoffs") return current;
    if (options.stopAtDecision && current.phase === "regular" && (current.activeDecision || current.shop)) return current;
    const action = suggestAction(current);
    if (!action || action.type === "sim") return current;
    current = applyAction(current, action);
  }
  return current;
}

export const COACH_PLAN_VERSION = "balanced-unit-plan-v1";
const COACH_PLAN_RECEIPT_FLAG = "coachPlan:lastReceipt";

export type CoachPlanReceipt = {
  plan: typeof COACH_PLAN_VERSION;
  choices: number;
  games: number;
  startWeek: number;
  endWeek: number;
  stopReason: "major-decision" | "trade-offer" | "playoffs" | "fired" | "recap" | "not-regular" | "limit";
  stopLabel: string;
};

function isRoutineCoachDecision(decision: Decision): boolean {
  return decision.id === "week-practice" || decision.id === "week-matchup";
}

function coachPlanChoice(state: SeasonState, decision: Decision): string {
  const ratings = teamRatings(state, state.teamId);
  if (decision.id === "week-practice") {
    return ratings.off <= ratings.def ? "reps-offense" : "reps-defense";
  }
  if (decision.id === "week-matchup") {
    return ratings.off <= ratings.def ? "attack" : "contain";
  }
  throw new Error(`The coach plan cannot resolve ${decision.id}`);
}

function coachStop(state: SeasonState): Pick<CoachPlanReceipt, "stopReason" | "stopLabel"> | null {
  if (state.phase === "playoffs") return { stopReason: "playoffs", stopLabel: "the playoffs" };
  if (state.phase === "fired") return { stopReason: "fired", stopLabel: "the owner’s decision" };
  if (state.phase === "recap") return { stopReason: "recap", stopLabel: "the season recap" };
  if (state.phase !== "regular") return { stopReason: "not-regular", stopLabel: state.phase };
  if (state.shop) return { stopReason: "trade-offer", stopLabel: "a trade offer" };
  if (state.activeDecision && !isRoutineCoachDecision(state.activeDecision)) {
    return { stopReason: "major-decision", stopLabel: `${state.activeDecision.kicker}: ${state.activeDecision.title}` };
  }
  return null;
}

function runCoachPlan(initial: SeasonState): { state: SeasonState; receipt: CoachPlanReceipt } {
  let state = initial;
  const startWeek = state.week;
  let choices = 0;
  let games = 0;
  let stop = coachStop(state);
  for (let guard = 0; !stop && guard < 80; guard += 1) {
    if (state.activeDecision) {
      state = applyAction(state, { type: "decide", choiceId: coachPlanChoice(state, state.activeDecision) });
      choices += 1;
    } else {
      const before = state.results.filter((game) => game.home === state.teamId || game.away === state.teamId).length;
      state = applyAction(state, { type: "play-week" });
      games += state.results.filter((game) => game.home === state.teamId || game.away === state.teamId).length - before;
    }
    stop = coachStop(state);
  }
  const resolvedStop = stop ?? { stopReason: "limit" as const, stopLabel: "the coach-plan safety limit" };
  const receipt: CoachPlanReceipt = {
    plan: COACH_PLAN_VERSION,
    choices,
    games,
    startWeek,
    endWeek: state.week,
    ...resolvedStop,
  };
  state.flags[COACH_PLAN_RECEIPT_FLAG] = JSON.stringify(receipt);
  return { state, receipt };
}

export function coachPlanPreview(state: SeasonState): CoachPlanReceipt {
  return runCoachPlan(clone(state)).receipt;
}

export function coachPlanReceipt(state: SeasonState): CoachPlanReceipt | null {
  const raw = state.flags[COACH_PLAN_RECEIPT_FLAG];
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CoachPlanReceipt>;
    if (parsed.plan !== COACH_PLAN_VERSION || !Number.isInteger(parsed.choices) || !Number.isInteger(parsed.games)) return null;
    return parsed as CoachPlanReceipt;
  } catch {
    return null;
  }
}

export function weekMatchup(state: SeasonState) {
  return state.schedule.find((g) => g.week === state.week && (g.home === state.teamId || g.away === state.teamId)) ?? null;
}

export function divisionTable(state: SeasonState): StandingRow[] {
  const you = teamById(state.teamId, state.directory);
  return standings(state).filter((t) => t.conf === you.conf && t.div === you.div);
}

/** Use a bounded league curve; legacy cap values converge without an overnight payroll cliff. */
export function nextCareerCap(current: number, committedFloor = 0): number {
  const leagueCeiling = 520;
  const annualGrowth = 7;
  const annualLegacyStep = 12;
  const target = current > leagueCeiling
    ? Math.min(current, Math.max(leagueCeiling, current - annualLegacyStep, Math.ceil(committedFloor * 10) / 10))
    : Math.min(leagueCeiling, current + annualGrowth);
  return Math.round(target * 10) / 10;
}

export function rolloverSeason(state: SeasonState): SeasonState {
  const next = clone(state);
  const priorCapLimit = next.capLimit;
  persistActiveCapLiabilities(next);
  const currentDeadCleared = state.deadMoney;
  const pushedDeadBecomingCurrent = state.futureDead;
  const previous = {
    wins: state.grade?.wins ?? teamRecord(state, state.teamId).wins,
    losses: state.grade?.losses ?? teamRecord(state, state.teamId).losses,
    round: state.grade?.round ?? exitRound(state),
  };
  const rng = makeRng(hashSeed(state.seed, "age", state.year + 1));
  const priorDraftOrder = Object.fromEntries(Object.entries(state.teams).map(([id, team]) => [id, { wins: team.wins, diff: team.pf - team.pa }]));
  next.year += 1;
  next.staffBudget = { season: next.year, limit: STAFF_BUDGET_LIMIT, spent: 0 };
  next.phase = "intro";
  next.week = 1;
  next.staffStep = ROLES.length;
  next.results = [];
  next.playerStats = {};
  next.statsTrackingStartedWeek = 1;
  next.playoff = null;
  next.grade = null;
  next.firedReason = null;
  next.activeDecision = null;
  next.ripples = [];
  next.faBoard = [];
  next.faPool = [];
  next.faWave = 1;
  next.restructuredIds = [];
  next.franchiseTagUsed = false;
  next.tradeOffers = [];
  next.shop = null;
  next.shopUsed = false;
  next.buyProposal = null;
  next.sentPicks = (next.sentPicks ?? []).filter((pick) => pick.year >= next.year);
  next.prospects = [];
  next.draftPicks = [];
  next.draftCursor = 0;
  next.pendingDraftTrade = null;
  next.decisions = [];
  next.walked = [];
  next.teamCapLiabilities = Object.fromEntries(Object.entries(next.teamCapLiabilities ?? {}).map(([teamId, liability]) => [
    teamId,
    { deadMoney: Math.round(liability.futureDead * 10) / 10, futureDead: 0 },
  ]));
  const activeLiability = next.teamCapLiabilities[next.teamId] ?? { deadMoney: 0, futureDead: 0 };
  next.deadMoney = activeLiability.deadMoney;
  next.futureDead = activeLiability.futureDead;
  next.teamMod = 0;
  const priorMeters = { ...next.meters };
  const modeledRetirements: string[] = [];
  next.meters.owner = clamp(Math.round(next.meters.owner * 0.7 + 66 * 0.3), 35, 90);
  next.meters.fans = clamp(Math.round(next.meters.fans * 0.8 + 58 * 0.2), 30, 90);
  next.meters.locker = clamp(Math.round(next.meters.locker * 0.85 + 64 * 0.15), 30, 90);
  next.meterHistory ??= [];
  next.meterHistory.push({
    year: next.year,
    week: next.week,
    phase: next.phase,
    owner: next.meters.owner,
    fans: next.meters.fans,
    locker: next.meters.locker,
    label: "Offseason reset",
  });
  next.meterHistory = next.meterHistory.slice(-60);
  const meterReset = `Offseason reset: owner confidence moved from ${priorMeters.owner} to ${next.meters.owner} (70% prior, 30% baseline 66); fans ${priorMeters.fans} → ${next.meters.fans} (80% prior, 20% baseline 58); locker ${priorMeters.locker} → ${next.meters.locker} (85% prior, 15% baseline 64).`;
  for (const team of Object.values(next.teams)) {
    team.wins = 0;
    team.losses = 0;
    team.pf = 0;
    team.pa = 0;
    if (team.lockOff && team.roster.length === 0) {
      team.lockOff = clamp((team.lockOff ?? 75) + rng.int(3) - 1, 62, 94);
      team.lockDef = clamp((team.lockDef ?? 75) + rng.int(3) - 1, 62, 94);
      continue;
    }
    for (const player of team.roster) {
      player.age += 1;
      player.years -= 1;
      player.injured = false;
      player.limited = false;
      if (player.age <= 25 && player.potential > player.ovr) player.ovr = Math.min(99, player.ovr + 1);
      else if (player.age >= 35) {
        const decline = player.pos === "QB" || player.pos === "K" ? 1 : player.pos === "OL" || player.pos === "DL" ? 2 : 3;
        player.ovr = Math.max(60, player.ovr - decline);
      }
      else if (player.age >= 33) player.ovr = Math.max(60, player.ovr - (player.pos === "RB" ? 3 : 2));
      else if (player.age >= 30 && rng.next() > 0.55) player.ovr = Math.max(62, player.ovr - 1);
      if (team.id === next.teamId && player.years >= 0 && (player.age >= 39 || player.ovr < 60)) {
        modeledRetirements.push(`${player.name} (age ${player.age})`);
      }
    }
    team.roster = team.roster.filter((p) => p.years >= 0 && p.age < 39 && p.ovr >= 60);
    ensureMinimumRoster(next, team.id);
  }
  const leagueObligations = Math.max(...Object.entries(next.teams).map(([id, team]) =>
    committedPayroll(team.roster) + (next.teamCapLiabilities?.[id]?.deadMoney ?? 0)));
  const legacyReserve = next.capLimit > 520 ? 10 : 0;
  next.capLimit = nextCareerCap(next.capLimit, leagueObligations + legacyReserve);
  next.extraPicks = next.extraPicks.filter((pick) => pick.year >= next.year);
  next.schedule = buildSchedule(
    next.directory.map((t) => t.id),
    next.seasonLength,
    hashSeed(next.seed, next.year),
  );
  next.flags = { plan: state.flags.plan ?? "balance", marketModelVersion: "need-aware-market-v1", staffModelVersion: "staff-budget-fit-v1", rookieDevelopmentVersion: 1, draftGradeVersion: 2 };
  for (const [id, record] of Object.entries(priorDraftOrder)) {
    next.flags[`draftWins:${id}`] = record.wins;
    next.flags[`draftDiff:${id}`] = record.diff;
  }
  next.owner.note = ownerNote(next.owner.priority, next.year, previous);
  next.log = [
    `${next.year}: ${next.owner.name} wants the plan again.`,
    `Cap rollover: ${formatMoney(currentDeadCleared)} of prior current-year dead money cleared; ${formatMoney(pushedDeadBecomingCurrent)} of pushed money became this year's dead charge.`,
    meterReset,
    ...(modeledRetirements.length ? [`Modeled retirements: ${modeledRetirements.join(", ")}. These players left the player pool and are not free agents.`] : []),
  ];
  next.headlines = makeHeadlines(next, "neutral", {
    beat: `Year ${next.year}. The owner already has a version of this meeting on the calendar.`,
    national: `${gmSubject(next.gmName)} is back. The roster is a year older and the cap moved.`,
    analytics: `Modeled league limit moved from ${formatMoney(priorCapLimit)} to ${formatMoney(next.capLimit)} for the new season. Prior dead cleared ${formatMoney(currentDeadCleared)}; pushed money now charged ${formatMoney(next.deadMoney)}. ${meterReset}${modeledRetirements.length ? ` Modeled retirements: ${modeledRetirements.join(", ")}.` : ""}`,
  });
  return next;
}

export function ensureMinimumRoster(state: SeasonState, teamId: string): Player[] {
  const team = state.teams[teamId];
  if (!team || (team.roster.length === 0 && team.lockOff)) return [];
  const added: Player[] = [];
  const add = (pos: Pos) => {
    const index = team.roster.length;
    const ovr = teamId === state.teamId ? 60 : 66;
    const nameRng = makeRng(hashSeed(state.seed, "replacement-name", teamId, state.year, index));
    let name = `${FIRSTS[nameRng.int(FIRSTS.length)]} ${LASTS[nameRng.int(LASTS.length)]}`;
    for (let attempt = 0; team.roster.some((player) => player.name === name) && attempt < FIRSTS.length * LASTS.length; attempt += 1) {
      name = `${FIRSTS[nameRng.int(FIRSTS.length)]} ${LASTS[nameRng.int(LASTS.length)]}`;
    }
    const player: Player = {
      id: `replacement-${teamId}-${state.year}-${index}`,
      name,
      pos,
      ovr,
      age: 24,
      cap: rookieCapHit(state, 4),
      years: 1,
      potential: ovr + 2,
      real: false,
      origin: "replacement",
    };
    team.roster.push(player);
    added.push(player);
  };
  if (!team.roster.some((player) => player.pos === "QB")) add("QB");
  while (team.roster.length < MIN_ROSTER) add(POS_CYCLE[team.roster.length % POS_CYCLE.length] ?? "LB");
  if (added.length && teamId === state.teamId) {
    state.log.push(`Emergency roster pool added ${added.length} player${added.length === 1 ? "" : "s"} before camp.`);
  }
  return added;
}

export function seasonDrivers(state: SeasonState): string[] {
  const record = teamRecord(state, state.teamId);
  const pointDifferential = record.pf - record.pa;
  const roster = yourRoster(state);
  const bestQuarterback = roster.filter((player) => player.pos === "QB").sort((a, b) => b.ovr - a.ovr)[0];
  const injured = roster.filter((player) => player.injured).length;
  const space = capSpace(state);
  const drivers: string[] = [];

  drivers.push(`Point differential: ${pointDifferential > 0 ? "+" : ""}${pointDifferential} across ${articleFor(String(record.wins))} ${record.wins}-${record.losses} record.`);
  const recordGrade = (record.wins - record.losses) * (state.mode === "historical" ? 1.25 : 1.55);
  const playoffGrade = postseasonGradeBonus(exitRound(state), state.mode === "historical");
  drivers.push(`Grade rubric: the regular-season record contributes ${recordGrade >= 0 ? "+" : ""}${recordGrade.toFixed(1)} and the playoff finish contributes +${playoffGrade}, before owner, locker-room, and cap adjustments.`);
  if (!bestQuarterback || bestQuarterback.ovr < 70) {
    drivers.push(`Quarterback plan: ${bestQuarterback ? `${bestQuarterback.name} was the top remaining QB at ${bestQuarterback.ovr} overall` : "no quarterback remained on the roster"}.`);
  } else {
    drivers.push(`Quarterback plan: ${bestQuarterback.name} led the room at ${bestQuarterback.ovr} overall.`);
  }
  if (state.capMode === "hard") {
    const timing = state.phase === "fired" ? "when the job ended" : "at season end";
    drivers.push(`Cap use: ${formatMoney(space)} remained ${timing}${record.wins <= 6 && space >= 25 ? " despite six or fewer wins" : ""}.`);
  }
  if (injured) drivers.push(`Availability: ${injured} roster player${injured === 1 ? " was" : "s were"} injured at the finish.`);
  if (typeof state.flags["championship-meter-change"] === "string") drivers.push(String(state.flags["championship-meter-change"]));
  if (typeof state.flags["owner-year-end-review"] === "string") drivers.push(String(state.flags["owner-year-end-review"]));
  drivers.push(`Owner confidence finished at ${state.meters.owner}; locker-room confidence finished at ${state.meters.locker}.`);
  return drivers.slice(0, 7);
}

export function advancedLines(state: SeasonState) {
  const record = teamRecord(state, state.teamId);
  const games = record.wins + record.losses;
  const pyth =
    record.pf === 0 && record.pa === 0
      ? 0
      : record.pa === 0
        ? games
        : games * (1 / (1 + Math.pow(record.pa / Math.max(1, record.pf), 2.37)));
  const roster = yourRoster(state);
  const byPos = new Map<string, number>();
  for (const player of roster) byPos.set(player.pos, (byPos.get(player.pos) ?? 0) + visiblePlayerOverall(state, player));
  return {
    pythWins: Math.round(pyth * 10) / 10,
    diff: record.pf - record.pa,
    games,
    cap: capSpace(state),
    dead: state.deadMoney,
    health: capHealth(state),
    rosterValue: roster.reduce((sum, player) => sum + visiblePlayerOverall(state, player), 0),
    rosterCount: roster.length,
    top: roster.slice().sort((a, b) => b.cap - a.cap).slice(0, 5),
    byPos: [...byPos.entries()],
  };
}
