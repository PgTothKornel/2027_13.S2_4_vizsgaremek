"use client";

// Adatkezelési és sütitájékoztató (#privacy). Keep it in step with what the code really stores:
// prisma/schema.prisma (fiók tables), app/lib/auth.ts (the one cookie) and app/components/saved-items.ts (localStorage).
import { useChef } from "../SecondChefProvider";

const stored = [
  { what: "Fiók", data: "E-mail-cím, a jelszó bcrypt-lenyomata (magát a jelszót nem tároljuk), a regisztráció ideje.", why: "Bejelentkezés, a fiók azonosítása." },
  { what: "Profil", data: "Kedvenc kategória, napi makrócélok, kizárt allergének, kerülendő alapanyagok.", why: "Az ajánlások szűrése és sorrendje." },
  { what: "Kamra", data: "Alapanyagok mennyiséggel, egységgel, kategóriával, lejárati dátummal és megjegyzéssel.", why: "Mit tudsz megfőzni, mi jár le hamarosan." },
  { what: "Kedvencek és bevásárlólista", data: "Elmentett receptek, a lista tételei és állapotuk.", why: "Hogy bármelyik eszközről elérd őket." },
  { what: "Ízlésteszt", data: "Mely receptek tetszettek, és melyeket nem kéred.", why: "Az ajánlási sorrend. Mások csak összesített számot látnak, nevet vagy e-mail-címet nem." },
];

export default function PrivacyView() {
  const { account } = useChef();
  return (
    <article className="ed-wrap ed-body privacy" aria-labelledby="privacy-title">
      <p className="ed-kicker">Adatkezelés és sütik</p>
      <h1 id="privacy-title" className="privacy__title">Mit tárolunk rólad, és miért?</h1>
      <p className="privacy__lede">
        A Second Chef iskolai vizsgaremek, nem kereskedelmi szolgáltatás. Csak azt tároljuk, ami a receptajánláshoz
        kell, nem adjuk tovább senkinek, és nem használunk reklám- vagy statisztikai sütit.
      </p>

      <section aria-labelledby="privacy-data">
        <h2 id="privacy-data">Milyen adatot és miért</h2>
        <div className="privacy__table" role="region" aria-labelledby="privacy-data" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Mi</th><th scope="col">Milyen adat</th><th scope="col">Mire kell</th></tr></thead>
            <tbody>
              {stored.map(row => (
                <tr key={row.what}><th scope="row">{row.what}</th><td>{row.data}</td><td>{row.why}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Az allergiák egészségügyi adatnak számíthatnak. Csak akkor tároljuk őket, ha te megadod, kizárólag a receptek
          kiszűrésére használjuk, és a Profil oldalon bármikor törölheted őket.
        </p>
      </section>

      <section aria-labelledby="privacy-guest">
        <h2 id="privacy-guest">Bejelentkezés nélkül</h2>
        <p>
          Vendégként a kedvenceid, a bevásárlólistád és az ízlésteszt döntései csak a böngésződben maradnak
          (localStorage, <code>secondchef-</code> kezdetű kulcsok). A szerverre csak akkor kerülnek, amikor belépsz,
          és akkor a fiókodba mentjük át őket. A böngésző adatainak törlésével eltűnnek.
        </p>
      </section>

      <section aria-labelledby="privacy-retention">
        <h2 id="privacy-retention">Meddig őrizzük, és hogyan törölheted</h2>
        <p>
          Az adataidat addig tároljuk, amíg a fiókod létezik. A Fiókom oldalon a <strong>Fiók törlése</strong> a fiókot
          és minden hozzá tartozó sort azonnal, véglegesen törli: kamrát, profilt, kedvenceket, listát, értékeléseket.
          Az adatbázis-szolgáltató biztonsági mentéseiből a saját megőrzési ideje szerint tűnnek el.
        </p>
        <ul>
          <li><strong>Hozzáférés és hordozhatóság:</strong> a Fiókom oldalon a „Saját adataim letöltése” gomb egy JSON-fájlban adja ki mindazt, amit a fiókodról tárolunk (a jelszó-lenyomat nélkül).</li>
          <li><strong>Helyesbítés:</strong> a kamrát és a profilt bármikor átírhatod, a jelszavadat a Fiókom oldalon cserélheted.</li>
          <li><strong>Törlés:</strong> egyes tételeket a saját oldalukon, a teljes fiókot a Fiókom oldalon.</li>
          <li><strong>Panasz:</strong> a Nemzeti Adatvédelmi és Információszabadság Hatóságnál (NAIH) tehetsz.</li>
        </ul>
        <p><a className="ed-button ed-button--ghost" href="#account">{account ? "Fiókom: letöltés és törlés" : "Belépés vagy regisztráció"}</a></p>
      </section>

      <section aria-labelledby="privacy-cookies">
        <h2 id="privacy-cookies">Sütik</h2>
        <p>
          Egyetlen sütit használunk: az <code>sc_session</code> a bejelentkezésedet jegyzi meg. Csak a fiókod azonosítóját,
          a lejárat idejét és egy aláírást tartalmaz, JavaScriptből nem olvasható (HttpOnly), más oldalra nem küldjük
          (SameSite=Lax), és 30 nap után vagy kijelentkezéskor törlődik.
        </p>
        <p>
          Ez a süti a bejelentkezéshez feltétlenül szükséges, ezért nem kell hozzá beleegyezés, és nincs sütisáv.
          Vendégként egyáltalán nem kapsz sütit.
        </p>
      </section>

      <section aria-labelledby="privacy-third">
        <h2 id="privacy-third">Külső szolgáltatások</h2>
        <p>
          Az oldal a Vercel tárhelyén fut, az adatok egy PostgreSQL-adatbázisban vannak. A receptfotók az Unsplash
          szervereiről, a betűtípusok a Google Fonts szervereiről töltődnek be: ezek a szolgáltatók a letöltéskor látják
          a böngésződ IP-címét, de fiókadatot nem kapnak tőlünk.
        </p>
      </section>
    </article>
  );
}
