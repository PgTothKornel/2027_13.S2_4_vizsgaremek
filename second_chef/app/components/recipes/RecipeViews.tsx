"use client";

import { useRef, useState } from "react";
import type { Recipe } from '@/app/lib/demo-data';
import { findPhoto, photoFor } from "@/app/lib/issue-data";
import { useChef } from "../SecondChefProvider";
import RecipeCard from "./RecipeCard";
import SwipeDeck from "./SwipeDeck";
import { EmptyState, IssueStrip, ViewOpener } from "../app/Editorial";

const filters = [
  ["all", "Neked ajánljuk"],
  ["quick", "30 perc alatt"],
  ["high-protein", "Magas fehérje"],
];

const fallbackDiscover = photoFor("Tenger gyümölcsei paella");
const fallbackFavorites = photoFor("Tiramisu");

export function DiscoverView() {
  const { filter, setFilter, search, setSearch, recipes, data, loading, error, pantry, ratings, storedInAccount, refresh } = useChef();
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState<"list" | "deck">("list");
  const ratingsAtOpen = useRef("");
  function switchMode(next: "list" | "deck") {
    if (next === mode) return;
    if (next === "deck") ratingsAtOpen.current = JSON.stringify(ratings);
    // Back to the list: reload the ranking if the account's decisions changed it.
    else if (storedInAccount && JSON.stringify(ratings) !== ratingsAtOpen.current) void refresh();
    setMode(next);
  }
  const term = search.toLocaleLowerCase("hu");
  const list = recipes.filter(
    (recipe) =>
      (filter === "all" || recipe.tags.includes(filter)) &&
      (!category || recipe.type === category) &&
      (!term ||
        `${recipe.title} ${recipe.type} ${recipe.ingredients.map((item) => item[0]).join(" ")}`
          .toLocaleLowerCase("hu")
          .includes(term)),
  );
  const recommendedIds = new Set(data?.recommendedIds ?? []);
  const recommended = list.filter(recipe => recommendedIds.has(recipe.id));
  const suggestions = list.filter(recipe => !recommendedIds.has(recipe.id));
  const lead = recipes.find(recipe => recommendedIds.has(recipe.id));
  const leadPhoto = (lead && findPhoto(lead.title)) || fallbackDiscover;
  const filtered = filter !== "all" || !!category || !!search;
  return (
    <>
      <ViewOpener
        tone="teal"
        kicker="Felfedezés · személyre szabva"
        title="Mit főzzünk ma?"
        dek={lead
          ? <>Ma a legjobban ez illik a kamrádhoz: <strong>{lead.title}</strong>. Lent a teljes válogatás, a te sorrendedben.</>
          : "A receptek a kamrád, az allergiáid és a makrócéljaid alapján kerülnek sorba."}
        stats={[
          { value: data ? recipes.length : "—", label: "recept a konyhában" },
          { value: data ? recommendedIds.size : "—", label: "neked ajánlott" },
          { value: data ? pantry.length : "—", label: "alapanyag a kamrádban" },
        ]}
        photo={leadPhoto}
        photoAlt={lead && findPhoto(lead.title) ? lead.title : "Tenger gyümölcsei paella serpenyőben"}
        caption={lead && findPhoto(lead.title) ? "A mai első ajánlat" : undefined}
        actions={<a className="ed-button ed-button--light" href="#pantry">Kamra frissítése</a>}
      />
      <div className="ed-wrap ed-body">
        <div className="ed-toolbar">
          <div className="ed-chips" role="group" aria-label="Gyorsszűrők">
            {filters.map(([value, label]) => (
              <button key={value} type="button" className={filter === value ? "active" : ""} aria-pressed={filter === value}
                onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
          {!!data?.categories.length && (
            <div className="ed-chips ed-chips--quiet" role="group" aria-label="Kategóriák">
              <button type="button" className={!category ? "active" : ""} aria-pressed={!category} onClick={() => setCategory("")}>Minden kategória</button>
              {data.categories.map(item => (
                <button key={item.id} type="button" className={category === item.name ? "active" : ""} aria-pressed={category === item.name}
                  onClick={() => setCategory(current => (current === item.name ? "" : item.name))}>{item.name}</button>
              ))}
            </div>
          )}
          <div className="ed-chips ed-mode" role="group" aria-label="Nézet">
            <button type="button" className={mode === "list" ? "active" : ""} aria-pressed={mode === "list"} onClick={() => switchMode("list")}>▦ Lista</button>
            <button type="button" className={mode === "deck" ? "active" : ""} aria-pressed={mode === "deck"} onClick={() => switchMode("deck")} disabled={!data}>♥ Ízlésteszt</button>
          </div>
          <p className="ed-toolbar__count">
            <strong>{list.length}</strong> recept illik a szűrőkhöz{search && <> · keresés: „{search}”</>}
            {!!data?.hiddenByDislikes && <> · <a className="ed-link" href="#profile">{data.hiddenByDislikes} rejtve a kerülendők miatt</a></>}
            {filtered && <button type="button" className="ed-link" onClick={() => { setFilter("all"); setSearch(""); setCategory(""); }}>Szűrők törlése</button>}
          </p>
        </div>
        {loading ? <p role="status" className="ed-loading">Receptek betöltése…</p> : error ? (
          <>
            <EmptyState mark="⌁" title="A konyha most nem válaszol."
              actions={<a className="ed-button" href="#home">Vissza a magazinhoz</a>}>
              <p>A receptek az adatbázisból jönnek. Ha helyben futtatod, nézd meg, hogy a <code>second_chef/.env</code> fájlban be van-e állítva a <code>DATABASE_URL</code> és a <code>TEST_USER_ID</code>.</p>
            </EmptyState>
            <IssueStrip />
          </>
        ) : mode === "deck" ? (
          <SwipeDeck key={`${filter}|${category}|${search}`} recipes={list} onExit={() => switchMode("list")} />
        ) : <>
          <section aria-labelledby="recommended-heading" className="ed-section">
            <div className="ed-section-head">
              <h2 id="recommended-heading">A kamrádhoz és az ízlésedhez illő receptek</h2>
              <p>Az egyezés a meglévő alapanyagok aránya.</p>
            </div>
            {recommended.length ? <RecipeGrid recipes={recommended} lead /> :
              <EmptyState mark="∅" title="Nincs személyes találat ezekkel a szűrőkkel."
                actions={<a className="ed-button" href="#pantry">Alapanyag hozzáadása</a>}>
                <p>Adj hozzá alapanyagot a kamrádhoz, vagy lazíts a kategórián, a keresésen és a szűrőkön.</p>
              </EmptyState>}
          </section>
          <section aria-labelledby="suggestions-heading" className="ed-section">
            <div className="ed-section-head">
              <h2 id="suggestions-heading">Ezek is tetszhetnek</h2>
              <p>További ötletek, a kizárt allergének nélkül.</p>
            </div>
            {suggestions.length ? <RecipeGrid recipes={suggestions} /> : <p className="ed-muted">Nincs további találat a jelenlegi beállításokkal.</p>}
          </section>
        </>}
      </div>
    </>
  );
}

export function FavoritesView() {
  const { favorites, recipes, loading, error, data } = useChef();
  const list = recipes.filter((recipe) => favorites.includes(recipe.id));
  const recommendedIds = new Set(data?.recommendedIds ?? []);
  const starters = recipes.filter(recipe => recommendedIds.has(recipe.id) && !favorites.includes(recipe.id)).slice(0, 3);
  const cover = list.map(recipe => findPhoto(recipe.title)).find(Boolean) ?? fallbackFavorites;
  const quick = list.filter(recipe => recipe.time <= 30).length;
  const cookable = list.filter(recipe => recipe.match >= 50).length;
  return (
    <>
      <ViewOpener
        tone="tomato"
        kicker="Elmentve későbbre"
        title="Kedvencek"
        dek="A szívecskével mentett receptjeid. A kizárt allergének itt sem kerülnek elő."
        stats={[
          { value: favorites.length, label: "mentett recept" },
          { value: data ? quick : "—", label: "30 perc alatt kész" },
          { value: data ? cookable : "—", label: "félig már a kamrádban" },
        ]}
        photo={cover}
        photoAlt={cover === fallbackFavorites ? "Tiramisu kakaóporral" : list[0]?.title ?? "Mentett recept"}
        actions={<a className="ed-button" href="#discover">Receptek felfedezése</a>}
      />
      <div className="ed-wrap ed-body">
        {loading && <p role="status" className="ed-loading">Kedvencek betöltése…</p>}
        {!loading && list.length > 0 && (
          <section className="ed-section" aria-label="Mentett receptek"><RecipeGrid recipes={list} /></section>
        )}
        {!loading && !list.length && (
          <>
            <EmptyState mark="♡" title="Még nincs itt semmi."
              actions={<a className="ed-button" href="#discover">Receptek felfedezése</a>}>
              <p>Egy recept kártyáján vagy a receptlapon a szívecskével mentheted el. A mentés ebben a böngészőben marad.</p>
            </EmptyState>
            {starters.length > 0 && (
              <section className="ed-section" aria-labelledby="starters-heading">
                <div className="ed-section-head">
                  <h2 id="starters-heading">Ezekkel kezdhetnéd</h2>
                  <p>A három legjobban illő recept a kamrád alapján.</p>
                </div>
                <RecipeGrid recipes={starters} />
              </section>
            )}
            {error && <IssueStrip />}
          </>
        )}
      </div>
    </>
  );
}

function RecipeGrid({ recipes, lead = false }: { recipes: Recipe[]; lead?: boolean }) {
  return <div className="ed-grid">
    {recipes.map((recipe, index) => <RecipeCard key={recipe.id} recipe={recipe} feature={lead && index === 0 && recipes.length > 2} />)}
  </div>;
}
