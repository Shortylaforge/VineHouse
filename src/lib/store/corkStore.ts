"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface LocalCorkItem {
  id: string;
  winery: string;
  vintage: number | null;
  quantity: number;
  variant: "natural" | "dark" | "aged";
  notes: string | null;
}

const DEFAULT_ITEMS: LocalCorkItem[] = [
  {
    id: "seed-1",
    winery: "Marqués de Riscal (Rioja)",
    vintage: 2019,
    quantity: 28,
    variant: "natural",
    notes: "Klassischer Naturkork, feinporig",
  },
  {
    id: "seed-2",
    winery: "Weingut Dr. Loosen (Mosel)",
    vintage: 2021,
    quantity: 22,
    variant: "aged",
    notes: "Leicht gedunkelt durch Kellerlagerung",
  },
  {
    id: "seed-3",
    winery: "Château Margaux",
    vintage: 2016,
    quantity: 14,
    variant: "dark",
    notes: "Tiefrot gefärbte Unterseite",
  },
];

interface CorkStore {
  items: LocalCorkItem[];
  addItem: (item: Omit<LocalCorkItem, "id">) => void;
  deleteItem: (id: string) => void;
  totalCount: () => number;
}

export const useCorkStore = create<CorkStore>()(
  persist(
    (set, get) => ({
      items: DEFAULT_ITEMS,
      addItem: (item) =>
        set((state) => ({
          items: [
            { ...item, id: `cork-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
            ...state.items,
          ],
        })),
      deleteItem: (id) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        })),
      totalCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "corknest-collection-v1",
    }
  )
);
