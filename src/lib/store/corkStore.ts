"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CorkOccasion =
  | "Gartenparty"
  | "Feierabend"
  | "Urlaub"
  | "Wochenende"
  | "Geburtstag";

export type CorkMood = "super" | "gut" | "entspannt";

export interface CorkEntry {
  id: string;
  createdAt: string;
  author: string;
  count: number;
  occasion: CorkOccasion;
  mood: CorkMood;
  comment: string;
}

interface CorkStore {
  entries: CorkEntry[];
  addEntry: (entry: Omit<CorkEntry, "id" | "createdAt">) => void;
  removeEntry: (id: string) => void;
  clearAll: () => void;
}

/**
 * Startet bewusst leer (0 Korken), damit man die Entstehung des Hauses
 * gemeinsam Schritt für Schritt mitverfolgen kann.
 */
export const useCorkStore = create<CorkStore>()(
  persist(
    (set) => ({
      entries: [],
      addEntry: (entry) =>
        set((state) => ({
          entries: [
            {
              ...entry,
              id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              createdAt: new Date().toISOString(),
            },
            ...state.entries,
          ],
        })),
      removeEntry: (id) =>
        set((state) => ({
          entries: state.entries.filter((e) => e.id !== id),
        })),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: "vinehouse-story-v2",
    }
  )
);

export const OCCASION_EMOJI: Record<CorkOccasion, string> = {
  Gartenparty: "🌿",
  Feierabend: "🌇",
  Urlaub: "☀️",
  Wochenende: "🥂",
  Geburtstag: "🎉",
};

export const MOOD_LABEL: Record<CorkMood, { label: string; emoji: string }> = {
  super: { label: "Großartig", emoji: "😄" },
  gut: { label: "Schön", emoji: "🙂" },
  entspannt: { label: "Entspannt", emoji: "😌" },
};
