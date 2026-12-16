"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { archiveBoardsBefore, challengeById, DAILY_CALENDAR_V2_IDS, dailyOptionOrder, GRADE_EMOJI, GRADE_WORD, nextDailyReset, optionById } from "@/lib/engine/daily";
import { DAILY_CHALLENGES } from "@/lib/data/daily-challenges";
import { dailyShareText } from "@/lib/share";
import { useGame } from "@/components/profile";
import { ShareCard } from "@/components/game/share-card";
import { InstallHelp } from "@/components/game/install-help";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GradeColor } from "@/lib/types";

const MODE_PROMPT_KEY = "nfl-gm-mode-prompt-v1";
const RESULT_READING_TIME_MS = 5000;

const GRADE_CLASS: Record<GradeColor, string> = {
  green: "border-emerald-400/70 bg-emerald-400/10",
  yellow: "border-amber-300/70 bg-amber-300/10",
  orange: "border-orange-400/70 bg-orange-400/10",
  red: "border-red-400/70 bg-red-400/10",
};

function naturalizeEcho(value: string): string {
  return value.replace(/^(A|An|The)\s/, (article) => article.toLowerCase());
}

function modePromptWasShown(promptId: string): boolean {
  try {
    return window.localStorage.getItem(MODE_PROMPT_KEY) === promptId;
  } catch {
    return false;
  }
}

function rememberModePrompt(promptId: string) {
  try {
    window.localStorage.setItem(MODE_PROMPT_KEY, promptId);
  } catch {
    // Suggestions can still render for this in-memory session.
  }
}

