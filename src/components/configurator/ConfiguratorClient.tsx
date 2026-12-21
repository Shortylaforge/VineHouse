"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import {
  BookOpen,
  Heart,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Wine,
  X,
} from "lucide-react";
import { ProgressDisplay } from "@/components/ui/ProgressDisplay";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";

function formatRelativeTime(isoDate: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "gerade eben";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `vor ${diffMin} Min.`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `vor ${diffH} Std.`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return "gestern";
  return `vor ${diffD} Tagen`;
}
import {
  generateCorkBirdhouse,
  type CorkInstanceData,
} from "@/lib/birdhouse/generator";
import { DEFAULT_BIRDHOUSE_PARAMS } from "@/lib/birdhouse/params";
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
  type DbProfile,
} from "@/lib/supabase";
import { CorkBirdhouseCanvas } from "@/components/three/CorkBirdhouse";
import type { PieceType } from "@/components/three/Cork";

function parsePieceType(occasion: string): { type: PieceType; cleanOccasion: string } {
  if (occasion.startsWith("[cap] ")) return { type: "cap", cleanOccasion: occasion.slice(6) };
  if (occasion.startsWith("[water] ")) return { type: "water", cleanOccasion: occasion.slice(8) };
  return { type: "cork", cleanOccasion: occasion };
}

const OCCASIONS: string[] = [
  "Gartenparty",
  "Feierabend",
  "Urlaub",
  "Wochenende",
  "Geburtstag",
  "Sonstiges",
];

const MOODS: CorkMood[] = ["super", "gut", "entspannt"];

