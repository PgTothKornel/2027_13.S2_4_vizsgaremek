import express, { type NextFunction, type Request, type Response } from 'express';
import {
  InputError, SignInRequiredError, invalidDataMessage, readIngredientId, readPantryItem, readProfile, readRatings, readRecipeId,
  readSavedImport, readShoppingItems, readShoppingRemoval, readShoppingUpdate, shoppingLimit,
} from './chef-input';
import {
  clearSessionCookieHeader, createAttemptLimiter, createSessionToken, normalizeEmail, readCookie, readCredentials,
  readPasswordChange, readPasswordConfirmation, readSessionToken, sessionCookie, sessionCookieHeader, sessionSecret,
} from './auth';
import { defaultMacros, type SavedItems } from './chef-data';

const chefApi = express();
chefApi.disable('x-powered-by');

// Large enough for a guest's whole saved list when it is imported on sign-in.
const bodyLimit = 64000;
const largeBodyMessage = 'Túl nagy kérés.';

const parseJson = express.json({
  type: () => true,
  // Az Express bájtban számol, az eddigi korlát a dekódolt szöveg hosszára vonatkozik.
  limit: bodyLimit * 3,
  verify(_request, _response, buffer) {
    if (new TextDecoder().decode(buffer).length > bodyLimit) {
      throw new InputError(largeBodyMessage);
    }
  },
});

chefApi.route('/api/chef')
  .get(getChefData)
  .all(handleOtherMethods('GET, HEAD, OPTIONS'));

chefApi.route('/api/chef/pantry')
  .post(readJson, savePantryItem)
  .delete(readJson, removePantryItem)
  .all(handleOtherMethods('DELETE, OPTIONS, POST'));

chefApi.route('/api/chef/auth/register')
  .post(readJson, register)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.route('/api/chef/auth/login')
  .post(readJson, login)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.route('/api/chef/auth/logout')
  .post(logout)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.route('/api/chef/auth/password')
  .post(readJson, changePassword)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.route('/api/chef/account')
  .delete(readJson, deleteAccount)
  .all(handleOtherMethods('DELETE, OPTIONS'));

chefApi.route('/api/chef/account/export')
  .get(exportAccount)
  .all(handleOtherMethods('GET, HEAD, OPTIONS'));

chefApi.route('/api/chef/profile')
  .patch(readJson, saveProfile)
  .all(handleOtherMethods('OPTIONS, PATCH'));

chefApi.route('/api/chef/favorites')
  .post(readJson, addFavorite)
  .delete(readJson, removeFavorite)
  .all(handleOtherMethods('DELETE, OPTIONS, POST'));

chefApi.route('/api/chef/shopping')
  .post(readJson, addShoppingItems)
  .patch(readJson, updateShoppingItem)
  .delete(readJson, removeShoppingItems)
  .all(handleOtherMethods('DELETE, OPTIONS, PATCH, POST'));

chefApi.route('/api/chef/ratings')
  .post(readJson, saveRatings)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.route('/api/chef/saved/import')
  .post(readJson, importSavedItems)
  .all(handleOtherMethods('OPTIONS, POST'));

chefApi.use((_request, response) => {
  response.status(404).json({ error: 'Ismeretlen API-végpont.' });
});

chefApi.use(apiError);

function checkOrigin(request: Request) {
  const origin = request.get('origin');
  if (!origin) {
    return;
  }

  const invalidOrigin = 'Érvénytelen kérés eredet.';
  let source: URL;
  try {
    source = new URL(origin);
  } catch {
    throw new InputError(invalidOrigin);
  }

  const isHttp = source.protocol === 'http:' || source.protocol === 'https:';
  if (!isHttp || source.host !== request.get('host')) {
    throw new InputError(invalidOrigin);
  }
}

function readJson(request: Request, response: Response, next: NextFunction) {
  checkOrigin(request);

  parseJson(request, response, (error?: unknown) => {
    if (!error || error instanceof InputError) {
      next(error);
      return;
    }

    if (typeof error === 'object' && 'type' in error && error.type === 'entity.too.large') {
      next(new InputError(largeBodyMessage));
      return;
    }

    next(new InputError(invalidDataMessage));
  });
}

