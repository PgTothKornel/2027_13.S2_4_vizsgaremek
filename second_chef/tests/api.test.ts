// Integration tests: real HTTP requests to the Express API over an in-memory database (see helpers/api-server.ts).

/*
import { after, before, describe, test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { sessionFrom, startTestApi, type TestApi } from './helpers/api-server';

let api: TestApi | null = null;
const demo = { email: 'kovacs.anna@example.hu', password: 'SecondChef2027' };
const pantryItem = (ingredientId: number) => ({ ingredientId, qty: 250, unit: 'g', category: 'Hűtő', expires: null, note: '' });

function ready(t: TestContext): TestApi | null {
  if (!api) t.skip('PGlite is not installed: run npm install in the repository root to enable the API tests.');
  return api;
}

async function register(email: string, password = 'Fuszerkert42') {
  const response = await api!.call('/api/chef/auth/register', { method: 'POST', body: { email, password } });
  return { ...response, cookie: sessionFrom(response.setCookie) };
}

describe('chef API', { concurrency: false }, () => {
  before(async () => { api = await startTestApi(); });
  after(async () => { await api?.close(); });

  test('registration creates an account with a database-assigned id and signs it in', async t => {
    if (!ready(t)) return;
    const created = await register('Uj.Felhasznalo@Example.HU');
    assert.equal(created.status, 201);
    assert.equal(created.body.email, 'uj.felhasznalo@example.hu');
    assert.ok(created.cookie, 'session cookie is set');
    assert.match(created.setCookie.join(';'), /HttpOnly/i);

    const [row] = await api!.query(`SELECT id, password FROM fiok WHERE email = 'uj.felhasznalo@example.hu'`);
    assert.equal(row.id, 5, 'the next id after the four seed accounts');
    assert.match(row.password, /^\$2b\$12\$/, 'the password is stored as a bcrypt hash');

    const data = await api!.call('/api/chef', { cookie: created.cookie });
    assert.equal(data.status, 200);
    assert.deepEqual(data.body.account, { email: 'uj.felhasznalo@example.hu', demo: false });
    assert.equal(data.body.userId, 5);
    assert.deepEqual(data.body.pantry, [], 'a new account starts with an empty pantry');
  });

  test('an e-mail address can be registered only once, whatever its case', async t => {
    if (!ready(t)) return;
    const duplicate = await register('UJ.FELHASZNALO@example.hu');
    assert.equal(duplicate.status, 400);
    assert.match(duplicate.body.error, /már van fiók/);
  });

  test('simultaneous registrations get distinct ids, and the same address wins only once', async t => {
    if (!ready(t)) return;
    const different = await Promise.all(['par1@example.hu', 'par2@example.hu', 'par3@example.hu'].map(email => register(email)));
    assert.deepEqual(different.map(r => r.status), [201, 201, 201]);
    const ids = await api!.query(`SELECT id FROM fiok WHERE email LIKE 'par_@example.hu'`);
    assert.equal(new Set(ids.map(r => r.id)).size, 3);

    const same = await Promise.all([1, 2, 3].map(() => register('verseny@example.hu')));
    assert.deepEqual(same.map(r => r.status).sort(), [201, 400, 400]);
    const rows = await api!.query(`SELECT id FROM fiok WHERE lower(email) = 'verseny@example.hu'`);
    assert.equal(rows.length, 1);
  });

  test('registration enforces the password rules on the server', async t => {
    if (!ready(t)) return;
    assert.equal((await register('rovid@example.hu', 'Rovidke12')).status, 400);
    assert.equal((await register('betuk@example.hu', 'csakbetukvannak')).status, 400);
    assert.equal((await api!.query(`SELECT 1 FROM fiok WHERE email IN ('rovid@example.hu', 'betuk@example.hu')`)).length, 0);
  });

  test('login accepts the demo account and gives one message for a wrong password or unknown address', async t => {
    if (!ready(t)) return;
    const ok = await api!.call('/api/chef/auth/login', { method: 'POST', body: demo });
    assert.equal(ok.status, 200);
    assert.ok(sessionFrom(ok.setCookie));

    const wrong = await api!.call('/api/chef/auth/login', { method: 'POST', body: { ...demo, password: 'rossz-jelszo-1' } });
    const unknown = await api!.call('/api/chef/auth/login', { method: 'POST', body: { email: 'nincs@example.hu', password: 'Fuszerkert42' } });
    assert.equal(wrong.status, 400);
    assert.equal(unknown.status, 400);
    assert.equal(wrong.body.error, unknown.body.error);
    assert.equal(sessionFrom(wrong.setCookie), undefined);
  });

  test('five failed logins lock the address, even for the right password', async t => {
    if (!ready(t)) return;
    await register('zarolas@example.hu', 'Helyes12345');
    for (let i = 0; i < 5; i++) {
      await api!.call('/api/chef/auth/login', { method: 'POST', body: { email: 'zarolas@example.hu', password: `rossz${i}abc` } });
    }
    const locked = await api!.call('/api/chef/auth/login', { method: 'POST', body: { email: 'zarolas@example.hu', password: 'Helyes12345' } });
    assert.equal(locked.status, 400);
    assert.match(locked.body.error, /Túl sok/);
  });

  test('a forged session cookie is ignored and cleared', async t => {
    if (!ready(t)) return;
    const forged = await api!.call('/api/chef', { cookie: `sc_session=2.${Date.now() + 60_000}.hamis-alairas` });
    assert.equal(forged.status, 200);
    assert.equal(forged.body.account, null);
    assert.equal(forged.body.userId, 1, 'falls back to the shared test account');
    assert.match(forged.setCookie.join(';'), /sc_session=;.*Max-Age=0/);
  });

  test('pantry changes stay inside the signed-in account', async t => {
    if (!ready(t)) return;
    const anna = sessionFrom((await api!.call('/api/chef/auth/login', { method: 'POST', body: demo })).setCookie);
    const other = (await register('kamra@example.hu')).cookie;
    const ingredient = 30;

    assert.equal((await api!.call('/api/chef/pantry', { method: 'POST', body: pantryItem(ingredient), cookie: other })).status, 200);
    const mine = await api!.call('/api/chef', { cookie: other });
    assert.deepEqual(mine.body.pantry.map((item: { id: number }) => item.id), [ingredient]);
    assert.equal(mine.body.pantry[0].qty, 250);

    const annas = await api!.call('/api/chef', { cookie: anna });
    assert.ok(!annas.body.pantry.some((item: { id: number }) => item.id === ingredient), 'another account does not see it');

    assert.equal((await api!.call('/api/chef/pantry', { method: 'DELETE', body: { ingredientId: ingredient }, cookie: other })).status, 200);
    assert.deepEqual((await api!.call('/api/chef', { cookie: other })).body.pantry, []);
  });

  test('the profile is saved to the signed-in account only', async t => {
    if (!ready(t)) return;
    const cookie = (await register('profil@example.hu')).cookie;
    const profile = { preference: 'Leves', allergyIds: [1, 2], dislikedIds: [], macros: [2000, 120, 200, 60] };
    assert.equal((await api!.call('/api/chef/profile', { method: 'PATCH', body: profile, cookie })).status, 200);

    const saved = (await api!.call('/api/chef', { cookie })).body.profile;
    assert.deepEqual(saved, profile);
    const shared = (await api!.call('/api/chef')).body.profile;
    assert.notDeepEqual(shared, profile, 'the shared test account is unchanged');

    const unknownCategory = await api!.call('/api/chef/profile', { method: 'PATCH', body: { ...profile, preference: 'Nincs ilyen' }, cookie });
    assert.equal(unknownCategory.status, 400);
  });

  test('logout clears the session cookie', async t => {
    if (!ready(t)) return;
    const response = await api!.call('/api/chef/auth/logout', { method: 'POST' });
    assert.equal(response.status, 200);
    assert.match(response.setCookie.join(';'), /sc_session=;.*Max-Age=0/);
  });

  test('requests from another site are refused', async t => {
    if (!ready(t)) return;
    const crossSite = await api!.call('/api/chef/auth/login', { method: 'POST', body: demo, origin: 'https://masik-oldal.example' });
    assert.equal(crossSite.status, 400);
    assert.equal(sessionFrom(crossSite.setCookie), undefined);
    const crossLogout = await api!.call('/api/chef/auth/logout', { method: 'POST', origin: 'https://masik-oldal.example' });
    assert.equal(crossLogout.status, 400);
  });

  test('guests may browse but not save, unless GUEST_CAN_EDIT is on', async t => {
    if (!ready(t)) return;
    const guest = await api!.call('/api/chef');
    assert.equal(guest.body.saved, null);
    assert.equal(guest.body.guestCanEdit, false);

    const refused = await api!.call('/api/chef/pantry', { method: 'POST', body: pantryItem(31) });
    assert.equal(refused.status, 401);
    assert.equal(refused.body.signIn, true);
    assert.equal((await api!.call('/api/chef/profile', {
      method: 'PATCH', body: { preference: '', allergyIds: [], dislikedIds: [], macros: [500, 30, 50, 20] },
    })).status, 401);
    assert.equal((await api!.query('SELECT 1 FROM huto WHERE profil_id = 1 AND alapanyag_id = 31')).length, 0);

    process.env.GUEST_CAN_EDIT = '1';
    try {
      assert.equal((await api!.call('/api/chef')).body.guestCanEdit, true);
      assert.equal((await api!.call('/api/chef/pantry', { method: 'POST', body: pantryItem(31) })).status, 200);
      assert.equal((await api!.query('SELECT 1 FROM huto WHERE profil_id = 1 AND alapanyag_id = 31')).length, 1);
    } finally {
      delete process.env.GUEST_CAN_EDIT;
    }
  });

  test('favourites are saved to the account and stay apart between accounts', async t => {
    if (!ready(t)) return;
    const mine = (await register('kedvencek@example.hu')).cookie;
    const other = (await register('masik.kedvencek@example.hu')).cookie;

    assert.equal((await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 3 }, cookie: mine })).status, 200);
    assert.equal((await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 7 }, cookie: mine })).status, 200);
    assert.equal((await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 3 }, cookie: mine })).status, 200,
      'saving twice is harmless');
    assert.deepEqual((await api!.call('/api/chef', { cookie: mine })).body.saved.favorites, ['3', '7']);
    assert.deepEqual((await api!.call('/api/chef', { cookie: other })).body.saved.favorites, []);

    assert.equal((await api!.call('/api/chef/favorites', { method: 'DELETE', body: { recipeId: 3 }, cookie: other })).status, 200);
    assert.deepEqual((await api!.call('/api/chef', { cookie: mine })).body.saved.favorites, ['3', '7'],
      'another account cannot remove them');
    assert.equal((await api!.call('/api/chef/favorites', { method: 'DELETE', body: { recipeId: 3 }, cookie: mine })).status, 200);
    assert.deepEqual((await api!.call('/api/chef', { cookie: mine })).body.saved.favorites, ['7']);

    assert.equal((await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 99999 }, cookie: mine })).status, 400);
    assert.equal((await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 3 } })).status, 401,
      'guests keep favourites in the browser');
  });

  test('the shopping list is saved to the account and stays apart between accounts', async t => {
    if (!ready(t)) return;
    const mine = (await register('lista@example.hu')).cookie;
    const other = (await register('masik.lista@example.hu')).cookie;

    const added = await api!.call('/api/chef/shopping', { method: 'POST', cookie: mine, body: { items: [
      { name: 'Salotta', qty: '2 db', source: '' },
      { name: '  Vaj  ', qty: '', source: 'Beurre blanc' },
    ] } });
    assert.equal(added.status, 201);
    assert.deepEqual(added.body.items.map((item: { name: string; source: string }) => [item.name, item.source]),
      [['Salotta', ''], ['Vaj', 'Beurre blanc']]);
    const [salotta, vaj] = added.body.items as { id: number }[];

    assert.equal((await api!.call('/api/chef/shopping', { method: 'PATCH', body: { id: salotta.id, bought: true }, cookie: other })).status, 400,
      'another account cannot tick it');
    assert.equal((await api!.call('/api/chef/shopping', { method: 'DELETE', body: { id: vaj.id }, cookie: other })).status, 200);
    assert.equal((await api!.call('/api/chef', { cookie: mine })).body.saved.shopping.length, 2, '…nor delete it');

    assert.equal((await api!.call('/api/chef/shopping', { method: 'PATCH', body: { id: salotta.id, bought: true }, cookie: mine })).status, 200);
    const cleared = await api!.call('/api/chef/shopping', { method: 'DELETE', body: { bought: true }, cookie: mine });
    assert.equal(cleared.body.removed, 1);
    const left = (await api!.call('/api/chef', { cookie: mine })).body.saved.shopping;
    assert.deepEqual(left.map((item: { name: string; bought: boolean }) => [item.name, item.bought]), [['Vaj', false]]);
    assert.deepEqual((await api!.call('/api/chef', { cookie: other })).body.saved.shopping, []);

    assert.equal((await api!.call('/api/chef/shopping', { method: 'POST', cookie: mine, body: { items: [{ name: ' ', qty: '', source: '' }] } })).status, 400);
    assert.equal((await api!.call('/api/chef/shopping', { method: 'POST', body: { items: [{ name: 'Tej', qty: '', source: '' }] } })).status, 401);
  });

  test('what a guest saved in the browser moves into the account on sign-in, without duplicates', async t => {
    if (!ready(t)) return;
    const cookie = (await register('atemeles@example.hu')).cookie;
    await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 2 }, cookie });
    await api!.call('/api/chef/shopping', { method: 'POST', cookie, body: { items: [{ name: 'Citrom', qty: '1 db', source: '' }] } });

    const imported = await api!.call('/api/chef/saved/import', { method: 'POST', cookie, body: {
      favorites: [2, 5, 99999],
      shopping: [
        { name: 'citrom', qty: '2 db', source: '', bought: false },
        { name: 'Bazsalikom', qty: '1 csokor', source: 'Pesto', bought: false },
        { name: 'Liszt', qty: '', source: '', bought: true },
      ],
    } });
    assert.equal(imported.status, 200);
    assert.deepEqual(imported.body.favorites, ['2', '5'], 'known recipes only, no duplicates');
    assert.deepEqual(imported.body.shopping.map((item: { name: string }) => item.name), ['Citrom', 'Bazsalikom', 'Liszt'],
      'an open item already on the list is not added twice');

    const malformed = await api!.call('/api/chef/saved/import', { method: 'POST', cookie, body: { favorites: ['x'], shopping: [] } });
    assert.equal(malformed.status, 400);
  });
test('a pantry item can be edited, marked as used up and given an expiry date and note', async t => {
    if (!ready(t)) return;
    const cookie = (await register('lejarat@example.hu')).cookie;
    const post = (body: object) => api!.call('/api/chef/pantry', { method: 'POST', body, cookie });
    assert.equal((await post(pantryItem(30))).status, 200);

    const edited = { ...pantryItem(30), qty: 1, unit: 'kg', expires: '2030-01-31', note: '  felbontva ' };
    assert.equal((await post(edited)).status, 200);
    let item = (await api!.call('/api/chef', { cookie })).body.pantry[0];
    assert.deepEqual([item.qty, item.unit, item.expires, item.note], [1, 'kg', '2030-01-31', 'felbontva']);

    assert.equal((await post({ ...edited, qty: 0 })).status, 200);
    const data = (await api!.call('/api/chef', { cookie })).body;
    item = data.pantry[0];
    assert.equal(item.qty, 0, 'a used-up item stays on the list');
    const name = item.name as string;
    assert.ok(data.recipes.every((recipe: { ingredients: [string, null, string, boolean][] }) =>
      recipe.ingredients.every(([ingredient, , , has]) => ingredient !== name || !has)), 'a used-up item does not count as available');

    assert.equal((await post({ ...edited, expires: '2030-02-30' })).status, 400);
    assert.equal((await post({ ...edited, note: 'x'.repeat(161) })).status, 400);
    const { note: _note, ...withoutNote } = edited;
    assert.equal((await post(withoutNote)).status, 400);
  });

  test('avoided ingredients hide recipes and are counted', async t => {
    if (!ready(t)) return;
    const cookie = (await register('kerulendo@example.hu')).cookie;
    const before = (await api!.call('/api/chef', { cookie })).body;
    assert.equal(before.hiddenByDislikes, 0);
    const name = before.recipes[0].ingredients[0][0] as string;
    const ingredient = before.ingredients.find((item: { name: string }) => item.name === name);
    const using = (recipes: { ingredients: [string][] }[]) => recipes.filter(recipe => recipe.ingredients.some(([n]) => n === name)).length;
    const count = using(before.recipes);
    assert.ok(count > 0);

    const profile = { ...before.profile, dislikedIds: [ingredient.id] };
    assert.equal((await api!.call('/api/chef/profile', { method: 'PATCH', body: profile, cookie })).status, 200);
    const after = (await api!.call('/api/chef', { cookie })).body;
    assert.deepEqual(after.profile.dislikedIds, [ingredient.id]);
    assert.equal(using(after.recipes), 0);
    assert.equal(after.hiddenByDislikes, count);
    assert.equal(after.recipes.length, before.recipes.length - count);

    const unknown = await api!.call('/api/chef/profile', { method: 'PATCH', body: { ...profile, dislikedIds: [999999] }, cookie });
    assert.equal(unknown.status, 400);
  });

  test('recipes carry allergen names and full nutrition', async t => {
    if (!ready(t)) return;
    const { recipes } = (await api!.call('/api/chef')).body;
    assert.ok(recipes.every((recipe: { allergens: unknown }) => Array.isArray(recipe.allergens)));
    assert.ok(recipes.some((recipe: { allergens: string[] }) => recipe.allergens.length > 0));
    assert.ok(recipes.some((recipe: { carbs: number | null; fat: number | null }) => recipe.carbs !== null && recipe.fat !== null));
    assert.ok(recipes.every((recipe: object) => !('ingredientIds' in recipe) && !('allergenIds' in recipe)));
  });

  test('recipe feedback shows counts and review texts without account data', async t => {
    if (!ready(t)) return;
    const response = await api!.call('/api/chef');
    const curry = response.body.recipes.find((recipe: { id: string }) => recipe.id === '7');
    assert.deepEqual([curry.feedback.likes, curry.feedback.dislikes], [2, 1]);
    assert.equal(curry.feedback.reviews.length, 1);
    assert.ok(response.body.recipes.every((recipe: { feedback: object }) =>
      Object.keys(recipe.feedback).sort().join() === 'dislikes,likes,reviews'));
    const text = JSON.stringify(response.body.recipes);
    assert.ok(!/fiok_id|@example\.hu|"email"/.test(text), 'no account ids or e-mail addresses');
  });

  test('swipe ratings are saved per account, can be changed or undone, and reorder the recipes', async t => {
    if (!ready(t)) return;
    const rate = (ratings: object[], cookie?: string) => api!.call('/api/chef/ratings', { method: 'POST', body: { ratings }, cookie });
    assert.equal((await rate([{ recipeId: 1, liked: true }])).status, 401, 'guests keep ratings in the browser');

    const cookie = (await register('izles@example.hu')).cookie;
    const before = (await api!.call('/api/chef', { cookie })).body;
    assert.deepEqual(before.saved.ratings, []);
    const first = before.recipes[0].id as string;

    const saved = await rate([{ recipeId: Number(first), liked: false }, { recipeId: 7, liked: true }, { recipeId: 999999, liked: true }], cookie);
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.ratings.map((r: { id: string; liked: boolean }) => [r.id, r.liked]).sort(),
      [[first, false], ['7', true]].sort(), 'unknown recipes are skipped');

    const after = (await api!.call('/api/chef', { cookie })).body;
    assert.equal(after.recipes.at(-1).id, first, 'a rejected recipe moves to the end');
    assert.ok(!after.recommendedIds.includes(first));
    assert.notDeepEqual(after.recipes.map((r: { id: string }) => r.id), before.recipes.map((r: { id: string }) => r.id));

    await rate([{ recipeId: 7, liked: false }], cookie);
    await rate([{ recipeId: Number(first), liked: null }], cookie);
    const changed = (await api!.call('/api/chef', { cookie })).body.saved.ratings;
    assert.deepEqual(changed, [{ id: '7', liked: false }], 'overwritten and undone');

    const other = (await register('masik-izles@example.hu')).cookie;
    assert.deepEqual((await api!.call('/api/chef', { cookie: other })).body.saved.ratings, [], 'another account sees none');
    assert.equal((await rate([{ recipeId: 7, liked: 'igen' }], cookie)).status, 400);
  });
  test('a password change needs the current password, follows the rules and shares the login lockout', async t => {
    if (!ready(t)) return;
    const change = (body: object, cookie?: string) => api!.call('/api/chef/auth/password', { method: 'POST', body, cookie });
    const login = (password: string) => api!.call('/api/chef/auth/login', { method: 'POST', body: { email: 'jelszocsere@example.hu', password } });
    const cookie = (await register('jelszocsere@example.hu')).cookie;
    const hash = async () => (await api!.query(`SELECT password FROM fiok WHERE email = 'jelszocsere@example.hu'`))[0].password;
    const original = await hash();

    assert.equal((await change({ currentPassword: 'Fuszerkert42', newPassword: 'UjKonyha2027' })).status, 401, 'guests have no password to change');
    const wrong = await change({ currentPassword: 'Rossz123456', newPassword: 'UjKonyha2027' }, cookie);
    assert.equal(wrong.status, 400);
    assert.match(wrong.body.error, /Hibás jelszó/);
    assert.equal(await hash(), original, 'a wrong current password changes nothing');
    assert.match((await change({ currentPassword: 'Fuszerkert42', newPassword: 'rovid1' }, cookie)).body.error, /legalább 10/);
    assert.match((await change({ currentPassword: 'Fuszerkert42', newPassword: 'Fuszerkert42' }, cookie)).body.error, /ugyanaz/);
    assert.equal((await change({ currentPassword: 'Fuszerkert42', newPassword: 'UjKonyha2027' }, cookie)).status, 200);
    assert.notEqual(await hash(), original);
    assert.equal((await login('Fuszerkert42')).status, 400, 'the old password no longer works');
    assert.equal((await login('UjKonyha2027')).status, 200);

    for (let i = 0; i < 5; i++) await change({ currentPassword: `Rossz${i}abcdef`, newPassword: 'Masodik20271' }, cookie);
    const locked = await change({ currentPassword: 'UjKonyha2027', newPassword: 'Masodik20271' }, cookie);
    assert.match(locked.body.error, /Túl sok/, 'locked even with the right password');
    assert.match((await login('UjKonyha2027')).body.error, /Túl sok/, 'the lockout is shared with login');

    const anna = sessionFrom((await api!.call('/api/chef/auth/login', { method: 'POST', body: demo })).setCookie);
    assert.match((await change({ currentPassword: demo.password, newPassword: 'UjKonyha2027' }, anna)).body.error, /bemutatófiók/);
  });

  test('deleting an account removes every row that belongs to it and clears the cookie', async t => {
    if (!ready(t)) return;
    const created = await register('torles@example.hu');
    const cookie = created.cookie;
    const [{ id }] = await api!.query(`SELECT id FROM fiok WHERE email = 'torles@example.hu'`);
    await api!.call('/api/chef/pantry', { method: 'POST', body: pantryItem(30), cookie });
    await api!.call('/api/chef/profile', { method: 'PATCH', body: { preference: 'Leves', allergyIds: [1], dislikedIds: [2], macros: [2000, 120, 200, 60] }, cookie });
    await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 3 }, cookie });
    await api!.call('/api/chef/shopping', { method: 'POST', body: { items: [{ name: 'Liszt', qty: '1 kg', source: '' }] }, cookie });
    await api!.call('/api/chef/ratings', { method: 'POST', body: { ratings: [{ recipeId: 7, liked: true }] }, cookie });
    await api!.query(`INSERT INTO velemeny_receptrol (fiok_id, recept_id, velemeny) VALUES ($1, 7, 'Finom volt')`, [id]);
    await api!.query(`INSERT INTO velemeny_alapanyagrol (fiok_id, alapanyag_id, velemeny) VALUES ($1, 2, 'Nem szeretem')`, [id]);
    const tables = { huto: 'profil_id', allergen_fiok_osszekoto: 'fiok_id', kerulendo_alapanyag: 'fiok_id', kedvenc: 'fiok_id',
      bevasarlo_tetel: 'fiok_id', recept_ertekeles: 'fiok_id', velemeny_receptrol: 'fiok_id', velemeny_alapanyagrol: 'fiok_id', fiok: 'id' };
    const rows = async (): Promise<Record<string, number>> => Object.fromEntries(await Promise.all(Object.entries(tables).map(async ([table, column]) =>
      [table, (await api!.query(`SELECT count(*)::int AS n FROM "${table}" WHERE "${column}" = $1`, [id]))[0].n])));
    assert.ok(Object.values(await rows()).every(count => count > 0), 'the account has data in every table');
    const othersBefore = (await api!.query(`SELECT count(*)::int AS n FROM recept_ertekeles WHERE fiok_id <> $1`, [id]))[0].n;

    const remove = (body: object, withCookie?: string) => api!.call('/api/chef/account', { method: 'DELETE', body, cookie: withCookie });
    assert.equal((await remove({ password: 'Fuszerkert42' })).status, 401);
    const wrong = await remove({ password: 'Rossz1234567' }, cookie);
    assert.equal(wrong.status, 400);
    assert.equal((await rows()).fiok, 1, 'a wrong password deletes nothing');

    const deleted = await remove({ password: 'Fuszerkert42' }, cookie);
    assert.equal(deleted.status, 200);
    assert.match(deleted.setCookie.join(';'), /sc_session=;.*Max-Age=0/, 'signed out');
    assert.deepEqual(Object.values(await rows()), Object.values(tables).map(() => 0), 'no row is left in any table');
    assert.equal((await api!.query(`SELECT count(*)::int AS n FROM recept_ertekeles WHERE fiok_id <> $1`, [id]))[0].n, othersBefore,
      'other accounts keep their data');
    assert.equal((await api!.call('/api/chef', { cookie })).body.account, null, 'the old cookie no longer signs in');
    const again = await api!.call('/api/chef/auth/login', { method: 'POST', body: { email: 'torles@example.hu', password: 'Fuszerkert42' } });
    assert.equal(again.status, 400);
  });

  test('the shared demo account cannot be deleted', async t => {
    if (!ready(t)) return;
    const anna = sessionFrom((await api!.call('/api/chef/auth/login', { method: 'POST', body: demo })).setCookie);
    assert.equal((await api!.call('/api/chef', { cookie: anna })).body.account.demo, true);
    const refused = await api!.call('/api/chef/account', { method: 'DELETE', body: { password: demo.password }, cookie: anna });
    assert.equal(refused.status, 400);
    assert.match(refused.body.error, /bemutatófiók/);
    assert.equal((await api!.query('SELECT count(*)::int AS n FROM fiok WHERE id = 1'))[0].n, 1);
  });

  test('the data export holds the own account only, without the password', async t => {
    if (!ready(t)) return;
    assert.equal((await api!.call('/api/chef/account/export')).status, 401);
    const cookie = (await register('export@example.hu')).cookie;
    const other = (await register('export-masik@example.hu')).cookie;
    await api!.call('/api/chef/pantry', { method: 'POST', body: { ...pantryItem(30), expires: '2030-05-01', note: 'saját jegyzet' }, cookie });
    await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 3 }, cookie });
    await api!.call('/api/chef/ratings', { method: 'POST', body: { ratings: [{ recipeId: 7, liked: false }] }, cookie });
    await api!.call('/api/chef/pantry', { method: 'POST', body: { ...pantryItem(31), note: 'masik-titok' }, cookie: other });
    await api!.call('/api/chef/favorites', { method: 'POST', body: { recipeId: 5 }, cookie: other });

    const exported = await api!.call('/api/chef/account/export', { cookie });
    assert.equal(exported.status, 200);
    const text = JSON.stringify(exported.body);
    assert.equal(exported.body.account.email, 'export@example.hu');
    assert.deepEqual(exported.body.pantry.map((item: { ingredient: { id: number }; expires: string; note: string }) =>
      [item.ingredient.id, item.expires, item.note]), [[30, '2030-05-01', 'saját jegyzet']]);
    assert.deepEqual(exported.body.favorites.map((item: { recipe: { id: number } }) => item.recipe.id), [3]);
    assert.deepEqual(exported.body.ratings.map((item: { recipe: { id: number }; liked: boolean }) => [item.recipe.id, item.liked]), [[7, false]]);
    assert.doesNotMatch(text, /password|\$2[aby]\$/i, 'no password field and no hash');
    assert.doesNotMatch(text, /export-masik|masik-titok|kovacs\.anna/, 'nothing from another account');
  });
});*/
