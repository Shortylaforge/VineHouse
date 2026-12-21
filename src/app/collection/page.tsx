"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Check, Share2, Sparkles, Wine } from "lucide-react";
import {
  MOOD_LABEL,
  OCCASION_EMOJI,
  type CorkMood,
  type CorkOccasion,
} from "@/lib/store/corkStore";
import {
  supabase,
  type DbCorkComment,
  type DbCorkEntry,
  type DbCorkLike,
} from "@/lib/supabase";

/**
 * Echte Chronik- & Statistik-Seite (kein Duplikat der Startseite mehr):
 * fasst alle Korken, Stimmungen, Anlässe und Top-Beitragenden zusammen.
 */
export default function ChronikPage() {
  const [entries, setEntries] = useState<DbCorkEntry[]>([]);
  const [likes, setLikes] = useState<DbCorkLike[]>([]);
  const [comments, setComments] = useState<DbCorkComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [eRes, lRes, cRes] = await Promise.all([
      supabase
        .from("cork_entries")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("cork_likes").select("entry_id, user_id"),
      supabase
        .from("cork_comments")
        .select("id, entry_id, user_id, author_name, body, created_at"),
    ]);
    setEntries((eRes.data as DbCorkEntry[]) ?? []);
    setLikes((lRes.data as DbCorkLike[]) ?? []);
    setComments((cRes.data as DbCorkComment[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const totalCorks = useMemo(
    () => entries.reduce((sum, e) => sum + e.count, 0),
    [entries]
  );

  const topContributors = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      map.set(e.author_name, (map.get(e.author_name) ?? 0) + e.count);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const occasionStats = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      map.set(e.occasion, (map.get(e.occasion) ?? 0) + e.count);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const moodStats = useMemo(() => {
    const map = new Map<CorkMood, number>([
      ["super", 0],
      ["gut", 0],
      ["entspannt", 0],
    ]);
    for (const e of entries) {
      map.set(e.mood, (map.get(e.mood) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [entries]);

  const handleShare = async () => {
    const topName = topContributors[0]?.[0];
    const topOcc = occasionStats[0]?.[0];
    const text = [
      `🍷 Unser VineHouse-Stand: ${totalCorks} Korken aus ${entries.length} Einträgen!`,
      topName ? `🥇 Aktueller Champion: ${topName}` : "",
      topOcc ? `🎉 Beliebtester Anlass: ${topOcc}` : "",
      `❤️ ${likes.length} Likes · 💬 ${comments.length} Kommentare`,
      `https://shortylaforge.github.io/VineHouse/`,
    ]
      .filter(Boolean)
      .join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            <Sparkles className="h-6 w-6 text-amber-600" />
            Unsere Chronik & Statistik
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Auswertung aller gemeinsamen Korken, Stimmungen und Anlässe.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            {copied ? "Kopiert!" : "Stand teilen"}
          </button>
          <Link
            href="/"
            className="flex min-h-[40px] items-center rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
          >
            Zum Vogelhaus
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Kennzahlen */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs font-medium text-stone-500">Korken gesamt</p>
              <p className="mt-1 text-2xl font-bold text-amber-800 dark:text-amber-400">
                {totalCorks}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs font-medium text-stone-500">Einträge</p>
              <p className="mt-1 text-2xl font-bold">{entries.length}</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs font-medium text-stone-500">Herzchen-Likes</p>
              <p className="mt-1 text-2xl font-bold text-rose-600">{likes.length}</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <p className="text-xs font-medium text-stone-500">Kommentare</p>
              <p className="mt-1 text-2xl font-bold">{comments.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Rangliste */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Award className="h-5 w-5 text-amber-600" />
                Top-Beitragende
              </h2>
              {topContributors.length === 0 ? (
                <p className="mt-3 text-sm text-stone-500">Noch keine Daten.</p>
              ) : (
                <ul className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
                  {topContributors.map(([name, sum], idx) => (
                    <li
                      key={name}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <span>
                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`}{" "}
                        <strong>{name}</strong>
                      </span>
                      <span className="font-semibold text-amber-800 dark:text-amber-400">
                        {sum} Korken
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Anlässe & Stimmung */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Wine className="h-5 w-5 text-amber-600" />
                Beliebteste Anlässe
              </h2>
              {occasionStats.length === 0 ? (
                <p className="mt-3 text-sm text-stone-500">Noch keine Daten.</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {occasionStats.map(([occ, sum]) => {
                    const pct = Math.round((sum / Math.max(1, totalCorks)) * 100);
                    return (
                      <div key={occ}>
                        <div className="mb-1 flex justify-between text-xs font-medium">
                          <span>
                            {OCCASION_EMOJI[occ as CorkOccasion] ?? "✏️"} {occ}
                          </span>
                          <span>
                            {sum} Korken ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                          <div
                            className="h-full rounded-full bg-amber-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4 dark:border-stone-800">
                {moodStats.map(([m, c]) => (
                  <span
                    key={m}
                    className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                  >
                    {MOOD_LABEL[m].emoji} {MOOD_LABEL[m].label}: <strong>{c}</strong>
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
