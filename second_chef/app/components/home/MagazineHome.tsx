"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChef } from "../SecondChefProvider";
import {
  issueCover,
  issueFridge,
  issueInsets,
  issueRecipes,
  matchIssue,
  pantryChoices,
  type IssueMatch,
} from "@/app/lib/issue-data";

type ScrollCraftApi = { destroy?: () => void };
declare global {
  interface Window {
    ScrollCraft?: { mount: (root: Element) => ScrollCraftApi };
  }
}

const STORAGE_KEY = "secondchef-issue";
const sampleShelf = ["Tojás", "Paradicsom", "Paprika", "Feta"];
const allergenNames = [
  "Glutén", "Tej", "Tojás", "Földimogyoró", "Diófélék", "Szója", "Hal", "Rákfélék", "Zeller", "Mustár",
  "Szezám", "Szulfitok", "Csillagfürt", "Puhatestűek",
];

const chapters = [
  { id: "hutod", page: 3, title: "Mi van a hűtődben?", dek: "Egy kedd esti polc, őszintén." },
  { id: "kiadasod", page: 6, title: "A te kiadásod", dek: "Pipáld be, ami otthon van, és a szám átíródik." },
  { id: "receptek", page: 10, title: "A hét receptjei", dek: "Nyolc recept, mind ugyanazzal a mércével." },
  { id: "biztonsag", page: 18, title: "Biztonság előbb", dek: "Allergének, étrend, célok." },
  { id: "hatso-borito", page: 22, title: "Hátsó borító", dek: "A te számod, és az ajtó az appba." },
];

const appPages = [
  { route: "discover", label: "Felfedezés" },
  { route: "pantry", label: "Kamrám" },
  { route: "favorites", label: "Kedvencek" },
  { route: "shopping", label: "Bevásárlólista" },
  { route: "profile", label: "Profil" },
];

function jumpTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY, behavior: reduce ? "auto" : "smooth" });
  // Keyboard and screen reader users continue from the chapter they jumped to, not from the contents list.
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

