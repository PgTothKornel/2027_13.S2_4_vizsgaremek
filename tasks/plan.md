# Fejlesztési terv: Second Chef – javítások és bővítések

Forrás: a vizsgaremek specifikációja (`dokumentacio/` PDF), a jelenlegi kód (`second_chef/`) és a 2026-12-08-i átnézés.

## Áttekintés

A weboldal mostani állapota: magazin-kezdőlap, közös fejléc, átdolgozott app-nézetek (Felfedezés, Kamra, Kedvencek, Bevásárlólista, Profil), valódi bejelentkezés és regisztráció (bcrypt, aláírt süti). 59 recept van az adatbázisban.

Két dolgot érdemes most rendbe tenni:

1. **Hibák és technikai adósság.** Néhány dolog hibás vagy félrevezető, és a vizsgán könnyen előjöhet:
   - az adatbázis-dump nem egyezik a sémával;
   - rossz mappából olvasó segédfüggvények;
   - a gitben tárolt `node_modules`;
   - az `id`-szekvencia hiányzik.
2. **Hiányok a specifikációhoz képest.** A dokumentáció vállal olyan funkciókat, amelyek még nincsenek kész:
   - fiókhoz kötött kedvencek és lista;
   - kamra-szerkesztés lejárati dátummal;
   - allergének a receptlapon;
   - swipe-os választó;
   - jelszócsere és fióktörlés.

A terv ezt a sorrendet követi: először a biztos alap, aztán a specifikáció szerint kritikus funkciók, végül a bővítések.

## Architektúra-döntések

- **Csak bővítő (additive) migrációk.** A közös adatbázist a `sqlDump.sql` hozta létre, ezért nem futtatunk `prisma migrate reset`-et. Minden sémaváltozás az `apply-recommendation-migration.cjs` mintáját követi:
  - tranzakcióban fut;
  - újrafuttatható;
  - eltérő sémánál megáll.

  Ugyanez a változás bekerül a `sqlDump.sql`-be is, hogy egy friss telepítés azonos sémát kapjon.
- **Fiókhoz kötött adat = szerveren tárolt adat.** A kedvencek és a bevásárlólista bejelentkezett felhasználónál adatbázisba kerül. Vendégnél a böngészőben marad, első belépéskor pedig összefésüljük a kettőt. Így nem vész el, amit valaki belépés előtt gyűjtött.
- **A vendégmód megmarad bemutatónak, de csak olvasható.** A specifikáció szerint mentéshez bejelentkezés kell. A `TEST_USER_ID` közös fiókja ezért csak olvasásra szolgál. Ha a bemutatóhoz szerkeszthető közös fiók kell, egy env kapcsoló (`GUEST_CAN_EDIT`) visszaengedi.
- **Integrációs tesztek PGlite-tal.** Az API-útvonalakat valódi Postgres-kompatibilis, memóriában futó adatbázison teszteljük. Ez ugyanaz a felállás, amivel a mostani ellenőrzések is futottak, és nem kell hozzá külső szolgáltatás.
- **Nincs új keretrendszer.** A meglévőkre építünk: Express-alapú `chef-api.ts`, `SecondChefProvider`, `Editorial.tsx` építőelemek, `app.css`.

## Feladatlista

Részletek, elfogadási feltételek és ellenőrzés: [`todo.md`](todo.md).

### 1. fázis: Alap és rendrakás
- [x] 1. Repo-higiénia: `.gitignore`, `node_modules` és szemétfájlok ki a gitből
- [x] 2. Adatbázis-forrás egységesítése (`sqlDump.sql` + `functions.ts` javítás)
- [x] 3. `fiok` tábla: automatikus `id` és egyedi e-mail
- [x] 4. Apró UI- és dokumentációs hibák
- [x] 5. Integrációs tesztkeret az API-hoz (auth + kamra + profil)

### Ellenőrzőpont: Alap
- [x] Tesztek, típusellenőrzés és build zöld (28/28 teszt, 2026-12-08)
- [x] Friss adatbázis a `sqlDump.sql` + seed alapján felépül, és az oldal minden nézete adatot mutat
- [ ] Átnézés veletek a folytatás előtt

### 2. fázis: Fiók és mentés (specifikáció szerint kritikus)
- [x] 6. Jelszószabály a specifikáció szerint (10 karakter, gyakori jelszavak tiltása)
- [x] 7. Kedvencek a fiókban (adatbázis + API + felület)
- [x] 8. Bevásárlólista a fiókban
- [x] 9. Vendégmód: mentés csak bejelentkezve

### Ellenőrzőpont: Fiók
- [x] Két fiókkal kipróbálva: az adatok elkülönülnek, és kijelentkezés után sem vesznek el
- [x] Vendég nem tud írni, belépés után a helyi kedvencei átkerülnek

### 3. fázis: Kamra és receptek
- [ ] 10. Kamra: tétel szerkesztése, „elfogyott” jelölés
- [ ] 11. Kamra: lejárati dátum és megjegyzés, hamarosan lejáró tételek kiemelése
- [ ] 12. Receptlap: allergének, nehézség, teljes idő, tápérték adagonként és összesen
- [ ] 13. Profil: nem kedvelt alapanyagok kizárása az ajánlásból

### Ellenőrzőpont: Kamra és receptek
- [ ] A kamra-folyamat végig működik mobilon is
- [ ] Az ajánlás figyelembe veszi a lejáratot és a kizárásokat

