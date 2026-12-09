"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  navItems,
  type PantryItem,
  type Recipe,
  type Route,
  type ShoppingItem,
} from "@/app/lib/demo-data";
import type { ChefData, Profile, RatedRecipe } from '@/app/lib/chef-data';
import { readApiResponse } from '@/app/lib/api-response';
import { useSavedItems, type NewShoppingItem } from "./saved-items";

type ChefState = {
  route: Route;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  /** Swipe decisions; in the account when signed in, in this browser for guests. */
  ratings: RatedRecipe[];
  /** true = liked, false = not wanted, null = forget the decision (undo). */
  rateRecipe: (id: string, liked: boolean | null) => void;
  /** Pantry and profile changes are allowed: signed in, or GUEST_CAN_EDIT on the server. */
  canEdit: boolean;
  /** Favourites and the shopping list live in the account (true) or in this browser (false). */
  storedInAccount: boolean;
  pantry: PantryItem[];
  data: ChefData | null;
  recipes: Recipe[];
  loading: boolean;
  saving: boolean;
  error: string;
  refresh: () => Promise<void>;
  addPantry: (item: { ingredientId: number; qty: number | null; unit: string; category: string; expires: string | null; note: string }) => Promise<boolean>;
  removePantry: (ingredientId: number) => Promise<boolean>;
  saveProfile: (profile: Profile) => Promise<boolean>;
  /** demo: the shared TEST_USER_ID account, which cannot be deleted or get a new password. */
  account: { email: string; demo: boolean } | null;
  /** Signs in or registers; resolves to an error message, or null on success. */
  authenticate: (mode: "login" | "register", email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  shopping: ShoppingItem[];
  addShoppingItems: (items: NewShoppingItem[]) => Promise<boolean>;
  setShoppingBought: (id: number, bought: boolean) => void;
  removeShoppingItem: (id: number) => void;
  clearBoughtShopping: () => void;
  filter: string;
  setFilter: Dispatch<SetStateAction<string>>;
  search: string;
  setSearch: Dispatch<SetStateAction<string>>;
  selectedRecipe: Recipe | null;
  setSelectedRecipe: Dispatch<SetStateAction<Recipe | null>>;
  notify: (message: string) => void;
};
const ChefContext = createContext<ChefState | null>(null);
const viewsWithStatusStrip: Route[] = ["discover", "pantry", "favorites", "profile"];
export function useChef() {
  const context = useContext(ChefContext);
  if (!context) throw new Error("A SecondChefProvider komponens szükséges.");
  return context;
}

export default function SecondChefProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [route, setRoute] = useState<Route>("home");
  const [data, setData] = useState<ChefData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [errorNoticeOpen, setErrorNoticeOpen] = useState(false);
  const inFlight = useRef(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 2400);
  }, []);
  const saved = useSavedItems(data?.saved, notify);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    setErrorNoticeOpen(false);
    try {
      const response = await fetch('/api/chef', { cache: 'no-store' });
      const result = await readApiResponse<ChefData>(response);
      setData(result);
    } catch (cause) {
      // Do not show stale recommendations after an allergy/profile change.
      setData(null);
      setError(cause instanceof Error ? cause.message : 'Nem sikerült betölteni az adatokat.');
      setErrorNoticeOpen(true);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!errorNoticeOpen) return;
    const timeout = setTimeout(() => setErrorNoticeOpen(false), 6000);
    return () => clearTimeout(timeout);
  }, [errorNoticeOpen]);
  async function mutate(path: string, method: string, body: unknown) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setSaving(true);
    try {
      const response = await fetch(`/api/chef/${path}`, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      await readApiResponse<{ ok: boolean }>(response);
      setSelectedRecipe(null);
      await refresh();
      notify('Adatok elmentve az adatbázisba');
      return true;
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'A mentés nem sikerült.');
      return false;
    } finally { inFlight.current = false; setSaving(false); }
  }
  async function authenticate(mode: "login" | "register", email: string, password: string) {
    if (inFlight.current) return "Egy kérés már folyamatban van.";
    inFlight.current = true;
    setSaving(true);
    try {
      const response = await fetch(`/api/chef/auth/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      });
      const result = await readApiResponse<{ email: string }>(response);
      let moved = 0;
      let importFailed = false;
      try {
        moved = await saved.importLocal();
      } catch {
        importFailed = true; // Kept in the browser; nothing is lost.
      }
      await refresh();
      const greeting = mode === 'register' ? `Fiók létrehozva: ${result.email}` : `Bejelentkezve: ${result.email}`;
      notify(importFailed ? `${greeting}. A helyi kedvenceket nem sikerült áthozni.`
        : moved ? `${greeting}. ${moved} helyben mentett tétel átkerült a fiókba.` : greeting);
      return null;
    } catch (cause) {
      return cause instanceof Error ? cause.message : 'Nem sikerült a bejelentkezés.';
    } finally { inFlight.current = false; setSaving(false); }
  }
  async function logout() {
    setSaving(true);
    try {
      await fetch('/api/chef/auth/logout', { method: 'POST' });
      await refresh();
      notify('Kijelentkeztél. Újra a közös tesztfiókot látod.');
    } finally { setSaving(false); }
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  // A view change is not a page load: focus moves to the new view's heading, so keyboard and screen reader
  // users start there instead of on the link they used. Runs after the new view is shown.
  const focusHeading = useRef(false);
  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    const heading = document.querySelector<HTMLElement>(`[data-route="${route}"] h1`);
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }, [route]);
  useEffect(() => {
    let first = true;
    const updateRoute = () => {
      const hash = window.location.hash.slice(1);
      setRoute(
        hash === "account" || hash === "privacy" || navItems.some((item) => item.route === hash) ? (hash as Route) : "home",
      );
      setSelectedRecipe(null);
      window.scrollTo({ top: 0, behavior: "instant" });
      // The first call is the page load; later ones are view changes, which move focus (see the effect above).
      focusHeading.current = !first;
      first = false;
    };
    updateRoute();
    window.addEventListener("hashchange", updateRoute);
    return () => window.removeEventListener("hashchange", updateRoute);
  }, []);
  return (
    <ChefContext.Provider
      value={{
        route,
        favorites: saved.favorites,
        toggleFavorite: saved.toggleFavorite,
        ratings: saved.ratings,
        rateRecipe: saved.rateRecipe,
        canEdit: !!data?.account || !!data?.guestCanEdit,
        storedInAccount: saved.storedInAccount,
        pantry: data?.pantry ?? [],
        data,
        recipes: data?.recipes ?? [],
        loading,
        saving,
        error,
        refresh,
        addPantry: item => mutate('pantry', 'POST', item),
        removePantry: ingredientId => mutate('pantry', 'DELETE', { ingredientId }),
        saveProfile: profile => mutate('profile', 'PATCH', profile),
        account: data?.account ?? null,
        authenticate,
        logout,
        shopping: saved.shopping,
        addShoppingItems: saved.addShoppingItems,
        setShoppingBought: saved.setShoppingBought,
        removeShoppingItem: saved.removeShoppingItem,
        clearBoughtShopping: saved.clearBoughtShopping,
        filter,
        setFilter,
        search,
        setSearch,
        selectedRecipe,
        setSelectedRecipe,
        notify,
      }}
    >
      {children}
      {/* Signed-in state is already in the header. Guests get a small desktop-only hint; on phones it would cover content. */}
      {data && !data.account && route !== "account" && (
        <a href="#account" className="fixed bottom-3 left-3 z-40 hidden rounded-full bg-deep px-4 py-2 text-xs text-white no-underline hover:bg-cocoa focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep min-[681px]:block">
          Közös tesztfiókot látsz · <span className="underline">Belépés</span>
        </a>
      )}
      {/* Views with an opener show the database error in their own status strip; only the others need this notice. */}
      {error && errorNoticeOpen && !viewsWithStatusStrip.includes(route) && <div className="pointer-events-none fixed bottom-32 min-[681px]:bottom-16 left-4 right-4 z-500 flex justify-end">
        <div role="alert" className="pointer-events-auto relative w-full max-w-sm rounded-2xl border border-line bg-cream p-4 pr-12 text-deep shadow-lg">
          <p className="m-0 text-sm">{error}</p>
          <button type="button" className="mt-2 underline text-sm disabled:opacity-50" disabled={loading}
            onClick={() => void refresh()}>Újrapróbálás</button>
          <button type="button" aria-label="Hibaüzenet bezárása"
            className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full text-2xl hover:bg-aqua focus-visible:outline-2 focus-visible:outline-deep"
            onClick={() => setErrorNoticeOpen(false)}>×</button>
        </div>
      </div>}
      <div
        className={`toast fixed z-500 left-[50%] bottom-7.5 [transform:translate(-50%,30px)] bg-deep text-white py-[13px] px-5 rounded-full text-[.88rem] opacity-0 pointer-events-none [transition:.35s_var(--ease-chef)] [&.show]:opacity-100 [&.show]:[transform:translate(-50%,0)] max-[680px]:bottom-[85px] max-[680px]:whitespace-nowrap ${message ? " show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </div>
    </ChefContext.Provider>
  );
}
