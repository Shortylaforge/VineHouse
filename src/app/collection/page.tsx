"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Trash2, Wine } from "lucide-react";
import {
  MOOD_LABEL,
  OCCASION_EMOJI,
  type CorkOccasion,
} from "@/lib/store/corkStore";
import {
  supabase,
  type DbCorkComment,
  type DbCorkEntry,
  type DbCorkLike,
  type DbProfile,
} from "@/lib/supabase";

export default function CollectionPage() {
  const [entries, setEntries] = useState<DbCorkEntry[]>([]);
  const [likes, setLikes] = useState<DbCorkLike[]>([]);
  const [comments, setComments] = useState<DbCorkComment[]>([]);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [eRes, lRes, cRes] = await Promise.all([
      supabase
        .from("cork_entries")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("cork_likes").select("entry_id, user_id"),
      supabase.from("cork_comments").select("id, entry_id, user_id, author_name, body, created_at"),
    ]);
    setEntries((eRes.data as DbCorkEntry[]) ?? []);
    setLikes((lRes.data as DbCorkLike[]) ?? []);
    setComments((cRes.data as DbCorkComment[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: prof } = await supabase
        .from("profiles")
        .select("id, display_name, role")
        .eq("id", data.user.id)
        .single();
      if (prof) setProfile(prof as DbProfile);
    });
  }, [loadAll]);

  const totalCount = entries.reduce((sum, e) => sum + e.count, 0);
  const isAdmin = profile?.role === "admin";

  const handleDelete = async (id: string) => {
    if (!isAdmin) return;
    await supabase.from("cork_entries").delete().eq("id", id);
    await loadAll();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Wine className="h-6 w-6 text-amber-600" />
            Weinkeller ({totalCount} Korken)
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Alle geteilten Team-Einträge live aus Supabase — für alle sichtbar.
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
        {loading ? (
          <p className="px-6 py-12 text-center text-sm text-stone-500">
            Lade Einträge…
          </p>
        ) : entries.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-stone-500">
            Noch keine Korken eingetragen. Geh zurück zum Vogelhaus und füge die ersten hinzu!
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {entries.map((entry) => {
              const likeCount = likes.filter((l) => l.entry_id === entry.id).length;
              const commentCount = comments.filter((c) => c.entry_id === entry.id).length;

              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      {OCCASION_EMOJI[entry.occasion as CorkOccasion] ?? "🥂"}{" "}
                      {entry.author_name} ·{" "}
                      <span className="text-amber-700 dark:text-amber-400">
                        {entry.count} Korken
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {entry.occasion} · Stimmung:{" "}
                      {MOOD_LABEL[entry.mood]?.emoji}{" "}
                      {MOOD_LABEL[entry.mood]?.label}
                    </p>
                    {entry.comment && (
                      <p className="mt-1 text-xs italic text-stone-600 dark:text-stone-400">
                        „{entry.comment}“
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-xs text-stone-500">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" /> {likeCount}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" /> {commentCount}
                      </span>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      title="Als Admin löschen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
