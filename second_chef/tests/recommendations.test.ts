import test from 'node:test';
import assert from 'node:assert/strict';
import { rankRecipes, type RecommendationCandidate } from '../app/lib/recommendations';

function recipe(id: number, ingredientIds: number[], extra: Partial<RecommendationCandidate> = {}): RecommendationCandidate {
  return { id: String(id), title: `Recept ${id}`, type: 'Leves', time: 20, kcal: 550, protein: 35,
    carbs: 55, fat: 20, match: 0, image: null, tags: [], servings: 2, ingredients: [], description: '',
    ingredientIds, allergenIds: [], ...extra };
}
const targets = [550, 35, 55, 20];

test('higher pantry coverage ranks first; match is a real percentage', () => {
  const result = rankRecipes([recipe(1, [1, 2, 3]), recipe(2, [1, 2])], [1, 2], 'Leves', [], targets);
  assert.deepEqual(result.recommendedIds, ['2', '1']);
  assert.deepEqual(result.recipes.map(r => r.match), [100, 67]);
});
test('allergens exclude recipes from both recommendations and alternatives', () => {
  const result = rankRecipes([recipe(1, [1], { allergenIds: [7] }), recipe(2, [9], { type: 'Főétel', allergenIds: [7] }), recipe(3, [2])], [1], 'Leves', [7], targets);
  assert.deepEqual(result.recipes.map(r => r.id), ['3']);
  assert.deepEqual(result.recommendedIds, []);
});
test('empty pantry returns no personal matches but retains alternatives', () => {
  const result = rankRecipes([recipe(1, [1]), recipe(2, [])], [], null, [], targets);
  assert.equal(result.recommendedIds.length, 0);
  assert.equal(result.recipes.length, 2);
  assert.ok(result.recipes.every(r => r.match === 0));
});
test('preferred category is required only for the personal group', () => {
  const result = rankRecipes([recipe(1, [1], { type: 'Desszert' }), recipe(2, [1])], [1], 'Leves', [], targets);
  assert.deepEqual(result.recommendedIds, ['2']);
  assert.equal(result.recipes.length, 2);
});
test('at most five personal matches, all remaining recipes are retained once', () => {
  const candidates = Array.from({ length: 9 }, (_, i) => recipe(i + 1, [1]));
  const result = rankRecipes([...candidates, candidates[0]], [1], null, [], targets);
  assert.equal(result.recommendedIds.length, 5);
  assert.equal(result.recipes.length, 9);
  assert.equal(new Set(result.recipes.map(r => r.id)).size, 9);
});
test('macro targets break equal pantry matches deterministically', () => {
  const candidates = [recipe(1, [1], { kcal: 1000 }), recipe(2, [1])];
  const result = rankRecipes(candidates, [1], null, [], targets);
  assert.deepEqual(result.recommendedIds, ['2', '1']);
  assert.deepEqual(result, rankRecipes(candidates, [1], null, [], targets));
});
test('unknown nutrition and zero targets remain finite and usable', () => {
  const result = rankRecipes([recipe(1, [1], { kcal: null, protein: null, fat: null, carbs: null })], [1], null, [], [0, 0, 0, 0]);
  assert.deepEqual(result.recommendedIds, ['1']);
});
test('empty catalog and complete allergy exclusion return empty groups', () => {
  assert.deepEqual(rankRecipes([], [], null, [], targets), { recipes: [], recommendedIds: [] });
  assert.deepEqual(rankRecipes([recipe(1, [1], { allergenIds: [2] })], [1], null, [2], targets), { recipes: [], recommendedIds: [] });
});
test('disliked ingredients exclude recipes; no option keeps the old result', () => {
  const candidates = [recipe(1, [1, 5]), recipe(2, [1]), recipe(3, [2])];
  const result = rankRecipes(candidates, [1], null, [], targets, { dislikedIds: [5] });
  assert.deepEqual(result.recipes.map(r => r.id), ['2', '3']);
  assert.deepEqual(rankRecipes(candidates, [1], null, [], targets),
    rankRecipes(candidates, [1], null, [], targets, {}));
});
test('recipes using soon-expiring pantry items win ties, after coverage', () => {
  const candidates = [recipe(1, [1, 2]), recipe(2, [1, 3]), recipe(3, [4])];
  const result = rankRecipes(candidates, [1, 2, 3], null, [], targets, { expiringIds: [3] });
  assert.deepEqual(result.recipes.map(r => r.id), ['2', '1', '3']);
  // Expiring items never outrank better coverage.
  const coverage = rankRecipes([recipe(1, [1, 2]), recipe(2, [3, 9])], [1, 2, 3], null, [], targets, { expiringIds: [3] });
  assert.deepEqual(coverage.recipes.map(r => r.id), ['1', '2']);
});
test('rejected recipes go last and are never recommended', () => {
  const candidates = [recipe(1, [1]), recipe(2, [1, 2]), recipe(3, [9])];
  const result = rankRecipes(candidates, [1, 2], null, [], targets, { rejectedRecipeIds: ['2'] });
  assert.deepEqual(result.recipes.map(r => r.id), ['1', '3', '2']);
  assert.deepEqual(result.recommendedIds, ['1']);
});
test('liked recipes pull similar ones forward among equal pantry matches', () => {
  const candidates = [recipe(1, [5, 6], { type: 'Desszert' }), recipe(2, [7, 8], { type: 'Leves' }),
    recipe(3, [5, 9], { type: 'Főétel' }), recipe(4, [7, 9], { type: 'Főétel' })];
  const plain = rankRecipes(candidates, [], null, [], targets);
  assert.deepEqual(plain.recipes.map(r => r.id), ['1', '2', '3', '4']);
  const tasted = rankRecipes(candidates, [], null, [], targets, { likedRecipeIds: ['2'], rejectedRecipeIds: ['1'] });
  // 2 is liked itself; 4 shares an ingredient with it; 3 shares one with the rejected 1, which is last.
  assert.deepEqual(tasted.recipes.map(r => r.id), ['2', '4', '3', '1']);
  // Taste never beats better pantry coverage.
  const covered = rankRecipes(candidates, [9], null, [], targets, { likedRecipeIds: ['2'] });
  assert.deepEqual(covered.recipes.slice(0, 2).map(r => r.id), ['4', '3']);
});
