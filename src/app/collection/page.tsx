"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Trash2, Wine } from "lucide-react";
import { useBirdhouseStore } from "@/lib/store/birdhouseStore";
import { useCorkStore } from "@/lib/store/corkStore";
import { generateCorkBirdhouse } from "@/lib/birdhouse/generator";

export default function CollectionPage() {
  const params = useBirdhouseStore((s) => s.params);
  const neededCount = useMemo(
    () => generateCorkBirdhouse(params).counts.total,
    [params]
  );

  const items = useCorkStore((s) => s.items);
  const addItem = useCorkStore((s) => s.addItem);
  const deleteItem = useCorkStore((s) => s.deleteItem);
  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const [winery, setWinery] = useState("");
  const [vintage, setVintage] = useState("");
  const [quantity, setQuantity] = useState("10");
  const [variant, setVariant] = useState<"natural" | "dark" | "aged">("natural");
  const [notes, setNotes] = useState("");

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!winery.trim()) return;
    addItem({
      winery: winery.trim(),
      vintage: vintage ? Number(vintage) : null,
      quantity: Math.max(1, Number(quantity) || 1),
      variant,
      notes: notes.trim() || null,
    });
    setWinery("");
    setVintage("");
    setQuantity("10");
    setNotes("");
  };

  const missing = Math.max(0, neededCount - totalCount);
  const ratio = Math.min(100, Math.round((totalCount / Math.max(1, neededCount)) * 100));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Wine className="h-6 w-6 text-amber-600" />
            Mein Weinkeller
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Deine Korken-Sammlung wird lokal in deinem Browser gespeichert (kein Server oder Account nötig).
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
            className="w-full rounded-lg bg-amber-600 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Zum Weinkeller hinzufügen
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500 dark:border-stone-800 dark:bg-stone-950">
                <tr>
                  <th className="px-4 py-3">Weingut</th>
                  <th className="px-4 py-3">Jahrgang</th>
                  <th className="px-4 py-3">Anzahl</th>
                  <th className="px-4 py-3">Variante</th>
                  <th className="px-4 py-3 text-right">Aktion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-stone-500">
                      Noch keine Korken erfasst.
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
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          className="rounded p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                          title="Löschen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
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
