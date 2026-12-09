"use client";

import { useState } from "react";
import type { Recipe } from "@/app/lib/demo-data";
import { formatNutrient, nutritionRows, recipeDifficulty } from "@/app/lib/recipe-facts";
import { useChef } from "../SecondChefProvider";
import Modal from "../Modal";

function RecipeDetails({ recipe }: { recipe: Recipe }) {
  const { favorites, toggleFavorite, shopping, addShoppingItems, notify, data, ratings, rateRecipe } =
    useChef();
  const myRating = ratings.find(item => item.id === recipe.id)?.liked;
  const feedback = recipe.feedback;
  const votes = feedback ? feedback.likes + feedback.dislikes : 0;
  const [servings, setServings] = useState(recipe.servings);
  const [imageFailed, setImageFailed] = useState(false);
  const [adding, setAdding] = useState(false);
  const factor = servings / recipe.servings;
  const difficulty = recipeDifficulty(recipe.time, recipe.steps?.length ?? 0);
  const nutrition = nutritionRows(recipe, servings);
  const myAllergens = new Set(data?.allergens.filter(item => data.profile.allergyIds.includes(item.id)).map(item => item.name));
  async function addMissing() {
    const missing = recipe.ingredients.filter(
      ([name, , , has]) =>
        !has && !shopping.some((item) => item.name === name && !item.bought),
    );
    if (!missing.length) {
      notify("Ezek már a listán vannak");
      return;
    }
    setAdding(true);
    const added = await addShoppingItems(missing.map(([name, qty, unit]) => ({
      name,
      qty: qty === null ? 'Mennyiség nincs megadva' : `${Number((qty * factor).toFixed(1))} ${unit}`.trim(),
      source: recipe.title,
    })));
    setAdding(false);
    if (added) notify(`${missing.length} tétel a bevásárlólistán`);
  }
  return (
    <div className="recipe-modal-grid grid grid-cols-2 max-[680px]:grid-cols-1">
      <div className="recipe-modal-image min-h-[640px] relative [&_img]:absolute [&_img]:w-full [&_img]:h-full [&_img]:object-cover max-[680px]:min-h-[300px]">
        {recipe.image && !imageFailed ? (
          <img src={recipe.image} alt={recipe.title} onError={() => setImageFailed(true)} />
        ) : (
          <div className="image-wrap placeholder min-h-[300px] h-full grid place-items-center bg-deep text-white font-display text-7xl">
            <span>{recipe.title[0]}</span>
          </div>
        )}
      </div>
      <div className="recipe-modal-copy py-[55px] px-[45px] max-h-[85vh] overflow-auto [&_.eyebrow]:text-sand [&_h2]:font-display [&_h2]:text-[3.6rem] [&_h2]:leading-[.9] [&_h2]:font-normal [&_h2]:mt-3 [&_h2]:mx-0 [&_h2]:mb-5 max-[680px]:py-[35px] max-[680px]:px-5.5 max-[680px]:max-h-none max-[680px]:[&_h2]:text-[2.8rem]">
        <p className="eyebrow uppercase text-[.75rem] tracking-[.18em] font-bold mt-0 mx-0 mb-4.5 [&.dark]:text-sand">
          {recipe.type}
        </p>
        <h2>{recipe.title}</h2>
        <p>{recipe.description}</p>
        <div className="modal-meta flex gap-4.5 [border-block:1px_solid_var(--color-line)] py-4.5 px-0 my-5.5 mx-0 text-[.85rem]">
          <span>◷ Összesen {recipe.time} perc</span>
          <span title="Becslés az elkészítési idő és a lépések száma alapján">◆ {difficulty}</span>
          <span>◉ {recipe.kcal === null ? 'Nincs energiaadat' : `${recipe.kcal} kcal / adag`}</span>
        </div>
        <section className="recipe-allergens" aria-label="Allergének">
          <h3>Allergének</h3>
          {recipe.allergens === undefined ? (
            <p>Ehhez a recepthez nincs allergénadat.</p>
          ) : recipe.allergens.length ? (
            <ul>
              {recipe.allergens.map(name => (
                <li key={name} className={myAllergens.has(name) ? "is-mine" : undefined}>
                  {myAllergens.has(name) ? `⚠ ${name} (a profilodban kizárva)` : name}
                </li>
              ))}
            </ul>
          ) : (
            <p>Az adatbázisban nincs rögzített allergén.</p>
          )}
          <small>Az összetevők allergénadataiból. Keresztszennyeződésre nem adható garancia.</small>
        </section>
        <div className="serving-control flex items-center justify-between bg-aqua py-3.5 px-4.5 rounded-[14px] [&_div]:flex [&_div]:gap-2.5 [&_div]:items-center [&_button]:w-7.5 [&_button]:h-7.5 [&_button]:border-0 [&_button]:bg-white [&_button]:rounded-full [&_button]:cursor-pointer">
          <span>Adagok száma</span>
          <div>
            <button
              aria-label="Adag csökkentése"
              disabled={servings <= 1}
              onClick={() => setServings((value) => Math.max(1, value - 1))}
            >
              −
            </button>
            <strong>{servings}</strong>
            <button
              aria-label="Adag növelése"
              disabled={servings >= 20}
              onClick={() => setServings((value) => Math.min(20, value + 1))}
            >
              +
            </button>
          </div>
        </div>
        <table className="recipe-nutrition">
          <caption>Tápérték</caption>
          <thead>
            <tr><th scope="col"></th><th scope="col">1 adag</th><th scope="col">{servings} adag összesen</th></tr>
          </thead>
          <tbody>
            {nutrition.map(row => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{formatNutrient(row.perServing, row.unit)}</td>
                <td>{formatNutrient(row.total, row.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="ingredients list-none p-0 my-6 mx-0 [&_li]:flex [&_li]:justify-between [&_li]:py-[9px] [&_li]:px-0 [&_li]:[border-bottom:1px_solid_var(--color-line)] [&_li]:text-[.88rem]">
          {recipe.ingredients.map(([name, qty, unit, has]) => (
            <li key={name}>
              <span>
                {has ? "●" : "○"} {name}
              </span>
              <strong>
                {qty === null ? 'Nincs megadva' : Number((qty * factor).toFixed(1))} {unit}
              </strong>
            </li>
          ))}
        </ul>
        <p className="safety-note text-[.76rem] text-[#5f6d70] mt-5 mx-0 mb-0">
          ● szerepel a kamrában · ○ hiányzik. A szükséges mennyiségek nincsenek megadva a recepthez.
        </p>
        <section className="recipe-feedback" aria-labelledby="recipe-feedback-heading">
          <h3 id="recipe-feedback-heading">Mások véleménye</h3>
          {feedback === undefined ? (
            <p>Ehhez a recepthez nincs értékelési adat.</p>
          ) : votes ? (
            <p className="recipe-feedback__score">
              <strong>{Math.round((feedback.likes / votes) * 100)}%</strong> kedvelte
              <span> · {feedback.likes} tetszik, {feedback.dislikes} nem kéri ({votes} értékelés)</span>
            </p>
          ) : (
            <p>Még nincs értékelés.</p>
          )}
          {!!feedback?.reviews.length && (
            <ul className="recipe-feedback__reviews">
              {feedback.reviews.slice(0, 5).map((review, index) => <li key={index}><blockquote>„{review}”</blockquote></li>)}
            </ul>
          )}
          <div className="recipe-feedback__mine" role="group" aria-label="A te értékelésed">
            <span>Neked?</span>
            <button type="button" aria-pressed={myRating === true} className={myRating === true ? "active" : ""}
              onClick={() => rateRecipe(recipe.id, myRating === true ? null : true)}>♥ Tetszik</button>
            <button type="button" aria-pressed={myRating === false} className={myRating === false ? "active" : ""}
              onClick={() => rateRecipe(recipe.id, myRating === false ? null : false)}>✕ Nem kérem</button>
          </div>
        </section>
        {!!recipe.steps?.length && <section className="mt-6"><h3>Elkészítés</h3>
          <ol className="list-decimal pl-5 space-y-3">{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        </section>}
        <div className="modal-actions flex gap-2.5 mt-6 max-[680px]:flex-col">
          <button
            className="pill-button inline-flex items-center justify-center border-0 rounded-full py-[15px] px-[23px] font-bold bg-deep text-cream cursor-pointer [transition:transform_.3s_var(--ease-chef),background_.3s] hover:[transform:translateY(-2px)_scale(1.015)] [&.small]:py-[11px] [&.small]:px-4.5 [&.small]:text-[.86rem] [&.coral]:bg-sand [&.coral:hover]:bg-[#aa5c42] coral"
            onClick={() => void addMissing()}
            disabled={adding}
          >
            {adding ? "Hozzáadás…" : "Hiányzók a listára"}
          </button>
          <button
            className="subtle-button [border:1px_solid_var(--color-line)] bg-cream py-3 px-4.5 rounded-full cursor-pointer font-semibold"
            onClick={() => toggleFavorite(recipe.id)}
          >
            {favorites.includes(recipe.id) ? "♥ Mentve" : "♡ Mentés"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RecipeModal() {
  const { selectedRecipe, setSelectedRecipe } = useChef();
  return (
    <Modal
      open={!!selectedRecipe}
      onClose={() => setSelectedRecipe(null)}
      label={selectedRecipe?.title ?? "Recept"}
    >
      {selectedRecipe && (
        <RecipeDetails key={selectedRecipe.id} recipe={selectedRecipe} />
      )}
    </Modal>
  );
}
