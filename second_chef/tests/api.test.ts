// Integration tests: real HTTP requests to the Express API over an in-memory database (see helpers/api-server.ts).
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
    assert.deepEqual(data.body.account, { email: 'uj.felhasznalo@example.hu' });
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
});
