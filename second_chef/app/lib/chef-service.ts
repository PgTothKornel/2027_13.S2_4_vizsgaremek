import { prisma } from './prisma';
import { defaultMacros, type ChefData } from './chef-data';
import { rankRecipes, usesAnyIngredient, type RecommendationCandidate } from './recommendations';
import { expiryStatus, localIsoDate } from './pantry-dates';
import { recipeImageUrl } from './recipe-images';

export function testUserId() {
  const id = Number(process.env.TEST_USER_ID);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('TEST_USER_ID must identify an existing test account');
  return id;
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}
function number(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}
function macros(value: unknown): ChefData['profile']['macros'] {
  return Array.isArray(value) && value.length === 4 && value.every(v => number(v) !== null)
    ? value as ChefData['profile']['macros'] : [...defaultMacros];
}

export async function loadChefData(id: number): Promise<ChefData> {
  return prisma.$transaction(async tx => {
    const user = await tx.fiok.findUnique({
      where: { id },
      select: { id: true, preferencia: true, makrocelok: true,
        huto: { include: { alapanyag: true }, orderBy: { alapanyag_id: 'asc' } },
        allergen_fiok_osszekoto: { select: { allergen_id: true } },
        kerulendo_alapanyag: { select: { alapanyag_id: true }, orderBy: { alapanyag_id: 'asc' } },
        recept_ertekeles: { select: { recept_id: true, tetszik: true } } },
    });
    if (!user) throw new Error('Configured test account does not exist');
    const [rows, categories, allergens, ingredients, ratingCounts, reviews] = await Promise.all([
      tx.recept.findMany({ include: { Kategoria: true,
        recept_alapanyag_osszekoto: { include: { alapanyag: {
          include: { allergen_alapanyag_osszekoto: true } } } } } }),
      tx.kategoria.findMany({ orderBy: { id: 'asc' } }),
      tx.allergenek.findMany({ orderBy: { id: 'asc' } }),
      tx.alapanyag.findMany({ select: { id: true, nev: true }, orderBy: { nev: 'asc' } }),
      // Only counts and review texts: never who rated or wrote them.
      tx.recept_ertekeles.groupBy({ by: ['recept_id', 'tetszik'], _count: { _all: true } }),
      tx.velemeny_receptrol.findMany({ select: { recept_id: true, velemeny: true }, orderBy: [{ recept_id: 'asc' }, { velemeny: 'asc' }] }),
    ]);
    const feedback = new Map<number, { likes: number; dislikes: number; reviews: string[] }>();
    const feedbackFor = (id: number) => {
      let entry = feedback.get(id);
      if (!entry) feedback.set(id, entry = { likes: 0, dislikes: 0, reviews: [] });
      return entry;
    };
    for (const row of ratingCounts) feedbackFor(row.recept_id)[row.tetszik ? 'likes' : 'dislikes'] += row._count._all;
    for (const row of reviews) feedbackFor(row.recept_id).reviews.push(row.velemeny);
    const allergenNames = new Map(allergens.map(item => [item.id, item.nev]));
    const pantry = user.huto.map(item => ({ id: item.alapanyag_id, name: item.alapanyag.nev,
      qty: item.mennyiseg, unit: item.egyseg ?? '', category: item.kategoria ?? 'Egyéb',
      expires: item.lejarat ? item.lejarat.toISOString().slice(0, 10) : null, note: item.megjegyzes ?? '' }));
    const today = localIsoDate();
    const expiringIds = pantry.filter(item => expiryStatus(item, today) === 'soon').map(item => item.id);
    const dislikedIds = user.kerulendo_alapanyag.map(item => item.alapanyag_id);
    const pantryIds = user.huto.filter(item => item.mennyiseg === null || item.mennyiseg > 0)
      .map(item => item.alapanyag_id);
    const pantrySet = new Set(pantryIds);
    const allergyIds = user.allergen_fiok_osszekoto.map(item => item.allergen_id);
    const targets = macros(user.makrocelok);
    const candidates: RecommendationCandidate[] = rows.map(row => {
      const nutrients = object(row.tapanyagok);
      const links = row.recept_alapanyag_osszekoto;
      const protein = number(nutrients.feherje_g);
      const allergenIds = [...new Set(links.flatMap(link =>
        link.alapanyag.allergen_alapanyag_osszekoto.map(item => item.allergen_id)))].sort((a, b) => a - b);
      const image = typeof row.kep === 'string' ? row.kep : object(row.kep).fo_kep;
      const steps = Array.isArray(row.lepesek) ? [...row.lepesek]
        .sort((a, b) => Number(object(a).sorszam ?? 0) - Number(object(b).sorszam ?? 0))
        .map(step => object(step).leiras).filter((step): step is string => typeof step === 'string') : [];
      return {
        id: String(row.id), title: row.nev, type: row.Kategoria.kategoria,
        time: row.ido, servings: Math.max(1, row.adag), description: row.leiras,
        kcal: number(nutrients.kcal), protein, carbs: number(nutrients.szenhidrat_g), fat: number(nutrients.zsir_g),
        fiber: number(nutrients.rost_g),
        image: recipeImageUrl(image, process.env.RECIPE_IMAGE_BASE_URL),
        tags: [...(row.ido <= 30 ? ['quick'] : []), ...(protein !== null && protein >= 30 ? ['high-protein'] : [])],
        match: 0, steps,
        ingredientIds: links.map(link => link.alapanyag_id),
        allergenIds,
        allergens: allergenIds.map(id => allergenNames.get(id)).filter((name): name is string => !!name),
        feedback: feedback.get(row.id) ?? { likes: 0, dislikes: 0, reviews: [] },
        // The join table contains no recipe quantities: never invent amounts.
        ingredients: links.map(link => [link.alapanyag.nev, null, '', pantrySet.has(link.alapanyag_id)]),
      };
    });
    const ranked = rankRecipes(candidates, pantryIds, user.preferencia, allergyIds, targets, { dislikedIds, expiringIds,
      likedRecipeIds: user.recept_ertekeles.filter(row => row.tetszik).map(row => String(row.recept_id)),
      rejectedRecipeIds: user.recept_ertekeles.filter(row => !row.tetszik).map(row => String(row.recept_id)) });
    const allergySet = new Set(allergyIds);
    const dislikedSet = new Set(dislikedIds);
    const hiddenByDislikes = new Set(candidates
      .filter(recipe => !recipe.allergenIds.some(id => allergySet.has(id)) && usesAnyIngredient(recipe, dislikedSet))
      .map(recipe => recipe.id)).size;
    return {
      userId: id,
      profile: { preference: user.preferencia ?? '', allergyIds, dislikedIds, macros: targets },
      pantry,
      categories: categories.map(item => ({ id: item.id, name: item.kategoria })),
      allergens: allergens.map(item => ({ id: item.id, name: item.nev })),
      ingredients: ingredients.map(item => ({ id: item.id, name: item.nev })),
      recipes: ranked.recipes.map(({ ingredientIds: _i, allergenIds: _a, ...recipe }) => recipe),
      recommendedIds: ranked.recommendedIds,
      hiddenByDislikes,
    };
  }, { timeout: 15000 });
}
