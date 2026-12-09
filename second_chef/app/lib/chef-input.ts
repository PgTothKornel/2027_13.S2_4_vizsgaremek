import type { Profile } from './chef-data';
import { categories } from './demo-data';

export class InputError extends Error {}

/** The request needs a signed-in account (answered with 401). */
export class SignInRequiredError extends Error {
  constructor(message = 'Ehhez jelentkezz be: a mentett adatok a fiókodhoz tartoznak.') {
    super(message);
  }
}

export const invalidDataMessage = 'Ellenőrizd a megadott adatokat.';
/** '' = no unit (older items, or no quantity given). */
const pantryUnits = ['', 'db', 'g', 'kg', 'ml', 'csomag'];

function readFields(body: unknown, fields: string[]) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new InputError(invalidDataMessage);
  }

  const hasExpectedFields = fields.every(field => Object.hasOwn(body, field));
  if (!hasExpectedFields || Object.keys(body).length !== fields.length) {
    throw new InputError(invalidDataMessage);
  }

  return body as Record<string, unknown>;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNumberInRange(value: unknown, max: number): value is number {
  return typeof value === 'number' && value >= 0 && value <= max;
}

export function readIngredientId(body: unknown) {
  const { ingredientId } = readFields(body, ['ingredientId']);
  if (!isPositiveInteger(ingredientId)) {
    throw new InputError(invalidDataMessage);
  }

  return ingredientId;
}

export const pantryNoteMaxLength = 160;

/** A calendar date as 'YYYY-MM-DD' between 2000 and 2100, or null. */
function readDate(value: unknown) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new InputError(invalidDataMessage);
  }
  const date = new Date(`${value}T00:00:00Z`);
  const year = date.getUTCFullYear();
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || year < 2000 || year > 2100) {
    throw new InputError('Adj meg egy érvényes lejárati dátumot.');
  }
  return value;
}

export function readPantryItem(body: unknown) {
  const { ingredientId, qty, unit, category, expires, note } =
    readFields(body, ['ingredientId', 'qty', 'unit', 'category', 'expires', 'note']);

  if (!isPositiveInteger(ingredientId) || (qty !== null && !isNumberInRange(qty, 1000000))) {
    throw new InputError(invalidDataMessage);
  }
  if (typeof unit !== 'string' || !pantryUnits.includes(unit)) {
    throw new InputError(invalidDataMessage);
  }
  if (typeof category !== 'string' || !categories.includes(category)) {
    throw new InputError(invalidDataMessage);
  }
  if (typeof note !== 'string') {
    throw new InputError(invalidDataMessage);
  }
  const cleanNote = note.trim().replace(/\s+/g, ' ');
  if (cleanNote.length > pantryNoteMaxLength) {
    throw new InputError(`A megjegyzés legfeljebb ${pantryNoteMaxLength} karakter lehet.`);
  }

  return { ingredientId, qty, unit, category, expires: readDate(expires), note: cleanNote };
}

function isIdList(value: unknown): value is number[] {
  return Array.isArray(value) && value.length <= 100 && value.every(isPositiveInteger);
}

export function readProfile(body: unknown): Profile {
  const { preference, allergyIds, dislikedIds, macros } =
    readFields(body, ['preference', 'allergyIds', 'dislikedIds', 'macros']);

  if (typeof preference !== 'string' || preference.length > 255) {
    throw new InputError(invalidDataMessage);
  }
  if (!isIdList(allergyIds) || !isIdList(dislikedIds)) {
    throw new InputError(invalidDataMessage);
  }
  if (!Array.isArray(macros) || macros.length !== 4) {
    throw new InputError(invalidDataMessage);
  }

  const [kcal, protein, carbs, fat] = macros;
  if (!isNumberInRange(kcal, 20000) || !isNumberInRange(protein, 2000) ||
    !isNumberInRange(carbs, 2000) || !isNumberInRange(fat, 2000)) {
    throw new InputError(invalidDataMessage);
  }

  return { preference, allergyIds: [...new Set(allergyIds)], dislikedIds: [...new Set(dislikedIds)],
    macros: [kcal, protein, carbs, fat] };
}

