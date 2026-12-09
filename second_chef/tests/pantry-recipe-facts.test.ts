import test from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, expiringItems, expiryLabel, expiryStatus, localIsoDate } from '../app/lib/pantry-dates';
import { formatNutrient, nutritionRows, recipeDifficulty } from '../app/lib/recipe-facts';
import { InputError, readPantryItem, readProfile } from '../app/lib/chef-input';

const today = '2026-12-08';
const item = (name: string, expires: string | null, qty: number | null = 1) => ({ name, expires, qty });

test('days and expiry status are counted in whole calendar days', () => {
  assert.equal(daysUntil('2026-12-08', today), 0);
  assert.equal(daysUntil('2027-01-01', today), 24);
  assert.equal(daysUntil('2026-12-07', today), -1);
  assert.equal(expiryStatus(item('a', '2026-12-07'), today), 'expired');
  assert.equal(expiryStatus(item('a', '2026-12-11'), today), 'soon');
  assert.equal(expiryStatus(item('a', '2026-12-12'), today), 'ok');
  assert.equal(expiryStatus(item('a', null), today), null);
  assert.equal(expiryStatus(item('a', '2026-12-01', 0), today), null, 'used-up items are not reported');
  assert.match(localIsoDate(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test('expiring items list expired and soon items, earliest first', () => {
  const list = expiringItems([item('Tej', '2026-12-10'), item('Sajt', '2026-12-30'), item('Joghurt', '2026-12-06'),
    item('Vaj', null), item('Tojás', '2026-12-09', 0)], today);
  assert.deepEqual(list.map(entry => entry.name), ['Joghurt', 'Tej']);
  assert.equal(expiryLabel('2026-12-06', today), '2 napja lejárt');
  assert.equal(expiryLabel('2026-12-08', today), 'ma lejár');
  assert.equal(expiryLabel('2026-12-09', today), 'holnap lejár');
});

test('difficulty follows total time and step count', () => {
  assert.equal(recipeDifficulty(20, 3), 'Könnyű');
  assert.equal(recipeDifficulty(45, 3), 'Közepes');
  assert.equal(recipeDifficulty(25, 5), 'Közepes');
  assert.equal(recipeDifficulty(120, 2), 'Nehéz');
  assert.equal(recipeDifficulty(30, 8), 'Nehéz');
});

test('nutrition is given per serving and in total; missing values stay missing', () => {
  const rows = nutritionRows({ kcal: 430, protein: 22.5, carbs: null, fat: 10, fiber: undefined }, 3);
  assert.deepEqual(rows.map(row => [row.label, row.perServing, row.total]), [
    ['Energia', 430, 1290], ['Fehérje', 22.5, 67.5], ['Szénhidrát', null, null], ['Zsír', 10, 30], ['Rost', null, null]]);
  assert.equal(formatNutrient(null, 'g'), 'Nincs megadva');
  assert.equal(formatNutrient(1290.4, 'kcal'), `${(1290).toLocaleString('hu-HU')} kcal`);
});

test('pantry input accepts real dates and short notes only', () => {
  const body = { ingredientId: 3, qty: 0, unit: 'g', category: 'Hűtő', expires: '2027-02-28', note: '  felbontva   tegnap ' };
  assert.deepEqual(readPantryItem(body), { ...body, note: 'felbontva tegnap' });
  assert.equal(readPantryItem({ ...body, expires: null }).expires, null);
  for (const expires of ['2027-02-30', '2027-2-1', '1999-12-31', '', 20270101]) {
    assert.throws(() => readPantryItem({ ...body, expires }), InputError, String(expires));
  }
  assert.throws(() => readPantryItem({ ...body, note: 'x'.repeat(161) }), InputError);
  const { expires: _expires, ...legacy } = body;
  assert.throws(() => readPantryItem(legacy), InputError, 'every field is required');
});

test('profile input requires the avoided ingredient list and removes duplicates', () => {
  const profile = readProfile({ preference: '', allergyIds: [2, 2], dislikedIds: [5, 5, 7], macros: [500, 30, 50, 20] });
  assert.deepEqual([profile.allergyIds, profile.dislikedIds], [[2], [5, 7]]);
  assert.throws(() => readProfile({ preference: '', allergyIds: [], macros: [500, 30, 50, 20] }), InputError);
  assert.throws(() => readProfile({ preference: '', allergyIds: [], dislikedIds: [0], macros: [500, 30, 50, 20] }), InputError);
});

test('rating input: true, false or null per recipe, the last entry wins', async () => {
  const { readRatings } = await import('../app/lib/chef-input');
  assert.deepEqual(readRatings({ ratings: [{ recipeId: 3, liked: true }, { recipeId: 4, liked: null }, { recipeId: 3, liked: false }] }),
    [{ recipeId: 4, liked: null }, { recipeId: 3, liked: false }]);
  for (const ratings of [[], [{ recipeId: 0, liked: true }], [{ recipeId: 3, liked: 'igen' }], [{ recipeId: 3 }],
    Array.from({ length: 501 }, (_, i) => ({ recipeId: i + 1, liked: true }))]) {
    assert.throws(() => readRatings({ ratings }), InputError);
  }
});
