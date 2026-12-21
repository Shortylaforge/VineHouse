"use client";

import { Award, Sparkles } from "lucide-react";

interface ProgressDisplayProps {
  current: number;
  goal: number;
}

const MILESTONES = [25, 50, 75, 100];

/**
 * Design-Richtung: Option A – Warm-Minimalistisch.
 * Nutzt Kork-/Erdtöne, großzügigen Weißraum und klare Typografie,
 * passend zum gemütlichen Charakter des gemeinsamen Vogelhauses.
 *
 * Implementiert Endowed Progress (min. 6 % visuelle Breite),
 * damit das Ziel von Anfang an erreichbar wirkt.
 */
export function ProgressDisplay({ current, goal }: ProgressDisplayProps) {
  const realPercent = Math.min(100, Math.round((current / Math.max(1, goal)) * 100));
  const endowedPercent = current === 0 ? 6 : Math.max(8, realPercent);
  const remaining = Math.max(0, goal - current);
  const isComplete = current >= goal;

  const badges = [
    { label: "Erster Korken", unlocked: current >= 1, emoji: "🌱" },
    { label: "10 Korken", unlocked: current >= 10, emoji: "🍷" },
    { label: "Halbzeit", unlocked: realPercent >= 50, emoji: "🏡" },
    { label: "Komplett!", unlocked: isComplete, emoji: "🐦" },
  ];

  return (
    <div
      className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-stone-800 dark:bg-stone-900"
      aria-label="Fortschritt zum Vogelhaus-Ziel"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-400">
            {isComplete ? "Ziel erreicht!" : "Gemeinsamer Fortschritt"}
          </p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            {current}{" "}
            <span className="text-base font-medium text-stone-500">
              / {goal} Korken
            </span>
          </p>
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          {isComplete ? "100 % geschafft" : `Noch ${remaining} bis zum Ziel`}
        </span>
      </div>

      {/* Balken mit Meilenstein-Markern (25 / 50 / 75 / 100 %) */}
      <div className="relative mt-4">
        <div
          role="progressbar"
          aria-valuenow={realPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${realPercent}% des Vogelhauses gebaut`}
          className="h-3.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800"
        >
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out motion-reduce:transition-none ${
              isComplete
                ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                : "bg-gradient-to-r from-amber-500 to-amber-700"
            }`}
            style={{ width: `${endowedPercent}%` }}
          />
        </div>

        <div className="mt-1.5 flex justify-between text-[11px] font-medium text-stone-500 dark:text-stone-400">
          {MILESTONES.map((m) => (
            <span
              key={m}
              className={
                realPercent >= m
                  ? "font-semibold text-amber-800 dark:text-amber-300"
                  : ""
              }
            >
              {m}%
            </span>
          ))}
        </div>
      </div>

      {/* Badges */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-stone-500">
          <Award className="h-3.5 w-3.5" /> Badges
        </span>
        {badges.map((b) => (
          <span
            key={b.label}
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
              b.unlocked
                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
                : "border-stone-200 bg-stone-50 text-stone-400 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-600"
            }`}
          >
            {b.emoji} {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