export default function MagazineHome() {
  const { route, setSearch, setFilter } = useChef();
  const root = useRef<HTMLDivElement>(null);
  const [owned, setOwned] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [narrow, setNarrow] = useState<boolean | null>(null);
  /** prefers-reduced-motion: no pinned scroll stretches, the issue reads as an ordinary page. */
  const [reduced, setReduced] = useState(false);
  const [folio, setFolio] = useState("Borító");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (Array.isArray(saved)) setOwned(saved.filter((item): item is string => pantryChoices.includes(item)));
    } catch {
      /* Without storage the issue simply starts empty. */
    }
    setReady(true);
    setNarrow(window.matchMedia("(max-width: 860px)").matches);
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(owned));
    } catch {
      /* The choice stays in memory. */
    }
  }, [owned, ready]);

  // Mount the scroll engine only while the home view is visible, and tear it down on route change.
  useEffect(() => {
    const element = root.current;
    if (route !== "home" || narrow === null || !element) return;
    let api: ScrollCraftApi | undefined;
    let cancelled = false;
    const start = () => {
      if (!cancelled && window.ScrollCraft) api = window.ScrollCraft.mount(element);
    };
    if (window.ScrollCraft) start();
    else {
      let script = document.querySelector<HTMLScriptElement>("script[data-scrollcraft]");
      if (!script) {
        script = document.createElement("script");
        script.src = "/scrollcraft/scrollcraft.js";
        script.dataset.scrollcraft = "";
        document.head.appendChild(script);
      }
      script.addEventListener("load", start, { once: true });
    }
    return () => {
      cancelled = true;
      api?.destroy?.();
    };
  }, [route, narrow, reduced]);

  // The folio in the margin names the chapter on screen, like a printed running head.
  useEffect(() => {
    const element = root.current;
    if (route !== "home" || !element) return;
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (entry.isIntersecting) setFolio((entry.target as HTMLElement).dataset.folio ?? "");
      }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    element.querySelectorAll("[data-folio]").forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [route]);

  const matches = useMemo(() => matchIssue(owned), [owned]);
  const best: IssueMatch | null = owned.length && matches[0].have > 0 ? matches[0] : null;
  const runnersUp = best ? matches.slice(1, 3).filter(match => match.have > 0) : [];

  const toggle = (item: string) =>
    setOwned(current => (current.includes(item) ? current.filter(value => value !== item) : [...current, item]));
  const openInApp = (title: string) => {
    setFilter("all");
    setSearch(title);
    window.location.hash = "discover";
  };
  const missingLine = (match: IssueMatch) =>
    match.missing.length ? `Hiányzik: ${match.missing.join(", ")}` : "Minden hozzávaló megvan otthon.";

  return (
    <div className="mag" ref={root}>
      {/* 1. Borító */}
      <section id="borito" className="mag-cover" data-sc-act="pin" data-sc-span={reduced ? "1" : "1.7"} data-folio="Borító">
        <div className="mag-cover__stage" data-sc-stage>
          <div className="mag-cover__plate" data-sc-parallax="0.7">
            <img src={issueCover.image} alt="Szarvasgombás tagliatelle fekete szarvasgomba-forgácsokkal" fetchPriority="high" />
          </div>
          <div className="mag-cover__shade" aria-hidden="true" />
          <div className="mag-cover__top">
            <p className="mag-cover__issue">Téli szám · 2026 · 59 recept</p>
            <a className="mag-cover__jump" href="#tartalom" onClick={event => { event.preventDefault(); jumpTo("tartalom"); }}>Tartalom ↓</a>
          </div>
          <h1 className="mag-masthead" data-sc-parallax="0.35" aria-label="Second Chef">
            <span>Second</span><span>Chef</span>
          </h1>
          <figure className="mag-inset mag-inset--a" data-sc-parallax="-1.6">
            <img src={issueInsets[0].thumb} alt="Crème brûlée égetett cukorkéreggel" />
          </figure>
          <figure className="mag-inset mag-inset--b" data-sc-parallax="-2.4">
            <img src={issueInsets[1].thumb} alt="Rózsaszínre sült kacsamell meggymártással" />
          </figure>
          <div className="mag-coverlines">
            <p className="mag-coverline-lead">
              <span className="mag-coverline-label">A te számod</span>
              {best ? best.recipe.title : "Még üres. A 6. oldalon te írod meg."}
            </p>
            <p className="mag-coverline-tag">Főzz abból, ami otthon van.</p>
            <ul className="mag-coverline-list">
              <li>Kacsamell meggymártással</li>
              <li>Crème brûlée, üvegszerű kéreggel</li>
              <li>Rizottó, türelemmel</li>
            </ul>
          </div>
          <p className="mag-photo-credit mag-cover__credit">Borítófotó: {issueCover.artist} / Unsplash</p>
        </div>
      </section>

      {/* 2. Tartalom */}
      <section id="tartalom" className="mag-contents" data-folio="Tartalom">
        <div className="mag-wrap mag-contents__grid">
          <div className="mag-contents__intro">
            <p className="mag-kicker">Ebben a számban</p>
            <h2 className="mag-h2">Tartalom</h2>
            <figure className="mag-contents__photo">
              <img src={issueInsets[1].thumb} alt="Kacsamell meggymártással és zellerpürével" loading="lazy" />
              <figcaption className="mag-photo-credit">Kacsamell meggymártással és zellerpürével, az alkalmazásban. Fotó: {issueInsets[1].artist} / Unsplash</figcaption>
            </figure>
            <p className="mag-editor">
              <span>A szerkesztő levele.</span> Ez a szám ötvenkilenc receptről szól, és arról, hogy egyikhez se kelljen
              nagybevásárlás. Kezdd a 6. oldalon: pipáld be, mi van otthon, és a szám a te sorrendedben folytatódik.
            </p>
          </div>
          <ol className="mag-toc" data-sc-in data-sc-stagger="70">
            {chapters.map(chapter => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`} onClick={event => { event.preventDefault(); jumpTo(chapter.id); }}>
                  <span className="mag-toc__page">{chapter.page}</span>
                  <span className="mag-toc__title">{chapter.title}</span>
                  <span className="mag-toc__dek">{chapter.dek}</span>
                </a>
              </li>
            ))}
          </ol>
          <div className="mag-contents__app">
            <p className="mag-kicker">A szám mögött: az alkalmazás</p>
            <ul>
              {appPages.map(page => <li key={page.route}><a href={`#${page.route}`}>{page.label}</a></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Mi van a hűtődben? */}
      <section id="hutod" className="mag-fridge" data-sc-act="flow" data-folio="Mi van a hűtődben?">
        <div className="mag-wrap mag-fridge__grid">
          <div className="mag-fridge__text" data-sc-in>
            <p className="mag-kicker">3. oldal</p>
            <h2 className="mag-h2">Mi van a hűtődben?</h2>
            <p className="mag-lede">Kedd este, hét óra. Négy tojás, néhány paradicsom, egy darab feta a doboz alján.</p>
            <p className="mag-body">
              Ilyenkor a legtöbben rendelnek. A Second Chef a polcodról indul: azt keresi meg, mi készülhet abból,
              ami már otthon van, és csak a hiányzó pár dolgot teszi a bevásárlólistára.
            </p>
          </div>
          <figure className="mag-fridge__media" data-sc-reveal="up" data-sc-reveal-at="0.1 0.5">
            <img src={issueFridge.thumb} alt="Shakshuka serpenyőben, tojással és paradicsommal" loading="lazy" />
            <figcaption className="mag-photo-credit">Tojás, paradicsom, paprika: ebből lesz a shakshuka. Fotó: {issueFridge.artist} / Unsplash</figcaption>
          </figure>
        </div>
      </section>

      {/* 4. A te kiadásod (csúcspont) */}
      <section id="kiadasod" className="mag-peak" data-sc-act={narrow || reduced ? "flow" : "pin"} data-sc-span="3.2" data-folio="A te kiadásod">
        <div className="mag-peak__stage" data-sc-stage>
          <div className="mag-wrap mag-peak__grid">
            <div className="mag-peak__picker">
              <p className="mag-kicker">6. oldal · A te kiadásod</p>
              <h2 className="mag-h2">Pipáld be, mi van otthon.</h2>
              <p className="mag-body">A szám hozzád igazodik: a receptoldalak sorrendje, a borító és a hátsó borító címe is.</p>
              <fieldset className="mag-chips">
                <legend className="sr-only">Otthon lévő alapanyagok</legend>
                {pantryChoices.map(item => (
                  <label key={item} className="mag-chip">
                    <input type="checkbox" checked={owned.includes(item)} onChange={() => toggle(item)} />
                    <span>{item}</span>
                  </label>
                ))}
              </fieldset>
              <p className="mag-peak__note">
                A só, a bors és az olaj alapnak számít.
                {owned.length > 0 && <button type="button" onClick={() => setOwned([])}>Kijelölés törlése</button>}
              </p>
            </div>
            <div className="mag-peak__result" aria-live="polite" data-sc-cue="0 1 0.06 0">
              {best ? (
                <article className="mag-feature">
                  <img src={best.recipe.thumb} alt={best.recipe.title} />
                  <div className="mag-feature__body">
                    <p className="mag-feature__score"><strong>{best.percent}%</strong> egyezés a polcoddal</p>
                    <h3>{best.recipe.title}</h3>
                    <p className="mag-feature__missing">{missingLine(best)}</p>
                    <button type="button" className="mag-button" onClick={() => openInApp(best.recipe.title)}>Megnyitom az appban</button>
                  </div>
                </article>
              ) : (
                <div className="mag-feature mag-feature--empty">
                  <p className="mag-feature__placeholder">Ide kerül a te receptoldalad.</p>
                  <p className="mag-body">Jelölj be néhány alapanyagot, vagy próbáld ki egy tipikus kedd esti polccal.</p>
                  <button type="button" className="mag-button mag-button--light" onClick={() => setOwned(sampleShelf)}>
                    Kipróbálom: {sampleShelf.join(", ").toLocaleLowerCase("hu")}
                  </button>
                  <ul className="mag-feature__ghost" aria-hidden="true">
                    {issueRecipes.slice(0, 3).map(recipe => <li key={recipe.title}><img src={recipe.thumb} alt="" loading="lazy" /></li>)}
                  </ul>
                </div>
              )}
              {runnersUp.length > 0 && (
                <ul className="mag-runners">
                  {runnersUp.map(match => (
                    <li key={match.recipe.title}><strong>{match.percent}%</strong> {match.recipe.title}</li>
                  ))}
                </ul>
              )}
              <p className="mag-honest">
                Bemutató: ez a szám nyolc receptet mutat a 59-ből, és csak a bepipált alapanyagokat számolja.
                Az alkalmazás a kamrád, az allergiáid és a céljaid alapján rangsorol.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. A hét receptjei */}
      <section id="receptek" className="mag-rail" data-sc-act="pan" data-sc-span="4" data-folio="A hét receptjei">
        <div className="mag-rail__stage" data-sc-stage>
          <header className="mag-wrap mag-rail__head">
            <p className="mag-kicker">10. oldal</p>
            <h2 className="mag-h2">A hét receptjei</h2>
            <p className="mag-body">{owned.length ? "A sorrend a bepipált alapanyagaidat követi." : "Nyolc recept a szám adatbázisából."}</p>
          </header>
          <div className="mag-rail__track" data-sc-pan="0">
            {matches.map(match => (
              <article key={match.recipe.title} className="mag-spread">
                <img src={match.recipe.thumb} alt={match.recipe.title} loading="lazy" />
                <div className="mag-spread__body">
                  <p className="mag-spread__meta">{match.recipe.kicker} · {match.recipe.time} perc · {match.recipe.kcal} kcal/adag</p>
                  <h3>{match.recipe.title}</h3>
                  <p className="mag-spread__dek">{match.recipe.dek}</p>
                  {owned.length > 0 && (
                    <p className="mag-spread__match"><strong>{match.percent}%</strong> · {missingLine(match)}</p>
                  )}
                  <button type="button" className="mag-textlink" onClick={() => openInApp(match.recipe.title)}>Recept az appban</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Biztonság előbb */}
      <section id="biztonsag" className="mag-safety" data-sc-act="flow" data-folio="Biztonság előbb">
        <div className="mag-wrap">
          <p className="mag-kicker">18. oldal · Biztonság előbb</p>
          {/* The engine splits this heading into lines itself, so React must not own its child nodes. */}
          <h2 className="mag-safety__title" data-sc-cue="0.08" data-sc-kinetic="lines"
            dangerouslySetInnerHTML={{ __html: "Amit kizársz, az nem kerül elő." }} />
          <div className="mag-safety__cols" data-sc-in data-sc-stagger="90">
            <p><strong>Allergia.</strong> A profilodban megjelölt allergén receptjei kimaradnak a személyes ajánlásokból és az alternatívák közül is.</p>
            <p><strong>Étrend.</strong> A kedvelt kategóriád csak a személyes ajánlásokat szűri, a többi recept is elérhető marad.</p>
            <p><strong>Célok.</strong> Két egyformán passzoló recept közül az kerül előre, amelyik közelebb van a kalória- és fehérjecélodhoz.</p>
          </div>
          <p className="mag-safety__list"><span>A 14 jelölt allergén:</span> {allergenNames.join(" · ")}</p>
        </div>
      </section>

      {/* 7. Hátsó borító */}
      <section id="hatso-borito" className="mag-back" data-sc-act="flow" data-folio="Hátsó borító">
        <div className="mag-wrap">
          <p className="mag-kicker">A te számod</p>
          <h2 className="mag-back__title">{best ? best.recipe.title : "Még üres. Lapozz vissza a 6. oldalra."}</h2>
          <p className="mag-body">Az alkalmazásban vár a teljes szám: 59 recept, a kamrád, a kedvenceid és a bevásárlólistád.</p>
          <a className="mag-button mag-button--light" href="#discover">Nyisd ki a kiadásod</a>
          <footer className="mag-colophon">
            <p>Second Chef · vizsgaremek, 2027 · Deme Zalán János, Kocsis Noel Kristóf, Tóth Kornél</p>
            <p>
              A recept- és tápértékadatok bemutató adatok, nem minősülnek egészségügyi tanácsnak.{" "}
              <a href="/photo-credits.html">Fotók és források (Unsplash)</a>{" · "}
              <a href="#privacy">Adatkezelés és sütik</a>
            </p>
          </footer>
        </div>
      </section>

      <p className="mag-folio" aria-hidden="true">Second Chef · {folio}</p>
    </div>
  );
}
