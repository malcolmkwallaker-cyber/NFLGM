import type { DailyChallenge, DailyOption, DailySimulationOutcome } from "@/lib/types";

type AuthoredBoard = Pick<DailyChallenge, "title" | "situation" | "question" | "actualOptionId" | "whatHappened" | "options">;

function outcome(
  conditionsId: string,
  capDeltaMillions: number,
  capAfterMillions: number,
  opponent: string,
  gameResult: string,
  summary: string,
): DailySimulationOutcome {
  return { version: 1, conditionsId, capDeltaMillions, capAfterMillions, opponent, gameResult, summary };
}

function option(
  id: string,
  label: string,
  detail: string,
  grade: DailyOption["grade"],
  score: number,
  popularity: number,
  why: string,
  echo: string,
  simulation: DailySimulationOutcome,
): DailyOption {
  return { id, label, detail, grade, score, popularity, why, echo, simulation };
}

export const AUTHORED_FICTIONAL_DAILY: Record<string, AuthoredBoard> = {
  "fictional-039": {
    title: "Cal Reddick's front needs new weight",
    situation: "New coordinator Cal Reddick inherits a 4–3 defense built around 282-pound tackle Darius Wynn. His odd front needs a 320-pound nose. You have $7.8M in room, pick 46, and open at home against a division rival that ran for 168 yards in last year's finale. This is an original fictional scenario.",
    question: "How do you rebuild the front without wasting Wynn?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: every path uses the same schedule, opponent strength, injuries, and play-calling model. The authored grade rewards matching roles and resources; the football result is a separate fixed counterfactual.",
    options: [
      option("best", "Sign nose tackle Omari Tate for one year, $4.2M", "Start Tate at nose, keep Wynn at 3-technique, and retain $3.6M for in-season depth.", "green", 92, 0.34, "Tate supplies the missing anchor without discarding the best incumbent lineman or pick 46.", "the front office that paid for the missing role", outcome("reddick-front-v1", -4.2, 3.6, "division rival · identical Week 1 conditions", "Win, 24–17", "Tate absorbs the double teams, Wynn records two pressures from his natural alignment, and the rival finishes with 96 rushing yards.")),
      option("develop", "Draft 326-pound Milo Grant at pick 46", "Keep all $7.8M, start the rookie at nose, and accept a limited early snap count.", "yellow", 76, 0.27, "Grant fits the structure and preserves cash, but the rookie learning curve lands immediately against a strong run game.", "the front office that trusted the rookie fit", outcome("reddick-front-v1", 0, 7.8, "division rival · identical Week 1 conditions", "Loss, 20–16", "Grant holds up for 31 snaps, then loses two late double teams that extend the deciding touchdown drive.")),
      option("veteran", "Move Darius Wynn to nose full time", "Spend nothing and ask the 282-pound captain to occupy centers instead of attacking gaps.", "orange", 48, 0.25, "The alignment saves money but removes Wynn's best trait and leaves the defense light at the point of attack.", "the front office that forced the incumbent into the scheme", outcome("reddick-front-v1", 0, 7.8, "division rival · identical Week 1 conditions", "Loss, 27–20", "Wynn creates one early tackle for loss but wears down against doubles; the rival rushes for 151 yards.")),
      option("ceiling", "Trade Wynn and a fourth for veteran Knox Bell", "Take on Bell's $7.1M charge, leave $700K, and remove the defense's best interior rusher.", "red", 22, 0.14, "The roster buys one clean archetype by creating another starting vacancy and exhausting its emergency room.", "the front office that rebuilt the whole room at once", outcome("reddick-front-v1", -7.1, 0.7, "division rival · identical Week 1 conditions", "Loss, 23–13", "Bell controls the A-gaps, but the replacement 3-technique generates no pressure and the offense gets only two short fields.")),
    ],
  },
  "fictional-040": {
    title: "Mara Voss wants the fourth-down plan in writing",
    situation: "Owner Mara Voss wants more aggression after coach Ben Calder punted three times from plus territory. The club is 6–5, analytics lead Priya Shah recommends going on fourth-and-2 or shorter past the opponent 45, and Calder fears exposing a defense missing two corners. This is an original fictional scenario.",
    question: "What authority do you set before Sunday's game?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: all four choices face the same opponent, weather, injuries, and fourth-down opportunities. The result reports the modeled consequence of the authority structure, not a real event.",
    options: [
      option("best", "Approve Priya Shah's threshold with two documented exceptions", "Calder can override for weather or a named injury, and must record the reason after the game.", "green", 93, 0.36, "The rule changes behavior while preserving narrow football judgment and an accountable review trail.", "the GM who made the threshold operational", outcome("voss-fourth-down-v1", 0, 6.2, "7–4 conference opponent · identical conditions", "Win, 27–24", "Calder goes 2-for-3 on fourth down; the second conversion extends the winning touchdown drive, while the documented weather exception avoids a low-percentage try.")),
      option("trial", "Run Shah's rule for the next three games", "Use the same threshold, then review conversion quality and win-probability swings after Week 14.", "yellow", 78, 0.28, "A real trial is measurable, but the short sunset invites the staff to treat the change as temporary.", "the GM who installed a measured trial", outcome("voss-fourth-down-v1", 0, 6.2, "7–4 conference opponent · identical conditions", "Win, 23–21", "The offense converts one of two attempts; the trial creates a needed field goal drive but Calder punts on the final eligible chance.")),
      option("players", "Let the offensive captains decide at midfield", "Calder polls quarterback Ellis Ward and center Marco Ruiz whenever the chart says go.", "orange", 43, 0.22, "Player input matters, but live voting creates unclear authority and inconsistent thresholds.", "the GM who delegated the sideline call", outcome("voss-fourth-down-v1", 0, 6.2, "7–4 conference opponent · identical conditions", "Loss, 24–20", "The group converts once, then burns a timeout debating the next try and punts after the delay changes the play call.")),
      option("owner", "Order Calder to go every time past the 45", "Remove distance, score, weather, and injury exceptions so the owner sees visible aggression.", "red", 18, 0.14, "A slogan is not a decision model; unconditional aggression ignores the same context the chart is meant to organize.", "the GM who turned the owner's demand into a slogan", outcome("voss-fourth-down-v1", 0, 6.2, "7–4 conference opponent · identical conditions", "Loss, 31–20", "The offense fails on fourth-and-6 into the wind, giving the opponent a 38-yard touchdown field before halftime.")),
    ],
  },
  "fictional-041": {
    title: "Three callers want pick eight",
    situation: "You hold pick 8 with quarterback Theo Grant already entering Year 2. Edge rusher Malik Raines is No. 4 on your board. Portland offers picks 15, 47, and a 2028 third; Austin offers 19 and a 2028 first; Columbus offers 12 and 76. Both remaining quarterbacks are expected to go before pick 12. This is an original fictional scenario.",
    question: "Which return is worth leaving Malik Raines?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: the same rookie class, development curve, schedule, and injuries are applied to every trade path. No real draft or player is implied.",
    options: [
      option("best", "Take Austin's pick 19 and 2028 first", "Use the quarterback premium to add an unprotected first, then target guard Jalen Morrow at 19.", "green", 94, 0.31, "The unprotected first is the only return that compensates for leaving the top defender and moving beyond the first talent tier.", "the draft room that charged for quarterback access", outcome("pick-eight-market-v1", 0, 9.4, "same rookie-season schedule", "10–7, wild-card berth", "Morrow starts 17 games at guard, and Austin's young quarterback struggles enough to project the acquired first at No. 9.")),
      option("patient", "Take Columbus's picks 12 and 76", "Stay within the top tier and select corner Niko Ames if Raines is gone.", "yellow", 79, 0.29, "The move preserves access to a premium defender, but pick 76 is a light payment for a quarterback jump.", "the draft room that protected its tier", outcome("pick-eight-market-v1", 0, 9.4, "same rookie-season schedule", "9–8, missed playoffs", "Ames starts by Week 4 and allows 6.8 yards per target; the third-round pick becomes a reserve tight end.")),
      option("name", "Take Portland's picks 15, 47, and a 2028 third", "Draft receiver Keon Vale at 15 and add two more lottery tickets.", "orange", 54, 0.25, "The volume looks large, but the package lacks a premium future asset and moves through two board tiers.", "the draft room that preferred pick volume", outcome("pick-eight-market-v1", 0, 9.4, "same rookie-season schedule", "8–9", "Vale catches 49 passes, while pick 47 rotates at linebacker; the defense finishes 24th in pressure rate without Raines.")),
      option("panic", "Reject every call and draft Malik Raines at eight", "Keep the highest defender on your board and collect no quarterback premium.", "red", 39, 0.15, "Raines is a good player, but refusing a top-ten future first leaves the rare market leverage unused.", "the draft room that never priced the pick", outcome("pick-eight-market-v1", 0, 9.4, "same rookie-season schedule", "9–8, missed playoffs", "Raines records 7.5 sacks, but Austin's future pick lands ninth and would have carried more total value than the edge between Raines and the later tier.")),
    ],
  },
  "fictional-042": {
    title: "A succession quarterback at pick 78",
    situation: "Quarterback Roman Hale is 37 with one year left. Backup Cole Mercer has 19 career attempts. At pick 78, Coastal quarterback Evan Rusk tops your board with a 76 scout grade; starting nickel Taye Brooks carries a 74, and tackle Lenaud Price a 73. Rusk needs a full season before he can run the protection menu. This is an original fictional scenario.",
    question: "What do you do with pick 78?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: each choice uses the same veteran availability, rookie development rolls, and schedule. The displayed season consequence is fixed to the chosen path.",
    options: [
      option("best", "Draft Evan Rusk and give him a 2027 development plan", "Keep Hale as starter, assign Rusk weekly protection installs, and carry three quarterbacks.", "green", 91, 0.35, "The board, succession timeline, and coaching plan align without forcing the rookie onto the field.", "the draft room that paired the quarterback with a plan", outcome("rusk-pick-78-v1", 0, 12.1, "same season and veteran availability", "11–6, division title", "Hale starts all 17 games; Rusk handles scout-team protections and improves from a 76 to an 80 internal grade by the next camp.")),
      option("trade", "Trade pick 78 for picks 101 and 134", "Add two depth chances and hope quarterback Mina Velez reaches Day 3.", "yellow", 72, 0.23, "The return is fair, but it gives away the only quarterback in the current development tier.", "the draft room that traded depth for succession", outcome("rusk-pick-78-v1", 0, 12.1, "same season and veteran availability", "10–7, wild-card loss", "The two picks become a rotational tackle and special-teams linebacker; Velez goes at pick 96, leaving no developmental quarterback.")),
      option("need", "Draft nickel Taye Brooks", "Fill the open sub-package job now and postpone quarterback succession until next spring.", "orange", 49, 0.28, "Brooks helps immediately, but a two-point need discount is not enough to ignore the age and contract clock at quarterback.", "the draft room that filled September's vacancy", outcome("rusk-pick-78-v1", 0, 12.1, "same season and veteran availability", "10–7, wild-card loss", "Brooks starts 12 games and breaks up six passes; Hale retires in February with no quarterback under contract beyond Mercer.")),
      option("buzz", "Draft receiver Jace Royal after his viral workout", "Take the 69-grade receiver whose 4.31 speed led the combine coverage.", "red", 20, 0.14, "The workout does not close either the quarterback timeline or the higher-graded defensive need.", "the draft room that chased the workout", outcome("rusk-pick-78-v1", 0, 12.1, "same season and veteran availability", "8–9", "Royal catches 11 passes and struggles against press coverage; Rusk starts four games for another club after Hale misses December.")),
    ],
  },
  "fictional-043": {
    title: "Noah Kline's guarantee after knee surgery",
    situation: "Tight end Noah Kline produced 71 catches before patellar-tendon surgery. Doctors project a snap limit through October. His camp asks for three years at $12M annually with $22M guaranteed; you have $18.5M in room and rookie Liam Sato behind him. This is an original fictional scenario.",
    question: "What contract protects the offense and the downside?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: every offer uses the same medical recovery and schedule. The grade evaluates structure; the displayed consequence reports the fixed football and cap result.",
    options: [
      option("best", "Offer $8M base plus $3M in annual play-time incentives", "Guarantee $10M, protect the club after Year 1, and leave $10.5M before incentives.", "green", 93, 0.33, "The structure pays Kline if the recovery restores his workload without guaranteeing the uncertain seasons.", "the cap room that tied pay to availability", outcome("kline-recovery-v1", -8, 10.5, "same recovery and 17-game schedule", "10–7, wild-card berth", "Kline reaches 62% of snaps, earns $1.5M in incentives, catches 48 passes, and Sato plays the high-load weeks without a dead-money cliff.")),
      option("bridge", "Guarantee one year at $11.5M", "Pay near the ask for one season and revisit the position next March.", "yellow", 78, 0.27, "The bridge contains long-term risk but commits more current room before the workload is known.", "the cap room that bought one evaluation year", outcome("kline-recovery-v1", -11.5, 7, "same recovery and 17-game schedule", "9–8, missed playoffs", "Kline catches 45 passes, misses two games with swelling, and reaches free agency with no club control.")),
      option("market", "Match three years, $36M, with $22M guaranteed", "Treat Kline like the healthy comparables his camp supplied.", "orange", 45, 0.26, "Healthy-player guarantees transfer nearly all recovery risk to the club.", "the cap room that matched the healthy market", outcome("kline-recovery-v1", -12, 6.5, "same recovery and 17-game schedule", "9–8, missed playoffs", "Kline plays 10 games and catches 32 passes; the Year 2 guarantee blocks a needed corner signing.")),
      option("guarantee", "Guarantee all $36M to close today", "Remove offsets and injury protections so Kline signs before leaving the building.", "red", 17, 0.14, "Certainty today is not worth owning every medical and performance downside for three seasons.", "the cap room that surrendered every exit", outcome("kline-recovery-v1", -12, 6.5, "same recovery and 17-game schedule", "7–10", "Kline returns to injured reserve in November, Sato starts the final eight games, and the full guarantee remains on the next two cap sheets.")),
    ],
  },
  "fictional-044": {
    title: "Waiver claim on Deon Pike",
    situation: "Corner Deon Pike, a 2025 second-round pick, hits waivers after three lateness fines. He carries a $1.3M charge and two cheap years. Claiming him means releasing dependable gunner Wes Ibarra before Sunday's game against a top return unit. This is an original fictional scenario.",
    question: "Do you use the top waiver priority on Pike?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: conduct, opponent, injuries, and coaching response are fixed across all four paths. The result describes the modeled roster consequence.",
    options: [
      option("best", "Claim Pike with a written attendance plan", "Keep Ibarra through Sunday by releasing inactive tackle Bo Kemp, then review Pike after four weeks.", "green", 92, 0.32, "The claim captures talent without sacrificing the immediate special-teams assignment, and the checkpoint makes accountability explicit.", "the roster staff that paired upside with a checkpoint", outcome("pike-waiver-v1", -1.3, 4.7, "league's No. 2 return unit · identical Week 8", "Win, 26–20", "Ibarra pins two punts inside the 15; Pike plays six defensive snaps, meets every check-in, and becomes the dime corner by Week 11.")),
      option("develop", "Claim Pike and release Wes Ibarra", "Protect the higher ceiling now and cover gunner with rookie safety Cam Nolen.", "yellow", 74, 0.3, "The talent bet is coherent, but it creates a known game-day weakness before Pike can help.", "the roster staff that accepted the immediate special-teams cost", outcome("pike-waiver-v1", -1.3, 4.7, "league's No. 2 return unit · identical Week 8", "Loss, 23–21", "Nolen loses contain on a 47-yard return that sets up the winning field goal; Pike is inactive while learning the calls.")),
      option("veteran", "Pass and keep Wes Ibarra", "Preserve Sunday's units and let the next club manage Pike's attendance record.", "orange", 55, 0.25, "Continuity protects one game, but top waiver priority rarely buys two cheap years of starting traits.", "the roster staff that protected the weekly floor", outcome("pike-waiver-v1", 0, 6, "league's No. 2 return unit · identical Week 8", "Win, 20–17", "Ibarra makes two coverage tackles; a corner injury in Week 10 later forces a $2.2M veteran signing.")),
      option("ceiling", "Claim Pike and promise him a starting job", "Release starting nickel Aaron Moss to remove competition and reset Pike's attitude.", "red", 19, 0.13, "Guaranteeing a role rewards the conduct problem and removes the reliable player before Pike earns a snap.", "the roster staff that guaranteed the projection", outcome("pike-waiver-v1", -1.3, 4.7, "league's No. 2 return unit · identical Week 8", "Loss, 30–17", "Pike misses a Friday walkthrough, the replacement nickel allows two touchdowns, and the defense simplifies its third-down package.")),
    ],
  },
  "fictional-045": {
    title: "A veteran staff for the league's youngest offense",
    situation: "Your offense has eight starters age 25 or younger. Head-coach finalist Grant Dole, 64, offers 19 years of coordinator experience but his last two clubs ranked 28th in rookie snaps. Development coach Imani Cross, 39, has never called an NFL game. Owner June Park wants a playoff push within two years. This is an original fictional scenario.",
    question: "Who gets the job and what support do you require?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: the same roster, injuries, schedule, and player ceilings are applied to each staffing plan. The outcome reports fixed development and record consequences.",
    options: [
      option("best", "Hire Imani Cross with veteran coordinator Jules Hart", "Give Cross the head job, Hart the game-management booth, and set quarterly rookie-snap reviews.", "green", 94, 0.35, "The structure matches the roster's development need while adding experience exactly where the first-time head coach lacks it.", "the front office that split development and game-management duties", outcome("cross-young-roster-v1", 0, 8.1, "same young roster and schedule", "10–7, wild-card berth", "Three second-year starters gain at least four internal rating points, while Hart's booth avoids two late-clock errors.")),
      option("trial", "Hire Grant Dole with a one-year development mandate", "Require 350 rookie snaps by midseason and retain the right to change the offensive staff.", "yellow", 75, 0.26, "The mandate is measurable, but a one-year threat can make the staff protect veterans instead of teach young players.", "the front office that put a checkpoint on experience", outcome("cross-young-roster-v1", 0, 8.1, "same young roster and schedule", "9–8, missed playoffs", "Dole reaches the snap target after two injuries; the offense ranks 17th and only one young starter gains four rating points.")),
      option("players", "Let the offensive captains choose between Dole and Cross", "Use a private ballot from quarterback Kai Benton and the six elected captains.", "orange", 42, 0.24, "Current player comfort does not design a staff or resolve the roster's development timeline.", "the front office that let the locker room select the boss", outcome("cross-young-roster-v1", 0, 8.1, "same young roster and schedule", "8–9", "The captains choose Dole; veterans stabilize protections, but two rookies lose roles after early mistakes and the offense finishes 21st.")),
      option("owner", "Hire Dole because June Park recognizes his résumé", "Make no staff conditions and promise a playoff berth in Year 1.", "red", 18, 0.15, "The choice optimizes the introduction instead of the roster, and the promise shortens the teaching runway.", "the front office that hired the résumé for the owner", outcome("cross-young-roster-v1", 0, 8.1, "same young roster and schedule", "6–11", "Dole benches three young starters after a 1–4 opening; the veteran replacements raise the average age and the offense remains 25th.")),
    ],
  },
  "fictional-046": {
    title: "A medical discount on tackle Bruno Vale",
    situation: "Right tackle Bruno Vale, 28, failed another club's physical because of chronic ankle instability. The trade price is pick 126, but his $9.6M 2027 salary becomes guaranteed if he cannot pass a physical next March. Your starter allowed nine sacks; you have $13.2M in room. This is an original fictional scenario.",
    question: "How much medical risk do you buy?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: Vale's ankle timeline, schedule, opponent rushers, and replacement performance are identical across paths. The result is a modeled counterfactual, not a medical claim about a real player.",
    options: [
      option("best", "Offer pick 164 only after an independent ankle exam", "Require the guarantee to convert to per-game bonuses and keep $3.6M after the trade.", "green", 93, 0.31, "The revised price and protection make the upside proportional to the known medical and guarantee risk.", "the trade desk that repriced the medical clause", outcome("vale-ankle-v1", -9.6, 3.6, "same schedule and edge-rusher matchups", "10–7, wild-card berth", "Vale starts 11 games, allows three sacks, and misses six; the per-game structure prevents $3.4M from locking into the next cap.")),
      option("patient", "Keep pick 126 and sign swing tackle Omar Sills for $4.1M", "Use Sills in a competition and preserve $9.1M for September claims.", "yellow", 77, 0.28, "The safer floor keeps flexibility, though it does not solve the starting spot as convincingly when healthy.", "the trade desk that bought the healthy floor", outcome("vale-ankle-v1", -4.1, 9.1, "same schedule and edge-rusher matchups", "9–8, missed playoffs", "Sills wins the job, allows seven sacks, and plays all 17 games; the saved room funds a midseason corner claim.")),
      option("name", "Send pick 126 and accept Vale's contract unchanged", "Bet that the failed physical created a one-time bargain and leave $3.6M.", "orange", 46, 0.27, "The acquisition price is cheap, but the injury guarantee makes the downside much larger than a fourth-round pick.", "the trade desk that bought the name and the guarantee", outcome("vale-ankle-v1", -9.6, 3.6, "same schedule and edge-rusher matchups", "7–10", "Vale starts five games before surgery; the $9.6M guarantee locks for 2027 and the backup allows 10 sacks.")),
      option("panic", "Add a 2028 third so the other club pays $2M", "Reduce this year's charge to $7.6M but keep the full injury guarantee.", "red", 20, 0.14, "A small cash concession does not justify premium draft capital or remove the dangerous future guarantee.", "the trade desk that paid extra for cosmetic relief", outcome("vale-ankle-v1", -7.6, 5.6, "same schedule and edge-rusher matchups", "7–10", "Vale's surgery produces the same five starts, while the club also loses the future third and still owes the guaranteed 2027 salary.")),
    ],
  },
  "fictional-047": {
    title: "Move from 18 to 7 for Arden Knox",
    situation: "Edge rusher Arden Knox, No. 3 on your board, is still available at pick 7. Moving from 18 costs pick 50 and your unprotected 2028 first. Your 8–9 roster has holes at guard and corner, and the internal 2028 projection ranges from pick 9 to 22. This is an original fictional scenario.",
    question: "Do you spend next year's first on Knox?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: all paths use the same board, rookie development, schedule, and 2028 team-strength range. The future-pick result is fixed per choice.",
    options: [
      option("best", "Stay at 18 and draft guard Mateo Lin", "Keep pick 50 and the unprotected 2028 first; target corner Shea Boone in round two.", "green", 92, 0.36, "The roster needs multiple starters, and the wide future-pick range makes the premium too fragile.", "the draft room that protected the unprotected first", outcome("knox-trade-up-v1", 0, 14.3, "same rookie class and 17-game schedule", "9–8, missed playoffs", "Lin and Boone start 31 combined games; the retained 2028 first projects to pick 11 after a late quarterback injury.")),
      option("trade", "Offer picks 18, 50, and a protected 2028 first", "The future first converts to a second if it lands in the top 12.", "yellow", 79, 0.25, "Protection prices the downside correctly, though the selling club may prefer another bidder.", "the draft room that attached a floor to the swing", outcome("knox-trade-up-v1", 0, 14.3, "same rookie class and 17-game schedule", "10–7, wild-card loss", "The offer is accepted; Knox records eight sacks, and the 2028 pick lands 18th so the protection never activates.")),
      option("need", "Trade up with the unprotected first and take Knox", "Send picks 18, 50, and the 2028 first to secure the top pass rusher.", "orange", 47, 0.27, "Knox can hit and the price can still fail; one prospect does not erase the roster's guard and corner holes.", "the draft room that concentrated three starters into one bet", outcome("knox-trade-up-v1", 0, 14.3, "same rookie class and 17-game schedule", "7–10", "Knox records 9.5 sacks, but the line allows 44 sacks, the secondary ranks 27th, and the traded 2028 first becomes pick 8.")),
      option("buzz", "Add receiver Taron Fleet to beat the competing offer", "Send the original package plus a 24-year-old starter with two cheap years.", "red", 16, 0.12, "The sweetener turns an expensive upside bet into four lost assets and creates another starting vacancy.", "the draft room that bid against itself", outcome("knox-trade-up-v1", 0, 14.3, "same rookie class and 17-game schedule", "6–11", "Knox records eight sacks, but Fleet's replacement catches 31 fewer passes and the traded first lands fifth.")),
    ],
  },
  "fictional-048": {
    title: "Two years left on Jalen Stroud's deal",
    situation: "All-Pro receiver Jalen Stroud has two years remaining at $18M and $21M. After a 1,420-yard season, his camp wants three new years at $31M with $68M guaranteed and threatens to miss camp. You have $16M in room and quarterback Micah Dean begins his rookie contract. This is an original fictional scenario.",
    question: "What line do you hold before camp?",
    actualOptionId: "best",
    whatHappened: "Deterministic simulation: each path uses the same holdout behavior, quarterback development, injuries, and schedule. The result describes the modeled football and cap consequence.",
    options: [
      option("best", "Guarantee the existing two years and add one at $29M", "Move $6M into a signing bonus, add no guarantee beyond age 30, and leave $10M in current room.", "green", 94, 0.34, "The offer rewards elite production and protects the rookie quarterback without guaranteeing the distant decline years.", "the cap room that rewarded the star without erasing the exit", outcome("stroud-holdout-v1", -6, 10, "same rookie-QB season and schedule", "11–6, division title", "Stroud reports before the second preseason game, catches 96 passes, and Dean finishes with 28 touchdowns while the club retains a 2029 exit.")),
      option("bridge", "Add $8M this year with no extension", "Raise the 2027 cash, waive fines, and revisit the contract next March.", "yellow", 76, 0.24, "The bridge restores the player for the rookie quarterback but guarantees another negotiation with less club control.", "the cap room that bought one calm season", outcome("stroud-holdout-v1", -8, 8, "same rookie-QB season and schedule", "10–7, wild-card berth", "Stroud reports in Week 1, misses the opener, then catches 88 passes; his next demand starts at $34M annually.")),
      option("market", "Add three years at $31M with $68M guaranteed", "Meet the full demand and restructure the current salaries to fit this season.", "orange", 44, 0.29, "The deal protects the immediate offense but owns four expensive seasons and consumes future flexibility before Dean's development is known.", "the cap room that matched the full star demand", outcome("stroud-holdout-v1", -12, 4, "same rookie-QB season and schedule", "10–7, wild-card loss", "Stroud catches 101 passes, but the restructure prevents a veteran guard signing and Dean absorbs 47 sacks.")),
      option("guarantee", "Guarantee all five remaining seasons", "Offer $155M fully guaranteed so Stroud reports tomorrow.", "red", 14, 0.13, "Immediate certainty is not worth removing every protection against injury, decline, or a changing offense.", "the cap room that converted leverage into permanent risk", outcome("stroud-holdout-v1", -12, 4, "same rookie-QB season and schedule", "8–9", "Stroud catches 79 passes before a Week 12 knee injury; the full guarantee remains through four future cap sheets.")),
    ],
  },
};
