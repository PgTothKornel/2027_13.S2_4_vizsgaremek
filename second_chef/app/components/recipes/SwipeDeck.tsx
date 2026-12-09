"use client";

// "Ízlésteszt": one recipe card at a time. Drag or swipe right (tetszik) / left (nem kérem), or use the
// buttons or the arrow keys. One step can be undone. Decisions are saved through rateRecipe (account or browser).
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Recipe } from "@/app/lib/demo-data";
import { useChef } from "../SecondChefProvider";

/** Drag distance (px) that counts as a decision. */
const threshold = 110;

type Decision = { id: string; title: string; liked: boolean; previous: boolean | null };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export default function SwipeDeck({ recipes, onExit }: { recipes: Recipe[]; onExit: () => void }) {
  const { ratings, rateRecipe, setSelectedRecipe, storedInAccount } = useChef();
  const rated = new Map(ratings.map(item => [item.id, item.liked]));
  // Ids decided in this round, in order. The queue is every recipe not rated before this round (or every
  // recipe after "újra"), so ratings that arrive late, e.g. right after sign-in, are still respected.
  const [decidedIds, setDecidedIds] = useState<string[]>([]);
  const [includeRated, setIncludeRated] = useState(false);
  /** The card flying out: already rated, but shown until its animation ends. */
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [last, setLast] = useState<Decision | null>(null);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [tally, setTally] = useState({ liked: 0, rejected: 0 });
  const start = useRef<{ x: number; pointer: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const decided = new Set(decidedIds);
  const queue = recipes.filter(recipe => includeRated || decided.has(recipe.id) || recipe.id === pendingId || !rated.has(recipe.id));
  const remaining = queue.filter(recipe => !decided.has(recipe.id));
  const current = remaining[0];
  const upcoming = remaining[1];
  const index = queue.length - remaining.length;

  function decide(liked: boolean) {
    if (!current || leaving) return;
    setPendingId(current.id);
    rateRecipe(current.id, liked);
    setLast({ id: current.id, title: current.title, liked, previous: rated.get(current.id) ?? null });
    setTally(count => liked ? { ...count, liked: count.liked + 1 } : { ...count, rejected: count.rejected + 1 });
    setAnnouncement(`${liked ? "Tetszik" : "Nem kéred"}: ${current.title}.`);
    const id = current.id;
    const advance = () => { setDecidedIds(list => [...list, id]); setPendingId(null); setLeaving(null); setDrag(0); };
    if (reduced) { advance(); return; }
    setLeaving(liked ? "right" : "left");
    timer.current = window.setTimeout(advance, 220);
  }

  function undo() {
    if (!last || leaving) return;
    rateRecipe(last.id, last.previous);
    setTally(count => last.liked ? { ...count, liked: count.liked - 1 } : { ...count, rejected: count.rejected - 1 });
    setDecidedIds(list => list.filter(id => id !== last.id));
    setAnnouncement(`Visszavonva: ${last.title}.`);
    setLast(null);
  }

  function restart() {
    setIncludeRated(true);
    setDecidedIds([]);
    setLast(null);
    setAnnouncement("Újrakezdve, a már értékelt receptekkel együtt.");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target instanceof HTMLButtonElement && (event.key === "Enter" || event.key === " ")) return;
    if (event.key === "ArrowRight") { event.preventDefault(); decide(true); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); decide(false); }
    else if (event.key === "Backspace" || (event.key.toLowerCase() === "z" && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      undo();
    } else if (event.key === "Enter" && current) { event.preventDefault(); setSelectedRecipe(current); }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (leaving || (event.target instanceof HTMLElement && event.target.closest("button"))) return;
    start.current = { x: event.clientX, pointer: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (start.current?.pointer === event.pointerId) setDrag(event.clientX - start.current.x);
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (start.current?.pointer !== event.pointerId) return;
    start.current = null;
    setDragging(false);
    if (Math.abs(drag) >= threshold) decide(drag > 0);
    else setDrag(0);
  }

  const progress = `${Math.min(index + 1, queue.length)} / ${queue.length}`;
  const offset = leaving === "right" ? "120vw" : leaving === "left" ? "-120vw" : `${drag}px`;
  const tilt = leaving ? (leaving === "right" ? 14 : -14) : drag / 18;
  const lean = Math.max(-1, Math.min(1, drag / threshold));

  return (
    <section className="swipe" aria-labelledby="swipe-heading">
      <div className="ed-section-head">
        <h2 id="swipe-heading">Ízlésteszt</h2>
        <p>
          Húzd jobbra, ami tetszik, balra, amit nem kérsz. Billentyűzettel: → tetszik, ← nem kérem, Backspace visszavonás, Enter a recept.
          {storedInAccount ? " A döntéseid alapján változik az ajánlási sorrend." : " Vendégként a döntéseid ebben a böngészőben maradnak; belépve az ajánlás is tanul belőlük."}
        </p>
      </div>
      <p className="swipe__live" role="status" aria-live="polite">
        {announcement}{" "}
        {current ? `Most: ${current.title}, ${current.type}, ${current.time} perc. ${progress}.` : "Nincs több kártya."}
      </p>
      {current ? (
        <div className="swipe__stage" tabIndex={0} onKeyDown={onKeyDown}
          aria-label="Ízlésteszt kártyák: nyílbillentyűkkel dönthetsz" aria-describedby="swipe-heading">
          {upcoming && (
            <div className="swipe__card swipe__card--next" aria-hidden="true">
              <SwipeCardBody recipe={upcoming} />
            </div>
          )}
          <div
            key={current.id}
            className={`swipe__card${dragging ? " is-dragging" : ""}${leaving ? " is-leaving" : ""}`}
            style={{ transform: `translateX(${offset}) rotate(${tilt}deg)` }}
            role="group"
            aria-roledescription="receptkártya"
            aria-label={current.title}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          >
            <span className="swipe__badge swipe__badge--like" aria-hidden="true" style={{ opacity: Math.max(0, lean) }}>Tetszik</span>
            <span className="swipe__badge swipe__badge--nope" aria-hidden="true" style={{ opacity: Math.max(0, -lean) }}>Nem kérem</span>
            <SwipeCardBody recipe={current} previous={rated.get(current.id)} />
            <button type="button" className="ed-link swipe__open" onClick={() => setSelectedRecipe(current)}>
              Recept részletei
            </button>
          </div>
        </div>
      ) : (
        <div className="swipe__done">
          <p className="swipe__done-mark" aria-hidden="true">✓</p>
          <h3>{queue.length ? "Végigértél a kártyákon." : "Ezeket a recepteket már mind értékelted."}</h3>
          <p className="ed-muted">
            Ebben a körben {tally.liked} recept tetszett, {tally.rejected} nem kell.
            {storedInAccount && " A lista már az új sorrendben vár."}
          </p>
          <div className="swipe__done-actions">
            <button type="button" className="ed-button" onClick={onExit}>Vissza a listához</button>
            {recipes.length > 0 && <button type="button" className="ed-button ed-button--ghost" onClick={restart}>Értékeltek újra</button>}
          </div>
        </div>
      )}
      <div className="swipe__controls">
        <button type="button" className="swipe__button swipe__button--nope" onClick={() => decide(false)} disabled={!current || !!leaving}>
          <span aria-hidden="true">✕</span> Nem kérem
        </button>
        <button type="button" className="swipe__button swipe__button--undo" onClick={undo} disabled={!last || !!leaving}
          aria-label={last ? `Visszavonás: ${last.title}` : "Visszavonás"}>
          <span aria-hidden="true">↶</span> Vissza
        </button>
        <button type="button" className="swipe__button swipe__button--like" onClick={() => decide(true)} disabled={!current || !!leaving}>
          <span aria-hidden="true">♥</span> Tetszik
        </button>
      </div>
      {current && <p className="swipe__progress" aria-hidden="true">{progress}</p>}
    </section>
  );
}

function SwipeCardBody({ recipe, previous }: { recipe: Recipe; previous?: boolean }) {
  const [failed, setFailed] = useState(false);
  const likes = recipe.feedback?.likes ?? 0;
  return (
    <>
      <div className={`swipe__image${recipe.image && !failed ? "" : " placeholder"}`}>
        {recipe.image && !failed
          ? <img src={recipe.image.replace("w=1600", "w=900")} alt="" draggable={false} onError={() => setFailed(true)} />
          : <span aria-hidden="true">{recipe.title.charAt(0)}</span>}
        <span className="ed-card__match">{recipe.match}% a kamrádból</span>
      </div>
      <div className="swipe__body">
        <p className="ed-meta"><span>{recipe.type}</span><span>{recipe.time} perc</span></p>
        <h3>{recipe.title}</h3>
        {recipe.description && <p className="swipe__dek">{recipe.description}</p>}
        <p className="swipe__facts">
          <span>{recipe.kcal === null ? "Nincs energiaadat" : `${recipe.kcal} kcal / adag`}</span>
          {likes > 0 && <span>{likes} felhasználónak tetszett</span>}
          {previous !== undefined && <span className="swipe__previous">Korábban: {previous ? "tetszett" : "nem kérted"}</span>}
        </p>
      </div>
    </>
  );
}
