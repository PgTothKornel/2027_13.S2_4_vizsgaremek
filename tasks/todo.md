# Feladatok: Second Chef

Áttekintés és döntések: [`plan.md`](plan.md). A parancsok a `second_chef/` mappából futnak:

- Tesztek: `node --import tsx --test tests/*.test.ts`
- Típusok: `npx tsc --noEmit`
- Build: `npm run build`

Méretek: XS = 1 fájl, S = 1–2 fájl, M = 3–5 fájl.

---

## 1. fázis: Alap és rendrakás

### 1. feladat: Repo-higiénia

**Leírás:** A gitben 1059 `node_modules`-fájl van, és nincs gyökér `.gitignore`. Bent van egy `test.txt`, egy Office zárolófájl (`~$…Algoritmus.docx`) és a régi „recept app és weboldal/dist” is. Ezek lassítják a klónozást, és rossz benyomást keltenek a vizsgán. Mellé jön egy rendes README.

**Elfogadási feltételek:**
- [ ] Gyökér `.gitignore`: `node_modules/`, `.env*` (kivéve `.env.example`), `.next/`, `~$*`, `*.log`
- [ ] `git ls-files | grep node_modules` üres; a helyi fájlok megmaradnak (`git rm --cached`)
- [ ] A README leírja a projektet, a csapatot, a telepítést, és belinkeli a `DEPLOYMENT.md`-t

**Ellenőrzés:**
- [ ] Friss klónban `npm --prefix second_chef ci` és `npm run build` sikeres
- [ ] `git status` tiszta a build után

**Függőség:** nincs (előtte egyeztetés a csapattal, lásd nyitott kérdés 2)
**Fájlok:** `.gitignore`, `README.md`, git index
**Méret:** S

### 2. feladat: Adatbázis-forrás egységesítése

**Leírás:** A `sqlDump.sql` és a séma eltér egymástól. A segédfüggvények is hibásak:
- A dumpból hiányzik a 2. migráció (`fiok.makrocelok`, `huto.mennyiseg/egyseg/kategoria`), ezért egy friss telepítés hibás sémát kap.
- A `functions.ts` `createDatabase` és `seed` függvénye a nem létező `../documentation/` mappából olvas.
- A `$queryRaw`-t stringgel hívja, ami nem fut le.
- Az `app/test.ts` elavult kísérleti kód.

**Elfogadási feltételek:**
- [ ] A `sqlDump.sql` + `seed.sql` üres adatbázison a `schema.prisma`-val egyező sémát ad
- [ ] A `createDatabase` és a `seed` a `dokumentacio/` mappából olvas, és `$executeRawUnsafe`-t használ (vagy a két függvényt töröljük, és egy `scripts/setup-db.cjs` váltja ki)
- [ ] A használaton kívüli segédfüggvények és az `app/test.ts` el vannak távolítva

**Ellenőrzés:**
- [ ] PGlite-on: dump + seed betöltése, utána `npx prisma validate` és az oldal mind az 59 receptet mutatja
- [ ] Tesztek, típusok, build zöld

**Függőség:** nincs
**Fájlok:** `dokumentacio/database/sqlDump.sql`, `second_chef/app/lib/functions.ts`, `second_chef/app/test.ts`
**Méret:** S

### 3. feladat: `fiok` tábla – automatikus id és egyedi e-mail

**Leírás:** A `fiok.id`-nak nincs szekvenciája, ezért a regisztráció max+1-et számol szerializálható tranzakcióban. Az e-mailre nincs egyedi index. Bővítő migráció kell, amely:
- identity vagy szekvenciát ad a táblának, `setval`-lal a meglévő maximumra;
- egyedi indexet tesz a `lower(email)`-re.

Ezután a regisztráció egyszerűsödik: sima insert, és egyedi-ütközés esetén „foglalt e-mail”.

**Elfogadási feltételek:**
- [ ] `scripts/apply-account-migration.cjs`: tranzakcióban fut, újrafuttatható; ha duplikált e-mailt talál, megáll és kiírja őket
- [ ] A `sqlDump.sql` tartalmazza ugyanezt
- [ ] A regisztráció nem számol max+1-et; két párhuzamos regisztráció különböző id-t kap; azonos e-mail (kis/nagybetűtől függetlenül) 400-at ad

