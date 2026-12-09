# Second Chef

Vizsgaremek (2027_13.S2_4). Készítők: Deme Zalán János, Kocsis Noel Kristóf, Tóth Kornél.

A Second Chef receptajánló webalkalmazás. A felhasználó megadja, mi van otthon a kamrájában, milyen allergiái vannak és milyen ételeket szeret. Az alkalmazás ezek alapján rangsorolja a recepteket: elöl azok állnak, amelyekhez a legtöbb hozzávaló már otthon van. A hiányzó tételek egy kattintással a bevásárlólistára kerülnek.

## Funkciók

- Magazin stílusú kezdőlap, válogatott receptekkel
- Felfedezés: személyre szabott ajánlás, keresés, gyors- és kategóriaszűrők
- Kamra: alapanyagok polconként, mennyiséggel, egységgel, lejárati dátummal és megjegyzéssel; „Hamarosan lejár” lista
- Ízlésteszt: receptkártyák húzással vagy billentyűvel, a döntések alakítják az ajánlást; mások véleménye a receptlapon
- Kedvencek és bevásárlólista
- Profil: kedvelt kategória, allergének, kerülendő alapanyagok, makrócélok
- Fiók: bejelentkezés, regisztráció, jelszócsere, saját adatok letöltése (JSON), fióktörlés (bcrypt jelszóhash, aláírt munkamenet-süti)
- Adatkezelési és sütitájékoztató (`#privacy`), billentyűzettel bejárható felület, csökkentett mozgás támogatása

## Technológia

| Réteg | Eszköz |
|---|---|
| Felület | Next.js (App Router), React, Tailwind CSS v4 |
| API | Express, a `pages/api/chef/[[...path]].ts` útvonalon |
| Adatbázis | PostgreSQL, Prisma 7 (`@prisma/adapter-pg`) |
| Tesztek | `node:test` + `tsx` |

## Mappaszerkezet

```
second_chef/          a webalkalmazás (Next.js projekt)
  app/                oldalak, komponensek, szerveroldali logika (app/lib)
  pages/api/          az Express API belépési pontja
  prisma/             adatbázisséma
  scripts/            adatbázis-frissítő és ellenőrző szkriptek
  tests/              automatikus tesztek
dokumentacio/
  database/           sqlDump.sql (séma), seed.sql (mintaadatok), diagramok
  specification/      specifikáció és algoritmus-leírás
tasks/                fejlesztési terv és feladatlista
```

## Gyors indítás

Kell hozzá Node.js 24 LTS és egy PostgreSQL-adatbázis.

1. Hozd létre az adatbázist: futtasd le előbb a `dokumentacio/database/sqlDump.sql`, majd a `seed.sql` fájlt.
2. A `second_chef` mappában másold le a `.env.example` fájlt `.env` néven, és töltsd ki (`DATABASE_URL`, `TEST_USER_ID`, `SESSION_SECRET`).
3. Indítsd el a fejlesztői szervert:

```sh
cd second_chef
npm ci
npm run dev
```

Ezután nyisd meg a http://localhost:3000 címet. A seed demófiókjainak (pl. `kovacs.anna@example.hu`) jelszava: `SecondChef2027`.

Éles indítás, elérés másik eszközről, adatbázis-frissítés és az API leírása: [second_chef/DEPLOYMENT.md](second_chef/DEPLOYMENT.md). A komponensek leírása: [second_chef/COMPONENTS.md](second_chef/COMPONENTS.md).

## Ellenőrzés

A `second_chef` mappából:

```sh
npm test
npx tsc --noEmit
npm run build
```

Az API integrációs tesztjei (`tests/api.test.ts`) memóriában futó PostgreSQL-en (PGlite) futnak, valódi adatbázishoz nem nyúlnak. A PGlite a repository gyökerének fejlesztői függősége, ezért ehhez a gyökérben is kell egy `npm install`. Enélkül ezek a tesztek kihagyásra kerülnek, a többi lefut.