async function getChefData(request: Request, response: Response) {
  const { personalizedFoods } = await import('./functions');
  const account = await currentAccount(request, response);
  const { testUserId } = await import('./chef-service');
  const data = await personalizedFoods(account?.id ?? testUserId());
  const saved = account ? await loadSavedItems(account.id) : null;

  response.set('Cache-Control', 'no-store').json({
    ...data, account: account ? { email: account.email, demo: account.id === testUserId() } : null, saved, guestCanEdit: process.env.GUEST_CAN_EDIT === '1',
  });
}

async function loadSavedItems(accountId: number): Promise<SavedItems> {
  const { prisma } = await import('./prisma');
  const [favorites, shopping, ratings] = await Promise.all([
    prisma.kedvenc.findMany({ where: { fiok_id: accountId }, orderBy: { letrehozva: 'asc' }, select: { recept_id: true } }),
    prisma.bevasarlo_tetel.findMany({ where: { fiok_id: accountId }, orderBy: { id: 'asc' } }),
    loadRatings(accountId),
  ]);
  return {
    favorites: favorites.map(row => String(row.recept_id)),
    shopping: shopping.map(row => ({ id: row.id, name: row.nev, qty: row.mennyiseg, source: row.forras, bought: row.megveve })),
    ratings,
  };
}

async function loadRatings(accountId: number) {
  const { prisma } = await import('./prisma');
  const rows = await prisma.recept_ertekeles.findMany({
    where: { fiok_id: accountId }, orderBy: { recept_id: 'asc' }, select: { recept_id: true, tetszik: true },
  });
  return rows.map(row => ({ id: String(row.recept_id), liked: row.tetszik }));
}

/** Swipe decisions of the signed-in account; null removes one (undo). Unknown recipes are skipped. */
async function saveRatings(request: Request, response: Response) {
  const ratings = readRatings(request.body);
  const { prisma } = await import('./prisma');
  const fiok_id = await signedInId(request, response);
  const known = new Set((await prisma.recept.findMany({
    where: { id: { in: ratings.map(rating => rating.recipeId) } }, select: { id: true },
  })).map(row => row.id));
  const valid = ratings.filter(rating => known.has(rating.recipeId));
  if (valid.length) {
    await prisma.$transaction(async tx => {
      await tx.recept_ertekeles.deleteMany({ where: { fiok_id, recept_id: { in: valid.map(rating => rating.recipeId) } } });
      const kept = valid.filter((rating): rating is { recipeId: number; liked: boolean } => rating.liked !== null);
      if (kept.length) {
        await tx.recept_ertekeles.createMany({
          data: kept.map(rating => ({ fiok_id, recept_id: rating.recipeId, tetszik: rating.liked })),
        });
      }
    });
  }
  response.set('Cache-Control', 'no-store').json({ ratings: await loadRatings(fiok_id) });
}

/** The signed-in account's id for favourites and the shopping list; guests keep those in their browser. */
async function signedInId(request: Request, response: Response) {
  const account = await currentAccount(request, response);
  if (!account) {
    throw new SignInRequiredError();
  }
  return account.id;
}

