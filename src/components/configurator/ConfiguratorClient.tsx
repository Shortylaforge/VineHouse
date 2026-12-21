"use client";

import { useMemo, useState, type FormEvent } from "react";
import { BookOpen, Plus, RotateCcw, Sparkles, Wine } from "lucide-react";
import {
  generateCorkBirdhouse,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";
import { DEFAULT_BIRDHOUSE_PARAMS } from "@/lib/birdhouse/params";
import {
  MOOD_LABEL,
  OCCASION_EMOJI,
  useCorkStore,
  type CorkMood,
  type CorkOccasion,
} from "@/lib/store/corkStore";
import { CorkBirdhouseCanvas } from "@/components/three/CorkBirdhouse";

const OCCASIONS: CorkOccasion[] = [
  "Gartenparty",
  "Feierabend",
  "Urlaub",
  "Wochenende",
  "Geburtstag",
];

const MOODS: CorkMood[] = ["super", "gut", "entspannt"];

export function ConfiguratorClient() {
  const entries = useCorkStore((s) => s.entries);
  const addEntry = useCorkStore((s) => s.addEntry);
  const clearAll = useCorkStore((s) => s.clearAll);

  const [selectedCork, setSelectedCork] = useState<CorkInstanceData | null>(null);
  const [author, setAuthor] = useState("");
  const [count, setCount] = useState(2);
  const [occasion, setOccasion] = useState<CorkOccasion>("Feierabend");
  const [mood, setMood] = useState<CorkMood>("super");
  const [comment, setComment] = useState("");

  // Festes, harmonisches Vogelhaus-Grundmodell (kein komplizierter Simulator)
  const model = useMemo(
    () =>
      generateCorkBirdhouse({
        ...DEFAULT_BIRDHOUSE_PARAMS,
        width: 3,
        depth: 3,
        height: 5,
        roofShape: "gable",
      }),
    []
  );

  const totalCorks = useMemo(
    () => entries.reduce((sum, e) => sum + e.count, 0),
    [entries]
  );
  const goal = model.counts.total;
  const percent = Math.min(100, Math.round((totalCorks / Math.max(1, goal)) * 100));
  const isComplete = totalCorks >= goal;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    addEntry({
      author: author.trim() || "Jemand aus dem Team",
      count: Math.max(1, Math.min(20, count)),
      occasion,
      mood,
      comment: comment.trim(),
    });
    setComment("");
    setCount(2);
  };

  // Kleine Geschichte aus dem zeitlichen Verlauf ableiten
  const storySummary = useMemo(() => {
    if (entries.length === 0) return null;
    const chronological = [...entries].reverse();
    const first = chronological[0];
    const topOccasion = Array.from(
      entries.reduce((map, e) => {
        map.set(e.occasion, (map.get(e.occasion) ?? 0) + e.count);
        return map;
      }, new Map<CorkOccasion, number>())
    ).sort((a, b) => b[1] - a[1])[0]?.[0];

    const withComment = chronological.filter((e) => e.comment.length > 0);
    const quote = withComment[withComment.length - 1];

    return {
      startText: first
        ? `Angefangen hat alles mit ${first.author} (${first.count} Korken, Anlass: ${first.occasion}).`
        : "",
      occasionText: topOccasion
        ? `Am meisten getrunken wurde bei: ${OCCASION_EMOJI[topOccasion]} ${topOccasion}.`
        : "",
      quoteText: quote ? `„${quote.comment}“ — ${quote.author}` : "",
    };
  }, [entries]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Kopfzeile mit Fortschritt */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Unser gemeinsames Korken-Vogelhaus
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Stück für Stück entsteht aus unseren schönsten Abenden, Gartenpartys und Urlauben ein echtes Vogelhaus.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <div className="mb-1 flex items-center justify-between text-xs font-semibold">
            <span className="text-stone-600 dark:text-stone-400">
              {isComplete ? "Fertig gebaut! 🎉" : "Fortschritt"}
            </span>
            <span className="text-amber-700 dark:text-amber-400">
              {totalCorks} / {goal} Korken ({percent}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div
              className={`h-full transition-all duration-500 ${
                isComplete ? "bg-emerald-500" : "bg-amber-500"
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Hauptbereich: 3D-Haus links, Korken hinzufügen rechts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-[420px] w-full sm:h-[520px] lg:col-span-7">
          <CorkBirdhouseCanvas
            model={model}
            visibleCount={Math.min(totalCorks, goal)}
            selectedCork={selectedCork}
            onSelectCork={setSelectedCork}
          />
        </div>

        <aside className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-stone-100">
            <Wine className="h-5 w-5 text-amber-600" />
            Korken hinzufügen
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            Wie viele Flaschen waren es heute? Kurzes Voting & optional eine kleine Geschichte:
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label htmlFor="author" className="mb-1 block text-xs font-medium">
                  Dein Name (optional)
                </label>
                <input
                  id="author"
                  placeholder="z. B. Anna"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </div>
              <div>
                <label htmlFor="count" className="mb-1 block text-xs font-medium">
                  Anzahl
                </label>
                <input
                  id="count"
                  type="number"
                  min={1}
                  max={20}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-amber-400"
                />
              </div>
            </div>

            {/* Frage 1: Anlass */}
            <div>
              <p className="mb-1.5 text-xs font-medium">
                1. Was war der Anlass?
              </p>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOccasion(item)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      occasion === item
                        ? "border-amber-600 bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    {OCCASION_EMOJI[item]} {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Frage 2: Stimmung */}
            <div>
              <p className="mb-1.5 text-xs font-medium">
                2. Wie war die Stimmung?
              </p>
              <div className="grid grid-cols-3 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                      mood === m
                        ? "border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
                        : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
                    }`}
                  >
                    {MOOD_LABEL[m].emoji} {MOOD_LABEL[m].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optionaler Kommentar */}
            <div>
              <label htmlFor="comment" className="mb-1 block text-xs font-medium">
                Kleiner Kommentar (optional)
              </label>
              <textarea
                id="comment"
                rows={2}
                placeholder="z. B. Schöne Gartenparty mit drei Flaschen Rotwein…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
            >
              <Plus className="h-4 w-4" />
              {count} {count === 1 ? "Korken" : "Korken"} hinzufügen
            </button>
          </form>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Haus wieder leeren (0 Korken)
            </button>
          )}
        </aside>
      </div>

      {/* Geschichte & zeitlicher Verlauf */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/20 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-amber-900 dark:text-amber-200">
            <Sparkles className="h-4 w-4" />
            Die kleine Geschichte unseres Hauses
          </h2>
          {storySummary ? (
            <div className="mt-3 space-y-2 text-sm text-amber-950/85 dark:text-amber-100/85">
              <p>{storySummary.startText}</p>
              <p>{storySummary.occasionText}</p>
              {storySummary.quoteText && (
                <p className="mt-2 rounded-lg bg-white/70 p-2.5 italic dark:bg-stone-900/60">
                  {storySummary.quoteText}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-amber-900/70 dark:text-amber-200/70">
              Sobald die ersten Korken eingetragen sind, entsteht hier automatisch eine kleine Geschichte aus euren Anlässen, Stimmungen und Kommentaren.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-100">
            <BookOpen className="h-4 w-4 text-amber-600" />
            Verlauf ({entries.length})
          </h2>

          {entries.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">
              Noch keine Einträge — fang einfach oben mit deinen ersten Korken an!
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
              {entries.map((entry) => (
                <li key={entry.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-stone-900 dark:text-stone-100">
                      {OCCASION_EMOJI[entry.occasion]}{" "}
                      <strong>{entry.author}</strong> hat{" "}
                      <strong className="text-amber-700 dark:text-amber-400">
                        {entry.count} {entry.count === 1 ? "Korken" : "Korken"}
                      </strong>{" "}
                      hinzugefügt
                    </span>
                    <span className="text-xs text-stone-500">
                      {MOOD_LABEL[entry.mood].emoji} {entry.occasion} ·{" "}
                      {new Intl.DateTimeFormat("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(entry.createdAt))}
                    </span>
                  </div>
                  {entry.comment && (
                    <p className="mt-1 text-xs italic text-stone-600 dark:text-stone-400">
                      „{entry.comment}“
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
