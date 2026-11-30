import { challengeForDate } from "@/lib/engine/daily";

// A build-time allowlist boundary prevents a static export from publishing a
// future board. Advance only after the date is publicly eligible.
export const DAILY_SHARE_FIRST_DATE = "2026-10-24";
export const DAILY_SHARE_PUBLIC_THROUGH = "2026-11-30";

export function isPublicDailyShareDate(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day)
    && day >= DAILY_SHARE_FIRST_DATE
    && day <= DAILY_SHARE_PUBLIC_THROUGH;
}

export function publicDailyShareDates(): string[] {
  const days: string[] = [];
  const cursor = new Date(`${DAILY_SHARE_FIRST_DATE}T00:00:00Z`);
  const end = new Date(`${DAILY_SHARE_PUBLIC_THROUGH}T00:00:00Z`);
  while (cursor <= end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export function dailyShareMetadata(day: string) {
  if (!isPublicDailyShareDate(day)) return null;
  const { challenge } = challengeForDate(new Date(`${day}T12:00:00Z`));
  return {
    day,
    challenge,
    title: `${challenge.title} — Daily Football GM Challenge`,
    description: challenge.fictional
      ? `Fictional front office: ${challenge.title}. Make the call, then see the result in Run The Roster.`
      : `${challenge.year} ${challenge.teamName}: ${challenge.title}. Make the call, then see the result in Run The Roster.`,
    path: `/daily/share/${day}/`,
  };
}

export function dailyPublicSharePath(day: string): string {
  return isPublicDailyShareDate(day) ? `/daily/share/${day}/` : "/daily/";
}