function useResetCountdown() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 30_000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  if (!now) return null;
  const reset = nextDailyReset(now);
  const totalMinutes = Math.max(1, Math.ceil(reset.remainingMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const remaining = hours ? `${hours}h ${minutes}m` : `${minutes}m`;
  const localTime = reset.at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return { remaining, localTime };
}

function DailyArchive({ today, savedDates }: { today: string; savedDates: Set<string> }) {
  const boards = useMemo(() => archiveBoardsBefore(today), [today]);
  const [selectedDay, setSelectedDay] = useState(boards[0]?.day ?? "");
  const [practiceChoice, setPracticeChoice] = useState<string | null>(null);
  const board = boards.find((item) => item.day === selectedDay) ?? boards[0];
  const challenge = board ? challengeById(board.challengeId) : null;
  const option = challenge && practiceChoice ? optionById(challenge, practiceChoice) : null;
  if (!board || !challenge) return null;
  return (
    <section className="rounded-xl border border-white/10 bg-card p-4" aria-labelledby="daily-archive-title" data-testid="daily-archive">
      <p className="text-xs uppercase tracking-[0.16em] text-primary">Practice only</p>
      <h2 id="daily-archive-title" className="mt-1 font-display text-3xl tracking-wide">Daily archive</h2>
      <p className="mt-2 text-sm text-muted-foreground">Replay a past board. Archive choices never change either streak, freezes, today&apos;s result, saved results, or score entries.</p>
      <label className="mt-4 block text-xs uppercase tracking-[0.14em] text-muted-foreground" htmlFor="archive-date">Past board</label>
      <select
        id="archive-date"
        className="mt-1 h-11 w-full rounded-lg border border-white/15 bg-background px-3 text-sm"
        value={board.day}
        onChange={(event) => { setSelectedDay(event.target.value); setPracticeChoice(null); }}
      >
        {boards.map((item) => <option key={item.day} value={item.day}>{item.day} UTC · Daily #{item.puzzle}</option>)}
      </select>
      <div className="mt-4" data-testid="archive-board">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{challenge.category}</Badge>
          <Badge variant="secondary">{challenge.fictional ? "Fictional front office" : `${challenge.year} ${challenge.team}`}</Badge>
          {savedDates.has(board.day) ? <Badge variant="secondary">Saved result remains unchanged</Badge> : null}
        </div>
        <h3 className="mt-3 font-display text-3xl tracking-wide">{challenge.title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{challenge.situation}</p>
        <p className="mt-3 font-medium">{challenge.question}</p>
        <div className="mt-3 space-y-2">
          {dailyOptionOrder(challenge, board.day).map((item) => {
            const chosen = option?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`archive-option-${item.id}`}
                data-sound="reveal"
                disabled={Boolean(option)}
                onClick={() => setPracticeChoice(item.id)}
                className={`block w-full rounded-xl border px-4 py-3 text-left ${chosen ? GRADE_CLASS[item.grade] : "border-white/10 bg-black/20 hover:border-primary/50"}`}
              >
                <span className="block font-medium">{item.label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{item.detail}</span>
                {chosen ? <span className="mt-2 block text-sm">{GRADE_EMOJI[item.grade]} {GRADE_WORD[item.grade]} · {item.why}</span> : null}
              </button>
            );
          })}
        </div>
        {option ? <p className="mt-3 text-sm" role="status">Practice result only. Your Daily progress was not changed.</p> : null}
      </div>
    </section>
  );
}

export function DailyClient({
  day,
  puzzle,
  challengeId,
}: {
  day: string;
  puzzle: number;
  challengeId: string;
}) {
  const { profile, ready, playDaily, error, clearError } = useGame();
  const resetCountdown = useResetCountdown();
  const [locked, setLocked] = useState<string | null>(null);
  const [showModes, setShowModes] = useState(false);
  const resultRef = useRef<HTMLElement>(null);
  const promptedRef = useRef(false);
  const today = day;
  const scheduledChallenge = challengeById(challengeId) ?? DAILY_CHALLENGES[0];
  const result = profile.daily.results.find((row) => row.date === today);
  const savedChallenge = result ? challengeById(result.challengeId) : null;
  const challenge = savedChallenge ?? scheduledChallenge;
  const optionId = result?.optionId ?? locked;
  const option = optionId && (!result || savedChallenge) ? optionById(challenge, optionId) : null;
  const decisionEcho = result?.echo === "the roster staff that chose available function" ? option?.echo : result?.echo;
  const displayedOptions = result && !savedChallenge ? [] : dailyOptionOrder(challenge, today);
  const bestAlternative = option
    ? challenge.options.filter((item) => item.id !== option.id).sort((a, b) => b.score - a.score)[0]
    : null;
  const revealed = Boolean(result) || Boolean(locked && option);
  const promptId = result ? `${result.date}:${result.challengeId}:${result.optionId}` : null;
  const savedDates = useMemo(() => new Set(profile.daily.results.map((row) => row.date)), [profile.daily.results]);

  useEffect(() => {
    if (!ready || !locked || !result || !option || !promptId || promptedRef.current) return;
    if (modePromptWasShown(promptId)) return;

    promptedRef.current = true;
    const resultNode = resultRef.current;
    resultNode?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });

    let timer = 0;
    const openPrompt = () => {
      rememberModePrompt(promptId);
      setShowModes(true);
    };
    const startTimer = () => {
      if (!timer) timer = window.setTimeout(openPrompt, RESULT_READING_TIME_MS);
    };
    const stopTimer = () => {
      window.clearTimeout(timer);
      timer = 0;
    };

    if (!resultNode || typeof IntersectionObserver === "undefined") {
      startTimer();
      return stopTimer;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) startTimer();
        else stopTimer();
      },
      { threshold: 0.45 },
    );
    observer.observe(resultNode);
    return () => {
      stopTimer();
      observer.disconnect();
    };
  }, [locked, option, promptId, ready, result]);

  if (!ready) return <p className="text-sm text-muted-foreground">Setting the board…</p>;

  function choose(id: string) {
    if (result || locked) return;
    if (playDaily({ optionId: id, day: today, challengeId: challenge.id })) setLocked(id);
  }

  const recent = profile.daily.results.slice(-12);
  const calendar = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).slice(0, 1),
      result: profile.daily.results.find((row) => row.date === key),
      frozen: profile.daily.frozenDates?.includes(key) ?? false,
    };
  });
  const resultGrade = result?.grade ?? option?.grade ?? null;
  const resultPuzzle = result?.puzzle || puzzle;
  const outcome = result?.outcomeSnapshot;
  const correctStreak = profile.daily.correctStreak ?? 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {error ? (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-amber-300/50 bg-amber-300/10 p-3 text-sm">
          <span>{error}</span>
          <button type="button" className="text-xs uppercase tracking-wider text-muted-foreground" onClick={clearError}>Dismiss</button>
        </div>
      ) : null}
      <header data-testid="daily-board-header">
        <p className="text-[11px] uppercase tracking-[0.2em] text-primary">Daily #{resultPuzzle} · {today} UTC</p>
        {resetCountdown ? <p className="mt-1 text-xs text-muted-foreground" data-testid="daily-reset-countdown">Next board in {resetCountdown.remaining} · {resetCountdown.localTime} local (midnight UTC)</p> : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge variant="outline">{savedChallenge || !result ? challenge.category : "Archived"}</Badge>
          <Badge variant="secondary">
            {result && !savedChallenge ? "Preserved saved result" : challenge.fictional ? "Fictional front office" : `${challenge.year} ${challenge.team}`}
          </Badge>
          {challenge.options.some((item) => item.simulation) ? <Badge variant="secondary">Simulation</Badge> : null}
        </div>
        <h2 className="mt-3 font-display text-4xl leading-none tracking-wide sm:text-5xl">
          {result && !savedChallenge ? "Saved Daily result" : challenge.title}
        </h2>
      </header>

      {result && !savedChallenge ? (
        <p className="rounded-xl border border-white/10 bg-card p-4 text-sm text-muted-foreground">
          The original challenge is no longer in this catalog. Your saved grade is preserved for <span className="text-foreground">{result.challengeId}</span>, option <span className="text-foreground">{result.optionId}</span>; no replacement choice has been inferred.
        </p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-muted-foreground">{challenge.situation}</p>
          <p className="text-base font-medium">{challenge.question}</p>
        </>
      )}

      <div className="space-y-2">
        {displayedOptions.map((item) => {
          const show = revealed && option?.id === item.id;
          const actual = revealed && item.id === challenge.actualOptionId;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`daily-option-${item.id}`}
              data-sound="reveal"
              disabled={revealed}
              onClick={() => choose(item.id)}
              className={`block w-full rounded-xl border px-4 py-3 text-left ${
                show ? GRADE_CLASS[item.grade] : "position-slot border-white/10 bg-card hover:border-primary/50"
              } disabled:cursor-default`}
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block font-medium">{item.label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{item.detail}</span>
                </span>
                {show ? <span className="font-display text-2xl">{GRADE_EMOJI[item.grade]}</span> : null}
              </span>
              {revealed && (show || actual) ? (
                <span className="mt-2 block text-sm">
                  {show ? `Why it graded here: ${item.why}` : challenge.fictional ? "This is the highest-scoring process call." : "This is the call the real front office made."}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {result && resultGrade ? (
        <div className="space-y-4">
          <section
            ref={resultRef}
            tabIndex={-1}
            data-testid="daily-result"
            className="reveal-panel scroll-mt-20 rounded-2xl border bg-card p-4 outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <p data-testid="daily-result-verdict" className="font-display text-2xl tracking-wide" role="status">
              {resultGrade === "green" ? "You got the call right." : "Not the best call this time."}
            </p>
            {savedChallenge ? (
              <>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-primary">{challenge.fictional ? "Decision review" : "What happened"}</p>
                <p className="mt-2 text-sm leading-relaxed">{challenge.whatHappened}</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {option
                    ? challenge.fictional
                      ? `Your grade reflects how you made the decision, independent of matchup luck. This is a fictional scenario. The call resembles ${naturalizeEcho(decisionEcho || option.echo)}.`
                      : `This grade is hindsight. It scores how the move turned out, not whether it was the percentage play on the day. The call resembles ${result.echo || option.echo}.`
                    : `The saved option “${result.optionId}” is no longer available. Its ${GRADE_WORD[resultGrade]} grade and streak behavior remain preserved; no current option was substituted.`}
                </p>
              </>
            ) : null}
            {outcome ? (
              <div data-testid="daily-simulation-outcome" className="mt-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                <p className="text-xs uppercase tracking-[0.16em] text-primary">Simulation · snapshot v{outcome.version}</p>
                <p className="mt-2 font-medium">{outcome.gameResult} vs. {outcome.opponent}</p>
                <p className="mt-1 text-muted-foreground">{outcome.summary}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Cap effect: {outcome.capDeltaMillions === 0 ? "$0" : `−$${Math.abs(outcome.capDeltaMillions)}M`} · {outcome.capAfterMillions === 0 ? "$0" : `$${outcome.capAfterMillions}M`} remaining
                </p>
              </div>
            ) : null}
            {bestAlternative ? (
              <p className="mt-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-muted-foreground">
                <span className="text-foreground">Compare another path:</span> {bestAlternative.label} — {bestAlternative.why}
              </p>
            ) : null}
            <p className="mt-3 font-display text-2xl tracking-wide">{GRADE_EMOJI[resultGrade]} · Play streak {profile.daily.streak} · Correct streak {correctStreak}</p>
            <p className="text-xs text-muted-foreground">Play streak counts consecutive UTC boards played. Correct streak counts consecutive recorded ELITE calls. Both are saved on this device; no global rank is shown because scores are not uploaded.</p>
          </section>
          <ShareCard
            kicker={`Daily #${resultPuzzle} · ${savedChallenge ? challenge.category : "Archived"}`}
            title={resultGrade === "red" ? "Needs work" : GRADE_WORD[resultGrade]}
            grade={resultGrade}
            line={`${GRADE_EMOJI[resultGrade]} · play streak ${profile.daily.streak}`}
            text={dailyShareText({
              puzzle: resultPuzzle,
              category: savedChallenge ? challenge.category : "Archived",
              grade: resultGrade,
              streak: profile.daily.streak,
              date: today,
              challengeId: result.challengeId,
              optionId: result.optionId,
              pick: option?.label,
              verdict: option?.why,
            })}
          />
          {showModes ? (
            <section
              data-testid="daily-mode-prompt"
              aria-label="More game modes"
              className="rounded-2xl border border-primary/30 bg-primary/5 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-primary">Your result is saved</p>
                  <h2 className="mt-1 font-display text-2xl tracking-wide">
                    {resultGrade === "green" ? "Ready to run the whole team?" : "Make the next call from the big chair."}
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Try a one-year run or build a multi-season career. Both are free to play.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid="daily-mode-dismiss"
                  aria-label="Dismiss game-mode suggestions"
                  onClick={() => setShowModes(false)}
                >
                  Dismiss
                </Button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Button
                  className="!h-auto min-h-20 items-start justify-start whitespace-normal px-4 py-3 text-left"
                  nativeButton={false}
                  render={<Link href="/season" data-testid="daily-mode-season" />}
                >
                  <span>
                    <span className="block font-display text-xl tracking-wide">Mode 2 · Single Season</span>
                    <span className="mt-1 block text-xs font-normal opacity-80">One team, one year, one shot at the title.</span>
                  </span>
                </Button>
                <Button
                  variant="outline"
                  className="!h-auto min-h-20 items-start justify-start whitespace-normal px-4 py-3 text-left"
                  nativeButton={false}
                  render={<Link href="/career" data-testid="daily-mode-career" />}
                >
                  <span>
                    <span className="block font-display text-xl tracking-wide">Mode 3 · Career GM</span>
                    <span className="mt-1 block text-xs font-normal text-muted-foreground">Keep the job, change teams, build a legacy.</span>
                  </span>
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      <section>
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Recent calls</p>
        <p className="mt-1 text-sm" data-testid="daily-streaks">Play streak {profile.daily.streak} · Correct streak {correctStreak}</p>
        <p className="mt-2 font-display text-2xl tracking-widest">
          {recent.length
            ? recent.map((row) => GRADE_EMOJI[row.grade]).join("")
            : "No cards yet"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{DAILY_CALENDAR_V2_IDS.length} challenges in the pinned calendar. A new one at midnight UTC.</p>
      </section>

      <section className="rounded-xl border border-white/10 bg-card p-4" aria-label="Seven-day Daily calendar">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Last seven days</p>
          <p className="text-xs text-muted-foreground">❄️ {profile.daily.freezeTokens ?? 0} available</p>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-2">
          {calendar.map((day) => (
            <div key={day.key} className="rounded-lg border border-white/10 bg-black/20 p-2 text-center" title={day.key}>
              <span className="block text-[10px] uppercase text-muted-foreground">{day.label}</span>
              <span className="mt-1 block text-lg" aria-label={day.result ? `Played ${day.key}` : day.frozen ? `Streak freeze used ${day.key}; not played` : `Not played ${day.key}`}>
                {day.result ? GRADE_EMOJI[day.result.grade] : day.frozen ? "❄️" : "·"}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Earn one ❄️ every 7 plays (max 2). One ❄️ covers one missed UTC day; it never counts as played or correct.
        </p>
      </section>

      <DailyArchive today={today} savedDates={savedDates} />

      <InstallHelp completedCount={profile.daily.completedCount ?? new Set(profile.daily.results.map((row) => row.date)).size} />

    </div>
  );
}
