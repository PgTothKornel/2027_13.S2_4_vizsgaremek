"use client";

// Favourite recipes, the shopping list and swipe ratings. A guest keeps them in this browser (localStorage); a signed-in
// account keeps them on the server (/api/chef/favorites, /api/chef/shopping). Changes show at once and are
// undone if the server refuses them. On sign-in, what the guest saved locally moves into the account.
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { defaultShopping, type ShoppingItem } from "@/app/lib/demo-data";
import type { RatedRecipe, SavedItems } from "@/app/lib/chef-data";
import { readApiResponse } from "@/app/lib/api-response";

export type NewShoppingItem = { name: string; qty: string; source: string };

// Read browser storage after hydration so server and initial client markup agree.
export function useStoredState<T>(key: string, fallback: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(`secondchef-${key}`) ?? "null");
      if (Array.isArray(saved)) setValue(saved as T);
    } catch {
      /* Use defaults when storage is unavailable. */
    }
    setReady(true);
  }, [key]);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(`secondchef-${key}`, JSON.stringify(value));
      } catch {
        /* State remains usable in memory. */
      }
    }
  }, [key, ready, value]);
  return [value, setValue];
}

async function send<T = { ok: boolean }>(path: string, method: string, body: unknown) {
  const response = await fetch(`/api/chef/${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  return readApiResponse<T>(response);
}

const message = (cause: unknown, fallback: string) => (cause instanceof Error ? cause.message : fallback);
// Earlier versions pre-filled the guest list with three sample items; those are not worth importing.
const isSampleItem = (item: ShoppingItem) =>
  defaultShopping.some(sample => sample.id === item.id && sample.name === item.name && sample.source === item.source);

export function useSavedItems(serverSaved: SavedItems | null | undefined, notify: (text: string) => void) {
  const [localFavorites, setLocalFavorites] = useStoredState<string[]>("favorites", []);
  const [localShopping, setLocalShopping] = useStoredState<ShoppingItem[]>("shopping", []);
  const [localRatings, setLocalRatings] = useStoredState<RatedRecipe[]>("ratings", []);
  const [saved, setSaved] = useState<SavedItems | null>(null);
  useEffect(() => setSaved(serverSaved ?? null), [serverSaved]);

  const favorites = saved ? saved.favorites : localFavorites;
  const shopping = saved ? saved.shopping : localShopping;
  const ratings = saved ? saved.ratings : localRatings;

  /** Applies a change at once; if the server refuses it, restores the previous list and says why. */
  function optimistic(change: (current: SavedItems) => SavedItems, request: () => Promise<unknown>, failure: string) {
    if (!saved) return;
    const before = saved;
    setSaved(change(saved));
    request().catch(cause => {
      setSaved(before);
      notify(message(cause, failure));
    });
  }

  function toggleFavorite(id: string) {
    const was = favorites.includes(id);
    notify(was ? "Eltávolítva a kedvencekből" : "Recept elmentve");
    if (!saved) {
      setLocalFavorites(current => (was ? current.filter(item => item !== id) : [...current, id]));
      return;
    }
    optimistic(
      current => ({ ...current, favorites: was ? current.favorites.filter(item => item !== id) : [...current.favorites, id] }),
      () => send("favorites", was ? "DELETE" : "POST", { recipeId: Number(id) }),
      "A kedvenc mentése nem sikerült.",
    );
  }

  async function addShoppingItems(items: NewShoppingItem[]) {
    if (!items.length) return true;
    if (!saved) {
      const now = Date.now();
      setLocalShopping(current => [...current, ...items.map((item, index) => ({ ...item, id: now + index, bought: false }))]);
      return true;
    }
    try {
      const result = await send<{ items: ShoppingItem[] }>("shopping", "POST", { items });
      setSaved(current => (current ? { ...current, shopping: [...current.shopping, ...result.items] } : current));
      return true;
    } catch (cause) {
      notify(message(cause, "A tétel mentése nem sikerült."));
      return false;
    }
  }

  function setShoppingBought(id: number, bought: boolean) {
    const mark = (list: ShoppingItem[]) => list.map(item => (item.id === id ? { ...item, bought } : item));
    if (!saved) {
      setLocalShopping(mark);
      return;
    }
    optimistic(current => ({ ...current, shopping: mark(current.shopping) }),
      () => send("shopping", "PATCH", { id, bought }), "A módosítás nem sikerült.");
  }

  function removeShoppingItem(id: number) {
    const remove = (list: ShoppingItem[]) => list.filter(item => item.id !== id);
    if (!saved) {
      setLocalShopping(remove);
      return;
    }
    optimistic(current => ({ ...current, shopping: remove(current.shopping) }),
      () => send("shopping", "DELETE", { id }), "A törlés nem sikerült.");
  }

  function clearBoughtShopping() {
    const keep = (list: ShoppingItem[]) => list.filter(item => !item.bought);
    if (!saved) {
      setLocalShopping(keep);
      return;
    }
    optimistic(current => ({ ...current, shopping: keep(current.shopping) }),
      () => send("shopping", "DELETE", { bought: true }), "A törlés nem sikerült.");
  }

  /** Swipe decision: true = liked, false = not wanted, null = undo. */
  function rateRecipe(id: string, liked: boolean | null) {
    const apply = (list: RatedRecipe[]) => [...list.filter(item => item.id !== id), ...(liked === null ? [] : [{ id, liked }])];
    if (!saved) {
      setLocalRatings(apply);
      return;
    }
    optimistic(current => ({ ...current, ratings: apply(current.ratings) }),
      () => send("ratings", "POST", { ratings: [{ recipeId: Number(id), liked }] }), "Az értékelés mentése nem sikerült.");
  }

  /** Right after sign-in: moves the guest's local favourites and list into the account, then empties them. */
  const importLocal = useCallback(async () => {
    const favoriteIds = localFavorites.map(Number).filter(id => Number.isSafeInteger(id) && id > 0);
    const items = localShopping
      .filter(item => !isSampleItem(item) && typeof item.name === "string" && item.name.trim())
      .map(item => ({
        name: item.name.trim().slice(0, 120),
        qty: String(item.qty ?? "").trim().slice(0, 60),
        source: String(item.source ?? "").trim().slice(0, 255),
        bought: !!item.bought,
      }));
    const rated = localRatings
      .filter(item => typeof item?.liked === "boolean" && Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0)
      .slice(-500).map(item => ({ recipeId: Number(item.id), liked: item.liked }));
    if (!favoriteIds.length && !items.length && !rated.length) return 0;
    if (favoriteIds.length || items.length) {
      await send("saved/import", "POST", { favorites: favoriteIds.slice(0, 500), shopping: items.slice(0, 300) });
    }
    if (rated.length) await send("ratings", "POST", { ratings: rated });
    setLocalFavorites([]);
    setLocalShopping([]);
    setLocalRatings([]);
    return favoriteIds.length + items.length + rated.length;
  }, [localFavorites, localShopping, localRatings, setLocalFavorites, setLocalShopping, setLocalRatings]);

  return {
    favorites, shopping, ratings, rateRecipe, toggleFavorite, addShoppingItems, setShoppingBought, removeShoppingItem, clearBoughtShopping,
    importLocal, storedInAccount: !!saved,
  };
}