**Ellenőrzés:**
- [ ] Integrációs teszt (5. feladat után): két regisztráció egymás után és párhuzamosan
- [ ] Kétszer futtatva a migráció másodszorra sem változtat semmit

**Függőség:** 2
**Fájlok:** `second_chef/scripts/apply-account-migration.cjs`, `dokumentacio/database/sqlDump.sql`, `second_chef/app/lib/chef-api.ts`, `second_chef/prisma/schema.prisma`, `second_chef/DEPLOYMENT.md`
**Méret:** M

### 4. feladat: Apró UI- és dokumentációs hibák

**Leírás:** Kisebb, de látható hibák:
- A `layout.tsx` `themeColor` értéke (`#304C53`) a régi dizájnból maradt.
- A bal alsó „Tesztfiók” jelzés mobilon rácsúszik a tartalomra.
- Adatbázishiba esetén a toast és az `ed-status` sáv ugyanazt mondja kétszer.
- A „Fotó elemzése” gomb nem csinál semmit.
- A `DEPLOYMENT.md` `.env.local`-t ír, holott `.env` kell.

**Elfogadási feltételek:**
- [ ] A `themeColor` az új palettából jön; a jelzés nem takar ki gombot 375 px-en sem
- [ ] Adatbázishibánál csak az `ed-status` sáv jelenik meg (újrapróbálás gombbal)
- [ ] A „Fotó elemzése” vagy rejtett, vagy egyértelműen „Hamarosan” feliratú, és nem kattintható
- [ ] A `DEPLOYMENT.md` és a `.env.example` ugyanazt a fájlnevet írja

**Ellenőrzés:**
- [ ] Kézi: mobil (375×812) és asztali nézet, leállított adatbázissal is
- [ ] Típusok, build zöld

**Függőség:** nincs
**Fájlok:** `second_chef/app/layout.tsx`, `second_chef/app/components/SecondChefProvider.tsx`, `second_chef/app/ui/app.css`, `second_chef/app/components/pantry/PantryView.tsx`, `second_chef/DEPLOYMENT.md`
**Méret:** M

### 5. feladat: Integrációs tesztkeret az API-hoz

**Leírás:** Most csak egységtesztek vannak. Az Express API-t (`chef-api.ts`) PGlite-adatbázissal (dump + seed) indítjuk el a tesztben, és HTTP-szinten hívjuk. Ez lesz a biztonsági háló a 2–5. fázis sémamódosításaihoz.

**Elfogadási feltételek:**
- [ ] Közös `tests/helpers/db.ts` minden tesztfájlnak tiszta adatbázist ad
- [ ] Lefedett esetek:
  - regisztráció, belépés, kilépés;
  - hibás jelszó és zárolás;
  - hamis süti;
  - két fiók kamrája elkülönül;
  - profilmentés
- [ ] Az `npm test` futtatja az egység- és az integrációs teszteket is

**Ellenőrzés:**
- [ ] `npm test` zöld, 30 mp alatt lefut
- [ ] Ha a `currentAccount` szándékosan elrontva mindig a tesztfiókot adja vissza, legalább egy teszt elbukik

**Függőség:** 2
**Fájlok:** `second_chef/tests/helpers/db.ts`, `second_chef/tests/api.test.ts`, `second_chef/package.json`
**Méret:** M

### Ellenőrzőpont: 1–5. feladat után
- [ ] Minden teszt zöld, a build hibátlan
- [ ] Friss adatbázison minden nézet működik
- [ ] Átnézés, mielőtt a fiókfunkciókba belekezdünk

---

## 2. fázis: Fiók és mentés

### 6. feladat: Jelszószabály a specifikáció szerint

**Leírás:** A specifikáció legalább 10 karaktert és a kiszivárgott jelszavak tiltását írja elő. Most 8 karakter a minimum, betűvel és számmal. A gyakori jelszavakat egy helyi, kis listából (kb. 1000 elem) tiltjuk, külső szolgáltatás hívása nélkül.

