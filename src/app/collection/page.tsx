"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Trash2, Wine } from "lucide-react";
import { useBirdhouseStore } from "@/lib/store/birdhouseStore";
import { generateCorkBirdhouse } from "@/lib/birdhouse/generator";

interface CorkItemDTO {
  id: string;
  winery: string;
  vintage: number | null;
  quantity: number;
  variant: "natural" | "dark" | "aged";
  notes: string | null;
  user: { id: string; name: string; email: string };
}

interface MeResponse {
  user: { id: string; name: string; email: string; role: "user" | "admin" } | null;
}

export default function CollectionPage() {
  const params = useBirdhouseStore((s) => s.params);
  const neededCount = generateCorkBirdhouse(params).counts.total;

  const [user, setUser] = useState<MeResponse["user"]>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [items, setItems] = useState<CorkItemDTO[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [winery, setWinery] = useState("");
  const [vintage, setVintage] = useState("");
  const [quantity, setQuantity] = useState("10");
  const [variant, setVariant] = useState<"natural" | "dark" | "aged">("natural");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    const meData = (await meRes.json()) as MeResponse;
    setUser(meData.user);
    setAuthChecked(true);

    if (!meData.user) return;
    const res = await fetch("/api/corks");
    if (res.ok) {
      const data = (await res.json()) as { items: CorkItemDTO[]; totalCount: number };
      setItems(data.items);
      setTotalCount(data.totalCount);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/corks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          winery,
          vintage: vintage ? Number(vintage) : null,
          quantity: Number(quantity),
          variant,
          notes: notes || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Konnte nicht gespeichert werden.");
        return;
      }
      setWinery("");
      setVintage("");
      setQuantity("10");
      setNotes("");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/corks/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Nur Admins dürfen Einträge löschen.");
      return;
    }
    await loadData();
  };

  if (!authChecked) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-stone-500">Lädt…</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <Wine className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="mt-3 text-xl font-bold">Mein Weinkeller</h1>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
          Melde dich an oder registriere dich mit deiner E-Mail, um deine Korken-Sammlung zu verwalten.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            Anmelden
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            Registrieren
          </Link>
        </div>
      </div>
    );
  }

  const missing = Math.max(0, neededCount - totalCount);
  const ratio = Math.min(100, Math.round((totalCount / Math.max(1, neededCount)) * 100));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mein Weinkeller</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Füge deine gesammelten Weinkorken hinzu. Nur Admins können bestehende Einträge bearbeiten oder löschen.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
        >
          Zum 3D-Konfigurator
        </Link>
      </div>

      {/* Bestands-Status vs. aktuelles 3D-Modell */}
      <div className="mb-6 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
              Bestands-Abgleich
            </p>
            <p className="mt-1 text-lg font-bold">
              {totalCount} / {neededCount} Korken vorhanden
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              missing === 0
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
            }`}
          >
            {missing === 0
              ? "Ausreichend für dein Vogelhaus!"
              : `Es fehlen noch ${missing} Korken`}
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
          <div
            className={`h-full transition-all ${
              missing === 0 ? "bg-emerald-500" : "bg-amber-500"
            }`}
            style={{ width: `${ratio}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Formular zum Hinzufügen */}
        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-4"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Plus className="h-4 w-4 text-amber-600" />
            Korken hinzufügen
          </h2>

          <div>
            <label htmlFor="winery" className="mb-1 block text-xs font-medium">
              Weingut / Bezeichnung *
            </label>
            <input
              id="winery"
              required
              placeholder="z. B. Rioja Reserva"
              value={winery}
              onChange={(e) => setWinery(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quantity" className="mb-1 block text-xs font-medium">
                Anzahl *
              </label>
              <input
                id="quantity"
                type="number"
                required
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </div>
            <div>
              <label htmlFor="vintage" className="mb-1 block text-xs font-medium">
                Jahrgang
              </label>
              <input
                id="vintage"
                type="number"
                min={1900}
                max={2100}
                placeholder="2021"
                value={vintage}
                onChange={(e) => setVintage(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
              />
            </div>
          </div>

          <div>
            <label htmlFor="variant" className="mb-1 block text-xs font-medium">
              Variante
            </label>
            <select
              id="variant"
              value={variant}
              onChange={(e) =>
                setVariant(e.target.value as "natural" | "dark" | "aged")
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            >
              <option value="natural">Naturkork</option>
              <option value="dark">Dunkel (Rotwein)</option>
              <option value="aged">Gealtert</option>
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="mb-1 block text-xs font-medium">
              Notiz (optional)
            </label>
            <input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z. B. feinporig, sauber"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-950"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-amber-600 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {submitting ? "Wird gespeichert…" : "Zum Weinkeller hinzufügen"}
          </button>
        </form>

        {/* Bestandsliste */}
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                <tr>
                  <th className="px-4 py-3">Weingut</th>
                  <th className="px-4 py-3">Jahrgang</th>
                  <th className="px-4 py-3">Anzahl</th>
                  <th className="px-4 py-3">Variante</th>
                  {user.role === "admin" && <th className="px-4 py-3">Eigentümer</th>}
                  {user.role === "admin" && <th className="px-4 py-3 text-right">Aktion</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={user.role === "admin" ? 6 : 4}
                      className="px-4 py-8 text-center text-stone-500"
                    >
                      Noch keine Korken erfasst. Füge links deine ersten Korken hinzu!
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900 dark:text-stone-100">
                          {item.winery}
                        </p>
                        {item.notes && (
                          <p className="text-xs text-stone-500">{item.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-stone-600 dark:text-stone-400">
                        {item.vintage ?? "–"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-amber-700 dark:text-amber-400">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-stone-600 dark:text-stone-400">
                        {item.variant === "natural"
                          ? "Natur"
                          : item.variant === "dark"
                            ? "Dunkel"
                            : "Gealtert"}
                      </td>
                      {user.role === "admin" && (
                        <td className="px-4 py-3 text-xs text-stone-500">
                          {item.user.name}
                        </td>
                      )}
                      {user.role === "admin" && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            title="Als Admin löschen"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