async function addFavorite(request: Request, response: Response) {
  const recipeId = readRecipeId(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  if (!await prisma.recept.findUnique({ where: { id: recipeId }, select: { id: true } })) {
    throw new InputError('Ismeretlen recept.');
  }
  await prisma.kedvenc.createMany({ data: [{ fiok_id, recept_id: recipeId }], skipDuplicates: true });
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

async function removeFavorite(request: Request, response: Response) {
  const recipeId = readRecipeId(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  await prisma.kedvenc.deleteMany({ where: { fiok_id, recept_id: recipeId } });
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

async function addShoppingItems(request: Request, response: Response) {
  const items = readShoppingItems(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  const created = await prisma.$transaction(async tx => {
    if (await tx.bevasarlo_tetel.count({ where: { fiok_id } }) + items.length > shoppingLimit) {
      throw new InputError(`A lista legfeljebb ${shoppingLimit} tételből állhat. Töröld a megvetteket.`);
    }
    return tx.bevasarlo_tetel.createManyAndReturn({
      data: items.map(item => ({ fiok_id, nev: item.name, mennyiseg: item.qty, forras: item.source })),
    });
  });
  response.set('Cache-Control', 'no-store').status(201).json({
    items: created.sort((a, b) => a.id - b.id)
      .map(row => ({ id: row.id, name: row.nev, qty: row.mennyiseg, source: row.forras, bought: row.megveve })),
  });
}

async function updateShoppingItem(request: Request, response: Response) {
  const { id, bought } = readShoppingUpdate(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  // The account id in the filter keeps one account from touching another's list.
  const { count } = await prisma.bevasarlo_tetel.updateMany({ where: { id, fiok_id }, data: { megveve: bought } });
  if (!count) {
    throw new InputError('Ez a tétel már nincs a listán.');
  }
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

async function removeShoppingItems(request: Request, response: Response) {
  const removal = readShoppingRemoval(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  const where = 'id' in removal ? { id: removal.id, fiok_id } : { fiok_id, megveve: true };
  const { count } = await prisma.bevasarlo_tetel.deleteMany({ where });
  response.set('Cache-Control', 'no-store').json({ ok: true, removed: count });
}

/** Moves what a guest saved in the browser into the account they just signed in to, without duplicates. */
async function importSavedItems(request: Request, response: Response) {
  const { favorites, shopping } = readSavedImport(request.body);
  const fiok_id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  await prisma.$transaction(async tx => {
    const recipes = await tx.recept.findMany({ where: { id: { in: favorites } }, select: { id: true } });
    await tx.kedvenc.createMany({ data: recipes.map(recipe => ({ fiok_id, recept_id: recipe.id })), skipDuplicates: true });

    const existing = await tx.bevasarlo_tetel.findMany({ where: { fiok_id, megveve: false }, select: { nev: true } });
    const open = new Set(existing.map(row => row.nev.toLocaleLowerCase('hu')));
    const fresh = shopping.filter(item => {
      const key = item.name.toLocaleLowerCase('hu');
      if (!item.bought && open.has(key)) return false;
      if (!item.bought) open.add(key);
      return true;
    });
    const room = shoppingLimit - await tx.bevasarlo_tetel.count({ where: { fiok_id } });
    await tx.bevasarlo_tetel.createMany({
      data: fresh.slice(0, Math.max(0, room)).map(item => ({
        fiok_id, nev: item.name, mennyiseg: item.qty, forras: item.source, megveve: item.bought,
      })),
    });
  });
  response.set('Cache-Control', 'no-store').json(await loadSavedItems(fiok_id));
}

async function savePantryItem(request: Request, response: Response) {
  const { ingredientId, qty, unit, category, expires, note } = readPantryItem(request.body);
  const { prisma } = await import('./prisma');
  const profil_id = await activeUserId(request, response);

  const ingredient = await prisma.alapanyag.findUnique({
    where: { id: ingredientId },
    select: { id: true },
  });
  if (!ingredient) {
    throw new InputError('Válassz alapanyagot a listából.');
  }

  const data = { mennyiseg: qty, egyseg: unit || null, kategoria: category,
    lejarat: expires ? new Date(`${expires}T00:00:00Z`) : null, megjegyzes: note || null };
  await prisma.huto.upsert({
    where: { profil_id_alapanyag_id: { profil_id, alapanyag_id: ingredientId } },
    create: { profil_id, alapanyag_id: ingredientId, ...data },
    update: data,
  });

  response.set('Cache-Control', 'no-store').json({ ok: true });
}

async function removePantryItem(request: Request, response: Response) {
  const ingredientId = readIngredientId(request.body);

  const { prisma } = await import('./prisma');
  const profil_id = await activeUserId(request, response);
  await prisma.huto.deleteMany({
    where: { profil_id, alapanyag_id: ingredientId },
  });

  response.set('Cache-Control', 'no-store').json({ ok: true });
}

async function saveProfile(request: Request, response: Response) {
  const { preference, allergyIds: ids, dislikedIds, macros } = readProfile(request.body);
  const { prisma } = await import('./prisma');
  const id = await activeUserId(request, response);

  await prisma.$transaction(async tx => {
    if (preference) {
      const category = await tx.kategoria.findFirst({ where: { kategoria: preference } });
      if (!category) {
        throw new InputError('Ismeretlen receptkategória.');
      }
    }

    const allergyCount = await tx.allergenek.count({ where: { id: { in: ids } } });
    if (allergyCount !== ids.length) {
      throw new InputError('Ismeretlen allergén.');
    }
    const dislikedCount = await tx.alapanyag.count({ where: { id: { in: dislikedIds } } });
    if (dislikedCount !== dislikedIds.length) {
      throw new InputError('Ismeretlen alapanyag a kerülendők között.');
    }

    await tx.fiok.update({
      where: { id },
      data: { preferencia: preference || null, makrocelok: macros },
    });
    await tx.allergen_fiok_osszekoto.deleteMany({ where: { fiok_id: id } });
    if (ids.length > 0) {
      await tx.allergen_fiok_osszekoto.createMany({
        data: ids.map(allergen_id => ({ fiok_id: id, allergen_id })),
      });
    }
    await tx.kerulendo_alapanyag.deleteMany({ where: { fiok_id: id } });
    if (dislikedIds.length > 0) {
      await tx.kerulendo_alapanyag.createMany({
        data: dislikedIds.map(alapanyag_id => ({ fiok_id: id, alapanyag_id })),
      });
    }
  });

  response.set('Cache-Control', 'no-store').json({ ok: true });
}

const loginAttempts = createAttemptLimiter();
const tooManyAttempts = 'Túl sok sikertelen próbálkozás. Próbáld újra 15 perc múlva.';

/** Login, password change and account deletion share one lockout per address and e-mail. */
function attemptKey(request: Request, email: string) {
  return `${request.ip ?? request.socket.remoteAddress ?? 'unknown'}|${normalizeEmail(email)}`;
}
let dummyHash: Promise<string> | undefined;

function isSecure(request: Request) {
  return request.secure || request.get('x-forwarded-proto')?.split(',')[0].trim() === 'https';
}

/** The signed-in account, or null. A stale or forged cookie is cleared rather than trusted. */
async function currentAccount(request: Request, response: Response) {
  const token = readCookie(request.get('cookie'), sessionCookie);
  if (!token) {
    return null;
  }

  const id = readSessionToken(token, sessionSecret());
  const { prisma } = await import('./prisma');
  const account = id ? await prisma.fiok.findUnique({ where: { id }, select: { id: true, email: true } }) : null;
  if (!account) {
    response.append('Set-Cookie', clearSessionCookieHeader(isSecure(request)));
  }
  return account;
}

/**
 * The account a pantry or profile change is written to: the signed-in one. Saving needs an account
 * (specification); GUEST_CAN_EDIT=1 lets guests edit the shared demo account again, e.g. for a presentation.
 */
async function activeUserId(request: Request, response: Response) {
  const account = await currentAccount(request, response);
  if (account) {
    return account.id;
  }
  if (process.env.GUEST_CAN_EDIT !== '1') {
    throw new SignInRequiredError('A mentéshez jelentkezz be. Vendégként csak böngészhetsz.');
  }

  const { testUserId } = await import('./chef-service');
  return testUserId();
}

function startSession(request: Request, response: Response, accountId: number) {
  const token = createSessionToken(accountId, sessionSecret());
  response.append('Set-Cookie', sessionCookieHeader(token, isSecure(request)));
}

async function register(request: Request, response: Response) {
  const { email, password } = readCredentials(request.body, 'register');
  const { prisma } = await import('./prisma');
  const { default: bcrypt } = await import('bcrypt');
  const hash = await bcrypt.hash(password, 12);

  const taken = new InputError('Ezzel az e-mail-címmel már van fiók. Jelentkezz be.');
  const existing = await prisma.fiok.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) {
    throw taken;
  }

  // The id comes from the identity column; the unique lower(email) index settles two simultaneous sign-ups.
  const account = await prisma.fiok.create({
    data: { email, password: hash, created: new Date(), makrocelok: [...defaultMacros] },
    select: { id: true, email: true },
  }).catch((error: unknown) => {
    throw errorCode(error) === 'P2002' ? taken : error;
  });

  startSession(request, response, account.id);
  response.set('Cache-Control', 'no-store').status(201).json({ email: account.email });
}

async function login(request: Request, response: Response) {
  const { email, password } = readCredentials(request.body, 'login');
  const key = attemptKey(request, email);
  if (loginAttempts.blocked(key)) {
    throw new InputError(tooManyAttempts);
  }

  const { prisma } = await import('./prisma');
  const { default: bcrypt } = await import('bcrypt');
  const account = await prisma.fiok.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true, email: true, password: true },
  });

  // An unknown address is compared against a throwaway hash, so both cases take about the same time.
  dummyHash ??= bcrypt.hash('second-chef-placeholder', 12);
  const storedHash = account?.password ?? await dummyHash;
  const matches = await bcrypt.compare(password, storedHash).catch(() => false);
  if (!account || !matches) {
    loginAttempts.fail(key);
    throw new InputError('Hibás e-mail-cím vagy jelszó.');
  }

  loginAttempts.reset(key);
  startSession(request, response, account.id);
  response.set('Cache-Control', 'no-store').json({ email: account.email });
}

function logout(request: Request, response: Response) {
  checkOrigin(request);
  response.append('Set-Cookie', clearSessionCookieHeader(isSecure(request)));
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

/** The signed-in account for a password-protected step; the shared demo account is refused. */
async function ownAccount(request: Request, response: Response, demoMessage: string) {
  const account = await currentAccount(request, response);
  if (!account) {
    throw new SignInRequiredError('Ehhez jelentkezz be.');
  }
  const { testUserId } = await import('./chef-service');
  if (account.id === testUserId()) {
    throw new InputError(demoMessage);
  }
  return account;
}

/** Asks for the password again. A wrong one counts towards the same lockout as a failed login. */
async function checkPassword(request: Request, account: { id: number; email: string }, password: string) {
  const key = attemptKey(request, account.email);
  if (loginAttempts.blocked(key)) {
    throw new InputError(tooManyAttempts);
  }
  const { prisma } = await import('./prisma');
  const { default: bcrypt } = await import('bcrypt');
  const row = await prisma.fiok.findUnique({ where: { id: account.id }, select: { password: true } });
  const matches = row ? await bcrypt.compare(password, row.password).catch(() => false) : false;
  if (!matches) {
    loginAttempts.fail(key);
    throw new InputError('Hibás jelszó.');
  }
  loginAttempts.reset(key);
}

async function changePassword(request: Request, response: Response) {
  const { currentPassword, newPassword } = readPasswordChange(request.body);
  const account = await ownAccount(request, response, 'A közös bemutatófiók jelszava nem módosítható.');
  await checkPassword(request, account, currentPassword);
  const { prisma } = await import('./prisma');
  const { default: bcrypt } = await import('bcrypt');
  await prisma.fiok.update({ where: { id: account.id }, data: { password: await bcrypt.hash(newPassword, 12) } });
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

/** Deletes the account and everything that belongs to it, then signs out. */
async function deleteAccount(request: Request, response: Response) {
  const password = readPasswordConfirmation(request.body);
  const account = await ownAccount(request, response, 'A közös bemutatófiók nem törölhető.');
  await checkPassword(request, account, password);
  const { prisma } = await import('./prisma');
  const fiok_id = account.id;
  await prisma.$transaction(async tx => {
    // huto, allergen_fiok_osszekoto and the two review tables have no ON DELETE CASCADE in the original schema.
    // The other tables cascade; they are listed too, so this does not depend on how a database was migrated.
    await tx.huto.deleteMany({ where: { profil_id: fiok_id } });
    await tx.allergen_fiok_osszekoto.deleteMany({ where: { fiok_id } });
    await tx.velemeny_receptrol.deleteMany({ where: { fiok_id } });
    await tx.velemeny_alapanyagrol.deleteMany({ where: { fiok_id } });
    await tx.kerulendo_alapanyag.deleteMany({ where: { fiok_id } });
    await tx.kedvenc.deleteMany({ where: { fiok_id } });
    await tx.bevasarlo_tetel.deleteMany({ where: { fiok_id } });
    await tx.recept_ertekeles.deleteMany({ where: { fiok_id } });
    await tx.fiok.delete({ where: { id: fiok_id } });
  });
  response.append('Set-Cookie', clearSessionCookieHeader(isSecure(request)));
  response.set('Cache-Control', 'no-store').json({ ok: true });
}

/** Everything stored about the signed-in account as a JSON download (GDPR art. 20). Never the password hash. */
async function exportAccount(request: Request, response: Response) {
  const id = await signedInId(request, response);
  const { prisma } = await import('./prisma');
  const named = { select: { id: true, nev: true } } as const;
  const user = await prisma.fiok.findUnique({
    where: { id },
    select: {
      email: true, created: true, preferencia: true, makrocelok: true,
      allergen_fiok_osszekoto: { select: { allergenek: named }, orderBy: { allergen_id: 'asc' } },
      kerulendo_alapanyag: { select: { alapanyag: named }, orderBy: { alapanyag_id: 'asc' } },
      huto: {
        select: { alapanyag: named, mennyiseg: true, egyseg: true, kategoria: true, lejarat: true, megjegyzes: true },
        orderBy: { alapanyag_id: 'asc' },
      },
      kedvenc: { select: { recept: named, letrehozva: true }, orderBy: { letrehozva: 'asc' } },
      bevasarlo_tetel: { select: { nev: true, mennyiseg: true, forras: true, megveve: true, letrehozva: true }, orderBy: { id: 'asc' } },
      recept_ertekeles: { select: { recept: named, tetszik: true, letrehozva: true }, orderBy: { recept_id: 'asc' } },
      velemeny_receptrol: { select: { recept: named, velemeny: true }, orderBy: { recept_id: 'asc' } },
      velemeny_alapanyagrol: { select: { alapanyag: named, velemeny: true }, orderBy: { alapanyag_id: 'asc' } },
    },
  });
  if (!user) {
    throw new SignInRequiredError();
  }

  const item = (row: { id: number; nev: string }) => ({ id: row.id, name: row.nev });
  const day = (date: Date | null) => date ? date.toISOString().slice(0, 10) : null;
  const exportedAt = new Date();
  const body = {
    format: 'second-chef-export/1',
    exportedAt: exportedAt.toISOString(),
    account: { email: user.email, createdAt: user.created.toISOString(), preference: user.preferencia ?? '', macros: user.makrocelok },
    allergies: user.allergen_fiok_osszekoto.map(row => item(row.allergenek)),
    avoidedIngredients: user.kerulendo_alapanyag.map(row => item(row.alapanyag)),
    pantry: user.huto.map(row => ({
      ingredient: item(row.alapanyag), qty: row.mennyiseg, unit: row.egyseg ?? '', category: row.kategoria ?? '',
      expires: day(row.lejarat), note: row.megjegyzes ?? '',
    })),
    favorites: user.kedvenc.map(row => ({ recipe: item(row.recept), savedAt: row.letrehozva.toISOString() })),
    shoppingList: user.bevasarlo_tetel.map(row => ({
      name: row.nev, qty: row.mennyiseg, source: row.forras, bought: row.megveve, addedAt: row.letrehozva.toISOString(),
    })),
    ratings: user.recept_ertekeles.map(row => ({ recipe: item(row.recept), liked: row.tetszik, ratedAt: row.letrehozva.toISOString() })),
    recipeReviews: user.velemeny_receptrol.map(row => ({ recipe: item(row.recept), text: row.velemeny })),
    ingredientReviews: user.velemeny_alapanyagrol.map(row => ({ ingredient: item(row.alapanyag), text: row.velemeny })),
  };

  response.set({
    'Cache-Control': 'no-store',
    'Content-Disposition': `attachment; filename="second-chef-adataim-${day(exportedAt)}.json"`,
  }).type('application/json').send(JSON.stringify(body, null, 2));
}

function handleOtherMethods(allow: string) {
  return (request: Request, response: Response) => {
    if (request.method === 'OPTIONS') {
      response.set('Allow', allow).status(204).end();
      return;
    }

    response.status(405).end();
  };
}

function errorCode(error: unknown) {
  if (error !== null && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return undefined;
}

function apiError(error: unknown, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof InputError) {
    response.status(400).json({ error: error.message });
    return;
  }
  if (error instanceof SignInRequiredError) {
    response.status(401).json({ error: error.message, signIn: true });
    return;
  }

  const code = errorCode(error);
  const configurationError = error instanceof Error && /TEST_USER_ID|SESSION_SECRET|DATABASE_URL is not defined/.test(error.message);
  const typeError = error instanceof TypeError
    ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[redacted]')
    : undefined;
  console.error('Second Chef request failed', JSON.stringify({
    name: error instanceof Error ? error.name : 'UnknownError',
    code,
    configurationError,
    typeError,
  }));
  response.status(503).json({ error: 'Nem sikerült elérni az adatokat. Próbáld újra később.' });
}

export default chefApi;