**Elfogadási feltételek:**
- [ ] `passwordMinLength = 10`; a regisztrációs űrlap szabálylistája és erősségjelzője ugyanezt mutatja
- [ ] Gyakori jelszó (pl. `jelszo12345`, `password123`) esetén érthető hibaüzenet
- [ ] A meglévő fiókok belépése nem változik (a szabály csak regisztrációkor és jelszócserekor él)

**Ellenőrzés:**
- [ ] `tests/auth.test.ts` frissítve, zöld
- [ ] Kézi: regisztráció 9 karakteres és listás jelszóval elutasítva

**Függőség:** nincs (nyitott kérdés 4)
**Fájlok:** `second_chef/app/lib/auth.ts`, `second_chef/app/lib/common-passwords.ts`, `second_chef/app/components/account/AccountView.tsx`, `second_chef/tests/auth.test.ts`
**Méret:** S

### 7. feladat: Kedvencek a fiókban

**Leírás:** Új `kedvenc` tábla (`fiok_id`, `recept_id`, `letrehozva`, összetett kulcs). API: `GET/POST/DELETE /api/chef/favorites`. A provider bejelentkezett felhasználónál a szervert használja, vendégnél a `localStorage`-t. Első belépéskor a helyi kedvencek feltöltődnek, majd a helyi lista törlődik.

**Elfogadási feltételek:**
- [ ] Más gépen belépve ugyanazok a kedvencek látszanak
- [ ] A vendégként mentett kedvencek belépés után megmaradnak, duplikáció nélkül
- [ ] Más fiók kedvencei nem érhetők el és nem módosíthatók

**Ellenőrzés:**
- [ ] Integrációs teszt: hozzáadás, listázás, törlés; két fiók elkülönül; összefésülés
- [ ] Kézi: két böngészőprofil, ugyanaz a fiók

**Függőség:** 3, 5
**Fájlok:** migrációs szkript + `sqlDump.sql`, `second_chef/prisma/schema.prisma`, `second_chef/app/lib/chef-api.ts`, `second_chef/app/components/SecondChefProvider.tsx`, `second_chef/tests/api.test.ts`
**Méret:** M

### 8. feladat: Bevásárlólista a fiókban

**Leírás:** A 7. feladat mintájára: `bevasarlo_tetel` tábla (`id`, `fiok_id`, `nev`, `mennyiseg`, `recept_id` null is lehet, `megveve`). API: `GET/POST/PATCH/DELETE /api/chef/shopping`. Belépéskor itt is összefésüljük a helyi listát.

**Elfogadási feltételek:**
- [ ] Tétel hozzáadása, kipipálása, törlése, és a „megvettek törlése” megmarad újratöltés után is
- [ ] Receptből hozzáadott tételeknél látszik, melyik recepthez tartoznak
- [ ] Vendég helyi listája belépéskor átkerül

**Ellenőrzés:**
- [ ] Integrációs teszt a négy műveletre és az elkülönülésre
- [ ] Kézi: a fejléc számlálója a szerver állapotát mutatja

**Függőség:** 7
**Fájlok:** migrációs szkript + `sqlDump.sql`, `second_chef/prisma/schema.prisma`, `second_chef/app/lib/chef-api.ts`, `second_chef/app/components/SecondChefProvider.tsx`, `second_chef/app/components/shopping/ShoppingView.tsx`
**Méret:** M

### 9. feladat: Vendégmód – mentés csak bejelentkezve

**Leírás:** Ma a be nem jelentkezett látogatók a közös tesztfiókot írják, ami a specifikációval ellentétes, és bemutatón zavaró is lehet. Új működés:
- A kamra- és profilmentés 401-et ad vendégnek.
- A felület ilyenkor „Mentéshez lépj be” felhívást mutat, a `#account` linkkel.
- Ha a `GUEST_CAN_EDIT=1` be van kapcsolva, visszaáll a mostani működés.

**Elfogadási feltételek:**
- [ ] Vendég írási kérése 401-et kap, és a felület nem mutat hamis „Mentve” üzenetet
- [ ] Az olvasás vendégként változatlan
- [ ] A kapcsoló működése le van írva a `DEPLOYMENT.md`-ben és a `.env.example`-ben

**Ellenőrzés:**
- [ ] Integrációs teszt: vendég írása kapcsoló nélkül 401, kapcsolóval 200
- [ ] Kézi: kijelentkezve kamra-hozzáadás → belépési felhívás

