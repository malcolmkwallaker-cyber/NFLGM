"use client";

import { useEffect, useState } from "react";
import { GRADE_EMOJI, GRADE_WORD } from "@/lib/engine/daily";
import type { GradeColor } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { trackNamed } from "@/lib/analytics/track";

export function ShareCard({
  kicker,
  title,
  grade,
  line,
  text,
  challengePath,
}: {
  kicker: string;
  title: string;
  grade?: GradeColor;
  line: string;
  text: string;
  challengePath?: string;
}) {
  const [copiedFor, setCopiedFor] = useState("");
  const [codeCopiedFor, setCodeCopiedFor] = useState("");
  const [imageStatus, setImageStatus] = useState("");
  const [challengeCopied, setChallengeCopied] = useState(false);
  const rows = text.split("\n");
  const resultCode = rows.find((row) => row.startsWith("RTR1|") || row.startsWith("NFLGM1|")) ?? "";
  const visibleText = rows.filter((row) => !row.startsWith("RTR1|") && !row.startsWith("NFLGM1|")).join("\n").trimEnd();
  const copied = copiedFor === text;
  const codeCopied = Boolean(resultCode) && codeCopiedFor === resultCode;

  useEffect(() => {
    if (!copied && !codeCopied) return;
    const timer = window.setTimeout(() => {
      setCopiedFor("");
      setCodeCopiedFor("");
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [codeCopied, copied]);

  async function copy() {
    trackNamed("share_card_click");
    try {
      await navigator.clipboard.writeText(visibleText);
      setCopiedFor(text);
    } catch {
      setCopiedFor("");
    }
  }

  async function copyResultCode() {
    trackNamed("share_card_click");
    if (!resultCode) return;
    try {
      await navigator.clipboard.writeText(resultCode);
      setCodeCopiedFor(resultCode);
    } catch {
      setCodeCopiedFor("");
    }
  }

  async function copyChallengeLink() {
    if (!challengePath) return;
    try {
      await navigator.clipboard.writeText(new URL(challengePath, window.location.origin).toString());
      setChallengeCopied(true);
      window.setTimeout(() => setChallengeCopied(false), 2500);
    } catch {
      setChallengeCopied(false);
    }
  }

  async function shareImage() {
    trackNamed("share_card_click");
    setImageStatus("Creating image…");
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const context = canvas.getContext("2d");
    if (!context) {
      setImageStatus("Image export is unavailable in this browser.");
      return;
    }
    context.fillStyle = "#07111f";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#b8ff39";
    context.fillRect(0, 0, canvas.width, 82);
    context.fillStyle = "#07111f";
    context.font = "700 34px sans-serif";
    context.fillText("RUN THE ROSTER", 54, 54);
    context.fillStyle = "#f4f7fb";
    context.font = "700 52px sans-serif";
    context.fillText(title, 54, 160);
    context.font = "30px sans-serif";
    context.fillStyle = "#c3ccda";
    const lines = visibleText.split("\n").filter(Boolean);
    let y = 230;
    for (const row of lines.slice(0, 7)) {
      context.fillText(row.slice(0, 64), 54, y);
      y += 54;
    }
    context.fillStyle = "#b8ff39";
    context.font = "700 28px sans-serif";
    context.fillText("runtheroster.com", 54, 574);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) {
      setImageStatus("Image export failed.");
      return;
    }
    const file = new File([blob], "run-the-roster.png", { type: "image/png" });
    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      try {
        await navigator.share({ title: "Run The Roster", text: visibleText, files: [file] });
        setImageStatus("Shared");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          setImageStatus("");
          return;
        }
      }
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setImageStatus("PNG downloaded");
  }

  return (
    <div data-testid="share-card" className="overflow-hidden rounded-xl border border-white/10 bg-[#101826]">
      <div className="border-b border-white/10 bg-primary px-4 py-2 font-display text-sm tracking-[0.18em] text-primary-foreground">
        RUN THE ROSTER
      </div>
      <div className="space-y-3 px-4 py-4">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{kicker}</p>
        <p className="font-display text-2xl leading-none tracking-wide">{title}</p>
        {grade ? (
          <p className="font-display text-4xl leading-none" aria-label={GRADE_WORD[grade]}>
            {GRADE_EMOJI[grade]}
          </p>
        ) : null}
        <p className="text-sm text-foreground/90">{line}</p>
        <div aria-label="Share preview">
          <p className="mb-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Share preview</p>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-black/30 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">{visibleText}</pre>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="!h-11 !px-4" onClick={copy}>
            {copied ? "Copied" : "Copy share card"}
          </Button>
          <Button type="button" variant="outline" className="!h-11 !px-4" onClick={shareImage}>
            Share image
          </Button>
          {resultCode ? (
            <Button type="button" variant="ghost" className="!h-11 !px-4" onClick={copyResultCode}>
              {codeCopied ? "Room code copied" : "Copy code for a Score room"}
            </Button>
          ) : null}
          {challengePath ? (
            <Button type="button" variant="outline" className="!h-11 !px-4" onClick={copyChallengeLink}>
              {challengeCopied ? "Challenge link copied" : "Copy challenge link"}
            </Button>
          ) : null}
        </div>
        {resultCode ? <p className="text-xs text-muted-foreground">Score room codes are only for manual on-device room import and are not shown in the normal share card.</p> : null}
        {challengePath ? <p className="text-xs text-muted-foreground">The challenge link contains only the approved setup, date, seed, and rules—never your result or save.</p> : null}
        {imageStatus ? <p className="text-xs text-muted-foreground" role="status">{imageStatus}</p> : null}
      </div>
    </div>
  );
}
