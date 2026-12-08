import type { Recipe } from './demo-data';

export type Difficulty = 'Könnyű' | 'Közepes' | 'Nehéz';

/** Estimated from total time and number of steps; the database has no difficulty field. */
export function recipeDifficulty(time: number, stepCount: number): Difficulty {
  if (time >= 90 || stepCount >= 7) return 'Nehéz';
  if (time <= 30 && stepCount <= 4) return 'Könnyű';
  return 'Közepes';
}

export type NutritionRow = { label: string; unit: string; perServing: number | null; total: number | null };

/** Nutrition per serving (as stored) and for the chosen number of servings. Missing values stay null. */
export function nutritionRows(recipe: Pick<Recipe, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber'>, servings: number): NutritionRow[] {
  const rows: [string, string, number | null | undefined][] = [
    ['Energia', 'kcal', recipe.kcal],
    ['Fehérje', 'g', recipe.protein],
    ['Szénhidrát', 'g', recipe.carbs],
    ['Zsír', 'g', recipe.fat],
    ['Rost', 'g', recipe.fiber],
  ];
  const count = Math.max(1, Math.round(servings));
  return rows.map(([label, unit, value]) => {
    const perServing = typeof value === 'number' && Number.isFinite(value) ? value : null;
    return { label, unit, perServing, total: perServing === null ? null : perServing * count };
  });
}

/** Rounds kcal to whole numbers and grams to one decimal; null becomes "Nincs megadva". */
export function formatNutrient(value: number | null, unit: string) {
  if (value === null) return 'Nincs megadva';
  const rounded = unit === 'kcal' ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded.toLocaleString('hu-HU')} ${unit}`;
}
