"use client";

import type { ReactNode } from "react";
import { useChef } from "../SecondChefProvider";
import { issueRecipes } from "@/app/lib/issue-data";
import type { Recipe } from "@/app/lib/demo-data";

export type OpenerStat = { value: ReactNode; label: string };
type Photo = { image: string; artist: string };

/** Each app view opens like a magazine section: a band with the title, a few real numbers and one photograph. */
export function ViewOpener({
  kicker,
  title,
  dek,
  stats,
  photo,
  photoAlt,
  caption,
  tone = "paper",
  actions,
  dataStatus = true,
  editable = false,
}: {
  kicker: string;
  title: string;
  dek: ReactNode;
  stats: OpenerStat[];
  photo: Photo;
  photoAlt: string;
  caption?: string;
  tone?: "paper" | "teal" | "tomato";
  actions?: ReactNode;
  dataStatus?: boolean;
  /** The view saves to the account: guests who may not edit are told so up front. */
  editable?: boolean;
}) {
  const { error, loading, refresh, data, canEdit } = useChef();
  return (
    <>
      <header className={`ed-opener ed-opener--${tone}`}>
        <div className="ed-opener__text">
          <p className="ed-kicker">{kicker}</p>
          <h1 className="ed-opener__title">{title}</h1>
          <p className="ed-opener__dek">{dek}</p>
          <dl className="ed-stats">
            {stats.map(stat => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
          {actions && <div className="ed-opener__actions">{actions}</div>}
        </div>
        <figure className="ed-opener__media">
          <img src={photo.image} alt={photoAlt} />
          <figcaption>{caption ? `${caption} · ` : ""}Fotó: {photo.artist} / Unsplash</figcaption>
        </figure>
      </header>
      {dataStatus && error && (
        <div className="ed-status" role="status">
          <div className="ed-wrap">
            <p><strong>Nem érjük el az adatbázist.</strong> {error}</p>
            <button type="button" className="ed-link" disabled={loading} onClick={() => void refresh()}>
              {loading ? "Töltés…" : "Újrapróbálás"}
            </button>
          </div>
        </div>
      )}
      {editable && data && !canEdit && (
        <div className="ed-status ed-status--guest" role="note">
          <div className="ed-wrap">
            <p><strong>Vendégként böngészel.</strong> Itt a közös bemutatófiók adatait látod; mentéshez saját fiók kell.</p>
            <a className="ed-link" href="#account">Belépés vagy regisztráció</a>
          </div>
        </div>
      )}
    </>
  );
}

export function EmptyState({
  mark,
  title,
  children,
  actions,
}: {
  mark: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="ed-empty">
      <span className="ed-empty__mark" aria-hidden="true">{mark}</span>
      <div>
        <h2>{title}</h2>
        <div className="ed-empty__body">{children}</div>
        {actions && <div className="ed-empty__actions">{actions}</div>}
      </div>
    </div>
  );
}

/** When the database cannot be reached, the printed issue's recipes keep the page from going blank. They are labelled as such. */
export function IssueStrip({ title = "Addig is: a nyomtatott szám receptjei" }: { title?: string }) {
  return (
    <section className="ed-issue" aria-labelledby="issue-strip-title">
      <div className="ed-section-head">
        <h2 id="issue-strip-title">{title}</h2>
        <a className="ed-link" href="#home">A szám a kezdőlapon</a>
      </div>
      <ul className="ed-issue__list">
        {issueRecipes.slice(0, 4).map(recipe => (
          <li key={recipe.title}>
            <a href="#home">
              <img src={recipe.thumb} alt="" loading="lazy" />
              <span className="ed-meta">{recipe.kicker} · {recipe.time} perc</span>
              <strong>{recipe.title}</strong>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A compact recipe line for side columns: thumbnail, title, match. Opens the recipe sheet. */
export function RecipeLine({ recipe, note }: { recipe: Recipe; note?: string }) {
  const { setSelectedRecipe } = useChef();
  return (
    <li>
      <button type="button" className="ed-line" onClick={() => setSelectedRecipe(recipe)}>
        {recipe.image ? <img src={recipe.image.replace("w=1600", "w=300")} alt="" loading="lazy" /> : <span className="ed-line__ph" aria-hidden="true">{recipe.title[0]}</span>}
        <span className="ed-line__text">
          <strong>{recipe.title}</strong>
          <small>{note ?? `${recipe.match}% a kamrádból · ${recipe.time} perc`}</small>
        </span>
      </button>
    </li>
  );
}

export function SideBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ed-side">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
