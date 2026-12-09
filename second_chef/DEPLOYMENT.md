# Second Chef indítása és közzététele

## Telepítés és éles indítás

A repository gyökerében:

```sh
npm --prefix second_chef ci
npm run build
npm start
```

A `second_chef` könyvtárból ugyanez: `npm ci`, `npm run build`, `npm start`.
A build automatikusan generálja a Prisma-klienst, és a TypeScript-hibák ellenőrzése is bekapcsolva marad.
A felület adatbázisból tölti a recepteket, a kamrát és a profilt. A build nem kérdez le adatbázist; futáskor szükséges a kapcsolat.

## Elérés másik eszközről

A szerver minden hálózati interfészen figyel (`0.0.0.0`), alapértelmezés szerint a 3000-es porton.
Ugyanazon hálózat másik eszközén a szervergép IPv4-címét kell megnyitni, például `http://192.168.1.20:3000`.
A `localhost` mindig azt az eszközt jelenti, amelyen a böngésző fut.
A szervergépnek és a kiszolgálónak futnia kell, és a hálózatnak/tűzfalnak engednie kell a kapcsolatot.

Másik port a `second_chef` könyvtárból:

```sh
npm start -- --port 3100
```

## Nyilvános webcím

A hálózati IP-cím nem nyilvános internetes tárhely. Nyilvános eléréshez a projektet Next.js/Node.js futtatását támogató tárhelyre kell telepíteni.

A tárhely beállításai:

- Projektkönyvtár / Root Directory: `second_chef`
- Telepítés: `npm ci`
- Build: `npm run build`
- Indítás saját Node.js szerveren: `npm start`
- Node.js: 24 LTS
- A tárhely által megadott `PORT` környezeti változót a Next.js induláskor használja.

A domain és a HTTPS a kiválasztott tárhelyen állítható be. A `page.tsx` fájlt nem lehet önmagában HTML-fájlként feltölteni vagy dupla kattintással futtatni.

## Adatbázis és tesztfiók

A second_chef könyvtárban másold a .env.example fájlt .env néven, és állítsd be (a .env.local is működik; ha mindkettő megvan, a .env.local értékei az erősebbek):

- DATABASE_URL: PostgreSQL-kapcsolat a futó alkalmazásnak.
- DIRECT_URL: közvetlen kapcsolat a külön adatbázis-frissítő parancsnak (opcionális).
- TEST_USER_ID=1: egy létező tesztfiók azonosítója. Ennek kamráját és profilját látják a be nem jelentkezett látogatók.
- GUEST_CAN_EDIT (opcionális): `1` esetén a vendégek is szerkeszthetik a közös tesztfiók kamráját és profilját (például bemutatóhoz). Alapértelmezés szerint a mentéshez bejelentkezés kell, ahogy a specifikáció előírja.
- SESSION_SECRET: legalább 32 véletlen karakter, ez írja alá a bejelentkezési sütit. Ha üres, a szerver minden induláskor újat készít, ezért újraindításkor mindenki kijelentkezik.

### Új, üres adatbázis

```sh
npm run db:setup
```

A `scripts/setup-db.cjs` előbb a `dokumentacio/database/sqlDump.sql` sémáját, majd a `seed.sql` demóadatait tölti be. Ha a táblák már léteznek, a sémát kihagyja. A seed minden táblát kiürít, ezért csak akkor fut le, ha még nincs fiók; ha mégis kell, a `--reset-data` kapcsoló kényszeríti (`node scripts/setup-db.cjs --reset-data`). Ez minden adatot töröl.

### Meglévő, régebbi adatbázis frissítése

A régi Prisma-migráció a mostanitól eltérő User táblát ír le. Ezen az adatbázison ne futtass resetet vagy a régi migrációs láncot. A frissítés adatvesztés nélkül megy:

```sh
npm run db:migrate
npx prisma generate
npm run build
npm start
```

