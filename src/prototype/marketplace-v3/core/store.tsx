"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { BASE_SCORE, brands, buildProducts, images, suggestions, type Product, type SuggestionId } from "./data/listing";

export type ScreenId = "home" | "listing" | "product";

export type GalleryImage = {
  id: string;
  kind: "angle" | "lifestyle" | "infographic";
  src: string;
  flip?: boolean;
  /** Infographic settings: overlay drawn in HTML on top of src. */
  layout?: number;
  labelStyle?: "brand" | "light" | "dark" | "gradient" | "pattern";
  features?: string[];
};

type Hero = {
  images: GalleryImage[];
  active: string;
  done: SuggestionId[];
  brand: string;
  titleImproved: boolean;
  descriptionImproved: boolean;
  proTouch: "none" | "production";
  synced: boolean;
};

type State = {
  screen: ScreenId;
  credits: number;
  catalog: "empty" | "importing" | "ready";
  products: Product[];
  selected: string[];
  bulkInProduction: boolean;
  hero: Hero;
};

const initialHero: Hero = {
  images: [
    { id: "a1", kind: "angle", src: images.angle1 },
    { id: "a2", kind: "angle", src: images.angle2 },
  ],
  active: "a1",
  done: [],
  brand: brands[1],
  titleImproved: false,
  descriptionImproved: false,
  proTouch: "none",
  synced: false,
};

const initial: State = {
  screen: "home",
  credits: 500,
  catalog: "empty",
  products: [],
  selected: [],
  bulkInProduction: false,
  hero: initialHero,
};

function useStoreValue() {
  const [state, setState] = useState<State>(initial);

  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);
  const setHero = useCallback((patch: Partial<Hero> | ((h: Hero) => Partial<Hero>)) => {
    setState((s) => ({ ...s, hero: { ...s.hero, ...(typeof patch === "function" ? patch(s.hero) : patch) } }));
  }, []);

  const heroScore = useMemo(
    () => BASE_SCORE + suggestions.filter((g) => state.hero.done.includes(g.id)).reduce((a, g) => a + g.points, 0),
    [state.hero.done],
  );

  const actions = useMemo(
    () => ({
      go: (screen: ScreenId) => set({ screen }),
      startImport: () => set({ catalog: "importing" }),
      /** Flow B passes its own catalogue; Flow A uses the sample one. */
      finishImport: (products?: Product[]) => set({ catalog: "ready", products: products ?? buildProducts() }),
      spend: (n: number) => set((s) => ({ credits: Math.max(0, s.credits - n) })),
      addCredits: (n: number) => set((s) => ({ credits: s.credits + n })),
      toggleSelect: (id: string) =>
        set((s) => ({ selected: s.selected.includes(id) ? s.selected.filter((x) => x !== id) : [...s.selected, id] })),
      setSelected: (ids: string[]) => set({ selected: ids }),
      markProduction: (ids: string[]) =>
        set((s) => ({
          bulkInProduction: true,
          selected: [],
          products: s.products.map((p) => (ids.includes(p.id) ? { ...p, status: "production" } : p)),
        })),
      completeSuggestion: (id: SuggestionId) =>
        setHero((h) => (h.done.includes(id) ? {} : { done: [...h.done, id] })),
      addImage: (img: GalleryImage, select = true) =>
        setHero((h) => ({ images: [...h.images, img], active: select ? img.id : h.active })),
      updateImage: (id: string, patch: Partial<GalleryImage>) =>
        setHero((h) => ({ images: h.images.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
      removeImage: (id: string) =>
        setHero((h) => {
          const imgs = h.images.filter((i) => i.id !== id);
          return { images: imgs, active: h.active === id ? (imgs[0]?.id ?? "") : h.active };
        }),
      setActive: (id: string) => setHero({ active: id }),
      setBrand: (brand: string) => setHero({ brand }),
      improveText: (field: "title" | "description") =>
        setHero(field === "title" ? { titleImproved: true } : { descriptionImproved: true }),
      startProTouch: () => setHero({ proTouch: "production" }),
      markSynced: () => setHero({ synced: true }),
      /** Used by Flow B to reflect published scores on the homepage. */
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
    [set, setHero],
  );

  return { state, heroScore, ...actions };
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
