"use client";

import { useState } from "react";
import { useGame } from "@/components/profile";
import { freshProfile } from "@/lib/storage";
import { decodeLocalSave, exportLocalSave, profileHasSaveCollision } from "@/lib/local-save";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { GoogleAnalyticsSettings } from "@/components/google-analytics";

export default function SettingsPage() {
  const { profile, ready, update, replaceProfile, confirmAction } = useGame();
  const [exportCode, setExportCode] = useState("");
  const [importCode, setImportCode] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  if (!ready) return <p className="text-sm text-muted-foreground">Loading the save…</p>;

  return (
    <div className="space-y-5">
      <label className="block text-sm">
        GM name
        <Input
          className="mt-1 !h-11"
          value={profile.name}
          onChange={(event) => update((prev) => ({ ...prev, name: event.target.value.slice(0, 32) }))}
        />
      </label>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm">
        <span>
          <span className="block">Free game access</span>
          <span className="text-xs text-muted-foreground">Career mode, Historical Seasons, and score rooms are open in this build.</span>
        </span>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
        <span>
          <span className="block">Tester mode</span>
          <span className="text-xs text-muted-foreground">
            Show extra notes about synthetic schedules, fictional draft classes, free agents, and estimated cap data.
          </span>
        </span>
        <Switch
          checked={profile.settings.testerMode ?? false}
          onCheckedChange={(on) =>
            update((prev) => ({ ...prev, settings: { ...prev.settings, testerMode: on } }))
          }
          aria-label="Tester mode"
        />
      </label>
      <section className="space-y-4 rounded-xl border border-white/10 px-4 py-4" aria-labelledby="sound-settings-title">
        <div className="flex items-center justify-between gap-3">
          <span>
            <span id="sound-settings-title" className="block text-sm">Interface sounds</span>
            <span className="text-xs text-muted-foreground">Short selection, reveal, and success cues. No music or autoplay.</span>
          </span>
          <Switch
            checked={profile.settings.soundEnabled ?? true}
            onCheckedChange={(on) => update((prev) => ({ ...prev, settings: { ...prev.settings, soundEnabled: on } }))}
            aria-label="Interface sounds"
          />
        </div>
        <label className="block text-xs text-muted-foreground">
          Volume {Math.round((profile.settings.soundVolume ?? 0.45) * 100)}%
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={profile.settings.soundVolume ?? 0.45}
            disabled={!(profile.settings.soundEnabled ?? true)}
            onChange={(event) => {
              const soundVolume = Number(event.target.value);
              update((prev) => ({ ...prev, settings: { ...prev.settings, soundVolume } }));
            }}
            className="mt-2 block w-full accent-primary disabled:opacity-50"
            aria-label="Interface sound volume"
          />
        </label>
      </section>
      <section className="space-y-4 rounded-xl border border-white/10 px-4 py-4" aria-labelledby="local-save-title">
        <div>
          <h2 id="local-save-title" className="font-display text-2xl tracking-wide">Local save code</h2>
          <p className="mt-1 text-sm text-muted-foreground">Move this browser save manually. This is not an account or cloud sync. The code excludes email, access flags, analytics consent, telemetry, and credentials.</p>
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const code = exportLocalSave(profile);
              setExportCode(code);
              setSaveStatus("Save code created. Keep it private; anyone with the code can restore its game history.");
            }}
          >
            Create save code
          </Button>
          {exportCode ? (
            <div className="mt-3 space-y-2">
              <label className="block text-xs uppercase tracking-[0.14em] text-muted-foreground" htmlFor="local-save-export">Your RTRSAVE1 code</label>
              <textarea id="local-save-export" data-testid="local-save-export" readOnly value={exportCode} className="h-28 w-full rounded-lg border border-white/15 bg-background p-3 font-mono text-xs" />
              <Button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(exportCode);
                    setSaveStatus("Save code copied.");
                  } catch {
                    setSaveStatus("Copy was blocked. Select the code above and copy it manually.");
                  }
                }}
              >Copy save code</Button>
            </div>
          ) : null}
        </div>
        <div className="border-t border-white/10 pt-4">
          <label className="block text-xs uppercase tracking-[0.14em] text-muted-foreground" htmlFor="local-save-import">Restore an RTRSAVE1 code</label>
          <textarea
            id="local-save-import"
            data-testid="local-save-import"
            value={importCode}
            onChange={(event) => setImportCode(event.target.value)}
            className="mt-1 h-28 w-full rounded-lg border border-white/15 bg-background p-3 font-mono text-xs"
            placeholder="RTRSAVE1…"
          />
          <Button
            className="mt-2"
            type="button"
            onClick={() => {
              const decoded = decodeLocalSave(importCode);
              if (!decoded.ok) {
                setSaveStatus(decoded.error);
                return;
              }
              const applyImport = () => {
                if (!replaceProfile(decoded.profile)) {
                  setSaveStatus("Import was not saved because browser storage is unavailable. Your existing save was kept.");
                  return;
                }
                setImportCode("");
                setSaveStatus(`Imported the local save from ${new Date(decoded.exportedAt).toLocaleString()}.`);
              };
              if (profileHasSaveCollision(profile)) {
                confirmAction(
                  "This browser already has saved game progress. Replace its Season, Career, Daily results, and local score rooms with the validated import?",
                  applyImport,
                  { title: "Replace this browser save?", confirmLabel: "Import and replace" },
                );
              } else {
                applyImport();
              }
            }}
          >Review import</Button>
        </div>
        {saveStatus ? <p role="status" className="text-sm text-muted-foreground" data-testid="local-save-status">{saveStatus}</p> : null}
      </section>
      <GoogleAnalyticsSettings />
      <Button
        variant="destructive"
        onClick={() => {
          confirmAction(
            "Wipe every saved season, career, Daily result, and setting from this browser? This cannot be undone.",
            () => {
              const next = freshProfile(profile.name || "GM");
              update(() => next);
            },
            { title: "Wipe this browser save?", confirmLabel: "Wipe everything" },
          );
        }}
      >
        Wipe this save
      </Button>
    </div>
  );
}