### 4. fázis: Ízlés és visszajelzés
- [ ] 14. Swipe-os receptválasztó (felület, visszavonás, listamód)
- [ ] 15. Swipe-értékelések mentése és bekötése az ajánlásba
- [ ] 16. Vélemények megjelenítése a receptlapon

### Ellenőrzőpont: Ízlés
- [ ] Like/dislike után változik az ajánlási sorrend

### 5. fázis: Fiókkezelés, jog, minőség
- [ ] 17. Jelszócsere és fiók törlése
- [ ] 18. Adatexport (GDPR) és adatkezelési / süti-tájékoztató oldal
- [ ] 19. Akadálymentességi és csökkentett mozgású (reduced motion) átnézés

### Ellenőrzőpont: Kész
- [ ] Minden elfogadási feltétel teljesül
- [ ] `DEPLOYMENT.md` és `COMPONENTS.md` naprakész
- [ ] Vizsgabemutató forgatókönyv végigpróbálva

### Később / opcionális (nincs részletezve)
- Admin szerepkör, receptek szerkesztése a felületről
- Bolt kiválasztása, boltonként csoportosított bevásárlólista (Követelmény-08, -11)
- Kedvencek mappákba rendezése, keresés a kedvencek között
- Mennyiségek a recept–alapanyag kapcsolótáblában (pontos „mennyi hiányzik” számítás)
- Kezdőlap: „legutóbbi kedvenceid” sáv
- Fotóról alapanyag-felismerés (specifikáció 2. fázis), tanuló rangsor (5. fázis)

## Kockázatok és kezelésük

| Kockázat | Hatás | Kezelés |
|---|---|---|
| A `node_modules` gitből való kivétele a csapattársak gépén változást okoz | Közepes | `git rm --cached` használata, mert ez a helyi fájlokat nem törli. Előtte szóljatok egymásnak, utána mindenki futtasson `npm ci`-t |
| Közös éles/teszt adatbázison sémamódosítás | Magas | Csak bővítő, újrafuttatható migrációs szkript; előtte mentés (`pg_dump`) |
| A `fiok.id` szekvencia rossz kezdőértéket kap | Közepes | `setval(max(id))` a migrációban, integrációs teszt két egymás utáni regisztrációra |
| Vendég-írás tiltása elrontja a bemutatót | Közepes | `GUEST_CAN_EDIT` kapcsoló, a demófiókok jelszava a `DEPLOYMENT.md`-ben |
| Swipe-gesztus rosszul működik egérrel vagy billentyűzettel | Alacsony | Gombok és nyílbillentyűk is, a listamód mindig elérhető |
| A specifikáció és a kód eltér, a vizsgán rákérdeznek | Magas | A 2. fázis prioritást kap, és a dokumentációban rögzítjük, mi készült el |

## Nyitott kérdések

1. **Mikor van a leadás vagy a bemutató?** Ettől függ, hány fázis fér bele. Szerintem az 1. és a 2. fázis a minimum.
2. **Kivehetjük a `node_modules`-t a gitből?** Tudnak róla a csapattársak? Ez a repó történetét nem írja át, csak a további commitokat.
3. **A vendég a bemutatón szerkeszthessen** (közös tesztfiók), vagy legyen szigorúan csak olvasható, ahogy a specifikáció írja?
4. **Jelszó minimum:** a specifikáció 10 karaktert ír, most 8 van. Igazítsuk a specifikációhoz, vagy a specifikációt módosítjátok?
5. **Párhuzamos munka:** dolgozik valaki más is ugyanezeken a fájlokon (pl. `chef-api.ts`, `schema.prisma`)? Ha igen, a sémát érintő feladatokat sorban kell csinálni.

## Állapot: 1. fázis kész (2026-12-08)

Eltérések a tervtől:

- A csapattársak kísérleti kódja megmaradt: `app/test.ts` és a `functions.ts` nem használt segédfüggvényei. Csak a hibás `createDatabase` és `seed` lett kijavítva. Hogy törölhetők-e, azt a szerzőjük döntse el.
- A régi statikus változat (`recept app és weboldal/`) is megmaradt a gitben. Ez a korábbi prototípus egyetlen példánya.
- A PGlite (integrációs tesztek) a gyökér `package.json` fejlesztői függősége lett, nem a `second_chef`-é. Ott az npm 12 nem tudta újraoldani a lock-fájlt, és így a `second_chef` függőségei változatlanok maradtak.
- Meglévő adatbázison egyszer futtatni kell az `npm run db:migrate` parancsot, különben a regisztráció nem kap azonosítót. Ezt az `npm run check:deployment` jelzi.

## Állapot: 2. fázis kész (2026-12-08)

- 33/33 teszt (ebből 15 API-integrációs), típusellenőrzés és build zöld, a folyamat böngészőben végigpróbálva.
- Meglévő adatbázison: `npm run db:migrate` (most már három lépés: ajánlási mezők, fiók, kedvencek és lista).
- Vendégmód: a `GUEST_CAN_EDIT=1` visszaengedi a közös tesztfiók szerkesztését bemutatóhoz.
- A gyakori jelszavak tiltása helyi listával és szóalap-felismeréssel működik, külső szolgáltatás nélkül. A seed demójelszava (`SecondChef2027`) új regisztrációnál már nem lenne elfogadva, de a meglévő demófiókok belépését ez nem érinti.
