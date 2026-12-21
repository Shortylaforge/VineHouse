"use client";

import { Wine } from "lucide-react";

interface EmptyStateProps {
  onAction: () => void;
}

export function EmptyState({ onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 px-6 py-10 text-center dark:border-amber-800/70 dark:bg-amber-950/20">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
        <Wine className="h-6 w-6" />
      </span>
      <h3 className="mt-3 text-base font-semibold text-stone-900 dark:text-stone-100">
        Noch keine Korken eingetragen
      </h3>
      <p className="mt-1 max-w-sm text-sm text-stone-600 dark:text-stone-400">
        Sei die erste Person und leg den Grundstein für unser gemeinsames Vogelhaus!
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-4 min-h-[44px] rounded-xl bg-amber-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-800"
      >
        Ersten Korken eintragen
      </button>
    </div>
  );
}
