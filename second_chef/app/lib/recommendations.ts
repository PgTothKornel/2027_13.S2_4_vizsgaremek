import type { Recipe } from './demo-data';

export type RecommendationCandidate = Recipe & {
  ingredientIds: number[];
  allergenIds: number[];
  carbs: number | null;
  fat: number | null;
};

export type RankingOptions = {
  /** Recipes that use any of these ingredients are left out. */
  dislikedIds?: number[];
  /** Pantry items that expire soon: among equally good matches, recipes using more of them come first. */
  expiringIds?: number[];
  /** Recipe ids the user liked in the swipe deck: their category and ingredients count as taste. */
  likedRecipeIds?: string[];
  /** Recipe ids the user does not want: listed last, never recommended; their ingredients count against. */
  rejectedRecipeIds?: string[];
};

/** Share of the recipe's ingredients found in the set (0..1). */
function share(ids: number[], set: Set<number>) {
  return ids.length ? ids.filter(id => set.has(id)).length / ids.length : 0;
}

/** True when the recipe uses at least one of the given ingredients. */
export function usesAnyIngredient(recipe: Pick<RecommendationCandidate, 'ingredientIds'>, ids: Set<number>) {
  return recipe.ingredientIds.some(id => ids.has(id));
}

// Pure ranking: the same input gives the same order, without duplicate recipes.
export function rankRecipes(
  candidates: RecommendationCandidate[],
  pantryIds: number[],
  preference: string | null,
  allergyIds: number[],
  macros: number[],
  options: RankingOptions = {},
) {
  const pantry = new Set(pantryIds);
  const allergies = new Set(allergyIds);
  const disliked = new Set(options.dislikedIds ?? []);
  const expiring = new Set(options.expiringIds ?? []);
  const unique = [...new Map(candidates.map(recipe => [recipe.id, recipe])).values()];
  const likedIds = new Set(options.likedRecipeIds ?? []);
  const rejectedIds = new Set(options.rejectedRecipeIds ?? []);
  const liked = unique.filter(recipe => likedIds.has(recipe.id));
  const likedTypes = new Set(liked.map(recipe => recipe.type));
  const likedIngredients = new Set(liked.flatMap(recipe => recipe.ingredientIds));
  const rejectedIngredients = new Set(unique.filter(recipe => rejectedIds.has(recipe.id)).flatMap(recipe => recipe.ingredientIds));
  const ranked = unique
    .filter(recipe => !recipe.allergenIds.some(id => allergies.has(id)) && !usesAnyIngredient(recipe, disliked))
    .map(recipe => {
      const ids = [...new Set(recipe.ingredientIds)];
      const available = ids.filter(id => pantry.has(id)).length;
      const ratio = ids.length ? available / ids.length : 0;
      const usesExpiring = ids.filter(id => pantry.has(id) && expiring.has(id)).length;
      const rejected = rejectedIds.has(recipe.id);
      // Taste from swipe decisions: same category as a liked recipe, shared ingredients with liked
      // recipes, minus ingredients shared with rejected ones. Rounded so tiny differences still tie.
      const taste = Math.round(((likedTypes.has(recipe.type) ? 1 : 0) +
        share(ids, likedIngredients) - share(ids, rejectedIngredients)) * 100) / 100;
      const preferred = !preference || recipe.type === preference;
      const values = [recipe.kcal, recipe.protein, recipe.carbs, recipe.fat];
      const macroDistance = values.reduce<number>((total, value, index) => {
        const target = macros[index];
        return total + (value !== null && target > 0 ? Math.abs(value - target) / target : 0);
      }, 0);
      return { recipe: { ...recipe, match: Math.round(ratio * 100) }, ratio, available, usesExpiring, rejected, taste, preferred, macroDistance };
    })
    .sort((a, b) => Number(a.rejected) - Number(b.rejected) || b.ratio - a.ratio || b.available - a.available ||
      b.usesExpiring - a.usesExpiring || b.taste - a.taste ||
      Number(b.preferred) - Number(a.preferred) || a.macroDistance - b.macroDistance ||
      Number(a.recipe.id) - Number(b.recipe.id));
  const recommendedIds = ranked
    .filter(item => item.available > 0 && item.preferred && !item.rejected)
    .slice(0, 5).map(item => item.recipe.id);
  return { recipes: ranked.map(item => item.recipe), recommendedIds };
}
