"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Volume2, VolumeX } from "lucide-react";
import { AnalyticsListener } from "@/components/analytics-listener";
import { SoundEffects } from "@/components/game/sound-effects";
import { useGame } from "@/components/profile";
import { Button } from "@/components/ui/button";
import { GoogleAnalytics } from "@/components/google-analytics";

const PLAY_LINKS = [
  { href: "/play", label: "Resume game" },
  { href: "/season", label: "Single Season" },
  { href: "/career", label: "Career GM" },
  { href: "/turnaround", label: "Historic Turnaround" },
];

const SCORE_LINKS = [
  { href: "/leaderboard", label: "Personal scores" },
  { href: "/leagues", label: "Score rooms" },
];

const HELP_LINKS = [
  { href: "/guides", label: "Guides" },
  { href: "/faq", label: "FAQ" },
  { href: "/articles", label: "Articles" },
];

const FOOTER_LINKS = [
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
  { href: "/faq/", label: "FAQ" },
  { href: "/guides/", label: "Guides" },
  { href: "/articles/", label: "Articles" },
  { href: "/changelog/", label: "Changelog" },
  { href: "/stats", label: "Stats" },
  { href: "/leaderboard", label: "Personal leaderboard" },
  { href: "/settings", label: "Settings" },
  { href: "/features/", label: "Game features" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/$/, "") || "/";
  const { profile, season, update, ready } = useGame();
  const soundEnabled = profile.settings.soundEnabled ?? true;
  const activePath = path === "/play"
    ? season?.flags.turnaroundScenarioId
      ? "/turnaround"
      : season?.mode === "historical"
        ? "/historical"
        : profile.active === "career"
          ? "/career"
          : "/season"
    : path;
  const headerCollapsed = useCollapsedHeader();

  return (
    <div className="flex min-h-full flex-col">
      <header data-testid="site-header" data-collapsed={headerCollapsed ? "true" : "false"} className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1018]/95 backdrop-blur motion-safe:transition-[height,background-color] motion-safe:duration-200">
        <div className={cn("mx-auto flex w-full max-w-5xl items-center gap-2 px-3 motion-safe:transition-[padding] motion-safe:duration-200 sm:gap-3 sm:px-4", headerCollapsed ? "py-1.5" : "py-3")}>
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2" aria-label="Run The Roster home">
            <Image
              src="/brand/run-the-roster-football-logo-header.png"
              alt=""
              width={360}
              height={240}
              className={cn("w-auto shrink-0 object-contain motion-safe:transition-[height] motion-safe:duration-200", headerCollapsed ? "h-7" : "h-10 sm:h-12")}
              priority
              unoptimized
            />
            <span className="min-w-0">
              <span className={cn("block font-display leading-none tracking-wide text-primary", headerCollapsed ? "text-base sm:text-lg" : "text-lg sm:text-xl")}>RUN THE ROSTER</span>
              <span className={cn("mt-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground", headerCollapsed ? "hidden" : "hidden sm:block")}>Front office, one decision at a time</span>
            </span>
          </Link>
          <nav aria-label="Main navigation" className="ml-auto hidden flex-wrap items-center justify-end gap-1 md:flex">
            <DesktopMenu label="Play" links={PLAY_LINKS} path={activePath} />
            <DesktopLink href="/daily" label="Daily" path={activePath} />
            <DesktopLink href="/historical" label="Classic teams" path={activePath} />
            <DesktopMenu label="Scores" links={SCORE_LINKS} path={activePath} />
            <DesktopMenu label="Help" links={HELP_LINKS} path={activePath} />
          </nav>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            data-sound="none"
            className="shrink-0 border border-white/10"
            aria-label={soundEnabled ? "Mute interface sounds" : "Turn on interface sounds"}
            title={soundEnabled ? "Mute interface sounds" : "Turn on interface sounds"}
            disabled={!ready}
            onClick={() => update((prev) => ({ ...prev, settings: { ...prev.settings, soundEnabled: !soundEnabled } }))}
          >
            {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          </Button>
          <p className="ml-auto hidden shrink-0 text-[10px] uppercase tracking-[0.16em] text-primary min-[380px]:block md:ml-2">Free to play</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 md:max-w-5xl md:pb-12">{children}</main>
      <footer className="mx-auto w-full max-w-5xl space-y-3 px-4 pb-24 text-xs leading-relaxed text-muted-foreground md:pb-8">
        <nav aria-label="Site information" className="flex flex-wrap gap-x-4 gap-y-1">
          {FOOTER_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="py-1.5 hover:text-foreground hover:underline">
              {label}
            </Link>
          ))}
        </nav>
        <p>
          Run The Roster is an unofficial fan game. It is not affiliated with, endorsed by, or connected to the National
          Football League or any of its teams. Team marks are abbreviations and colors, not logos.
        </p>
        {process.env.NEXT_PUBLIC_BUILD_SHA && process.env.NEXT_PUBLIC_BUILD_SHA !== "unknown" ? (
          <p>Build <Link href="/changelog" className="underline hover:text-foreground"><code>{process.env.NEXT_PUBLIC_BUILD_SHA.slice(0, 7)}</code></Link></p>
        ) : null}
      </footer>
      <AnalyticsListener />
      <SoundEffects />
      <GoogleAnalytics />
      <nav aria-label="Game modes" className="fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t border-white/10 bg-[#0b1018]/95 backdrop-blur md:hidden">
        {[
          { href: "/daily", label: "Daily" },
          { href: "/turnaround", label: "Turnaround" },
          { href: "/play", label: "Resume" },
          { href: "/season", label: "Season" },
          { href: "/career", label: "Career" },
          { href: "/historical", label: "Classics" },
          { href: "/leaderboard", label: "Scores" },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "min-w-[4.75rem] flex-1 px-1 py-3 text-center text-[10px] uppercase tracking-wide text-muted-foreground",
              activePath === link.href && "text-primary",
            )}
            aria-current={activePath === link.href ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function DesktopLink({ href, label, path }: { href: string; label: string; path: string }) {
  const current = path === href;
  return (
    <Link
      href={href}
      className={cn(
        "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground",
        current && "bg-white/10 text-foreground",
      )}
      aria-current={current ? "page" : undefined}
    >
      {label}
    </Link>
  );
}

function DesktopMenu({ label, links, path }: { label: string; links: readonly { href: string; label: string }[]; path: string }) {
  const active = links.some((link) => path === link.href);
  return (
    <details className="group relative" data-testid={`desktop-menu-${label.toLowerCase()}`}>
      <summary className={cn(
        "cursor-pointer list-none rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground [&::-webkit-details-marker]:hidden",
        active && "bg-white/10 text-foreground",
      )}>
        {label}<span aria-hidden="true" className="ml-1 text-[10px]">▾</span>
      </summary>
      <div className="absolute right-0 top-full z-40 mt-1 min-w-44 space-y-1 rounded-lg border border-white/10 bg-[#111925] p-2 shadow-xl">
        {links.map((link) => <DesktopLink key={link.href} {...link} path={path} />)}
      </div>
    </details>
  );
}

function useCollapsedHeader() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const update = () => setCollapsed((current) => current ? window.scrollY >= 24 : window.scrollY > 64);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return collapsed;
}
