# Run The Roster: 100-item delivery tracker

Source: Malcolm's Google Doc, `1pcUGqV0hctCqTFbBuIcTWoN1HiTzuNq5NDnrT__cVWQ`, supplied 2026-11-30. The Top 10 recap repeats numbered items and is not additional scope.

Baseline: `origin/main` at `b0c26bd` (Friday production). Statuses describe that baseline plus the isolated local branches named below. “Verified live” means code and evidence already on main; it does not imply a global or hosted service. “Implemented but unreleased” means local code exists and still needs the normal build/preview/release gate. “Blocked” names a real approval, service, measurement, or physical-device dependency.

| # | Item | Status | Evidence / dependency |
|---:|---|---|---|
| 1 | Game before Desk SEO copy | Implemented but unreleased | `local/desk-ui-keyboard`: `/play/` renders `Desk` first and collapsed “About the Front Office Desk” after it; verified in the 390×844 and 1365×900 browser fixtures. |
| 2 | Correct Desk mode context/nav | Implemented but unreleased | Same branch derives Single Season, Career, Classic Team, or Historic Turnaround from the active save and highlights the matching nav destination. |
| 3 | Short Turnaround pre-start copy | Implemented but unreleased | Same branch shows “Beat X-Y. Target: N wins” before Start; score/roster/source details are collapsed below. |
| 4 | Rename Desk and History | Implemented but unreleased | Same branch uses “Resume game” and “Classic teams.” |
| 5 | Trim hero disclaimers | Queued | Home hero copy audit remains separate from gameplay layout. |
| 6 | Stop repeating Free | Queued | Requires home/mode-card copy pass; header currently retains one “Free to play.” |
| 7 | Interactive tutorial | Queued | Needs persisted first-run state and save migration design. |
| 8 | Collapse desktop nav | Queued | Keep separate information-architecture review; current branch only fixes names/context and mobile reachability. |
| 9 | Explain or hide seed | Queued | Current Desk still shows the seed; Turnaround scoring details explain its shared meaning in this branch. |
| 10 | Owner brief grammar | Queued | Current heading concatenates “wants” with a noun phrase; needs copy-safe helper/test. |
| 11 | Decision before headlines | Implemented but unreleased | Same branch renders regular-season action before headline cards. |
| 12 | Play button after decision | Implemented but unreleased | Same branch removes the top sticky action and places the week action directly after the decision/matchup card. |
| 13 | Full roster in game | Queued | Main intentionally shows top 18 plus `/stats/`; depth-chart UI is separate. |
| 14 | Box scores | Queued | Needs stat-to-game attribution design; current player stats are season totals. |
| 15 | Deduplicate counter copy | Queued | Negotiation view needs focused content audit. |
| 16 | “3 year deal” wording | Queued | Requires signing-context contract-label variant. |
| 17 | Remove “Week 1 · Week 1” | Queued | Needs deterministic decision-kicker fixtures. |
| 18 | Consistent OVR casing | Queued | Main contains lowercase `ovr`; repository-wide copy pass. |
| 19 | Clarify market line | Queued | Empty-retention copy remains a small independent fix. |
| 20 | Shorten cap disclaimer | Queued | Preserve modeled-data disclosure in help while shortening phase copy. |
| 21 | Make cap bite | Queued | Must be paired with #24 in isolated balance branch with migrations and historical/simulation coverage. |
| 22 | Honest fast-forward | Queued | Weekly decisions remain required by default; any auto-resolve must be explicit opt-in and separately tested. |
| 23 | Turnaround difficulty | Queued | Observation requires seeded cohort tests before rebalance. |
| 24 | Rebuild salary model | Queued | Paired dependency with #21; must preserve existing saves/contracts. |
| 25 | Safe suggested cuts | Queued | Main protects camp submission but still needs fresh-signing and positional-minimum suggestion tests. |
| 26 | Buy-side trades | Queued | Large engine/UI feature; current “shop” is sell-side only. |
| 27 | Staff costs/fit | Queued | Balance design required; do not silently charge player cap. |
| 28 | Rookie development | Queued | Engine progression feature with save compatibility. |
| 29 | Draft board/results | Queued | CPU pick presentation and grade distribution pass. |
| 30 | More prospect info | Queued | Requires prospect schema/migration and generated-content tests. |
| 31 | Expand FA pool | Queued | Needs need-aware deterministic market generation coverage. |
| 32 | Owner brief has satisfiable path | Queued | Requires cross-brief market/roster fixture matrix. |
| 33 | Quantify decision risk | Queued | Injury choices need displayed odds derived from engine values. |
| 34 | Owner note effect | Queued | Either engine response or removal requires product decision. |
| 35 | Preview all meter effects | Verified live | `weeklyChoicePreview` renders Owner/Fans/Locker and readiness effects; covered by `weekly-desk.test.ts` on main. |
| 36 | Restructure rules | Queued | Expiring-deal and owner-effect balance pass. |
| 37 | Confirm/undo cap cuts | Queued | Camp has confirmation; cap-phase parity needs separate state/confirmation work. |
| 38 | Skip empty retention | Queued | Requires phase-transition fixture with no expiring contracts. |
| 39 | Staff drafts the rest | Queued | New explicit draft handoff action and deterministic replay tests. |
| 40 | Second negotiation counter | Queued | Engine state expansion and player-walk probability tests. |
| 41 | Generic/fictional owner label | Queued | Not covered by Daily Task 3: `createHistoricTurnaroundSeason` still retains a generated named owner on main. |
| 42 | Era-correct schedules/rosters | Queued | Not covered by Daily Task 3: Turnaround currently creates 17 games and explicitly says so; requires engine/schedule migration. |
| 43 | Larger fictional name pool | Queued | Deterministic name-generation expansion and collision tests. |
| 44 | Scenario-specific Daily options | Implemented but unreleased | Partial only: `local/task3-daily-scenarios` implements concrete `fictional-066` options/outcomes; remaining generic boards are still queued. |
| 45 | Stakes in fictional Daily | Implemented but unreleased | Partial pilot only on the Task 3 branch (cap, record, rival, deadline); catalog-wide work remains. |
| 46 | At least half real Daily history | Queued | Requires sourced editorial catalog; no invented history. |
| 47 | Concrete Daily review | Implemented but unreleased | Partial pilot outcome snapshot on Task 3 branch; catalog-wide review remains. |
| 48 | Explain scout vs actual | Queued | Camp reveal copy plus regression fixture. |
| 49 | Scout-specific ratings | Queued | Staff schema/copy changes must preserve saves. |
| 50 | Remove fourth-wall phrases | Queued | Content pass; honesty moves to help, not removal. |
| 51 | Position needs strip | Queued | Reusable need calculation and roster-change tests. |
| 52 | Meter history | Queued | Requires persisted or derived timeline design. |
| 53 | Mobile Turnaround/Scores nav | Implemented but unreleased | `local/desk-ui-keyboard` adds Turnaround and personal Scores to scrollable mobile game nav. |
| 54 | Compact mobile header/meters | Implemented but unreleased | Same branch reduces header/team/cap spacing and uses a four-number mobile meter row while retaining full desktop bars. |
| 55 | Mobile headline carousel | Queued | Separate interaction/accessibility batch; #11 already moves headlines after action. |
| 56 | Thumb-friendly options | Queued | Requires option-card component pass across phases. |
| 57 | Sticky mobile Next | Queued | Must avoid conflicts with mobile nav and consent; separate batch. |
| 58 | Mobile camp grouping | Queued | Position-group interaction and count validation. |
| 59 | Native share on iOS/Android | Blocked | Requires physical iOS/Android share-sheet verification; browser emulation is insufficient. |
| 60 | Install prompt/PWA | Queued | First verify manifest/service-worker state; habit prompt policy separate. |
| 61 | Daily pick percentages | Blocked | Needs approved anonymous tally service/data policy; local scores cannot be presented as global. |
| 62 | Vary headline writers | Queued | Deterministic no-repeat season corpus/tests. |
| 63 | Opinionated Prime Cut | Queued | Headline content templates tied to decision outcomes. |
| 64 | Week result moment | Queued | Animation/sound design with reduced-motion support. |
| 65 | Milestone celebrations | Queued | Milestone engine/UI fixtures. |
| 66 | Sound verification | Blocked | Code has sound cues, but physical/real-audio verification is still required. |
| 67 | Reduce MISS repetition | Queued | Daily result copy pass; coordinate with Task 3 branch. |
| 68 | Animate meter changes | Queued | Visual animation remains separate; #96 live announcement is implemented in current branch. |
| 69 | Streak semantics | Queued | Requires save schema for correct streak plus migration. |
| 70 | Local reset countdown | Queued | Client timer/time-zone UI with rollover tests. |
| 71 | Cloud save/export | Blocked | Optional account/shared storage needs approved service, privacy model, credentials, and migration. |
| 72 | End-of-season report card | Verified live | Main Recap already shows grade, record, finish, best/worst call, season drivers, trades, playoff games, and share card. |
| 73 | Turnaround weekly ladder | Blocked | Shared ladder needs approved backend; personal best can be split into a later local batch. |
| 74 | Unlock classic teams | Queued | Progression/save migration and access-policy decision. |
| 75 | GM achievements | Queued | Achievement schema, migration, and deterministic triggers. |
| 76 | Simplify freeze copy | Queued | Coordinate with Task 3 Daily save/rollover branch. |
| 77 | Daily archive | Queued | Calendar/result rules must not affect streaks; Task 3 pinned IDs are prerequisite. |
| 78 | Reminder | Blocked | Email/push requires explicit opt-in, delivery service, credentials, privacy copy, and approval. |
| 79 | Link-based score rooms | Blocked | Requires approved shared storage/auth/abuse model; current rooms are explicitly local. |
| 80 | Richer share card | Queued | Preserve RTR1 compatibility; coordinate with Task 3 exact saved IDs. |
| 81 | Rename room code action | Queued | Small share/room copy batch. |
| 82 | Turnaround share card | Queued | Local share card feasible after stable score/seed copy review. |
| 83 | Global Turnaround leaderboard | Blocked | Requires approved opt-in backend and must never be simulated from local scores. |
| 84 | Challenge-a-friend links | Blocked | Needs stable link contract and possibly shared service; no external tracking without approval. |
| 85 | Share preview | Queued | Reusable share UI batch. |
| 86 | Per-Daily Open Graph images | Queued | Generic metadata exists; per-puzzle generation/hosting is unverified and needs tests. |
| 87 | Prevent Enter phase skips | Implemented but unreleased | Browser keyboard fixture proved choice Enter and Play-week Enter each commit once; a stray Enter after either DOM transition did not advance the next phase or create a second result. |
| 88 | Stable DOM/focus | Queued | Treat automation observation as test request; current batch will record focus behavior before broader refactor. |
| 89 | Consent cannot cover game | Implemented but unreleased | `local/desk-ui-keyboard` keeps the consent choice in document flow at phone and desktop widths, so it cannot overlay decision controls. |
| 90 | 2010 Washington naming policy | Queued | Current Turnaround intentionally maps pre-2020 WAS to “Redskins”; product/legal policy decision required. |
| 91 | Roster minimums before season | Queued | Main requires 22–26 and one QB; stronger positional minimum/confirmation needs engine policy. |
| 92 | Long-session slowdown | Queued | Profiling test request; no performance defect claimed yet. |
| 93 | Phase-aware URL/back | Queued | Routing/state design must not break saved phase restoration. |
| 94 | Accessible offer names | Implemented but unreleased | Current branch adds player names to each free-agent offer button's accessible name. |
| 95 | Labeled trade/room controls | Implemented but unreleased | Current branch labels Shop a player and score-room name/type/friend/code controls. |
| 96 | Announce meter changes | Implemented but unreleased | Current branch adds persistent polite live-region from/to announcements. |
| 97 | Shrink sticky header | Implemented but unreleased | Partial: current branch reduces mobile header height; scroll-collapse behavior remains queued. |
| 98 | Contrast audit | Queued | Requires computed contrast audit at normal/zoom states before changing global palette. |
| 99 | Rename `/upgrade/` | Queued | Route/metadata/footer redirect decision; no payments implied. |
| 100 | Supporter tier after retention | Blocked | Explicitly waits for measured retention and separate product/payment approval; no checkout work authorized. |

## Release and branch dependencies

- Current UI/keyboard batch: `local/desk-ui-keyboard` in `/workspace/NFLGM-desk-ui`, based on `b0c26bd`.
- Daily identity/outcome branch: `local/task3-daily-scenarios` in `/workspace/NFLGM-task3`; do not merge by copying files or duplicate #44 work.
- #21/#24: one isolated balance branch only after fixtures define cap/salary expectations and legacy migration.
- Release: one verified task per Wednesday/Friday release. No direct production deployment from this tracker or either local branch.