- `apply-recommendation-migration.cjs`: hozzáadja a fiok.makrocelok és a huto.mennyiseg/egyseg/kategoria mezőket.
- `apply-account-migration.cjs`: a fiok.id oszlopot automatikus (identity) azonosítóvá alakítja, a számlálót a legnagyobb meglévő azonosítóhoz igazítja, és egyedi indexet tesz a kisbetűsített e-mail-címre. Ha kis- és nagybetűtől függetlenül azonos e-mail-címet talál, kiírja az érintett fiókazonosítókat, és nem változtat semmit.
- `apply-saved-items-migration.cjs`: létrehozza a `kedvenc` és a `bevasarlo_tetel` táblát (fiókhoz kötött kedvencek és bevásárlólista). Fiók törlésekor ezek sorai is törlődnek.
- `apply-pantry-details-migration.cjs`: hozzáadja a huto.lejarat (dátum) és a huto.megjegyzes (legfeljebb 160 karakter) mezőt, és létrehozza a `kerulendo_alapanyag` táblát (a profilban megadott, nem kedvelt alapanyagok).
- `apply-ratings-migration.cjs`: létrehozza a `recept_ertekeles` táblát (Ízlésteszt: tetszik / nem kérem fiókonként és receptenként). Fiók vagy recept törlésekor a sorai is törlődnek.

Mind az öt szkript tranzakcióban fut, ismét futtatható, részben eltérő séma esetén megáll, és ilyenkor semmit sem változtat. A friss `sqlDump.sql` már mindegyik változást tartalmazza. A Prisma migrációs előzményének későbbi rendezéséhez külön baseline szükséges. Az automatikus build nem módosít adatbázist.

Az `npm run check:deployment` csak olvas: ellenőrzi a kapcsolatot, a szükséges oszlopokat, a fiókazonosító-számlálót és az e-mail-indexet, a tesztfiókot és a recepteket.

## Bejelentkezés és regisztráció

A fejléc „Belépés” gombja a `#account` nézetet nyitja, ahol bejelentkezés és regisztráció fül van.

- POST /api/chef/auth/register: `{ email, password }`. Az e-mail kisbetűsítve kerül a `fiok` táblába, a jelszó bcrypt-hash-ként (12-es költség). A jelszó legalább 10 karakter, benne betű és szám, legfeljebb 72 bájt, és nem lehet gyakori, kiszivárgott jelszó (pl. `Jelszo12345`, `Budapest2024`). Ezt az `app/lib/password-rules.ts` ellenőrzi helyben, a jelszó nem kerül külső szolgáltatáshoz; ugyanez a modul adja a regisztrációs űrlap szabályait is. Foglalt e-mail-címre hibát ad; két egyszerre beküldött regisztrációnál is csak az egyik sikerülhet, ezt a `lower(email)` egyedi index garantálja. Az azonosítót az adatbázis adja (identity oszlop). Az új fiók üres kamrával és alapértelmezett makrócélokkal indul.
- POST /api/chef/auth/login: sikeres belépéskor `sc_session` sütit állít be (HttpOnly, SameSite=Lax, HTTPS-en Secure, 30 napig érvényes). A süti a fiók azonosítóját, a lejáratot és egy HMAC-SHA256 aláírást tartalmaz; szerveroldali munkamenet-tábla nincs. Ismeretlen e-mail-cím és hibás jelszó esetén ugyanaz az üzenet jön. Öt sikertelen próbálkozás után 15 percig zárolja az adott IP-cím és e-mail párost (memóriában, újraindításkor törlődik).
- POST /api/chef/auth/logout: törli a sütit.
- POST /api/chef/auth/password: `{ currentPassword, newPassword }`. Bejelentkezést kér (401). Az új jelszóra a regisztráció szabályai érvényesek, és nem lehet azonos a régivel. Hibás jelenlegi jelszónál semmi sem változik, és a próbálkozás a belépéssel közös zárolásba számít (öt hiba után 15 perc, IP-cím és e-mail szerint). A többi eszközön kiadott süti a lejáratáig érvényes marad, mert szerveroldali munkamenet-tábla nincs.
- DELETE /api/chef/account: `{ password }`. Jelszó-megerősítés után egy tranzakcióban törli a fiókot és minden hozzá tartozó sort (`huto`, `allergen_fiok_osszekoto`, `kerulendo_alapanyag`, `kedvenc`, `bevasarlo_tetel`, `recept_ertekeles`, `velemeny_receptrol`, `velemeny_alapanyagrol`), majd törli a sütit. A hibás jelszó itt is a közös zárolásba számít.
- GET /api/chef/account/export: a bejelentkezett fiók összes adata letölthető JSON-fájlként (`second-chef-adataim-ÉÉÉÉ-HH-NN.json`, `format: "second-chef-export/1"`): fiók, allergiák, kerülendő alapanyagok, kamra, kedvencek, bevásárlólista, értékelések és vélemények. A jelszó-hash és más fiók adata nincs benne.