**Függőség:** 5
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/components/SecondChefProvider.tsx`, `second_chef/app/components/pantry/PantryView.tsx`, `second_chef/.env.example`, `second_chef/DEPLOYMENT.md`
**Méret:** M

### Ellenőrzőpont: 6–9. feladat után
- [ ] Két fiókkal végigpróbálva: minden adat elkülönül, és újratöltés után is megmarad
- [ ] Tesztek és build zöld, `DEPLOYMENT.md` frissítve
- [ ] Átnézés

---

## 3. fázis: Kamra és receptek

### 10. feladat: Kamratétel szerkesztése és „elfogyott” jelölés

**Leírás:** Ma egy tételt csak felvenni és törölni lehet (Követelmény-05). Kell:
- szerkesztés (mennyiség, egység, polc) ugyanabban a modálban;
- „Elfogyott” gomb, ami 0-ra állítja a mennyiséget. Az ajánlás a 0 készletet már most is hiányzónak veszi.

**Elfogadási feltételek:**
- [ ] A tételre kattintva megnyílik a kitöltött szerkesztő modál, és a mentés frissíti az ajánlást
- [ ] Az elfogyott tétel halványítva, külön jelzéssel látszik, egy kattintással visszatölthető
- [ ] A modál billentyűzettel is kezelhető, és bezáráskor a fókusz visszatér

**Ellenőrzés:**
- [ ] Integrációs teszt: módosítás és 0 mennyiség
- [ ] Kézi: mobilon és asztalon

**Függőség:** 9
**Fájlok:** `second_chef/app/components/pantry/PantryView.tsx`, `second_chef/app/lib/chef-api.ts`, `second_chef/app/ui/app.css`
**Méret:** S

### 11. feladat: Lejárati dátum és megjegyzés

**Leírás:** Új `huto.lejarat` (date) és `huto.megjegyzes` oszlop (Követelmény-06), bővítő migrációval. A kamra kiemeli a 3 napon belül lejáró tételeket, a Felfedezés pedig előre veszi azokat a recepteket, amelyek ilyen tételt használnak fel.

**Elfogadási feltételek:**
- [ ] A dátum és a megjegyzés megadható, menthető, és újratöltés után is látszik
- [ ] A „Hamarosan lejár” blokk a kamra oldalsávjában a lejárat sorrendjében mutatja a tételeket; lejárt tétel külön jelölést kap
- [ ] Azonos pontszámú receptek közül a lejáró alapanyagot használó kerül előre

**Ellenőrzés:**
- [ ] Egységteszt a rangsorolásra (lejárati bónusz)
- [ ] Integrációs teszt a mentésre

**Függőség:** 10
**Fájlok:** migrációs szkript + `sqlDump.sql`, `second_chef/prisma/schema.prisma`, `second_chef/app/lib/chef-api.ts`, `second_chef/app/lib/functions.ts`, `second_chef/app/components/pantry/PantryView.tsx`
**Méret:** M

### 12. feladat: Receptlap – allergének, nehézség, idő, tápérték

**Leírás:** A specifikáció szerint a receptlapon ezeknek kell szerepelniük:
- feltűnő allergénjelzés (a meglévő allergén–alapanyag kapcsolatból);
- nehézség (a lépések számából és az időből számolva, vagy a JSON-ból, ha van);
- teljes idő;
- tápérték adagonként és összesen.

**Elfogadási feltételek:**
- [ ] Ha a recept olyan allergént tartalmaz, ami a profilban szerepel, piros figyelmeztetés látszik; a többi allergén semleges címkén
- [ ] Hiányzó adatnál „Nincs megadva” jelenik meg, nem kitalált érték
- [ ] Adagszám-váltásnál az összes tápérték átszámolódik

**Ellenőrzés:**
- [ ] Egységteszt a nehézség- és tápérték-számításra
- [ ] Kézi: 3 recept összevetése a seed adataival

**Függőség:** nincs
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/lib/chef-data.ts`, a receptlap komponense (`second_chef/app/components/recipes/`), `second_chef/app/ui/app.css`
**Méret:** M

