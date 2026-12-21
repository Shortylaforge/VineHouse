"use client";

import Link from "next/link";
import { Trash2, Wine } from "lucide-react";
import {
  MOOD_LABEL,
  OCCASION_EMOJI,
  useCorkStore,
} from "@/lib/store/corkStore";

export default function CollectionPage() {
  const entries = useCorkStore((s) => s.entries);
  const removeEntry = useCorkStore((s) => s.removeEntry);
  const totalCount = entries.reduce((sum, e) => sum + e.count, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Wine className="h-6 w-6 text-amber-600" />
            Gesammelte Korken ({totalCount})
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Alle Einträge und kleinen Geschichten im Überblick (lokal gespeichert).
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
        >
          Zum Vogelhaus
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
        {entries.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-stone-500">
            Noch keine Korken eingetragen. Geh zurück zum Vogelhaus und füge die ersten hinzu!
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {OCCASION_EMOJI[entry.occasion]} {entry.author} ·{" "}
                    <span className="text-amber-700 dark:text-amber-400">
                      {entry.count} Korken
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {entry.occasion} · Stimmung: {MOOD_LABEL[entry.mood].emoji}{" "}
                    {MOOD_LABEL[entry.mood].label}
                  </p>
                  {entry.comment && (
                    <p className="mt-1 text-xs italic text-stone-600 dark:text-stone-400">
                      „{entry.comment}“
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeEntry(entry.id)}
                  className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  title="Eintrag entfernen"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
