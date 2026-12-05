"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Product } from "./data/listing";

export type ScreenId = "home" | "listing" | "product";

/** App-level state shared by the shell and the flow: which screen is open, credits, and the imported catalogue. */
type State = {
  screen: ScreenId;
  credits: number;
  catalog: "empty" | "importing" | "ready";
  products: Product[];
};

const initial: State = {
  screen: "home",
  credits: 500,
  catalog: "empty",
  products: [],
};

function useStoreValue() {
  const [state, setState] = useState<State>(initial);

  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const actions = useMemo(
    () => ({
      go: (screen: ScreenId) => set({ screen }),
      startImport: () => set({ catalog: "importing" }),
      finishImport: (products: Product[]) => set({ catalog: "ready", products }),
      spend: (n: number) => set((s) => ({ credits: Math.max(0, s.credits - n) })),
      addCredits: (n: number) => set((s) => ({ credits: s.credits + n })),
      /** Reflects published scores on the homepage. */
      setScores: (map: Record<string, number>) =>
        set((s) => {
          let changed = false;
          const products = s.products.map((p) => {
            if (!(p.id in map) || p.score === map[p.id]) return p;
            changed = true;
            return { ...p, score: map[p.id] };
          });
          return changed ? { products } : {};
        }),
    }),
    [set],
  );

  return { state, ...actions };
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
