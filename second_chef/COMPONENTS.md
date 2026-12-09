# Second Chef komponensek

Az `app/page.tsx` szerverkomponens állítja össze a teljes felületet. A `layout.tsx` tartalmazza a globális stílusokat, a magyar nyelv beállítását és a metaadatokat.

- `app/components/home/MagazineHome.tsx`: a kezdőlap magazinszámként: borító, tartalomjegyzék, hűtős fejezet, „A te kiadásod” (bepipált alapanyagokból újraszámolt egyezés, borító- és hátsóborító-cím), receptsor, biztonsági fejezet, hátsó borító. Adatai: `app/lib/issue-data.ts` (8 recept a seed adatbázisból).
- `public/scrollcraft/scrollcraft.js` és `app/ui/scrollcraft.css`: a görgetésvezérelt motor (pin, parallaxis, vízszintes receptsor, kinetikus sorok); csak a kezdőlapon fut, nézetváltáskor leáll. `app/ui/magazine.css`: a kezdőlap stílusai.
- `app/components/navigation/`: közös fejléc minden nézetben (Kezdőlap, Felfedezés, Kamrám, Kedvencek, Lista, Profil, kereső, „Mit főzzek?”; a borítón átlátszó, görgetésre papírszínű), mobilmenü és mobil alsó sáv.
- `app/components/app/Editorial.tsx`: az alkalmazásnézetek közös elemei: nyitósáv fotóval és valós számokkal, adatbázis-állapotsáv, vendégeknek szóló „belépés a mentéshez” sáv (`editable`), üres állapot, oldalsáv-blokk, receptsor és a nyomtatott szám receptjei, ha az adatbázis nem érhető el. Stílusai: `app/ui/app.css`.
- `app/components/recipes/`: közös receptkártya, felfedezés, kedvencek és receptablak. A `SwipeDeck.tsx` a Felfedezés „Ízlésteszt” módja: húzással (egér, érintés), gombokkal és nyílbillentyűkkel is használható, egy lépés visszavonható, a képernyőolvasó élő régióban hallja a kártyát és a döntést, csökkentett mozgásnál animáció nélkül vált. A receptablak mutatja a kedvelési arányt, a szöveges véleményeket és a saját értékelés gombjait.
- `app/components/pantry/`, `shopping/`, `profile/`: az alkalmazás további nézetei. A kamrában a tételre kattintva szerkesztő ablak nyílik (mennyiség, egység, polc, lejárat, megjegyzés); az „Elfogyott” gomb 0-ra állítja a mennyiséget, a „Pótolva” újra megnyitja a szerkesztőt. A „Hamarosan lejár” blokk a lejárt és a 3 napon belül lejáró tételeket listázza. A profilban kereshető lista kezeli a kerülendő alapanyagokat.
- `app/lib/pantry-dates.ts` (lejárati állapot és felirat) és `app/lib/recipe-facts.ts` (nehézségbecslés, tápérték adagonként és összesen): tiszta segédfüggvények, egységtesztekkel.
- `app/components/account/AccountView.tsx`: a `#account` nézet bejelentkezés és regisztráció füllel, belépve fiókösszefoglalóval és kijelentkezéssel. Az `AccountSettings.tsx` alatta három nyitható szakasz: jelszócsere, saját adatok letöltése (JSON) és fiók törlése jelszó-megerősítéssel; a közös bemutatófióknál a csere és a törlés helyett magyarázat áll. Szerveroldala: `app/lib/auth.ts` (aláírt munkamenet-süti, bemenetellenőrzés, próbálkozáskorlát) és `app/lib/password-rules.ts` (a szerver és az űrlap közös jelszószabályai) és az `/api/chef/auth/*` végpontok a `chef-api.ts`-ben.
- `app/components/legal/PrivacyView.tsx`: a `#privacy` nézet (adatkezelési és sütitájékoztató): tárolt adatok és céljuk, vendégmód, megőrzés és törlés, az egyetlen süti, külső szolgáltatások.
- `SecondChefProvider.tsx`: közös React-állapot, hash-alapú nézetváltás és értesítések. Nézetváltáskor a fókuszt az új nézet címére (h1) teszi; a fejléc első eleme az „Ugrás a tartalomra” link (`Navigation.tsx`). A `canEdit` mondja meg, menthet-e a látogató (bejelentkezve, vagy `GUEST_CAN_EDIT=1` esetén).
- `saved-items.ts`: kedvencek, bevásárlólista és Ízlésteszt-értékelések. Vendégnél a böngészőben, bejelentkezve a fiókban (`/api/chef/favorites`, `/api/chef/shopping`) tárol; a változás azonnal látszik, és visszaáll, ha a szerver elutasítja. Belépéskor a helyi elemeket átemeli a fiókba.
- `PageView.tsx`: a nézetek közös kerete (teljes szélesség, oldalmenü nélkül); `Modal.tsx`: újrahasználható natív párbeszédablak.
- `PageMotion.tsx`: olvasási sáv és papírszemcse az alkalmazásnézetekhez.
- `app/lib/demo-data.ts`: típusozott bemutatóadatok; `public/assets/`: a weboldal képei.
- `app/ui/second-chef.css`: a meglévő weboldal reszponzív megjelenése.

A meglévő `#home`, `#discover`, `#pantry`, `#favorites`, `#shopping` és `#profile` hivatkozások megmaradtak. Az interaktív komponensek `use client` jelölést kapnak; a statikus kezdőlapi szakaszokat a szerver állítja elő.

A receptek, kamra-egyezések és hozzávaló-elérhetőségek továbbra is a korábbi bemutatóadatok. A profilbeállítások mentése helyi; valódi személyre szabás és adatbázis-integráció még nincs bekötve. A kedvencek, kamra és bevásárlólista a korábbi `secondchef-*` böngészős tárkulcsokat használják.

Indítás a `second_chef` könyvtárból: `npm run dev`. Éles build: `npm run build`.

## Ellenőrzés

A komponensek, a `page.tsx` és a `layout.tsx` TypeScript-ellenőrzése sikeres. Böngészőben ellenőrizve: nézetváltás, receptszűrés és keresés, kedvencmentés, receptablak, adagszám, hiányzók hozzáadása a listához, kamratétel hozzáadása/törlése és újratöltés utáni megőrzése.

A teljes éles build, a Prisma-kliens generálása és a TypeScript-ellenőrzés sikeres. A Prisma CLI, kliens és PostgreSQL-adapter verziója egységesen 7.10.0; a kliens telepítéskor és build előtt automatikusan generálódik. A meglévő adatbázis-konfigurációk ugyanazt az opcionális kapcsolatbeállítást használják.

Az indítás és a tárhelybeállítások a [DEPLOYMENT.md](DEPLOYMENT.md) fájlban találhatók.