A TEST_USER_ID közös bemutatófiók jelszava nem cserélhető, és a fiók nem törölhető (400-as válasz); a felület ezt a GET /api/chef `account.demo` mezőjéből tudja.

Bejelentkezett látogatónál a GET /api/chef, a kamra- és a profilmentés a saját fiókot használja, a válasz `account` mezője pedig `{ email, demo }`, ahol a `demo` a TEST_USER_ID közös fiókot jelzi. Be nem jelentkezett látogatók a TEST_USER_ID közös fiókját látják, de nem menthetnek: a kamra- és profilmentés 401-es választ ad (`{ error, signIn: true }`), a felület pedig a Kamra és a Profil nézetben belépésre hív. A `GUEST_CAN_EDIT=1` ezt feloldja; a GET /api/chef `guestCanEdit` mezője jelzi, melyik mód él.

### Kedvencek és bevásárlólista

Bejelentkezett felhasználónál a GET /api/chef `saved` mezője tartalmazza a kedvenc receptek azonosítóit és a bevásárlólistát; vendégnél ez `null`, és mindkettő a böngészőben (localStorage) tárolódik. Minden végpont bejelentkezést kér (401), és csak a saját fiók sorait látja és módosítja.

- POST / DELETE /api/chef/favorites: `{ recipeId }`, ismételt mentés nem hiba.
- POST /api/chef/shopping: `{ items: [{ name, qty, source }] }` (1–50 tétel, fiókonként legfeljebb 300), a létrehozott tételeket adja vissza.
- PATCH /api/chef/shopping: `{ id, bought }`. DELETE: `{ id }` egy tételt, `{ bought: true }` az összes megvettet törli.
- POST /api/chef/ratings: `{ ratings: [{ recipeId, liked }] }` (1–500 elem), ahol a `liked` `true` (tetszik), `false` (nem kérem) vagy `null` (visszavonás). Ismételt értékelés felülírja az előzőt, ismeretlen receptet kihagy, és a fiók összes értékelését adja vissza. Vendégnél az értékelések a böngészőben maradnak, belépéskor ezzel a végponttal kerülnek át.
- POST /api/chef/saved/import: `{ favorites, shopping }`. Belépéskor ezzel kerül át a böngészőben gyűjtött lista a fiókba; ismeretlen recepteket és a listán már nyitottként szereplő tételeket kihagyja.

A seed négy demófiókjának (pl. kovacs.anna@example.hu) jelszava: `SecondChef2027`. Csak bemutatóhoz; éles adatbázisban cseréld le.

## Ajánlás és mentés

A GET /api/chef a functions.ts personalizedFoods függvényén át tölti az adatokat. Előbb kizárja a fiók allergénjeivel összekapcsolt hozzávalókat tartalmazó recepteket. Ezután a kamrában meglévő hozzávalók aránya, az egyező hozzávalók száma, a kedvelt kategória és a makrócélokhoz való közelség alapján rendez, végül receptazonosítóval dönt azonos pontszámnál.

