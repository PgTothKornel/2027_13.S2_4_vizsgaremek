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
- [x] 10. Kamra: tétel szerkesztése, „elfogyott” jelölés
- [x] 11. Kamra: lejárati dátum és megjegyzés, hamarosan lejáró tételek kiemelése
- [x] 12. Receptlap: allergének, nehézség, teljes idő, tápérték adagonként és összesen
- [x] 13. Profil: nem kedvelt alapanyagok kizárása az ajánlásból

### Ellenőrzőpont: Kamra és receptek
- [x] A kamra-folyamat végig működik mobilon is
- [x] Az ajánlás figyelembe veszi a lejáratot és a kizárásokat

### 4. fázis: Ízlés és visszajelzés
- [x] 14. Swipe-os receptválasztó (felület, visszavonás, listamód)
- [x] 15. Swipe-értékelések mentése és bekötése az ajánlásba
- [x] 16. Vélemények megjelenítése a receptlapon

### Ellenőrzőpont: Ízlés
- [x] Like/dislike után változik az ajánlási sorrend

### 5. fázis: Fiókkezelés, jog, minőség
- [x] 17. Jelszócsere és fiók törlése
- [x] 18. Adatexport (GDPR) és adatkezelési / süti-tájékoztató oldal
- [x] 19. Akadálymentességi és csökkentett mozgású (reduced motion) átnézés

### Ellenőrzőpont: Kész
- [x] Minden elfogadási feltétel teljesül
- [x] `DEPLOYMENT.md` és `COMPONENTS.md` naprakész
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

## Állapot: 3. fázis kész (2026-12-08)

- 44/44 teszt (ebből 18 API-integrációs), típusellenőrzés és build zöld. Böngészőben végigpróbálva asztali és mobil nézetben: szerkesztés, „Elfogyott”/„Pótolva”, lejárat és megjegyzés, „Hamarosan lejár”, kerülendő alapanyag (Tojás: 59-ből 17 recept rejtve), receptablak.
- Meglévő adatbázison: `npm run db:migrate` (negyedik lépés: `apply-pantry-details-migration.cjs`). A régi sémán kipróbálva: lefut, másodszorra nem változtat, ütköző táblánál vagy oszlopnál visszagörget és megáll.
- Eltérések a tervtől: az „Egyéb” polc és az üres mértékegység elfogadott érték lett, hogy a régi, kategória nélküli tételek „Elfogyott” jelölésekor ne íródjon át a polcuk. A nehézség becslés (idő és lépésszám), mert az adatbázisban nincs ilyen mező.
- Mellékjavítás: a párbeszédablakok eddig a bal felső sarokban nyíltak (a Tailwind alapstílusa nullázta a `<dialog>` margóját); a `Modal.tsx` `m-auto` osztállyal most középre teszi őket.
- Az allergén piros kiemelése a receptablakban ritkán látszik, mert a profilban kizárt allergént tartalmazó receptek eleve nem jelennek meg; akkor jelenik meg, ha a recept más úton nyílik meg.

## Állapot: 4. fázis kész (2026-12-08)

- 49/49 teszt (ebből 20 API-integrációs), típusellenőrzés és build zöld. Böngészőben kipróbálva asztali és mobil nézetben: húzás egérrel, nyílbillentyűk, visszavonás, vendég-értékelés átvitele belépéskor, a nem kért receptek a lista végére kerülnek, receptablak véleményekkel és saját értékeléssel.
- Eltérés a tervtől: az értékelések nem a `velemeny_receptrol` táblába kerültek, hanem az új `recept_ertekeles` táblába. A régi tábla egy fiókhoz és recepthez egyetlen szöveges sort enged, így a swipe felülírta volna a meglévő véleményeket. Meglévő adatbázison: `npm run db:migrate` (ötödik lépés).
- A seed a 2–4. demófiókhoz ad néhány értékelést, hogy a kedvelési arány látsszon; az 1-es (közös bemutató) fiók rangsorát ez nem érinti.
- Nyitott: a helyi PGlite-os fejlesztői szerveren kétszer előfordult, hogy oldalbetöltéskor az egyik `/api/chef` kérés 503-at adott (Prisma P2023). Több mint 150 próbakéréssel (párhuzamosan, belépve, szünetekkel) sem jött elő újra; valódi PostgreSQL-en érdemes figyelni.
- Csökkentett mozgás (reduced motion): kódban kezelve (animáció nélküli váltás), böngészőben nem emulálva.

## Állapot: 5. fázis kész (2026-12-08)

- 53/53 teszt (ebből 24 API-integrációs), típusellenőrzés és build zöld. Sémaváltozás nem volt, migráció nem kell.
- Fiók: jelszócsere (régi + új jelszó, a regisztráció szabályaival, a belépéssel közös zárolás), fióktörlés jelszó-megerősítéssel (minden kapcsolódó tábla egy tranzakcióban, süti törlése), JSON-adatexport. A TEST_USER_ID közös fiók jelszava nem cserélhető, a fiók nem törölhető; ehhez a GET /api/chef `account` mezője új `demo` jelzőt kapott. Böngészőben végigpróbálva: hibás és helyes jelszócsere, letöltés, törlés utáni kijelentkezés.
- Eltérés a tervtől: a közös bemutatófiók jelszava sem cserélhető (különben bárki kizárhatná a többieket a bemutatófiókból). Jelszócsere után a többi eszköz sütije a lejáratáig érvényes marad, mert nincs szerveroldali munkamenet-tábla.
- `#privacy` tájékoztató: tárolt adatok és céljuk, vendégmód, megőrzés, törlés, az egyetlen süti, külső szolgáltatások. Elérhető a láblécből, a regisztrációs űrlapról és a Fiókom oldalról.
- Akadálymentesség: „Ugrás a tartalomra” link; nézetváltáskor és a tartalomjegyzékből ugráskor a fókusz a célra kerül; a receptablak fókuszt tart és visszaadja. A kiemelőszín `#bd3f29` lett (4,7:1), a paradicsomszínű sávokon világos a kis szöveg, a vendégnek írásvédett kamratételek teljes kontrasztúak, a receptablak megjegyzése sötétebb. Saját böngészős ellenőrzés (kontraszt, elérhető név, alt szöveg, címsorrend, fókuszjelzés) minden nézeten vendégként és belépve: nincs maradó hiba, csak a letiltott vezérlők halványak, ezekre a WCAG nem ír elő kontrasztot.
- Reduced motion: a borító nem tart ki, a „kiadásod” szakasz sima, a görgetéshez kötött áttűnések kikapcsolnak; a parallaxist és a receptsort a motor eddig is kezelte. Headless Chrome emulációval mérve (1280×800): a borító 1,7 helyett 1 képernyőnyi, a kezdőlap 13,1 helyett 10,1 képernyőnyi; öt görgetési ponton egyetlen elem sem mozdul vagy tűnik át, és minden tartalom látszik.
- Lighthouse 12 akadálymentességi pontszám a production buildön: a kezdőlapon és a Felfedezésen is 100 (mobil és asztali beállítással).
- Nyitott: a betűtípusok a Google Fonts szervereiről töltődnek (a tájékoztató ezt leírja); saját tárhelyre költöztetésük (pl. `next/font`) adatvédelmi szempontból jobb lenne. A vizsgabemutató friss adatbázison még nincs végigpróbálva.
