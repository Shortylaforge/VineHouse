"use client";

import { create } from "zustand";
import {
  DEFAULT_BIRDHOUSE_PARAMS,
  type BirdhouseParams,
} from "@/lib/birdhouse/params";

interface BirdhouseStore {
  params: BirdhouseParams;
  selectedCorkId: string | null;
  setParam: <K extends keyof BirdhouseParams>(
    key: K,
    value: BirdhouseParams[K]
  ) => void;
  setParams: (next: Partial<BirdhouseParams>) => void;
  resetParams: () => void;
  setSelectedCorkId: (id: string | null) => void;
}

export const useBirdhouseStore = create<BirdhouseStore>((set) => ({
  params: DEFAULT_BIRDHOUSE_PARAMS,
  selectedCorkId: null,
  setParam: (key, value) =>
    set((state) => ({
      params: { ...state.params, [key]: value },
    })),
  setParams: (next) =>
    set((state) => ({
      params: { ...state.params, ...next },
    })),
  resetParams: () =>
    set({ params: DEFAULT_BIRDHOUSE_PARAMS, selectedCorkId: null }),
  setSelectedCorkId: (id) => set({ selectedCorkId: id }),
}));