Legfeljebb öt, legalább egy kamra-alapanyagot és a kedvelt kategóriát egyeztető recept kerül az első részbe. Kategória megadása nélkül bármelyik kategória megfelel. Az összes többi megengedett recept az „Ezek is tetszhetnek” részben látszik, ismétlődés nélkül. Üres kamra, nulla egyezés, illetve keresés/szűrés miatti üres rész külön üzenetet kap. Nulla készlet nem számít meglévő alapanyagnak.

A PATCH /api/chef/profile menti a kategóriát, az allergéneket, a kerülendő alapanyagokat és a makrócélokat: `{ preference, allergyIds, dislikedIds, macros }`. A kerülendő alapanyagot tartalmazó receptek kimaradnak az ajánlásból; a GET /api/chef `hiddenByDislikes` mezője mondja meg, hány recept rejtett emiatt.

A POST /api/chef/pantry hozzáadja vagy frissíti a kiválasztott alapanyagot: `{ ingredientId, qty, unit, category, expires, note }`, ahol az `expires` `ÉÉÉÉ-HH-NN` dátum vagy `null`, a `note` legfeljebb 160 karakter. A 0 mennyiség „elfogyott” tételt jelent: a listán marad, de nem számít meglévő alapanyagnak. A DELETE ugyanitt eltávolítja a tételt. Sikeres mentés után frissül az ajánlás. Azonos egyezésnél előbbre kerülnek azok a receptek, amelyek a 3 napon belül lejáró kamratételeket használják fel; ez sosem előzi meg a jobb kamra-egyezést. A profil étrendválasztója helyett az adatbázis valódi receptkategóriái szerepelnek; a húsmentes szűrőhöz jelenleg nincs megbízható étrendi besorolás.

A recept-alapanyag összekötő tábla nem tartalmaz szükséges mennyiséget vagy egységet, ezért ezeknél „Nincs megadva” jelenik meg. Az alapanyag-egyezés a jelenlétet jelzi, nem a megfelelő mennyiséget. Az elkészítési lépések és a tápértékek (energia, fehérje, szénhidrát, zsír, rost) a recept JSON mezőiből jönnek; hiányzó tápértékből nem lesz kitalált nulla. A receptablak adagonként és a választott adagszámra összesen mutatja őket, mellette az összetevők allergénjeit. A nehézség becslés, mert az adatbázisban nincs ilyen mező: legfeljebb 30 perc és 4 lépés „Könnyű”, legalább 90 perc vagy 7 lépés „Nehéz”, minden más „Közepes”. Hiányzó képnél helyettesítő grafika jelenik meg.

A kedvencek nézete is tiszteletben tartja a profil allergénkizárásait.

### Ízlésteszt és vélemények

A Felfedezés nézet „Ízlésteszt” módjában egyesével jönnek a még nem értékelt receptek: jobbra húzás vagy → tetszik, balra húzás vagy ← nem kérem, Backspace visszavonja az utolsó döntést. Bejelentkezve a döntések a `recept_ertekeles` táblába kerülnek, és a rangsort is alakítják: a nem kért receptek a lista végére kerülnek és nem lesznek ajánlottak; azonos kamra-egyezésnél előbbre kerül, ami egy kedvelt recept kategóriájába esik vagy annak alapanyagait használja, és hátrébb, ami egy nem kért recept alapanyagaira épül. A kamra-egyezést ez sosem előzi meg.

A receptablak „Mások véleménye” része az összes fiók értékeléséből számolt kedvelési arányt és darabszámot, valamint a `velemeny_receptrol` szöveges véleményeit mutatja, szerző nélkül; az API sem ad vissza fiókazonosítót vagy e-mail-címet. Itt a saját értékelés is beállítható.

## Adatkezelés és akadálymentesség