### 13. feladat: Nem kedvelt alapanyagok

**Leírás:** A profilban meg lehessen adni nem kedvelt alapanyagokat, kereshető választóval. Tárolás: a meglévő `velemeny_alapanyagrol` tábla `velemeny = 'nem'` értékkel. Ezeket a recepteket az ajánlás kizárja, az allergénekhez hasonlóan.

**Elfogadási feltételek:**
- [ ] Hozzáadás és eltávolítás a profilban, mentés után megmarad
- [ ] Kizárt alapanyagot tartalmazó recept nem jelenik meg az ajánlásban, és az oldalsávban látszik, hány receptet rejtett el a szűrő
- [ ] Az étrendtípus (vegetáriánus stb.) ebben a feladatban nincs benne: ehhez az alapanyagokat előbb meg kell jelölni

**Ellenőrzés:**
- [ ] Integrációs teszt: kizárás után a recept nincs a válaszban
- [ ] Kézi: a profil „Így látjuk most” blokkja mutatja a kizárásokat

**Függőség:** 9
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/lib/functions.ts`, `second_chef/app/components/profile/ProfileView.tsx`, `second_chef/tests/api.test.ts`
**Méret:** M

### Ellenőrzőpont: 10–13. feladat után
- [ ] A kamra-folyamat (felvétel → szerkesztés → lejárat → elfogyott) végigmegy mobilon is
- [ ] Az ajánlás figyelembe veszi a lejáratot, az allergéneket és a kizárásokat
- [ ] Átnézés

---

## 4. fázis: Ízlés és visszajelzés

### 14. feladat: Swipe-os receptválasztó – felület

**Leírás:** Új „Ízlésteszt” mód a Felfedezés nézetben (specifikáció 5.6 és 9. pont):
- kártyák jobbra vagy balra húzással;
- gombok és nyílbillentyűk is működnek;
- egylépéses visszavonás;
- váltás listamódra.

Ebben a feladatban az értékelés még csak a memóriában él.

**Elfogadási feltételek:**
- [ ] Egérrel, érintéssel és billentyűzettel is használható, és a képernyőolvasó bemondja a kártya receptjét
- [ ] Reduced motion beállításnál animáció nélküli váltás
- [ ] A visszavonás az utolsó döntést hozza vissza, a listamód ugyanazokat a recepteket mutatja

**Ellenőrzés:**
- [ ] Kézi: mobil (érintésszimuláció), asztal, csak billentyűzet
- [ ] Típusok, build zöld

**Függőség:** nincs
**Fájlok:** `second_chef/app/components/recipes/SwipeDeck.tsx`, `second_chef/app/components/recipes/RecipeViews.tsx`, `second_chef/app/ui/app.css`
**Méret:** M

### 15. feladat: Swipe-értékelések mentése és ajánlás

**Leírás:** A döntések a `velemeny_receptrol` táblába kerülnek (`velemeny = 'tetszik' | 'nem'`), a `POST /api/chef/ratings` végponton át. Az ajánlás a kedvelt receptek kategóriáját és alapanyagait előre sorolja, a nem kedvelteket hátra.

**Elfogadási feltételek:**
- [ ] Az értékelés megmarad, és újra értékelve felülíródik
- [ ] Az ajánlási sorrend mérhetően változik (teszt rögzített adatokkal)
- [ ] Vendégnél a döntések helyben maradnak, és belépéskor átkerülnek (a 7. feladat mintájára)

**Ellenőrzés:**
- [ ] Egységteszt a rangsor-bónuszra, integrációs teszt a végpontra

**Függőség:** 14, 7
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/lib/functions.ts`, `second_chef/app/components/SecondChefProvider.tsx`, `second_chef/tests/api.test.ts`
**Méret:** M

### 16. feladat: Vélemények megjelenítése a receptlapon

**Leírás:** A receptlap mutassa, hány felhasználó kedvelte a receptet, és jelenjenek meg a szöveges vélemények is, ha vannak. Szöveges vélemény írására nincs szükség, csak megjelenítésre.

**Elfogadási feltételek:**
- [ ] Kedvelési arány és darabszám; nulla értékelésnél „Még nincs értékelés”
- [ ] E-mail-cím vagy más személyes adat nem jelenik meg