export function ConfiguratorClient() {
  // Auth-Status
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Geteilte Daten aus Supabase
  const [entries, setEntries] = useState<DbCorkEntry[]>([]);
  const [comments, setComments] = useState<DbCorkComment[]>([]);
  const [likes, setLikes] = useState<DbCorkLike[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // 3D & Formular
  const [selectedCork, setSelectedCork] = useState<CorkInstanceData | null>(null);
  const [pieceType, setPieceType] = useState<PieceType>("cork");
  const [count, setCount] = useState(2);
  const [occasion, setOccasion] = useState<string>("Feierabend");
  const [customOccasion, setCustomOccasion] = useState("");
  const [mood, setMood] = useState<CorkMood>("super");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const resetForm = () => {
    setCount(2);
    setOccasion("Feierabend");
    setCustomOccasion("");
    setMood("super");
    setComment("");
    setFormError(null);
  };

  // Kommentar-UI pro Eintrag
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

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

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    const [eRes, cRes, lRes] = await Promise.all([
      supabase
        .from("cork_entries")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("cork_comments")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase.from("cork_likes").select("entry_id, user_id"),
    ]);

    if (eRes.error) {
      setDataError(
        "Tabellen noch nicht angelegt — bitte führe supabase/schema.sql im Supabase SQL Editor aus."
      );
    } else {
      setEntries((eRes.data as DbCorkEntry[]) ?? []);
      setComments((cRes.data as DbCorkComment[]) ?? []);
      setLikes((lRes.data as DbCorkLike[]) ?? []);
    }
    setLoadingData(false);
  }, []);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name, role")
      .eq("id", u.id)
      .single();
    if (data) {
      setProfile(data as DbProfile);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      void loadProfile(data.user ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      void loadProfile(session?.user ?? null);
    });

    // Realtime-Updates: neue Korken, Kommentare & Likes erscheinen live bei allen
    const channel = supabase
      .channel("vinehouse-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cork_entries" },
        () => void loadAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cork_comments" },
        () => void loadAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cork_likes" },
        () => void loadAll()
      )
      .subscribe();

    return () => {
      sub.subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [loadAll, loadProfile]);

  const totalCorks = useMemo(
    () => entries.reduce((sum, e) => sum + e.count, 0),
    [entries]
  );
  const goal = model.counts.total;
  const percent = Math.min(100, Math.round((totalCorks / Math.max(1, goal)) * 100));
  const isComplete = totalCorks >= goal;
  const isAdmin = profile?.role === "admin";

  // Baut das Typ-Array für die 3D-Ansicht (Weinkorken / Kronkorken / Wasserdeckel)
  const pieceTypes = useMemo(() => {
    const arr: PieceType[] = [];
    const chronological = [...entries].reverse();
    for (const entry of chronological) {
      const { type } = parsePieceType(entry.occasion);
      for (let i = 0; i < entry.count; i++) {
        arr.push(type);
      }
    }
    return arr;
  }, [entries]);

  // Verknüpft jeden 3D-Korken chronologisch mit dem zugehörigen Team-Eintrag
  const selectedCorkStory = useMemo(() => {
    if (!selectedCork) return null;
    const corkIndex = model.corks.findIndex((c) => c.id === selectedCork.id);
    if (corkIndex < 0) return null;
    const chronological = [...entries].reverse();
    let cursor = 0;
    for (const entry of chronological) {
      if (corkIndex < cursor + entry.count) {
        return {
          author_name: entry.author_name,
          occasion: entry.occasion,
          comment: entry.comment,
        };
      }
      cursor += entry.count;
    }
    return null;
  }, [selectedCork, model.corks, entries]);

  const milestoneBadge =
    percent >= 100
      ? "🎉 Fertig! Unser Vogelhaus ist komplett!"
      : percent >= 75
        ? "🔥 Endspurt — über 75% geschafft!"
        : percent >= 50
          ? "🏡 Halbzeit — die Wände stehen!"
          : percent >= 25
            ? "🌱 Toller Start — über 25% geschafft!"
            : null;

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      if (authMode === "register") {
        const { error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: {
              display_name: authName.trim() || authEmail.split("@")[0],
            },
          },
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        setAuthMessage(
          "Registrierung erfolgreich! Bitte bestätige ggf. kurz deine E-Mail-Adresse."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        setAuthModalOpen(false);
        setAuthPassword("");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const handleAddEntry = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!Number.isInteger(count) || count < 1 || count > 20) {
      setFormError("Bitte eine gültige Anzahl zwischen 1 und 20 Korken eingeben.");
      return;
    }
    if (occasion === "Sonstiges" && !customOccasion.trim()) {
      setFormError("Bitte gib bei „Sonstiges“ einen kurzen Anlass an (max. 40 Zeichen).");
      return;
    }
    if (comment.length > 280) {
      setFormError("Kommentar darf maximal 280 Zeichen lang sein.");
      return;
    }

    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setSubmitting(true);
    const authorName =
      profile?.display_name ||
      (user.user_metadata?.display_name as string | undefined) ||
      user.email?.split("@")[0] ||
      "Team-Mitglied";

    const rawOccasion =
      occasion === "Sonstiges"
        ? customOccasion.trim().slice(0, 40)
        : occasion;
    const prefix =
      pieceType === "cap" ? "[cap] " : pieceType === "water" ? "[water] " : "";
    const finalOccasion = `${prefix}${rawOccasion}`;

    const { error } = await supabase.from("cork_entries").insert({
      user_id: user.id,
      author_name: authorName,
      count,
      occasion: finalOccasion,
      mood,
      comment: comment.trim().slice(0, 280),
    });
    setSubmitting(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    const left = Math.max(0, goal - (totalCorks + count));
    showToast(
      `🍷 ${count} ${count === 1 ? "Korken" : "Korken"} eingetragen – noch ${left} bis zum Ziel!`
    );
    setComment("");
    setCustomOccasion("");
    setCount(2);
    await loadAll();
  };

  const handleToggleLike = async (entryId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const already = likes.some(
      (l) => l.entry_id === entryId && l.user_id === user.id
    );
    if (already) {
      await supabase
        .from("cork_likes")
        .delete()
        .eq("entry_id", entryId)
        .eq("user_id", user.id);
    } else {
      await supabase
        .from("cork_likes")
        .insert({ entry_id: entryId, user_id: user.id });
    }
    await loadAll();
  };

  const handleAddComment = async (entryId: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!replyText.trim()) return;
    const authorName =
      profile?.display_name || user.email?.split("@")[0] || "Team-Mitglied";
    const { error } = await supabase.from("cork_comments").insert({
      entry_id: entryId,
      user_id: user.id,
      author_name: authorName,
      body: replyText.trim(),
    });
    if (!error) {
      setReplyText("");
      await loadAll();
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!isAdmin) return;
    await supabase.from("cork_entries").delete().eq("id", entryId);
    await loadAll();
  };

  const topContributors = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      map.set(e.author_name, (map.get(e.author_name) ?? 0) + e.count);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [entries]);

  const storySummary = useMemo(() => {
    if (entries.length === 0) return null;
    const chronological = [...entries].reverse();
    const first = chronological[0];
    const counts = new Map<string, number>();
    for (const e of entries) {
      counts.set(e.occasion, (counts.get(e.occasion) ?? 0) + e.count);
    }
    const topOccasion = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] as
      | CorkOccasion
      | undefined;
    const quote = [...chronological].reverse().find((e) => e.comment.length > 0);
    return {
      startText: first
        ? `Angefangen hat alles mit ${first.author_name} (${first.count} Korken, Anlass: ${first.occasion}).`
        : "",
      occasionText: topOccasion
        ? `Beliebtester Anlass: ${OCCASION_EMOJI[topOccasion] ?? "🥂"} ${topOccasion}.`
        : "",
      quoteText: quote ? `„${quote.comment}“ — ${quote.author_name}` : "",
    };
  }, [entries]);

  return (
    <div className="mx-auto max-w-6xl overflow-x-hidden px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8">
      {/* Kopfzeile mit Fortschritt & Login-Button */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Unser gemeinsames Korken-Vogelhaus
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Für alle sichtbar — zum Mitbauen, Kommentieren & ❤️-Liken einfach kurz anmelden.
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          {user ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-stone-100 px-3 py-1 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                {profile?.display_name ?? user.email}
                {isAdmin && (
                  <span className="ml-1.5 rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    Admin
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                Abmelden
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <LogIn className="h-3.5 w-3.5" />
              Anmelden / Registrieren
            </button>
          )}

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
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Prominente Fortschrittsanzeige mit Endowed Progress & Badges */}
      <div className="mb-6">
        <ProgressDisplay current={totalCorks} goal={goal} />
      </div>

      {showOnboarding && !user && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <p>
            <strong>So geht&apos;s:</strong> 1. Kurz anmelden → 2. Korken eintragen → 3. Gemeinsam das Vogelhaus füllen & ❤️-Likes sammeln!
          </p>
          <button
            type="button"
            onClick={() => setShowOnboarding(false)}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200/70 dark:text-amber-200 dark:hover:bg-amber-900/50"
            aria-label="Hinweis schließen"
          >
            Verstanden ✕
          </button>
        </div>
      )}

      {dataError && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {dataError}
        </div>
      )}

      {/* 3D-Haus in Card-Container links, Formular rechts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm transition-colors duration-300 dark:border-stone-800 dark:bg-stone-900 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Dein Vogelhaus in 3D
            </h2>
            <span className="text-[11px] text-stone-500 dark:text-stone-400">
              🖱️ Ziehen = Drehen · Scrollen = Zoomen
            </span>
          </div>
          <div className="h-[320px] w-full p-2 sm:h-[440px] lg:h-[480px]">
            <CorkBirdhouseCanvas
              model={model}
              visibleCount={Math.min(totalCorks, goal)}
              pieceTypes={pieceTypes}
              selectedCork={selectedCork}
              selectedCorkStory={selectedCorkStory}
              onSelectCork={setSelectedCork}
            />
          </div>
        </div>

        <aside
          id="cork-form-card"
          className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-stone-800 dark:bg-stone-900 lg:col-span-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900 dark:text-stone-100">
            <Wine className="h-5 w-5 text-amber-600" />
            Korken hinzufügen
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            Kurzes Voting & optional eine kleine Geschichte zu eurem Abend:
          </p>

          <form onSubmit={handleAddEntry} className="mt-4 space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
              >
                {formError}
              </div>
            )}
            <div>
              <p className="mb-1.5 text-xs font-medium">Was möchtest du verbauen?</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "cork", label: "🍷 Korken" },
                    { id: "cap", label: "🍺 Kronkorken" },
                    { id: "water", label: "💧 Deckel" },
                  ] as { id: PieceType; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPieceType(item.id)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                      pieceType === item.id
                        ? "border-amber-600 bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        : "border-stone-200 text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="count" className="mb-1 block text-xs font-medium">
                Wie viele heute?
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="count"
                  type="number"
                  min={1}
                  max={20}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-amber-400"
                />
                {[1, 2, 3, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`min-h-[40px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      count === n
                        ? "border-amber-600 bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    +{n}
                  </button>
                ))}
              </div>
              {milestoneBadge && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {milestoneBadge}
                </p>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium">1. Was war der Anlass?</p>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOccasion(item)}
                    className={`min-h-[40px] rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      occasion === item
                        ? "border-amber-600 bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                        : "border-stone-200 text-stone-600 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                    }`}
                  >
                    {OCCASION_EMOJI[item as CorkOccasion] ?? "✏️"} {item}
                  </button>
                ))}
              </div>
              {occasion === "Sonstiges" && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Kurzer Anlass (max. 40 Zeichen)"
                    value={customOccasion}
                    onChange={(e) => setCustomOccasion(e.target.value.slice(0, 40))}
                    className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-950"
                  />
                  <span className="text-[11px] text-stone-400">
                    {customOccasion.length}/40
                  </span>
                </div>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium">2. Wie war die Stimmung?</p>
              <div className="grid grid-cols-3 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`min-h-[44px] rounded-lg border py-2 text-xs font-medium transition-colors ${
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

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-800 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {submitting
                  ? "Wird gespeichert…"
                  : user
                    ? `${count} ${count === 1 ? "Korken" : "Korken"} hinzufügen`
                    : "Anmelden & Korken hinzufügen"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] rounded-xl border border-stone-300 px-3 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                title="Formular zurücksetzen"
              >
                Reset
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Geschichte & Verlauf mit ❤️-Likes und Kommentaren */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/20 lg:col-span-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-amber-900 dark:text-amber-200">
            <Sparkles className="h-4 w-4" />
            Die kleine Geschichte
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
              {topContributors.length > 0 && (
                <div className="mt-3 border-t border-amber-200/80 pt-3 dark:border-amber-800/60">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                    🏆 Top-Beitragende
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {topContributors.map(([name, total], i) => (
                      <li key={name} className="flex justify-between">
                        <span>
                          {i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"} {name}
                        </span>
                        <span className="font-semibold">{total} Korken</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-amber-900/70 dark:text-amber-200/70">
              Sobald die ersten Korken eingetragen sind, entsteht hier eure gemeinsame Team-Geschichte.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900 lg:col-span-8">
          <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-stone-100">
            <BookOpen className="h-4 w-4 text-amber-600" />
            Verlauf ({entries.length})
          </h2>

          {loadingData ? (
            <div className="mt-3 space-y-3" aria-busy="true" aria-label="Verlauf wird geladen">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 w-full animate-pulse rounded-xl bg-stone-100 dark:bg-stone-800"
                />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="mt-3">
              <EmptyState
                onAction={() => {
                  document
                    .getElementById("cork-form-card")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
              {entries.map((entry) => {
                const entryLikes = likes.filter((l) => l.entry_id === entry.id);
                const likedByMe = user
                  ? entryLikes.some((l) => l.user_id === user.id)
                  : false;
                const entryComments = comments.filter(
                  (c) => c.entry_id === entry.id
                );
                const isOpen = openCommentsFor === entry.id;

                return (
                  <li key={entry.id} className="py-3.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-stone-900 dark:text-stone-100">
                        {OCCASION_EMOJI[entry.occasion as CorkOccasion] ?? "🥂"}{" "}
                        <strong>{entry.author_name}</strong> hat{" "}
                        <strong className="text-amber-700 dark:text-amber-400">
                          {entry.count} Korken
                        </strong>{" "}
                        hinzugefügt
                      </span>
                      <div className="flex items-center gap-2 text-xs text-stone-500">
                        <span>
                          {MOOD_LABEL[entry.mood].emoji} {entry.occasion} ·{" "}
                          {formatRelativeTime(entry.created_at)}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            title="Als Admin löschen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {entry.comment && (
                      <p className="mt-1 text-xs italic text-stone-600 dark:text-stone-400">
                        „{entry.comment}“
                      </p>
                    )}

                    {/* Like & Kommentar-Leiste */}
                    <div className="mt-2 flex items-center gap-4 text-xs">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(entry.id)}
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-medium transition-colors ${
                          likedByMe
                            ? "bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                            : "text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${likedByMe ? "fill-current" : ""}`}
                        />
                        {entryLikes.length}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsFor(isOpen ? null : entry.id)
                        }
                        className="flex items-center gap-1 rounded-full px-2 py-0.5 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {entryComments.length}{" "}
                        {entryComments.length === 1 ? "Kommentar" : "Kommentare"}
                      </button>
                    </div>

                    {isOpen && (
                      <div className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3 dark:bg-stone-950">
                        {entryComments.map((c) => (
                          <div key={c.id} className="text-xs">
                            <strong className="text-stone-800 dark:text-stone-200">
                              {c.author_name}:
                            </strong>{" "}
                            <span className="text-stone-600 dark:text-stone-400">
                              {c.body}
                            </span>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-1">
                          <input
                            placeholder={
                              user
                                ? "Antwort schreiben…"
                                : "Zum Kommentieren anmelden"
                            }
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment(entry.id)}
                            className="rounded-lg bg-amber-600 px-3 py-1.5 text-white hover:bg-amber-700"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Login / Registrierungs-Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {authMode === "login" ? "Anmelden" : "Registrieren"}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authError && (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {authError}
              </div>
            )}
            {authMessage && (
              <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                {authMessage}
              </div>
            )}

            <form onSubmit={handleAuth} className="mt-4 space-y-3">
              {authMode === "register" && (
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Dein Name
                  </label>
                  <input
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="z. B. Anna"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium">E-Mail</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Passwort
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-lg bg-amber-600 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {authBusy
                  ? "Bitte warten…"
                  : authMode === "login"
                    ? "Anmelden"
                    : "Konto erstellen"}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-stone-500">
              {authMode === "login" ? "Noch kein Konto?" : "Schon registriert?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === "login" ? "register" : "login");
                  setAuthError(null);
                  setAuthMessage(null);
                }}
                className="font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                {authMode === "login" ? "Registrieren" : "Anmelden"}
              </button>
            </p>
          </div>
        </div>
      )}
      {/* Kompakte mobile Schnell-Leiste unten (nur auf Smartphones/Tablets) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-stone-200 bg-white/95 px-4 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur dark:border-stone-800 dark:bg-stone-950/95 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-stone-900 dark:text-stone-100">
            {totalCorks} / {goal} Korken ({percent}%)
          </p>
          <p className="truncate text-[11px] text-stone-500">
            {isComplete ? "Fertig gebaut!" : `Noch ${Math.max(0, goal - totalCorks)} bis zum Ziel`}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            document
              .getElementById("cork-form-card")
              ?.scrollIntoView({ behavior: "smooth" })
          }
          className="min-h-[44px] shrink-0 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-800"
        >
          + Korken
        </button>
      </div>
    </div>
  );
}
