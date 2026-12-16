import type { Headline, SeasonState } from "@/lib/types";
import { teamById, teamLabel } from "@/lib/data/teams";
import type { Rng } from "@/lib/engine/rng";
import { articleFor } from "@/lib/format";

export function outletNames(state: SeasonState): { beat: string; national: string; analytics: string } {
  const team = teamById(state.teamId, state.directory);
  return {
    beat: `${team.city} Ledger`,
    national: "Prime Cut",
    analytics: "Down & Distance",
  };
}

export function makeHeadlines(
  state: SeasonState,
  tone: Headline["tone"],
  lines: { beat: string; national: string; analytics: string },
): Headline[] {
  const names = outletNames(state);
  return [
    { outlet: "beat", outletName: names.beat, text: lines.beat, tone },
    { outlet: "national", outletName: names.national, text: lines.national, tone: tone === "positive" ? "neutral" : tone },
    { outlet: "analytics", outletName: names.analytics, text: lines.analytics, tone: "neutral" },
  ];
}

export function resultHeadlines(state: SeasonState, won: boolean, score: string, opp: string, rng: Rng): Headline[] {
  const team = teamLabel(teamById(state.teamId, state.directory));
  const record = state.teams[state.teamId];
  const [forRaw, againstRaw] = score.split("-").map(Number);
  const margin = Math.abs((forRaw || 0) - (againstRaw || 0));
  const recordLine = `${record.wins}-${record.losses}`;
  const recordWithArticle = `${articleFor(recordLine)} ${recordLine}`;
  const scoreWithArticle = `${articleFor(score)} ${score}`;
  const week = `Week ${state.week}: `;
  const withoutWeek = (line: string) => line.replace(/^Week \d+:\s*/, "");
  const previous = new Set(state.headlines.map((headline) => withoutWeek(headline.text)));
  const history = new Set(state.resultHeadlineHistory ?? []);
  const pickedKeys: string[] = [];
  const pickFresh = (outlet: Headline["outlet"], lines: string[]) => {
    const candidates = lines.map((text, index) => ({ key: `${outlet}-${won ? "win" : "loss"}-${index}`, text }));
    const unseen = candidates.filter(({ key, text }) => !history.has(key) && !previous.has(text));
    const nonConsecutive = candidates.filter(({ text }) => !previous.has(text));
    const picked = rng.pick(unseen.length ? unseen : nonConsecutive.length ? nonConsecutive : candidates);
    pickedKeys.push(picked.key);
    return `${week}${picked.text}`;
  };
  const beat = won
    ? pickFresh("beat", [
        `${team} take ${score} over ${opp}. The building exhaled.`,
        `${score}. ${team} looked like the roster the GM thought they were building.`,
        `${team} handle ${opp}, ${score}. Owner's box actually clapped.`,
        `${team} move to ${recordLine} after closing out ${opp}, ${score}.`,
        `${margin >= 14 ? "A comfortable Sunday" : "A one-score answer"}: ${team} ${score} over ${opp}.`,
        `The home paper leads with the finish: ${team} beat ${opp} ${score}.`,
        `${opp} had a counter. ${team} had the last one in ${scoreWithArticle} win.`,
        `${team} bank the result, ${score}, and carry ${recordWithArticle} record into Monday.`,
        `No projection needed tonight. ${team} beat ${opp}, ${score}.`,
        `The locker room opens at ${recordLine} after ${scoreWithArticle} win over ${opp}.`,
        `${team} found enough answers on both sides of the ball to beat ${opp} ${score}.`,
        `Final from the desk: ${team} ${score}, ${opp} on the wrong end of it.`,
      ])
    : pickFresh("beat", [
        `${team} fall ${score} to ${opp}. The silence on the walk back said enough.`,
        `${score}. ${opp} dictated it, and ${team} never flipped the script.`,
        `A loss to ${opp}, ${score}. This one will be on the Monday tape for the wrong reasons.`,
        `${team} slip to ${recordLine} after ${opp} close it out, ${score}.`,
        `${margin >= 14 ? "A long afternoon" : "A one-score miss"}: ${opp} hand ${team} ${scoreWithArticle} loss.`,
        `The home paper leads with the missed chances: ${opp} over ${team}, ${score}.`,
        `${team} had a counter, but not the last one in ${scoreWithArticle} loss.`,
        `${team} carry ${recordWithArticle} record into Monday after falling ${score} to ${opp}.`,
        `No spin in the final: ${opp} beat ${team}, ${score}.`,
        `The locker room closes at ${recordLine} after ${scoreWithArticle} loss to ${opp}.`,
        `${team} lost too many moments on both sides of the ball against ${opp}, ${score}.`,
        `Final from the desk: ${opp} leave with it, ${score} over ${team}.`,
      ]);
  const national = won
    ? pickFresh("national", [
        `Are the ${team} quietly a problem, or was ${opp} just soft?`,
        `${team} got the win. Let's see if they do it against someone that can tackle.`,
        `Credit where it's due: ${team} won a game they were supposed to sweat.`,
        `${recordLine} earns attention. It does not earn a parade.`,
        `${margin >= 14 ? "That was a statement" : "That was composure"}. Now prove it travels.`,
        `The roster held up under a real fourth-quarter question. The GM gets that receipt.`,
        `Beating ${opp} matters; pretending the work is finished would matter more.`,
        `This is the kind of win that makes a bold offseason look planned instead of loud.`,
        `Prime Cut verdict: bank the win, skip the victory lap.`,
        `The result backs the front office this week. The next matchup gets its own vote.`,
        `A ${recordLine} team can make demands. This one has at least earned a hearing.`,
        `Good teams survive imperfect Sundays. ${team} just added evidence, not proof.`,
      ])
    : pickFresh("national", [
        `${team} are who we thought they were until they prove otherwise.`,
        `That's on the GM as much as the headset. The roster lost that game.`,
        `${opp} didn't steal it. ${team} handed it over.`,
        `${recordLine} is not a crisis by itself. The way this one got away might be.`,
        `${margin >= 14 ? "That was not variance" : "Close only counts if you learn from it"}. The roster owns the result.`,
        `The front office built the depth chart. Sunday just sent back its review.`,
        `Losing to ${opp} is survivable. Repeating the same weakness is not.`,
        `This is the kind of loss that turns a loud offseason into an uncomfortable audit.`,
        `Prime Cut verdict: stop explaining the plan and fix the part that broke.`,
        `The result argues against the front office this week. The response is the next test.`,
        `A ${recordLine} record still leaves time. It does not leave excuses.`,
        `Good teams can lose imperfect Sundays. They cannot pretend the tape was fine.`,
      ]);
  const analytics = won
    ? pickFresh("analytics", [
        `Game script favored the ${team}. The down-to-down profile was ahead of the final score, not behind it.`,
        `${team} stayed ahead of schedule often enough to make the final margin hold.`,
        `The efficiency line backs the result: ${team} created the cleaner high-leverage snaps.`,
        `A ${margin}-point margin gives the result context; ${team} converted the leverage snaps that separated it.`,
        `${score} matches the shape of the game: ${team} protected enough favorable downs to finish.`,
        `The ${recordLine} record now has another positive data point, with late-down execution doing the separating.`,
        `${team} limited the recovery situations that usually swing a one-game sample.`,
        `The scoreboard and possession leverage point the same direction in the win over ${opp}.`,
        `Early-down stability kept the full playbook available deep into the game.`,
        `The modeled efficiency edge survived the high-variance snaps instead of depending on them.`,
        `${team} won enough repeatable downs that the final did not require a miracle finish.`,
        `Down & Distance grades the process above the noise: cleaner leverage, fewer rescue snaps.`,
      ])
    : pickFresh("analytics", [
        `Success rate sagged after halftime. The score flatters nobody on the ${team} sideline.`,
        `${team} spent too many downs behind schedule and never recovered the leverage.`,
        `The efficiency line matches the loss: ${team} lost too many high-leverage snaps.`,
        `A ${margin}-point margin gives the result context; ${team} failed to recover enough leverage snaps.`,
        `${score} matches the shape of the game: too many unfavorable downs demanded low-odds answers.`,
        `The ${recordLine} record absorbs a negative data point, with late-down execution doing the separating.`,
        `${team} created too many recovery situations and did not have enough answers for them.`,
        `The scoreboard and possession leverage point the same direction in the loss to ${opp}.`,
        `Early-down instability narrowed the playbook before the final possessions arrived.`,
        `The modeled efficiency deficit showed up before the high-variance snaps could rescue it.`,
        `${team} lost too many repeatable downs for the final to count as bad luck alone.`,
        `Down & Distance grades the process below the noise: lost leverage, too many rescue snaps.`,
      ]);
  state.resultHeadlineHistory = [...(state.resultHeadlineHistory ?? []), ...pickedKeys].slice(-60);
  return makeHeadlines(state, won ? "positive" : "negative", { beat, national, analytics });
}