**Ellenőrzés:**
- [ ] Integrációs teszt: a válasz nem tartalmaz `fiok_id`-t vagy e-mail-címet

**Függőség:** 15
**Fájlok:** `second_chef/app/lib/chef-api.ts`, a receptlap komponense
**Méret:** S

### Ellenőrzőpont: 14–16. feladat után
- [ ] Like/dislike után a Felfedezés sorrendje láthatóan változik
- [ ] Átnézés

---

## 5. fázis: Fiókkezelés, jog, minőség

### 17. feladat: Jelszócsere és fiók törlése

**Leírás:** A Fiókom oldalon:
- jelszócsere (régi + új jelszó, a 6. feladat szabályaival);
- fiók törlése megerősítéssel (jelszó újra beírása).

A törlés eltávolítja a fiók összes kapcsolódó sorát (kamra, kedvencek, lista, vélemények, allergének), majd kijelentkeztet.

**Elfogadási feltételek:**
- [x] Hibás régi jelszónál nincs csere, és a zárolás itt is működik
- [x] Törlés után a fiókhoz tartozó sor egyik táblában sem marad, és a süti törlődik
- [x] A `TEST_USER_ID` fiók nem törölhető

**Ellenőrzés:**
- [x] Integrációs teszt mindhárom esetre

**Függőség:** 6, 8
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/components/account/AccountView.tsx`, `second_chef/tests/api.test.ts`
**Méret:** M

### 18. feladat: Adatexport és tájékoztató oldalak

**Leírás:** A „Saját adataim letöltése” gomb JSON-t ad a fiók összes adatával (GDPR 20. cikk). Kell egy rövid adatkezelési tájékoztató és egy sütitájékoztató is (`#privacy` nézet), amely a láblécből és a regisztrációs űrlapról is elérhető. Mivel csak a működéshez szükséges sütit használjuk, beleegyezést kérő sáv nem kell, de ezt le kell írni.

**Elfogadási feltételek:**
- [x] Az export csak a saját fiók adatait tartalmazza, jelszóhash nélkül
- [x] A tájékoztató felsorolja, milyen adatot tárolunk, miért, meddig, és hogyan lehet törölni

**Ellenőrzés:**
- [x] Integrációs teszt: az exportban nincs `password` mező, és más fiók adata sincs benne

**Függőség:** 17
**Fájlok:** `second_chef/app/lib/chef-api.ts`, `second_chef/app/components/account/AccountView.tsx`, `second_chef/app/components/legal/PrivacyView.tsx`, `second_chef/app/page.tsx`
**Méret:** M

### 19. feladat: Akadálymentesség és reduced motion

**Leírás:** Teljes átnézés:
- billentyűzetes bejárás minden nézetben;
- fókuszsorrend a modálokban;
- kontraszt a fotók feletti szövegeknél;
- `prefers-reduced-motion` esetén a magazinanimációk kikapcsolnak.

A talált hibák javítása is ebbe a feladatba tartozik.

**Elfogadási feltételek:**
- [x] Minden interaktív elem elérhető Tabbal, és látható fókuszjelzést kap
- [x] Lighthouse akadálymentességi pontszám ≥ 95 a kezdőlapon és a Felfedezésen (Lighthouse 12, production build: mindkét oldalon 100, mobil és asztali beállítással)
- [x] Reduced motion módban nincs scroll-animáció és parallax (headless Chrome emulációval mérve: 0 mozgó elem, 0 áttűnés, a borító 1,7 helyett 1 képernyőnyi)

**Ellenőrzés:**
- [x] Lighthouse, kézi billentyűzetes bejárás, böngésző reduced-motion emulációja

**Függőség:** nincs (érdemes a végén, a többi felület után)
**Fájlok:** `second_chef/app/ui/app.css`, `second_chef/app/ui/magazine.css`, a talált komponensek
**Méret:** M

### Ellenőrzőpont: Kész
- [ ] Minden elfogadási feltétel teljesül, tesztek és build zöld
- [ ] `DEPLOYMENT.md`, `COMPONENTS.md` és README naprakész
- [ ] A vizsgabemutató forgatókönyve végigpróbálva egy friss adatbázison
