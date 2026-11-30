"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const DISMISS_KEY = "rtr-install-help-dismissed-v1";
const DISMISS_EVENT = "rtr-install-help-dismissed";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let pendingPrompt: InstallPromptEvent | null = null;
let dismissedMemory = false;
const promptListeners = new Set<() => void>();

function subscribePrompt(listener: () => void) {
  const capture = (event: Event) => {
    event.preventDefault();
    pendingPrompt = event as InstallPromptEvent;
    for (const notify of promptListeners) notify();
  };
  promptListeners.add(listener);
  window.addEventListener("beforeinstallprompt", capture);
  return () => {
    promptListeners.delete(listener);
    window.removeEventListener("beforeinstallprompt", capture);
  };
}

function promptSnapshot() {
  return pendingPrompt;
}

function subscribeDismissed(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(DISMISS_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(DISMISS_EVENT, listener);
  };
}

function dismissedSnapshot() {
  if (dismissedMemory) return true;
  try { return window.localStorage.getItem(DISMISS_KEY) === "1"; } catch { return false; }
}

function environmentSnapshot(): "standalone" | "ios-safari" | "other" {
  const standalone = window.matchMedia("(display-mode: standalone)").matches
    || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  if (standalone) return "standalone";
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const safari = /Safari/i.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/i.test(navigator.userAgent);
  return ios && safari ? "ios-safari" : "other";
}

function subscribeEnvironment() {
  return () => {};
}

export function installHelpEligible(completedCount: number, dismissed: boolean, environment: string, hasPrompt: boolean) {
  return completedCount >= 3 && !dismissed && environment !== "standalone" && (environment === "ios-safari" || hasPrompt);
}

export function InstallHelp({ completedCount }: { completedCount: number }) {
  const prompt = useSyncExternalStore(subscribePrompt, promptSnapshot, () => null);
  const dismissed = useSyncExternalStore(subscribeDismissed, dismissedSnapshot, () => false);
  const environment = useSyncExternalStore(subscribeEnvironment, environmentSnapshot, () => "other");
  const [busy, setBusy] = useState(false);

  if (!installHelpEligible(completedCount, dismissed, environment, Boolean(prompt))) return null;

  function dismiss() {
    dismissedMemory = true;
    try { window.localStorage.setItem(DISMISS_KEY, "1"); } catch { /* Dismiss for this render even when storage is unavailable. */ }
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }

  async function install() {
    if (!prompt || busy) return;
    setBusy(true);
    await prompt.prompt();
    const choice = await prompt.userChoice;
    pendingPrompt = null;
    for (const notify of promptListeners) notify();
    setBusy(false);
    if (choice.outcome === "accepted") dismiss();
  }

  return (
    <aside className="rounded-xl border border-primary/30 bg-primary/5 p-4" data-testid="daily-install-help" aria-label="Install Run The Roster">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-primary">After three Daily calls</p>
          <h2 className="mt-1 font-display text-2xl tracking-wide">Keep Run The Roster handy</h2>
          {environment === "ios-safari" ? (
            <p className="mt-2 text-sm text-muted-foreground">In Safari, tap Share, then “Add to Home Screen.” This adds a shortcut; it does not enable reminders or background puzzle caching.</p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Your browser says this site can be installed. Installation does not enable reminders, analytics, or background puzzle caching.</p>
          )}
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={dismiss} aria-label="Dismiss install help">Dismiss</Button>
      </div>
      {environment !== "ios-safari" ? <Button type="button" className="mt-3" onClick={install} disabled={busy}>{busy ? "Opening…" : "Install app"}</Button> : null}
    </aside>
  );
}