export const shoppingLimit = 300;
const favoriteLimit = 500;

export type NewShoppingItem = { name: string; qty: string; source: string };

function readText(value: unknown, max: number, required: boolean) {
  if (typeof value !== 'string') {
    throw new InputError(invalidDataMessage);
  }
  const text = value.trim().replace(/\s+/g, ' ');
  if ((required && !text) || text.length > max) {
    throw new InputError(required && !text ? 'Adj meg egy tételt.' : invalidDataMessage);
  }
  return text;
}

function readNewShoppingItem(value: unknown): NewShoppingItem {
  const { name, qty, source } = readFields(value, ['name', 'qty', 'source']);
  return { name: readText(name, 120, true), qty: readText(qty, 60, false), source: readText(source, 255, false) };
}

export function readRecipeId(body: unknown) {
  const { recipeId } = readFields(body, ['recipeId']);
  if (!isPositiveInteger(recipeId)) {
    throw new InputError(invalidDataMessage);
  }
  return recipeId;
}

/** { items: [{ name, qty, source }] }: one to fifty new shopping-list entries. */
export function readShoppingItems(body: unknown) {
  const { items } = readFields(body, ['items']);
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
    throw new InputError(invalidDataMessage);
  }
  return items.map(readNewShoppingItem);
}

export function readShoppingUpdate(body: unknown) {
  const { id, bought } = readFields(body, ['id', 'bought']);
  if (!isPositiveInteger(id) || typeof bought !== 'boolean') {
    throw new InputError(invalidDataMessage);
  }
  return { id, bought };
}

/** { id } removes one entry, { bought: true } removes everything already bought. */
export function readShoppingRemoval(body: unknown): { id: number } | { bought: true } {
  if (body !== null && typeof body === 'object' && Object.hasOwn(body, 'bought')) {
    const { bought } = readFields(body, ['bought']);
    if (bought !== true) {
      throw new InputError(invalidDataMessage);
    }
    return { bought };
  }
  const { id } = readFields(body, ['id']);
  if (!isPositiveInteger(id)) {
    throw new InputError(invalidDataMessage);
  }
  return { id };
}

/**
 * What a visitor saved in the browser before signing in: { favorites: number[], shopping: [...] }.
 * Unknown recipe ids are dropped later; malformed entries make the whole request invalid.
 */
export function readSavedImport(body: unknown) {
  const { favorites, shopping } = readFields(body, ['favorites', 'shopping']);
  if (!Array.isArray(favorites) || favorites.length > favoriteLimit || !favorites.every(isPositiveInteger)) {
    throw new InputError(invalidDataMessage);
  }
  if (!Array.isArray(shopping) || shopping.length > shoppingLimit) {
    throw new InputError(invalidDataMessage);
  }
  const items = shopping.map(item => {
    const { name, qty, source, bought } = readFields(item, ['name', 'qty', 'source', 'bought']);
    if (typeof bought !== 'boolean') {
      throw new InputError(invalidDataMessage);
    }
    return { ...readNewShoppingItem({ name, qty, source }), bought };
  });
  return { favorites: [...new Set(favorites)], shopping: items };
}

export const ratingLimit = 500;

/**
 * { ratings: [{ recipeId, liked }] }: liked is true (tetszik), false (nem kérem) or null (undo).
 * One to five hundred entries; a later entry for the same recipe wins.
 */
export function readRatings(body: unknown) {
  const { ratings } = readFields(body, ['ratings']);
  if (!Array.isArray(ratings) || ratings.length < 1 || ratings.length > ratingLimit) {
    throw new InputError(invalidDataMessage);
  }
  const byRecipe = new Map<number, boolean | null>();
  for (const entry of ratings) {
    const { recipeId, liked } = readFields(entry, ['recipeId', 'liked']);
    if (!isPositiveInteger(recipeId) || (liked !== null && typeof liked !== 'boolean')) {
      throw new InputError(invalidDataMessage);
    }
    byRecipe.delete(recipeId);
    byRecipe.set(recipeId, liked);
  }
  return [...byRecipe].map(([recipeId, liked]) => ({ recipeId, liked }));
}
