"use client";

import type { Recipe } from "@/app/lib/demo-data";
import { useState } from 'react';
import { useChef } from "../SecondChefProvider";

/** A recipe as a magazine page: photo, a rule, the kicker, a serif title. `feature` lays it out across two columns. */
export default function RecipeCard({ recipe, feature = false }: { recipe: Recipe; feature?: boolean }) {
  const { favorites, toggleFavorite, setSelectedRecipe } = useChef();
  const saved = favorites.includes(recipe.id);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageFailed = recipe.image === failedImage;
  return (
    <article
      className={`ed-card${feature ? " ed-card--feature" : ""}`}
      tabIndex={0}
      aria-label={`${recipe.title} recept megnyitása`}
      onClick={() => setSelectedRecipe(recipe)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          setSelectedRecipe(recipe);
        }
      }}
    >
      <button
        className={`ed-card__heart${saved ? " saved" : ""}`}
        aria-label={saved ? "Eltávolítás a kedvencekből" : "Mentés a kedvencekhez"}
        aria-pressed={saved}
        onClick={(event) => {
          event.stopPropagation();
          toggleFavorite(recipe.id);
        }}
      >
        {saved ? "♥" : "♡"}
      </button>
      <div className={`ed-card__image${recipe.image && !imageFailed ? "" : " placeholder"}`}>
        {recipe.image && !imageFailed ? (
          <img src={feature ? recipe.image : recipe.image.replace("w=1600", "w=900")} alt={recipe.title} loading="lazy"
            onError={() => setFailedImage(recipe.image)} />
        ) : (
          <span>{recipe.title.charAt(0)}</span>
        )}
        <div className="ed-card__match">{recipe.match}% a kamrádból</div>
      </div>
      <div className="ed-card__body">
        <p className="ed-meta">
          <span>{recipe.type}</span>
          <span>{recipe.time} perc</span>
        </p>
        <h3>{recipe.title}</h3>
        {feature && recipe.description && <p className="ed-card__dek">{recipe.description}</p>}
        <p className="ed-card__facts">
          <span>{recipe.kcal === null ? 'Nincs energiaadat' : `${recipe.kcal} kcal`}</span>
          <span>{recipe.protein === null ? 'Nincs fehérjeadat' : `${recipe.protein} g fehérje`}</span>
          <span>{recipe.servings} adag</span>
        </p>
        {feature && <span className="ed-card__open" aria-hidden="true">Recept megnyitása →</span>}
      </div>
    </article>
  );
}
