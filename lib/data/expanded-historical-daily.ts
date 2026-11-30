import type { DailyChallenge } from "@/lib/types";

/**
 * Source-reviewed historical candidates added after calendar v1 was frozen.
 * The companion ledger records the official pages supporting every factual
 * claim. Keep IDs and option IDs stable after a board enters the calendar.
 */
export const EXPANDED_HISTORICAL_DAILY_CHALLENGES: DailyChallenge[] = [
  {
    id: "kuechly-2012-pick9", category: "Draft", year: 2012, team: "CAR", teamName: "Carolina Panthers",
    title: "Kuechly is still there at No. 9",
    situation: "Carolina is on the clock with the ninth pick. Linebacker Luke Kuechly is still available after a run of early trades. The defense needs a dependable middle, but the board also offers a chance to trade down for more picks.",
    question: "What do you do with pick No. 9?", actualOptionId: "take-kuechly",
    whatHappened: "Carolina selected Luke Kuechly ninth. He won Defensive Rookie of the Year, then Defensive Player of the Year in his second season, turning a position need into the center of the defense.",
    options: [
      { id: "take-kuechly", label: "Draft Luke Kuechly at No. 9", detail: "Fill the middle with the cleanest linebacker evaluation on the board.", grade: "green", score: 96, popularity: 0.42, why: "The pick produced an immediate rookie award and the next season's top defensive honor.", echo: "A conviction scout" },
      { id: "small-slide", label: "Move down only a few spots", detail: "Add a day-two pick, but only if your linebacker target remains reachable.", grade: "yellow", score: 73, popularity: 0.23, why: "Extra capital has value, but every pick you slide creates another chance to lose the player who became the defense's anchor.", echo: "A value-board GM" },
      { id: "big-slide", label: "Trade into the back half of round one", detail: "Prioritize a larger package over the specific player.", grade: "orange", score: 43, popularity: 0.21, why: "The bigger return also abandons control of a proven premium outcome at a position of need.", echo: "A volume drafter" },
      { id: "offense", label: "Force an offensive pick", detail: "Use No. 9 on the other side of the ball despite the defensive need.", grade: "red", score: 20, popularity: 0.14, why: "Passing on Kuechly would have left both the need and an elite result on the board.", echo: "A need-blind room" },
    ],
  },
  {
    id: "wagner-2012-pick47", category: "Draft", year: 2012, team: "SEA", teamName: "Seattle Seahawks",
    title: "A linebacker at pick No. 47",
    situation: "Seattle reaches the middle of round two with pick No. 47. Utah State linebacker Bobby Wagner is available. You can secure the middle of the defense now, wait for another linebacker, or turn the pick into more depth.",
    question: "How do you use the second-round pick?", actualOptionId: "take-wagner",
    whatHappened: "Seattle drafted Bobby Wagner at No. 47. He became a long-term defensive leader and a central piece of the championship-era defense.",
    options: [
      { id: "take-wagner", label: "Draft Bobby Wagner at No. 47", detail: "Trust the range and tackling profile in the middle.", grade: "green", score: 97, popularity: 0.39, why: "A second-round pick became a defining player for the defense rather than a short-term patch.", echo: "A speed-first scout" },
      { id: "trade-back", label: "Move back once, then target linebacker", detail: "Add a late pick without leaving the position entirely.", grade: "yellow", score: 68, popularity: 0.22, why: "The process can work, but it risks losing a player whose value far exceeded No. 47.", echo: "A measured trader" },
      { id: "wait-linebacker", label: "Wait until day three for linebacker", detail: "Spend the second-rounder on another need.", grade: "orange", score: 39, popularity: 0.25, why: "Waiting would exchange a known second-round opportunity for a much thinner path to the same impact.", echo: "A positional waiter" },
      { id: "future-pick", label: "Trade the pick for a future second", detail: "Push the asset into next year's draft.", grade: "red", score: 18, popularity: 0.14, why: "Future flexibility would not match the leader Seattle could add immediately.", echo: "A perpetual rebuilder" },
    ],
  },
  {
    id: "wilson-2012-pick75", category: "Draft", year: 2012, team: "SEA", teamName: "Seattle Seahawks",
    title: "The quarterback question at No. 75",
    situation: "Seattle owns pick No. 75 after signing a veteran quarterback in March. Russell Wilson is still available. His height drives the risk discussion, while his college production and movement skills keep him high on your board.",
    question: "Do you add another quarterback in round three?", actualOptionId: "take-wilson",
    whatHappened: "Seattle selected Russell Wilson at No. 75. He won the starting job as a rookie and became the quarterback of the franchise's first Super Bowl championship team.",
    options: [
      { id: "take-wilson", label: "Draft Russell Wilson at No. 75", detail: "Let the veteran and rookie compete without promising either the job.", grade: "green", score: 98, popularity: 0.44, why: "A third-round swing created a rookie starter and ultimately a championship quarterback.", echo: "A competition builder" },
      { id: "one-round-later", label: "Wait one more round", detail: "Keep him on the board and address a starter elsewhere first.", grade: "yellow", score: 66, popularity: 0.2, why: "The valuation is understandable, but waiting gives every other club a chance at the same upside.", echo: "A patient evaluator" },
      { id: "veteran-only", label: "Commit to the veteran room", detail: "Use the pick on a player with a clearer immediate role.", grade: "orange", score: 34, popularity: 0.24, why: "The existing contract should not block a third-round bet at the sport's most important position.", echo: "A sunk-cost GM" },
      { id: "sell-pick", label: "Trade No. 75 for future capital", detail: "Defer the decision and collect another asset.", grade: "red", score: 16, popularity: 0.12, why: "No ordinary future return matches the quarterback outcome Seattle found at this spot.", echo: "A future-value trader" },
    ],
  },
  {
    id: "mack-2014-pick5", category: "Draft", year: 2014, team: "OAK", teamName: "Oakland Raiders",
    title: "Mack reaches the fifth pick",
    situation: "Oakland is picking fifth. Buffalo linebacker Khalil Mack is available after four offensive players go first. The roster needs a defensive cornerstone, but trade calls offer more picks for a broad rebuild.",
    question: "What is your move at No. 5?", actualOptionId: "take-mack",
    whatHappened: "Oakland drafted Khalil Mack fifth. He started all 16 games as a rookie, produced 84 tackles and four sacks in the team's official statistics, and quickly became the defense's dominant young player.",
    options: [
      { id: "take-mack", label: "Draft Khalil Mack at No. 5", detail: "Choose the edge defender as the foundation of the rebuild.", grade: "green", score: 96, popularity: 0.45, why: "The pick delivered an every-week rookie starter and the defensive centerpiece the roster lacked.", echo: "A cornerstone scout" },
      { id: "short-trade", label: "Move down no farther than No. 8", detail: "Take one extra pick only if Mack somehow remains available.", grade: "yellow", score: 70, popularity: 0.19, why: "A tightly controlled move can be defensible, but the risk is losing the best defensive result in the class.", echo: "A disciplined trader" },
      { id: "large-package", label: "Take the largest trade-down package", detail: "Turn one premium pick into several rebuilding pieces.", grade: "orange", score: 42, popularity: 0.23, why: "Volume helps a thin roster, but premium players are what the extra picks are supposed to find.", echo: "A quantity-first GM" },
      { id: "safe-offense", label: "Take the safest offensive starter", detail: "Avoid the projection attached to an edge defender from Buffalo.", grade: "red", score: 19, popularity: 0.13, why: "The cautious choice would have missed the immediate impact Oakland actually received.", echo: "A floor-only room" },
    ],
  },
  {
    id: "carr-2014-pick36", category: "Draft", year: 2014, team: "OAK", teamName: "Oakland Raiders",
    title: "Carr is available at No. 36",
    situation: "The Raiders open round two at pick No. 36 with Derek Carr available. The club has a veteran bridge but no settled long-term quarterback. Carr offers arm talent and production, with pressure-response questions attached.",
    question: "Do you use the pick on Carr?", actualOptionId: "take-carr",
    whatHappened: "Oakland selected Derek Carr at No. 36. He started as a rookie and became the team's long-term quarterback, giving the second round far more positional value than a short-term bridge could.",
    options: [
      { id: "take-carr", label: "Draft Derek Carr at No. 36", detail: "Add the quarterback and let him compete immediately.", grade: "green", score: 91, popularity: 0.41, why: "The pick secured a multi-year starter at quarterback without spending a top-five selection.", echo: "A value quarterback scout" },
      { id: "sit-year", label: "Draft Carr with a one-year development plan", detail: "Keep the bridge starter while building the rookie's protection answers.", grade: "yellow", score: 77, popularity: 0.25, why: "The same player remains in the building; a slower launch trades early experience for protection.", echo: "A patient quarterback coach" },
      { id: "later-qb", label: "Wait for a later quarterback", detail: "Use No. 36 on a more immediate non-quarterback starter.", grade: "orange", score: 38, popularity: 0.22, why: "Waiting gives up a proven long-term outcome at a price below round one.", echo: "A needs-board GM" },
      { id: "veteran-extension", label: "Extend the veteran bridge instead", detail: "Choose continuity and take quarterback off the board.", grade: "red", score: 17, popularity: 0.12, why: "Short-term certainty would have blocked the roster's clearest route to a lasting starter.", echo: "A continuity buyer" },
    ],
  },
  {
    id: "fisher-2013-pick1", category: "Draft", year: 2013, team: "KC", teamName: "Kansas City Chiefs",
    title: "No consensus star at No. 1",
    situation: "Kansas City owns the first pick in 2013. Central Michigan tackle Eric Fisher is the club's top player, but this class has no unanimous first overall choice. You can secure the tackle, try to trade down, or chase a flashier position.",
    question: "How do you handle the first pick?", actualOptionId: "take-fisher",
    whatHappened: "Kansas City selected Eric Fisher first overall. He became a long-term starting tackle and later a Pro Bowl selection, though the class offered more star power at other positions farther down the board.",
    options: [
      { id: "trade-short", label: "Trade down only with a firm premium", detail: "Stay near the top and preserve access to the best tackle tier.", grade: "green", score: 82, popularity: 0.25, why: "With no singular top prospect, adding capital while controlling the slide offers the best blend of value and certainty.", echo: "A tier-based trader" },
      { id: "take-fisher", label: "Draft Eric Fisher at No. 1", detail: "Lock in the club's highest-rated tackle and protect the new offense.", grade: "yellow", score: 72, popularity: 0.37, why: "Fisher became a durable starter, but first overall sets a higher value bar than useful longevity alone.", echo: "A protection-first GM" },
      { id: "force-skill", label: "Force a skill-position star", detail: "Choose the highest ceiling over the cleanest evaluation.", grade: "orange", score: 40, popularity: 0.24, why: "Chasing position glamour without the board conviction adds risk rather than solving the value problem.", echo: "A ceiling chaser" },
      { id: "give-discount", label: "Trade down at any price", detail: "Accept a light return just to escape No. 1.", grade: "red", score: 18, popularity: 0.14, why: "A weak class does not require giving away the league's most valuable draft slot.", echo: "A distressed seller" },
    ],
  },
  {
    id: "mahomes-2017-pick10", category: "Draft", year: 2017, team: "KC", teamName: "Kansas City Chiefs",
    title: "Move from No. 27 for Mahomes",
    situation: "Kansas City has a playoff-caliber veteran quarterback and pick No. 27. Buffalo will send pick No. 10 for No. 27, a third-rounder, and next year's first. Patrick Mahomes is the developmental quarterback your staff wants.",
    question: "Do you pay the future first to move up?", actualOptionId: "move-up",
    whatHappened: "Kansas City made the trade and drafted Patrick Mahomes tenth. After a development year behind Alex Smith, Mahomes became league MVP and the quarterback of multiple championship teams.",
    options: [
      { id: "move-up", label: "Trade to No. 10 for Patrick Mahomes", detail: "Pay the first-round premium, then give him a development year.", grade: "green", score: 99, popularity: 0.52, why: "The expensive move delivered the sport's highest-value outcome and paired talent with a deliberate transition plan.", echo: "A succession planner" },
      { id: "smaller-move", label: "Try to move up without next year's first", detail: "Set a lower price even if Buffalo walks away.", grade: "yellow", score: 67, popularity: 0.18, why: "Price discipline is sound, but the actual premium became trivial beside the quarterback result.", echo: "A guarded bidder" },
      { id: "stay-27", label: "Stay at No. 27 and help the veteran", detail: "Use the pick on the current playoff window.", grade: "orange", score: 30, popularity: 0.21, why: "The current roster was good enough to support a succession bet; waiting would miss the defining opportunity.", echo: "A one-window GM" },
      { id: "future-only", label: "Trade No. 27 for future picks", detail: "Defer the quarterback decision and build more capital.", grade: "red", score: 12, popularity: 0.09, why: "More future assets cannot compensate for passing on the quarterback those assets are meant to find.", echo: "An asset collector" },
    ],
  },
  {
    id: "kelce-2013-pick63", category: "Draft", year: 2013, team: "KC", teamName: "Kansas City Chiefs",
    title: "Kelce at the end of round three",
    situation: "Kansas City reaches pick No. 63 with Cincinnati tight end Travis Kelce on the board. The receiving ability is clear; a college suspension and limited senior season make the evaluation less comfortable.",
    question: "How much risk do you take at tight end?", actualOptionId: "take-kelce",
    whatHappened: "Kansas City drafted Travis Kelce at No. 63. After missing almost all of his rookie season with a knee injury, he became the franchise's leading tight end and a central part of multiple championship offenses.",
    options: [
      { id: "take-kelce", label: "Draft Travis Kelce at No. 63", detail: "Accept the background and injury risk for the receiving ceiling.", grade: "green", score: 98, popularity: 0.4, why: "The third-round risk became a defining offensive mismatch for more than a decade.", echo: "An upside evaluator" },
      { id: "trade-back", label: "Move down and hope he lasts", detail: "Add a day-three pick before taking the tight end.", grade: "yellow", score: 65, popularity: 0.19, why: "The value idea is reasonable, but it needlessly risks the player who vastly outperformed the slot.", echo: "A value hunter" },
      { id: "safer-tight-end", label: "Take the cleaner tight-end profile", detail: "Prefer fewer flags and a lower receiving ceiling.", grade: "orange", score: 35, popularity: 0.25, why: "Reducing evaluation risk would also surrender the rare trait that changed the offense.", echo: "A floor scout" },
      { id: "remove-board", label: "Remove Kelce from the board", detail: "Treat the suspension as disqualifying.", grade: "red", score: 14, popularity: 0.16, why: "A blanket removal would miss both the player and the value of investigating context.", echo: "A zero-tolerance room" },
    ],
  },
  {
    id: "charles-2008-pick73", category: "Draft", year: 2008, team: "KC", teamName: "Kansas City Chiefs",
    title: "Speed at pick No. 73",
    situation: "Kansas City enters round three with pick No. 73. Texas running back Jamaal Charles brings rare speed, but the roster already has an established veteran at the position and needs help across the depth chart.",
    question: "Do you spend the pick on a second back?", actualOptionId: "take-charles",
    whatHappened: "Kansas City drafted Jamaal Charles at No. 73. He developed behind the veteran, then became the franchise's career rushing leader and one of the most efficient runners of his era.",
    options: [
      { id: "take-charles", label: "Draft Jamaal Charles at No. 73", detail: "Add the explosive trait now and sort out the depth chart later.", grade: "green", score: 97, popularity: 0.38, why: "The existing starter did not erase the value of a third-round player who became the franchise rushing leader.", echo: "A trait-first scout" },
      { id: "trade-current-back", label: "Draft Charles and explore a veteran trade", detail: "Create a path to touches without forcing an immediate deal.", grade: "yellow", score: 76, popularity: 0.23, why: "The player is right; accelerating the transition adds market risk the team did not need to take immediately.", echo: "A proactive roster builder" },
      { id: "need-only", label: "Draft only for an empty starting spot", detail: "Pass on running back because the veteran has the job.", grade: "orange", score: 34, popularity: 0.25, why: "Drafting only for current vacancies would miss a premium talent at a modest price.", echo: "A depth-chart drafter" },
      { id: "future-third", label: "Trade the pick for a future third", detail: "Keep the same nominal round and defer the selection.", grade: "red", score: 15, popularity: 0.14, why: "Nominal pick value cannot match the player actually available at No. 73.", echo: "A time-value skeptic" },
    ],
  },
  {
    id: "shields-1993-pick74", category: "Draft", year: 1993, team: "KC", teamName: "Kansas City Chiefs",
    title: "An interior lineman at No. 74",
    situation: "Kansas City owns pick No. 74 in round three. Nebraska guard Will Shields is available. Interior line is not the loudest need, but your board sees a technically advanced starter with unusual durability traits.",
    question: "How do you value the guard?", actualOptionId: "take-shields",
    whatHappened: "Kansas City drafted Will Shields at No. 74. He started 223 consecutive games, made 12 straight Pro Bowls, and was elected to the Pro Football Hall of Fame.",
    options: [
      { id: "take-shields", label: "Draft Will Shields at No. 74", detail: "Trust the starter grade even at a less glamorous position.", grade: "green", score: 99, popularity: 0.36, why: "A third-round guard became a Hall of Famer with extraordinary durability.", echo: "A trench evaluator" },
      { id: "small-slide", label: "Move down a handful of picks", detail: "Try to add a late selection while keeping Shields in range.", grade: "yellow", score: 69, popularity: 0.19, why: "The value play is coherent, but losing a long-term starter for a small extra pick would be a poor exchange.", echo: "A board-tier trader" },
      { id: "premium-position", label: "Force a premium-position prospect", detail: "Reserve day-two picks for positions with higher market prices.", grade: "orange", score: 31, popularity: 0.3, why: "Position rules should not override a Hall of Fame-level evaluation at a starting spot.", echo: "A positional-value purist" },
      { id: "veteran-guard", label: "Trade the pick for a veteran guard", detail: "Buy a known starter rather than develop one.", grade: "red", score: 17, popularity: 0.15, why: "The short-term certainty would cost the club years of elite, inexpensive play.", echo: "A veteran buyer" },
    ],
  },
  {
    id: "gonzalez-1997-pick13", category: "Draft", year: 1997, team: "KC", teamName: "Kansas City Chiefs",
    title: "Trade up for Tony Gonzalez",
    situation: "Kansas City likes California tight end Tony Gonzalez but does not pick until No. 18. Tennessee holds No. 13. Moving up costs the 18th pick plus an extra selection, and tight end is rarely treated as a first-round centerpiece.",
    question: "Do you move up five spots?", actualOptionId: "move-up",
    whatHappened: "Kansas City traded up and selected Tony Gonzalez at No. 13. He became the franchise leader in receptions, receiving yards and receiving touchdowns and was elected to the Pro Football Hall of Fame.",
    options: [
      { id: "move-up", label: "Trade to No. 13 for Tony Gonzalez", detail: "Pay the extra pick for the specific receiving mismatch.", grade: "green", score: 98, popularity: 0.39, why: "The targeted move secured a Hall of Famer who rewrote the franchise receiving records.", echo: "A conviction trader" },
      { id: "hold-18", label: "Stay at No. 18 and hope", detail: "Keep the extra pick and accept that Gonzalez may go first.", grade: "yellow", score: 66, popularity: 0.25, why: "Holding value is defensible, but it gives up control over an unusually clear fit.", echo: "A patient board manager" },
      { id: "later-tight-end", label: "Wait for a later tight end", detail: "Treat the position as replaceable and keep both assets.", grade: "orange", score: 32, popularity: 0.23, why: "The position label understates the receiving value Gonzalez actually delivered.", echo: "A replaceability model" },
      { id: "veteran-receiver", label: "Trade the extra pick for a veteran receiver", detail: "Use the asset on a known short-term target.", grade: "red", score: 15, popularity: 0.13, why: "A veteran rental would not approach the career value of the player available in the draft.", echo: "A short-window buyer" },
    ],
  },
  {
    id: "montana-1979-pick82", category: "Draft", year: 1979, team: "SF", teamName: "San Francisco 49ers",
    title: "Montana remains in round three",
    situation: "San Francisco reaches pick No. 82 in the third round. Notre Dame quarterback Joe Montana is still available. His college comebacks stand out, but his arm strength and projection have pushed him behind other quarterbacks.",
    question: "Do you make Montana the quarterback bet?", actualOptionId: "take-montana",
    whatHappened: "San Francisco drafted Joe Montana at No. 82. He became the quarterback of four Super Bowl champions and was elected to the Pro Football Hall of Fame.",
    options: [
      { id: "take-montana", label: "Draft Joe Montana at No. 82", detail: "Bet on processing, accuracy and late-game poise.", grade: "green", score: 99, popularity: 0.46, why: "A third-round quarterback became the defining player of a four-title era.", echo: "A system-fit evaluator" },
      { id: "develop-two", label: "Draft Montana and another late quarterback", detail: "Increase the odds but split development repetitions.", grade: "yellow", score: 74, popularity: 0.18, why: "Adding Montana is still the core win; dividing attention introduces an avoidable cost.", echo: "A portfolio drafter" },
      { id: "arm-strength", label: "Take the stronger arm instead", detail: "Prioritize the easier physical projection.", grade: "orange", score: 28, popularity: 0.24, why: "A single trait would have obscured the processing and accuracy that powered the actual result.", echo: "A traits-only room" },
      { id: "wait-quarterback", label: "Wait until the final rounds", detail: "Use No. 82 on a safer position and revisit quarterback later.", grade: "red", score: 12, popularity: 0.12, why: "Waiting would surrender an all-time outcome at an already modest acquisition cost.", echo: "A certainty seeker" },
    ],
  },
  {
    id: "rice-1985-pick16", category: "Draft", year: 1985, team: "SF", teamName: "San Francisco 49ers",
    title: "Move from No. 28 for Jerry Rice",
    situation: "The defending champions pick 28th, but Mississippi Valley State receiver Jerry Rice will not last that long. New England controls No. 16. Moving twelve spots requires the first-rounder and additional draft capital.",
    question: "Do you trade up for the small-school receiver?", actualOptionId: "move-up",
    whatHappened: "San Francisco traded up to No. 16 and drafted Jerry Rice. He became the NFL's career leader in receptions, receiving yards and receiving touchdowns and was elected to the Pro Football Hall of Fame.",
    options: [
      { id: "move-up", label: "Trade to No. 16 for Jerry Rice", detail: "Pay for the route runner your offense has identified.", grade: "green", score: 99, popularity: 0.48, why: "The targeted trade produced the league's career leader in all three major receiving categories.", echo: "A conviction scout" },
      { id: "smaller-jump", label: "Try a smaller move into the twenties", detail: "Keep more capital and accept the risk that Rice is gone.", grade: "yellow", score: 64, popularity: 0.18, why: "The thrift is reasonable, but it loses control of the exact player the offense wanted.", echo: "A price-sensitive trader" },
      { id: "stay-28", label: "Stay at No. 28", detail: "Trust the depth of the receiver board and keep every pick.", grade: "orange", score: 27, popularity: 0.24, why: "Depth does not replace a singular evaluation, especially when the roster is ready to develop it.", echo: "A board-depth GM" },
      { id: "veteran-target", label: "Trade for a veteran receiver", detail: "Use the capital on established production for the title defense.", grade: "red", score: 11, popularity: 0.1, why: "A short-window veteran could not match the career value available at No. 16.", echo: "A repeat-now buyer" },
    ],
  },
];

// This is the released calendar sequence, not a derived catalog length/order.
// Catalog candidates may be rearranged without moving an assigned UTC date.
export const EXPANDED_HISTORICAL_DAILY_IDS = [
  "kuechly-2012-pick9",
  "wagner-2012-pick47",
  "wilson-2012-pick75",
  "mack-2014-pick5",
  "carr-2014-pick36",
  "fisher-2013-pick1",
  "mahomes-2017-pick10",
  "kelce-2013-pick63",
  "charles-2008-pick73",
  "shields-1993-pick74",
  "gonzalez-1997-pick13",
  "montana-1979-pick82",
  "rice-1985-pick16",
] as const;