A `#privacy` nézet (Adatkezelés és sütik) leírja, milyen adatot tárolunk, mire, meddig, és hogyan lehet letölteni vagy törölni; a kezdőlap láblécéből, a regisztrációs űrlapról és a Fiókom oldalról érhető el. Egyetlen süti van, a bejelentkezéshez szükséges `sc_session`, ezért nincs beleegyezést kérő sáv. Ha új sütit, külső szolgáltatást vagy új tárolt adatot vezettek be, a tájékoztatót (`app/components/legal/PrivacyView.tsx`) is frissíteni kell.

Akadálymentesség:

- Az első Tab-lépés az „Ugrás a tartalomra” link. Nézetváltáskor a fókusz az új nézet címére kerül, a kezdőlap tartalomjegyzéke a választott fejezetre viszi.
- A kis szövegek kontrasztja legalább 4,5:1. Ezért lett a kiemelőszín `#bd3f29` (korábban `#c9432c`, 4,2:1), és a paradicsomszínű sávokon világos a kis szöveg.
- `prefers-reduced-motion` esetén nincs parallax, görgetéshez kötött áttűnés vagy hosszan rögzített szakasz: a borító nem tart ki, a „kiadásod” szakasz sima szakasz, a receptsáv vízszintesen görgethető, az Ízlésteszt kártyái animáció nélkül váltanak.
- Lighthouse akadálymentességi mérés (Chrome DevTools, Lighthouse fül, „Accessibility” kategória): 2026-12-08-án a production buildön a kezdőlap és a `#discover` nézet is 100 pontot kapott, mobil és asztali beállítással.

## Ellenőrzés

```sh
npm test
npx tsc --noEmit
npm run build
```

A futó helyi szerver és a tesztadatbázis teljes bekötési ellenőrzése: node scripts/check-chef-integration.cjs. A parancs átmenetileg módosítja a tesztprofilt és egy kamratételt, majd finally ágban visszaállítja az eredeti adatokat. Helyi, más által épp nem szerkesztett tesztfiókon futtasd.

A Route Handlerek működése: https://nextjs.org/docs/app/getting-started/route-handlers


## Képek külső tárhelyről

A receptek `kep.fo_kep` mezőjében teljes HTTPS-képlink tárolható. A szerver ezt
közvetlenül továbbadja a felületnek; nincs szükség képfájlokra a `public` mappában.
A korábbi `/img/receptek/...` hivatkozásokat az alkalmazás a
`public/photo-credits.json` fotókatalógus alapján működő külső URL-ekre fordítja.
Az új seed már a teljes URL-eket tartalmazza. A meglévő adatbázis régi útvonalait
opcionálisan a `scripts/use-photo-urls.sql` frissíti; a már beállított egyedi URL-eket megőrzi.

Saját felhős tárhelyre váltáskor a `kep.fo_kep` mezőbe az adott kép új HTTPS URL-jét írd.
Ha a régi mappaszerkezetet tartod meg, a `RECIPE_IMAGE_BASE_URL` környezeti változóba
megadhatod a tárhely közös HTTPS-prefixét. Például `https://cdn.sajat-domain.hu/kepek`
esetén a `/img/receptek/gulyasleves.jpg` útvonal a
`https://cdn.sajat-domain.hu/kepek/img/receptek/gulyasleves.jpg` URL-ről töltődik.
A teljes adatbázisbeli HTTPS URL elsőbbséget élvez a közös prefixszel szemben.
A tárhelynek a képeket a böngészők számára elérhetővé kell tennie.

Ha a felület HTML-választ jelez az `/api/chef` helyén, ellenőrizd a futó Next.js-verziót
és a projektkönyvtárat. A statikus `dist` változat nem szolgál ki adatbázisos API-t.
A `503 application/json` válasz már működő API-útvonalat jelent, de hiányzó vagy
hibás adatbázis-/tesztfiók-beállítást jelezhet; ezt a `npm run check:deployment` vizsgálja.

