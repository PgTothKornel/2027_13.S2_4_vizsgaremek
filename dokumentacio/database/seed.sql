-- =====================================================================
-- Seed fájl (PostgreSQL) – receptes alkalmazás
-- A demófiókok jelszava SecondChef2027 (valódi bcrypt-hash, csak bemutatóhoz).
-- Futtatás a second_chef mappából, a sqlDump.sql után: npm run db:setup
-- (vagy kézzel: npx prisma db execute --file ../dokumentacio/database/seed.sql)
-- A tápanyagértékek 100 g (alapanyag), illetve 1 adag (recept) mennyiségre értendők.
-- =====================================================================

BEGIN;

-- Újrafuttathatóság: törlés függőségi sorrendben
TRUNCATE TABLE
    "velemeny_alapanyagrol",
    "velemeny_receptrol",
    "allergen_fiok_osszekoto",
    "huto",
    "recept_alapanyag_osszekoto",
    "allergen_alapanyag_osszekoto",
    "recept",
    "Kategoria",
    "mertekegysegek",
    "allergenek",
    "alapanyag",
    "fiok"
CASCADE;

-- ---------------------------------------------------------------------
-- Profilok
-- ---------------------------------------------------------------------
-- Demófiókok: mind a négy jelszava SecondChef2027 (bcrypt, 10-es költség). Csak bemutatóhoz.
INSERT INTO "fiok" ("id", "email", "password", "created", "preferencia") VALUES
(1, 'kovacs.anna@example.hu',  '$2b$10$URV5wdPATo5VsWK34CurEeuGM7f.TKay7v1sO03eZ0PZfyWEhDZVS', '2025-01-12 09:15:00', 'Leves'),
(2, 'nagy.bence@example.hu',   '$2b$10$URV5wdPATo5VsWK34CurEeuGM7f.TKay7v1sO03eZ0PZfyWEhDZVS', '2025-02-03 18:42:00', 'Tésztaétel'),
(3, 'szabo.eszter@example.hu', '$2b$10$URV5wdPATo5VsWK34CurEeuGM7f.TKay7v1sO03eZ0PZfyWEhDZVS', '2025-03-21 07:30:00', 'Halas étel'),
(4, 'toth.gabor@example.hu',  '$2b$10$URV5wdPATo5VsWK34CurEeuGM7f.TKay7v1sO03eZ0PZfyWEhDZVS', '2025-05-09 20:05:00', 'Reggeli');

-- ---------------------------------------------------------------------
-- Allergének (a 14 EU-s kötelezően jelölendő allergén)
-- ---------------------------------------------------------------------
INSERT INTO "allergenek" ("id", "nev") VALUES
(1,  'Glutén'),
(2,  'Tej (laktóz)'),
(3,  'Tojás'),
(4,  'Mogyoró'),
(5,  'Diófélék'),
(6,  'Szója'),
(7,  'Hal'),
(8,  'Rákfélék'),
(9,  'Zeller'),
(10, 'Mustár'),
(11, 'Szezámmag'),
(12, 'Szulfitok'),
(13, 'Csillagfürt'),
(14, 'Puhatestűek');

-- ---------------------------------------------------------------------
-- Alapanyagok (tápanyag: 100 g-ra)
-- ---------------------------------------------------------------------
INSERT INTO "alapanyag" ("id", "nev", "tapanyag") VALUES
(1,  'Búzaliszt (BL55)',        '{"kcal":364,"feherje_g":10.3,"szenhidrat_g":76.0,"zsir_g":1.0,"rost_g":2.7}'),
(2,  'Tojás',                   '{"kcal":143,"feherje_g":12.6,"szenhidrat_g":0.7,"zsir_g":9.5,"rost_g":0.0}'),
(3,  'Tej (2,8%)',              '{"kcal":52,"feherje_g":3.4,"szenhidrat_g":4.8,"zsir_g":2.8,"rost_g":0.0}'),
(4,  'Vaj',                     '{"kcal":717,"feherje_g":0.9,"szenhidrat_g":0.1,"zsir_g":81.0,"rost_g":0.0}'),
(5,  'Kristálycukor',           '{"kcal":387,"feherje_g":0.0,"szenhidrat_g":100.0,"zsir_g":0.0,"rost_g":0.0}'),
(6,  'Csirkemell',              '{"kcal":120,"feherje_g":22.5,"szenhidrat_g":0.0,"zsir_g":2.6,"rost_g":0.0}'),
(7,  'Burgonya',                '{"kcal":77,"feherje_g":2.0,"szenhidrat_g":17.0,"zsir_g":0.1,"rost_g":2.2}'),
(8,  'Sárgarépa',               '{"kcal":41,"feherje_g":0.9,"szenhidrat_g":9.6,"zsir_g":0.2,"rost_g":2.8}'),
(9,  'Vöröshagyma',             '{"kcal":40,"feherje_g":1.1,"szenhidrat_g":9.3,"zsir_g":0.1,"rost_g":1.7}'),
(10, 'Fokhagyma',               '{"kcal":149,"feherje_g":6.4,"szenhidrat_g":33.0,"zsir_g":0.5,"rost_g":2.1}'),
(11, 'Paradicsom',              '{"kcal":18,"feherje_g":0.9,"szenhidrat_g":3.9,"zsir_g":0.2,"rost_g":1.2}'),
(12, 'Édes paprika (TV)',       '{"kcal":27,"feherje_g":1.0,"szenhidrat_g":6.3,"zsir_g":0.2,"rost_g":2.1}'),
(13, 'Olívaolaj',               '{"kcal":884,"feherje_g":0.0,"szenhidrat_g":0.0,"zsir_g":100.0,"rost_g":0.0}'),
(14, 'Rizs (fehér, nyers)',     '{"kcal":360,"feherje_g":6.7,"szenhidrat_g":79.0,"zsir_g":0.7,"rost_g":1.3}'),
(15, 'Spagetti (száraztészta)', '{"kcal":371,"feherje_g":13.0,"szenhidrat_g":75.0,"zsir_g":1.5,"rost_g":3.2}'),
(16, 'Marhahús (darabolt)',    '{"kcal":158,"feherje_g":21.0,"szenhidrat_g":0.0,"zsir_g":8.0,"rost_g":0.0}'),
(17, 'Tejföl (20%)',           '{"kcal":204,"feherje_g":3.0,"szenhidrat_g":3.5,"zsir_g":20.0,"rost_g":0.0}'),
(18, 'Trappista sajt',          '{"kcal":350,"feherje_g":25.0,"szenhidrat_g":1.5,"zsir_g":27.0,"rost_g":0.0}'),
(19, 'Étcsokoládé (70%)',       '{"kcal":546,"feherje_g":5.0,"szenhidrat_g":61.0,"zsir_g":31.0,"rost_g":7.0}'),
(20, 'Banán',                   '{"kcal":89,"feherje_g":1.1,"szenhidrat_g":23.0,"zsir_g":0.3,"rost_g":2.6}'),
(21, 'Spenót',                  '{"kcal":23,"feherje_g":2.9,"szenhidrat_g":3.6,"zsir_g":0.4,"rost_g":2.2}'),
(22, 'Lencse (száraz)',         '{"kcal":352,"feherje_g":25.0,"szenhidrat_g":60.0,"zsir_g":1.1,"rost_g":31.0}'),
(23, 'Kókusztej',               '{"kcal":197,"feherje_g":2.0,"szenhidrat_g":2.8,"zsir_g":21.0,"rost_g":0.0}'),
(24, 'Tofu',                    '{"kcal":76,"feherje_g":8.0,"szenhidrat_g":1.9,"zsir_g":4.8,"rost_g":0.3}'),
(25, 'Zabpehely',               '{"kcal":372,"feherje_g":13.5,"szenhidrat_g":59.0,"zsir_g":7.0,"rost_g":10.0}'),
(26, 'Fűszerpaprika (őrölt)',   '{"kcal":282,"feherje_g":14.0,"szenhidrat_g":54.0,"zsir_g":13.0,"rost_g":35.0}'),
(27, 'Lazacfilé',               '{"kcal":208,"feherje_g":20.0,"szenhidrat_g":0.0,"zsir_g":13.0,"rost_g":0.0}'),
(28, 'Dió (héjas, magbél)',     '{"kcal":654,"feherje_g":15.0,"szenhidrat_g":14.0,"zsir_g":65.0,"rost_g":6.7}'),
(29, 'Alma',                    '{"kcal":52,"feherje_g":0.3,"szenhidrat_g":14.0,"zsir_g":0.2,"rost_g":2.4}'),
(30, 'Citrom',                  '{"kcal":29,"feherje_g":1.1,"szenhidrat_g":9.3,"zsir_g":0.3,"rost_g":2.8}'),
(31, 'Sertéskaraj', '{"kcal":143,"feherje_g":21,"szenhidrat_g":0,"zsir_g":6,"rost_g":0}'),
(32, 'Darált sertéshús', '{"kcal":263,"feherje_g":17,"szenhidrat_g":0,"zsir_g":21,"rost_g":0}'),
(33, 'Főtt sonka', '{"kcal":107,"feherje_g":18,"szenhidrat_g":1,"zsir_g":3.5,"rost_g":0}'),
(34, 'Füstölt szalonna', '{"kcal":541,"feherje_g":37,"szenhidrat_g":1.4,"zsir_g":42,"rost_g":0}'),
(35, 'Csiperkegomba', '{"kcal":22,"feherje_g":3.1,"szenhidrat_g":3.3,"zsir_g":0.3,"rost_g":1}'),
(36, 'Cukkini', '{"kcal":17,"feherje_g":1.2,"szenhidrat_g":3.1,"zsir_g":0.3,"rost_g":1}'),
(37, 'Padlizsán', '{"kcal":25,"feherje_g":1,"szenhidrat_g":6,"zsir_g":0.2,"rost_g":3}'),
(38, 'Brokkoli', '{"kcal":34,"feherje_g":2.8,"szenhidrat_g":7,"zsir_g":0.4,"rost_g":2.6}'),
(39, 'Karfiol', '{"kcal":25,"feherje_g":1.9,"szenhidrat_g":5,"zsir_g":0.3,"rost_g":2}'),
(40, 'Fehér káposzta', '{"kcal":25,"feherje_g":1.3,"szenhidrat_g":5.8,"zsir_g":0.1,"rost_g":2.5}'),
(41, 'Savanyú káposzta', '{"kcal":19,"feherje_g":0.9,"szenhidrat_g":4.3,"zsir_g":0.1,"rost_g":2.9}'),
(42, 'Sütőtök', '{"kcal":26,"feherje_g":1,"szenhidrat_g":6.5,"zsir_g":0.1,"rost_g":0.5}'),
(43, 'Zöldborsó', '{"kcal":81,"feherje_g":5.4,"szenhidrat_g":14,"zsir_g":0.4,"rost_g":5.7}'),
(44, 'Zöldbab', '{"kcal":31,"feherje_g":1.8,"szenhidrat_g":7,"zsir_g":0.2,"rost_g":2.7}'),
(45, 'Csemegekukorica', '{"kcal":86,"feherje_g":3.2,"szenhidrat_g":19,"zsir_g":1.2,"rost_g":2.7}'),
(46, 'Uborka', '{"kcal":15,"feherje_g":0.7,"szenhidrat_g":3.6,"zsir_g":0.1,"rost_g":0.5}'),
(47, 'Fejes saláta', '{"kcal":15,"feherje_g":1.4,"szenhidrat_g":2.9,"zsir_g":0.2,"rost_g":1.3}'),
(48, 'Rukkola', '{"kcal":25,"feherje_g":2.6,"szenhidrat_g":3.7,"zsir_g":0.7,"rost_g":1.6}'),
(49, 'Paradicsompüré', '{"kcal":82,"feherje_g":4.3,"szenhidrat_g":19,"zsir_g":0.5,"rost_g":4.1}'),
(50, 'Fekete olajbogyó', '{"kcal":115,"feherje_g":0.8,"szenhidrat_g":6,"zsir_g":11,"rost_g":3.2}'),
(51, 'Fetasajt', '{"kcal":264,"feherje_g":14,"szenhidrat_g":4,"zsir_g":21,"rost_g":0}'),
(52, 'Mozzarella', '{"kcal":280,"feherje_g":28,"szenhidrat_g":3,"zsir_g":17,"rost_g":0}'),
(53, 'Parmezán', '{"kcal":431,"feherje_g":38,"szenhidrat_g":4,"zsir_g":29,"rost_g":0}'),
(54, 'Habtejszín (30%)', '{"kcal":292,"feherje_g":2.4,"szenhidrat_g":3.1,"zsir_g":30,"rost_g":0}'),
(55, 'Túró (félzsíros)', '{"kcal":98,"feherje_g":12,"szenhidrat_g":3.5,"zsir_g":4,"rost_g":0}'),
(56, 'Natúr joghurt', '{"kcal":61,"feherje_g":3.5,"szenhidrat_g":4.7,"zsir_g":3.3,"rost_g":0}'),
(57, 'Napraforgóolaj', '{"kcal":884,"feherje_g":0,"szenhidrat_g":0,"zsir_g":100,"rost_g":0}'),
(58, 'Méz', '{"kcal":304,"feherje_g":0.3,"szenhidrat_g":82,"zsir_g":0,"rost_g":0.2}'),
(59, 'Kakaópor', '{"kcal":228,"feherje_g":19.6,"szenhidrat_g":57.9,"zsir_g":13.7,"rost_g":33}'),
(60, 'Fahéj (őrölt)', '{"kcal":247,"feherje_g":4,"szenhidrat_g":81,"zsir_g":1.2,"rost_g":53}'),
(61, 'Porcukor', '{"kcal":389,"feherje_g":0,"szenhidrat_g":100,"zsir_g":0,"rost_g":0}'),
(62, 'Teljes kiőrlésű kenyér', '{"kcal":247,"feherje_g":13,"szenhidrat_g":41,"zsir_g":3.4,"rost_g":7}'),
(63, 'Tonhal (konzerv, vízben)', '{"kcal":116,"feherje_g":26,"szenhidrat_g":0,"zsir_g":1,"rost_g":0}'),
(64, 'Pontyfilé', '{"kcal":127,"feherje_g":17.6,"szenhidrat_g":0,"zsir_g":5.6,"rost_g":0}'),
(65, 'Pisztráng', '{"kcal":119,"feherje_g":20.5,"szenhidrat_g":0,"zsir_g":3.5,"rost_g":0}'),
(66, 'Tőkehalfilé', '{"kcal":82,"feherje_g":18,"szenhidrat_g":0,"zsir_g":0.7,"rost_g":0}'),
(67, 'Garnélarák', '{"kcal":99,"feherje_g":24,"szenhidrat_g":0.2,"zsir_g":0.3,"rost_g":0}'),
(68, 'Kolbász', '{"kcal":330,"feherje_g":15,"szenhidrat_g":2,"zsir_g":29,"rost_g":0}'),
(69, 'Csirkecomb (bőr nélkül)', '{"kcal":121,"feherje_g":19,"szenhidrat_g":0,"zsir_g":4.7,"rost_g":0}'),
(70, 'Pulykamell', '{"kcal":104,"feherje_g":24,"szenhidrat_g":0,"zsir_g":1,"rost_g":0}'),
(71, 'Árpagyöngy', '{"kcal":352,"feherje_g":9.9,"szenhidrat_g":77.7,"zsir_g":1.2,"rost_g":15.6}'),
(72, 'Bulgur', '{"kcal":342,"feherje_g":12,"szenhidrat_g":76,"zsir_g":1.3,"rost_g":12.5}'),
(73, 'Kuszkusz', '{"kcal":376,"feherje_g":13,"szenhidrat_g":77,"zsir_g":0.6,"rost_g":5}'),
(74, 'Penne (száraztészta)', '{"kcal":371,"feherje_g":13,"szenhidrat_g":75,"zsir_g":1.5,"rost_g":3.2}'),
(75, 'Lasagne lap', '{"kcal":371,"feherje_g":13,"szenhidrat_g":75,"zsir_g":1.5,"rost_g":3.2}'),
(76, 'Tarhonya', '{"kcal":357,"feherje_g":12,"szenhidrat_g":73,"zsir_g":1.5,"rost_g":3}'),
(77, 'Vörösbab (konzerv)', '{"kcal":90,"feherje_g":6,"szenhidrat_g":14,"zsir_g":0.5,"rost_g":6}'),
(78, 'Csicseriborsó (konzerv)', '{"kcal":139,"feherje_g":7,"szenhidrat_g":22,"zsir_g":2.6,"rost_g":6}'),
(79, 'Mogyoróvaj', '{"kcal":588,"feherje_g":25,"szenhidrat_g":20,"zsir_g":50,"rost_g":6}'),
(80, 'Mandula', '{"kcal":579,"feherje_g":21,"szenhidrat_g":22,"zsir_g":50,"rost_g":12.5}'),
(81, 'Chia mag', '{"kcal":486,"feherje_g":17,"szenhidrat_g":42,"zsir_g":31,"rost_g":34}'),
(82, 'Eper', '{"kcal":32,"feherje_g":0.7,"szenhidrat_g":7.7,"zsir_g":0.3,"rost_g":2}'),
(83, 'Málna', '{"kcal":52,"feherje_g":1.2,"szenhidrat_g":12,"zsir_g":0.7,"rost_g":6.5}'),
(84, 'Áfonya', '{"kcal":57,"feherje_g":0.7,"szenhidrat_g":14,"zsir_g":0.3,"rost_g":2.4}'),
(85, 'Narancs', '{"kcal":47,"feherje_g":0.9,"szenhidrat_g":12,"zsir_g":0.1,"rost_g":2.4}'),
(86, 'Meggy', '{"kcal":50,"feherje_g":1,"szenhidrat_g":12,"zsir_g":0.3,"rost_g":1.6}'),
(87, 'Mák (őrölt)', '{"kcal":525,"feherje_g":18,"szenhidrat_g":28,"zsir_g":42,"rost_g":20}'),
(88, 'Majonéz', '{"kcal":680,"feherje_g":1,"szenhidrat_g":0.6,"zsir_g":75,"rost_g":0}'),
(89, 'Mustár', '{"kcal":66,"feherje_g":4,"szenhidrat_g":6,"zsir_g":4,"rost_g":3}'),
(90, 'Borecet', '{"kcal":19,"feherje_g":0,"szenhidrat_g":0.6,"zsir_g":0,"rost_g":0}'),
(91, 'Szójaszósz', '{"kcal":53,"feherje_g":8,"szenhidrat_g":4.9,"zsir_g":0.6,"rost_g":0.8}'),
(92, 'Gyömbér', '{"kcal":80,"feherje_g":1.8,"szenhidrat_g":18,"zsir_g":0.8,"rost_g":2}'),
(93, 'Currypor', '{"kcal":325,"feherje_g":14,"szenhidrat_g":56,"zsir_g":14,"rost_g":53}'),
(94, 'Bazsalikom (friss)', '{"kcal":23,"feherje_g":3.2,"szenhidrat_g":2.7,"zsir_g":0.6,"rost_g":1.6}'),
(95, 'Petrezselyem (zöld)', '{"kcal":36,"feherje_g":3,"szenhidrat_g":6.3,"zsir_g":0.8,"rost_g":3.3}'),
(96, 'Kapor', '{"kcal":43,"feherje_g":3.5,"szenhidrat_g":7,"zsir_g":1.1,"rost_g":2.1}'),
(97, 'Zellergumó', '{"kcal":42,"feherje_g":1.5,"szenhidrat_g":9.2,"zsir_g":0.3,"rost_g":1.8}'),
(98, 'Édesburgonya', '{"kcal":86,"feherje_g":1.6,"szenhidrat_g":20,"zsir_g":0.1,"rost_g":3}'),
(99, 'Póréhagyma', '{"kcal":61,"feherje_g":1.5,"szenhidrat_g":14,"zsir_g":0.3,"rost_g":1.8}'),
(100, 'Cékla', '{"kcal":43,"feherje_g":1.6,"szenhidrat_g":10,"zsir_g":0.2,"rost_g":2.8}'),
(101, 'Kelkáposzta', '{"kcal":27,"feherje_g":2,"szenhidrat_g":5.5,"zsir_g":0.1,"rost_g":3.1}'),
(102, 'Mazsola', '{"kcal":299,"feherje_g":3,"szenhidrat_g":79,"zsir_g":0.5,"rost_g":3.7}'),
(103, 'Szilva', '{"kcal":46,"feherje_g":0.7,"szenhidrat_g":11,"zsir_g":0.3,"rost_g":1.4}'),
(104, 'Búzadara', '{"kcal":360,"feherje_g":11,"szenhidrat_g":73,"zsir_g":1,"rost_g":3.9}'),
(105, 'Sárgabarack', '{"kcal":48,"feherje_g":1.4,"szenhidrat_g":11,"zsir_g":0.4,"rost_g":2}'),
(106, 'Zsemlemorzsa', '{"kcal":395,"feherje_g":13,"szenhidrat_g":72,"zsir_g":5,"rost_g":4}'),
(107, 'Metélt (száraztészta)', '{"kcal":371,"feherje_g":13,"szenhidrat_g":75,"zsir_g":1.5,"rost_g":3.2}'),
-- Ínyenc receptekhez felvett alapanyagok
(108, 'Kacsamell', '{"kcal":201,"feherje_g":19,"szenhidrat_g":0,"zsir_g":14,"rost_g":0}'),
(109, 'Gruyère sajt', '{"kcal":413,"feherje_g":30,"szenhidrat_g":0.4,"zsir_g":32,"rost_g":0}'),
(110, 'Marhabélszín', '{"kcal":180,"feherje_g":21,"szenhidrat_g":0,"zsir_g":10,"rost_g":0}'),
(111, 'Bárányborda (karaj)', '{"kcal":282,"feherje_g":17,"szenhidrat_g":0,"zsir_g":23,"rost_g":0}'),
(112, 'Fésűkagyló', '{"kcal":69,"feherje_g":12,"szenhidrat_g":3.2,"zsir_g":0.5,"rost_g":0}'),
(113, 'Feketekagyló', '{"kcal":86,"feherje_g":12,"szenhidrat_g":3.7,"zsir_g":2.2,"rost_g":0}'),
(114, 'Tonhalfilé (friss)', '{"kcal":144,"feherje_g":23,"szenhidrat_g":0,"zsir_g":5,"rost_g":0}'),
(115, 'Tengeri sügér filé', '{"kcal":97,"feherje_g":18,"szenhidrat_g":0,"zsir_g":2,"rost_g":0}'),
(116, 'Burrata', '{"kcal":290,"feherje_g":15,"szenhidrat_g":2,"zsir_g":25,"rost_g":0}'),
(117, 'Kecskesajt (lágy)', '{"kcal":364,"feherje_g":22,"szenhidrat_g":0.1,"zsir_g":30,"rost_g":0}'),
(118, 'Ricotta', '{"kcal":174,"feherje_g":11,"szenhidrat_g":3,"zsir_g":13,"rost_g":0}'),
(119, 'Mascarpone', '{"kcal":429,"feherje_g":4.6,"szenhidrat_g":4.1,"zsir_g":44,"rost_g":0}'),
(120, 'Gorgonzola', '{"kcal":353,"feherje_g":21,"szenhidrat_g":2.3,"zsir_g":29,"rost_g":0}'),
(121, 'Vargánya', '{"kcal":34,"feherje_g":3.7,"szenhidrat_g":3,"zsir_g":0.5,"rost_g":2.5}'),
(122, 'Fekete szarvasgomba', '{"kcal":60,"feherje_g":6,"szenhidrat_g":8,"zsir_g":0.5,"rost_g":5}'),
(123, 'Zöldspárga', '{"kcal":20,"feherje_g":2.2,"szenhidrat_g":3.9,"zsir_g":0.1,"rost_g":2.1}'),
(124, 'Avokádó', '{"kcal":160,"feherje_g":2,"szenhidrat_g":8.5,"zsir_g":14.7,"rost_g":6.7}'),
(125, 'Mangó', '{"kcal":60,"feherje_g":0.8,"szenhidrat_g":15,"zsir_g":0.4,"rost_g":1.6}'),
(126, 'Körte', '{"kcal":57,"feherje_g":0.4,"szenhidrat_g":15,"zsir_g":0.1,"rost_g":3.1}'),
(127, 'Arborio rizs', '{"kcal":350,"feherje_g":7,"szenhidrat_g":78,"zsir_g":0.6,"rost_g":1.3}'),
(128, 'Sáfrány', '{"kcal":310,"feherje_g":11,"szenhidrat_g":65,"zsir_g":6,"rost_g":3.9}'),
(129, 'Miso paszta', '{"kcal":199,"feherje_g":12,"szenhidrat_g":26,"zsir_g":6,"rost_g":5.4}'),
(130, 'Vörösbor', '{"kcal":85,"feherje_g":0.1,"szenhidrat_g":2.6,"zsir_g":0,"rost_g":0}'),
(131, 'Fehérbor', '{"kcal":82,"feherje_g":0.1,"szenhidrat_g":2.6,"zsir_g":0,"rost_g":0}'),
(132, 'Vajas leveles tészta', '{"kcal":558,"feherje_g":7,"szenhidrat_g":45,"zsir_g":38,"rost_g":1.5}'),
(133, 'Vaníliarúd', '{"kcal":288,"feherje_g":0.1,"szenhidrat_g":13,"zsir_g":0.1,"rost_g":0}'),
(134, 'Thai vörös currypaszta', '{"kcal":120,"feherje_g":3,"szenhidrat_g":15,"zsir_g":6,"rost_g":4}'),
(135, 'Ramen tészta', '{"kcal":356,"feherje_g":10,"szenhidrat_g":70,"zsir_g":2,"rost_g":3}'),
(136, 'Pak choi', '{"kcal":13,"feherje_g":1.5,"szenhidrat_g":2.2,"zsir_g":0.2,"rost_g":1}'),
(137, 'Lime', '{"kcal":30,"feherje_g":0.7,"szenhidrat_g":10.5,"zsir_g":0.2,"rost_g":2.8}'),
(138, 'Koriander (zöld)', '{"kcal":23,"feherje_g":2.1,"szenhidrat_g":3.7,"zsir_g":0.5,"rost_g":2.8}'),
(139, 'Szezámmag', '{"kcal":573,"feherje_g":18,"szenhidrat_g":23,"zsir_g":50,"rost_g":12}'),
(140, 'Granola', '{"kcal":471,"feherje_g":10,"szenhidrat_g":64,"zsir_g":20,"rost_g":7}'),
(141, 'Brióskalács', '{"kcal":360,"feherje_g":8,"szenhidrat_g":50,"zsir_g":14,"rost_g":2}'),
(142, 'Kovászos kenyér', '{"kcal":260,"feherje_g":9,"szenhidrat_g":51,"zsir_g":1.5,"rost_g":2.5}'),
(143, 'Zsálya (friss)', '{"kcal":44,"feherje_g":1.6,"szenhidrat_g":6,"zsir_g":1.4,"rost_g":4}'),
(144, 'Rozmaring (friss)', '{"kcal":131,"feherje_g":3.3,"szenhidrat_g":21,"zsir_g":5.9,"rost_g":14}'),
(145, 'Tárkony (friss)', '{"kcal":50,"feherje_g":3.4,"szenhidrat_g":6,"zsir_g":1,"rost_g":3}'),
(146, 'Eszpresszó kávé', '{"kcal":2,"feherje_g":0.1,"szenhidrat_g":0,"zsir_g":0.2,"rost_g":0}'),
(147, 'Babapiskóta', '{"kcal":365,"feherje_g":8,"szenhidrat_g":73,"zsir_g":4,"rost_g":1}'),
(148, 'Kapribogyó', '{"kcal":23,"feherje_g":2.4,"szenhidrat_g":4.9,"zsir_g":0.9,"rost_g":3.2}'),
(149, 'Zöldségalaplé', '{"kcal":12,"feherje_g":0.5,"szenhidrat_g":2,"zsir_g":0.2,"rost_g":0}'),
(150, 'Marhaalaplé', '{"kcal":7,"feherje_g":1.2,"szenhidrat_g":0.1,"zsir_g":0.2,"rost_g":0}'),
(151, 'Torma', '{"kcal":48,"feherje_g":1.2,"szenhidrat_g":11,"zsir_g":0.7,"rost_g":3.3}'),
(152, 'Mogyoróhagyma (salotta)', '{"kcal":72,"feherje_g":2.5,"szenhidrat_g":17,"zsir_g":0.1,"rost_g":3.2}'),
(153, 'Sertésszűz', '{"kcal":120,"feherje_g":21,"szenhidrat_g":0,"zsir_g":3.5,"rost_g":0}'),
(154, 'Friss tojásos tészta (tagliatelle)', '{"kcal":288,"feherje_g":11,"szenhidrat_g":54,"zsir_g":3,"rost_g":2.5}'),
(155, 'Linguine (száraztészta)', '{"kcal":371,"feherje_g":13,"szenhidrat_g":75,"zsir_g":1.5,"rost_g":3.2}'),
(156, 'Pecorino Romano', '{"kcal":387,"feherje_g":32,"szenhidrat_g":3.6,"zsir_g":27,"rost_g":0}'),
(157, 'Fekete bors (egész)', '{"kcal":251,"feherje_g":10,"szenhidrat_g":64,"zsir_g":3.3,"rost_g":25}'),
(158, 'Fenyőmag', '{"kcal":673,"feherje_g":14,"szenhidrat_g":13,"zsir_g":68,"rost_g":3.7}'),
(159, 'Bomba rizs (paellarizs)', '{"kcal":350,"feherje_g":7,"szenhidrat_g":78,"zsir_g":0.5,"rost_g":1}'),
(160, 'Chorizo', '{"kcal":455,"feherje_g":24,"szenhidrat_g":2,"zsir_g":38,"rost_g":0}'),
(161, 'Zselatinlap', '{"kcal":335,"feherje_g":85,"szenhidrat_g":0,"zsir_g":0.1,"rost_g":0}'),
(162, 'Menta (friss)', '{"kcal":70,"feherje_g":3.8,"szenhidrat_g":15,"zsir_g":0.9,"rost_g":8}'),
(163, 'Kakukkfű (friss)', '{"kcal":101,"feherje_g":5.6,"szenhidrat_g":24,"zsir_g":1.7,"rost_g":14}');

-- ---------------------------------------------------------------------
-- Alapanyag – allergén összerendelés
-- ---------------------------------------------------------------------
INSERT INTO "allergen_alapanyag_osszekoto" ("alapanyag_id", "allergen_id") VALUES
(1,  1),   -- Búzaliszt – glutén
(2,  3),   -- Tojás – tojás
(3,  2),   -- Tej – tej
(4,  2),   -- Vaj – tej
(15, 1),   -- Spagetti – glutén
(17, 2),   -- Tejföl – tej
(18, 2),   -- Trappista sajt – tej
(19, 6),   -- Étcsokoládé – szója (lecitin)
(24, 6),   -- Tofu – szója
(25, 1),   -- Zabpehely – glutén (keresztszennyeződés / zab-gluténfehérje)
(27, 7),   -- Lazac – hal
(28, 5),   -- Dió – diófélék
(51, 2),
(52, 2),
(53, 2),
(54, 2),
(55, 2),
(56, 2),
(62, 1),
(63, 7),
(64, 7),
(65, 7),
(66, 7),
(67, 8),
(72, 1),
(73, 1),
(74, 1),
(75, 1),
(76, 1),
(76, 3),
(79, 4),
(80, 5),
(88, 3),
(88, 10),
(89, 10),
(90, 12),
(91, 6),
(91, 1),
(97, 9),
(104, 1),
(106, 1),
(107, 1),
(109, 2),
(112, 14),
(113, 14),
(114, 7),
(115, 7),
(116, 2),
(117, 2),
(118, 2),
(119, 2),
(120, 2),
(129, 6),
(130, 12),
(131, 12),
(132, 1),
(132, 2),
(134, 8),
(135, 1),
(139, 11),
(140, 1),
(140, 5),
(141, 1),
(141, 2),
(141, 3),
(142, 1),
(147, 1),
(147, 3),
(149, 9),
(150, 9),
(154, 1),
(154, 3),
(155, 1),
(156, 2);

-- ---------------------------------------------------------------------
-- Kategóriák
-- ---------------------------------------------------------------------
INSERT INTO "Kategoria" ("id", "kategoria") VALUES
(1, 'Leves'),
(2, 'Főétel'),
(3, 'Zöldségfogás'),
(4, 'Desszert'),
(5, 'Reggeli'),
(6, 'Tésztaétel'),
(7, 'Halas étel'),
(8, 'Saláta'),
(9, 'Egytálételek');

-- ---------------------------------------------------------------------
-- Receptek
-- ---------------------------------------------------------------------
INSERT INTO "recept" ("id", "nev", "leiras", "adag", "ido", "kategoria_id", "kep", "tapanyagok", "lepesek") VALUES
(1, 'Francia hagymaleves gruyère-krutonnal',
 'Lassan karamellizált hagyma fehérboros marhaalaplében, a tetején olvadt gruyère-rel gratinírozott kovászos kenyérrel.',
 4, 90, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1549203438-a7696aed4dac?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":410,"feherje_g":18,"szenhidrat_g":38,"zsir_g":20,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A hagymát vékony félkarikákra vágjuk, és vajon, gyakran kevergetve, 45 perc alatt mélybarnára karamellizáljuk."},{"sorszam":2,"leiras":"Felöntjük a fehérborral, elforraljuk, majd hozzáadjuk a marhaalaplét és a kakukkfüvet, és 20 percig gyöngyöztetjük."},{"sorszam":3,"leiras":"A kovászos kenyeret szeletekre vágjuk, és a sütőben ropogósra pirítjuk."},{"sorszam":4,"leiras":"A levest hőálló tálkákba merjük, rátesszük a kenyeret, és bőven megszórjuk reszelt gruyère-rel."},{"sorszam":5,"leiras":"Grill fokozaton aranybarnára sütjük, és azonnal tálaljuk."}]'),

(2, 'Crêpes Suzette',
 'Vékony francia palacsinta karamellizált, narancsos vajmártásban, friss narancsfilékkel.',
 4, 40, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1656057205408-4a0a62cf2dfb?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":390,"feherje_g":8,"szenhidrat_g":46,"zsir_g":19,"rost_g":1.5}',
 '[{"sorszam":1,"leiras":"A lisztet, a tojásokat, a tejet és egy csipet cukrot sima tésztává keverjük, majd 20 percig pihentetjük."},{"sorszam":2,"leiras":"Vajjal vékonyan kikent serpenyőben papírvékony palacsintákat sütünk."},{"sorszam":3,"leiras":"A cukrot világos karamellé olvasztjuk, hozzáadjuk a vajat, a narancslevet és a reszelt héjat, majd szirupossá forraljuk."},{"sorszam":4,"leiras":"A palacsintákat negyedekbe hajtva a mártásba fektetjük, és óvatosan átforgatjuk."},{"sorszam":5,"leiras":"Narancsfilékkel, a maradék mártással meglocsolva tálaljuk."}]'),

(3, 'Kacsamell meggymártással és zellerpürével',
 'Rózsaszínre sütött, ropogós bőrű kacsamell vörösboros meggymártással és selymes zellerpürével.',
 2, 50, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1625944226957-10458fe06691?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":640,"feherje_g":38,"szenhidrat_g":24,"zsir_g":42,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A kacsamell bőrét sűrűn bevagdossuk, és mindkét oldalát megsózzuk."},{"sorszam":2,"leiras":"Hideg serpenyőbe tesszük bőrös oldalával lefelé, és közepes lángon 10-12 perc alatt kiolvasztjuk a zsírját, majd megfordítva 3 percig sütjük. Pihentetjük."},{"sorszam":3,"leiras":"A zellert felkockázzuk, tejben puhára főzzük, majd vajjal selymes pürévé turmixoljuk."},{"sorszam":4,"leiras":"A serpenyő zsiradékán megpirítjuk a salottát, felöntjük vörösborral, hozzáadjuk a meggyet és a mézet, és mártássá sűrítjük."},{"sorszam":5,"leiras":"A kacsát ferdén felszeleteljük, és a pürével és a mártással tálaljuk."}]'),

(4, 'Tagliatelle al limone parmezánnal',
 'Friss tojásos tagliatelle citromos vajemulzióban, bőven reszelt parmezánnal és frissen tört fekete borssal.',
 2, 20, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1603570416072-84068a0f1358?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":560,"feherje_g":20,"szenhidrat_g":68,"zsir_g":22,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A tésztát bő, sós vízben al dente főzzük, és félreteszünk egy bögre főzővizet."},{"sorszam":2,"leiras":"Egy serpenyőben a vajat felolvasztjuk a citrom reszelt héjával és levével."},{"sorszam":3,"leiras":"Hozzáadjuk a tésztát és egy kevés főzővizet, majd erőteljesen rázogatva krémes emulziót készítünk."},{"sorszam":4,"leiras":"Lehúzzuk a tűzről, belekeverjük a parmezánt, és frissen tört borssal tálaljuk."}]'),

(5, 'Miso-mázas sült padlizsán',
 'Félbevágott, krémesre sült padlizsán édes-sós miso-mázzal, pirított szezámmal és friss korianderrel.',
 2, 35, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1613478881426-deeadee06d78?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":260,"feherje_g":6,"szenhidrat_g":24,"zsir_g":16,"rost_g":7}',
 '[{"sorszam":1,"leiras":"A padlizsánt hosszában félbevágjuk, a húsát rácsosan bevagdossuk, és olívaolajjal megkenjük."},{"sorszam":2,"leiras":"Vágott felével lefelé 200 fokos sütőben 20 percig sütjük, amíg teljesen puha."},{"sorszam":3,"leiras":"A miso pasztát elkeverjük a mézzel, a reszelt gyömbérrel és egy kanál vízzel."},{"sorszam":4,"leiras":"A padlizsánt megfordítjuk, vastagon megkenjük a mázzal, és grill alatt 4-5 percig karamellizáljuk."},{"sorszam":5,"leiras":"Pirított szezámmal és korianderrel megszórva tálaljuk."}]'),

(6, 'Eggs Benedict hollandi mártással',
 'Buggyantott tojás, főtt sonka és pirított kovászos kenyér, házi készítésű, citromos hollandi mártással.',
 2, 25, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":520,"feherje_g":26,"szenhidrat_g":30,"zsir_g":33,"rost_g":1.5}',
 '[{"sorszam":1,"leiras":"A hollandihoz a tojássárgáját gőz fölött a citromlével habosra verjük, majd vékony sugárban belecsorgatjuk az olvasztott vajat."},{"sorszam":2,"leiras":"A kovászos kenyeret megpirítjuk, és ráfektetjük a sonkaszeleteket."},{"sorszam":3,"leiras":"Gyöngyöző, ecetes vízben 3 perc alatt megbuggyantjuk a tojásokat."},{"sorszam":4,"leiras":"A tojásokat a sonkára tesszük, bőven meglocsoljuk hollandival, és azonnal tálaljuk."}]'),

(7, 'Thai vörös curry királygarnélával',
 'Kókusztejes vörös curry ropogós paprikával, királygarnélával, limével és friss korianderrel, jázminrizzsel.',
 4, 35, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":540,"feherje_g":28,"szenhidrat_g":52,"zsir_g":24,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A rizst megfőzzük, és fedő alatt pihentetjük."},{"sorszam":2,"leiras":"A currypasztát kevés kókusztejen illatosra pirítjuk a reszelt gyömbérrel."},{"sorszam":3,"leiras":"Felöntjük a maradék kókusztejjel, beletesszük a csíkokra vágott paprikát, és 5 percig főzzük."},{"sorszam":4,"leiras":"Hozzáadjuk a garnélát, és csak addig főzzük, amíg rózsaszín lesz."},{"sorszam":5,"leiras":"Limelével ízesítjük, korianderrel megszórjuk, és a rizzsel tálaljuk."}]'),

(8, 'Miso-mázas lazac gyömbéres pak choi-jal',
 'Karamellizált, miso-mázas lazacfilé gyömbéres párolt pak choi-jal és pirított szezámmal.',
 2, 25, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1712334562767-5d366d0c40d9?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":480,"feherje_g":36,"szenhidrat_g":14,"zsir_g":30,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A miso pasztát a mézzel és a reszelt gyömbér felével elkeverjük, és bekenjük vele a lazacot."},{"sorszam":2,"leiras":"A lazacot 220 fokos sütőben 10-12 percig sütjük, amíg a máz karamellizálódik."},{"sorszam":3,"leiras":"A pak choi-t hosszában negyedeljük, és a maradék gyömbérrel serpenyőben roppanósra pároljuk."},{"sorszam":4,"leiras":"A lazacot a pak choi-ra fektetjük, és pirított szezámmal megszórva tálaljuk."}]'),

(9, 'Tarte Tatin vaníliás tejszínnel',
 'Karamellben sült almás fordított torta ropogós vajas leveles tésztával, vaníliás tejszínhabbal.',
 8, 75, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1616953882462-8a583e0afbb4?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":380,"feherje_g":3,"szenhidrat_g":48,"zsir_g":20,"rost_g":2.5}',
 '[{"sorszam":1,"leiras":"A cukrot egy sütőben is használható serpenyőben borostyánszínű karamellé olvasztjuk, és belekeverjük a vajat."},{"sorszam":2,"leiras":"Az almákat negyedeljük, és szorosan a karamellbe rendezzük, majd 10 percig főzzük."},{"sorszam":3,"leiras":"Ráterítjük a leveles tésztát, a széleit a serpenyő falához igazítjuk."},{"sorszam":4,"leiras":"200 fokon 30 percig sütjük, 5 percig hűtjük, majd egy tányérra borítjuk."},{"sorszam":5,"leiras":"A vaníliarúd magjaival ízesített, lágyan felvert tejszínnel tálaljuk."}]'),

(10, 'Ricottás gnocchi pomodoróval és burratával',
 'Pihekönnyű ricottás gnocchi friss paradicsommártásban, a közepén krémes burratával és bazsalikommal.',
 3, 45, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1778837224450-aae9742193ad?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":610,"feherje_g":25,"szenhidrat_g":60,"zsir_g":30,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A ricottát elkeverjük a tojással, a parmezánnal és annyi liszttel, hogy puha tésztát kapjunk."},{"sorszam":2,"leiras":"Hengereket sodrunk belőle, és 2 cm-es darabokra vágjuk."},{"sorszam":3,"leiras":"Olívaolajon a fokhagymát megfuttatjuk, hozzáadjuk az aprított paradicsomot, és 15 percig sűrítjük."},{"sorszam":4,"leiras":"A gnocchit sós vízben kifőzzük, és amint feljön a víz tetejére, a mártásba szedjük."},{"sorszam":5,"leiras":"Tányérra szedjük, a közepére burratát teszünk, és bazsalikommal díszítjük."}]'),

(11, 'Cacio e pepe',
 'A római klasszikus: spagetti pecorinóval és frissen pirított, durvára tört fekete borssal, krémes emulzióban.',
 2, 15, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1562281556-0f8c259a9f3a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":580,"feherje_g":24,"szenhidrat_g":72,"zsir_g":20,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A spagettit kevés, sós vízben al dente főzzük, hogy a főzővíz keményítős maradjon."},{"sorszam":2,"leiras":"A borsot száraz serpenyőben megpirítjuk, majd durvára törjük."},{"sorszam":3,"leiras":"A finomra reszelt pecorinót egy kevés langyos főzővízzel krémmé keverjük."},{"sorszam":4,"leiras":"A tésztát a borsos serpenyőbe tesszük, lehúzzuk a tűzről, és a sajtkrémmel gyorsan összeforgatjuk."},{"sorszam":5,"leiras":"Még egy kevés pecorinóval és borssal azonnal tálaljuk."}]'),

(12, 'Garnélás linguine citromos vajjal',
 'Linguine fokhagymás-citromos vajban, fehérborral felöntött királygarnélával és friss petrezselyemmel.',
 2, 25, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1677681483419-e18aa1376db7?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":590,"feherje_g":32,"szenhidrat_g":70,"zsir_g":20,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A linguinét sós vízben al dente főzzük."},{"sorszam":2,"leiras":"A vajon megfuttatjuk a felszeletelt fokhagymát, majd hozzáadjuk a garnélát, és 2 percig pirítjuk."},{"sorszam":3,"leiras":"Felöntjük a fehérborral, és félig elforraljuk."},{"sorszam":4,"leiras":"Hozzáadjuk a tésztát, a citrom levét és héját, valamint egy kevés főzővizet, és fényesre forgatjuk."},{"sorszam":5,"leiras":"Aprított petrezselyemmel megszórva tálaljuk."}]'),

(13, 'Szarvasgombás tagliatelle',
 'Friss tagliatelle vajas-parmezános mártásban, a tálaláskor rágyalult fekete szarvasgomba-forgácsokkal.',
 2, 20, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1643644598156-858b6d62405b?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":620,"feherje_g":22,"szenhidrat_g":66,"zsir_g":30,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A tésztát bő, sós vízben 2-3 perc alatt kifőzzük."},{"sorszam":2,"leiras":"A vajat felolvasztjuk, és a szarvasgomba egy részét belereszeljük, hogy átvegye az aromáját."},{"sorszam":3,"leiras":"A tésztát főzővízzel és parmezánnal a vajba forgatjuk, amíg selymes lesz."},{"sorszam":4,"leiras":"Tányérra szedjük, és a maradék szarvasgombát vékony forgácsokban rágyaluljuk."}]'),

(14, 'Pappardelle vargányával és kakukkfűvel',
 'Széles friss tészta vajon pirított vargányával, salottával, fehérborral és kakukkfűvel.',
 2, 30, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1597692493647-35763cb92183?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":580,"feherje_g":21,"szenhidrat_g":70,"zsir_g":22,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A vargányát felszeleteljük, és forró serpenyőben, kevés vajon aranybarnára pirítjuk."},{"sorszam":2,"leiras":"Hozzáadjuk a finomra vágott salottát és a kakukkfüvet, majd felöntjük fehérborral."},{"sorszam":3,"leiras":"A tésztát kifőzzük, és egy kevés főzővízzel a gombához forgatjuk."},{"sorszam":4,"leiras":"A maradék vajjal és a parmezánnal fényesre keverjük, és azonnal tálaljuk."}]'),

(15, 'Pesto genovese friss bazsalikommal',
 'Rövid tészta mozsárban tört, házi bazsalikomos-fenyőmagos pestóval, parmezánnal és koktélparadicsommal.',
 2, 20, 6,
 '{"fo_kep":"https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":640,"feherje_g":20,"szenhidrat_g":72,"zsir_g":30,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A fenyőmagot száraz serpenyőben aranyszínűre pirítjuk."},{"sorszam":2,"leiras":"A bazsalikomot, a fenyőmagot, a fokhagymát és egy csipet sót mozsárban péppé törjük, majd belekeverjük a parmezánt és az olívaolajat."},{"sorszam":3,"leiras":"A tésztát al dente főzzük."},{"sorszam":4,"leiras":"A pestót egy kevés főzővízzel lazítjuk, és a tésztával összeforgatjuk."},{"sorszam":5,"leiras":"Félbevágott koktélparadicsommal és bazsalikomlevelekkel tálaljuk."}]'),

(16, 'Sült sütőtök-krémleves fetával és zsályával',
 'Bársonyos, sütőben karamellizált sütőtökből készült krémleves morzsolt fetával és ropogósra sütött zsályával.',
 4, 50, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":260,"feherje_g":8,"szenhidrat_g":26,"zsir_g":14,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A sütőtököt felkockázzuk, olívaolajjal meglocsoljuk, és 200 fokon 30 percig sütjük."},{"sorszam":2,"leiras":"A hagymát és a fokhagymát megdinszteljük, hozzáadjuk a sült tököt és az alaplét, majd 10 percig főzzük."},{"sorszam":3,"leiras":"Simára turmixoljuk, és a tejszínnel krémesre állítjuk."},{"sorszam":4,"leiras":"A zsályaleveleket forró olajban ropogósra sütjük."},{"sorszam":5,"leiras":"Morzsolt fetával és a zsályával tálaljuk."}]'),

(17, 'Andalúz gazpacho',
 'Hidegen tálalt, nyers paradicsomleves érett paprikával, uborkával, olívaolajjal és egy csepp borecettel.',
 4, 20, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1589187154184-995b8a4e740a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":180,"feherje_g":3,"szenhidrat_g":14,"zsir_g":12,"rost_g":3.5}',
 '[{"sorszam":1,"leiras":"A paradicsomot, a paprikát és az uborkát durvára vágjuk."},{"sorszam":2,"leiras":"A fokhagymával és az áztatott kenyérbéllel együtt simára turmixoljuk."},{"sorszam":3,"leiras":"Vékony sugárban hozzáturmixoljuk az olívaolajat, majd borecettel és sóval ízesítjük."},{"sorszam":4,"leiras":"Legalább 2 órára hűtőbe tesszük, és apró kockára vágott uborkával tálaljuk."}]'),

(18, 'Erdei gombás krémleves szarvasgombával',
 'Selymes krémleves csiperkéből és vargányából, pirított gombával és egy kevés reszelt fekete szarvasgombával.',
 4, 40, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1659603851579-17755833517e?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":290,"feherje_g":7,"szenhidrat_g":16,"zsir_g":22,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A salottát vajon megdinszteljük, hozzáadjuk a felszeletelt gombákat és a kakukkfüvet, és erős lángon pirítjuk."},{"sorszam":2,"leiras":"Félreteszünk néhány szép gombaszeletet díszítésnek."},{"sorszam":3,"leiras":"Felöntjük az alaplével, 15 percig főzzük, majd a tejszínnel simára turmixoljuk."},{"sorszam":4,"leiras":"A tetejére pirított gombát és reszelt szarvasgombát szórunk."}]'),

(19, 'Bouillabaisse',
 'Provence-i halleves sáfránnyal, kagylóval, garnélával és tengeri sügérrel, pirított kenyérrel tálalva.',
 4, 60, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1611464357429-a34ac648a5e9?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":420,"feherje_g":38,"szenhidrat_g":22,"zsir_g":16,"rost_g":3}',
 '[{"sorszam":1,"leiras":"Olívaolajon megpároljuk a hagymát és a fokhagymát, hozzáadjuk a paradicsomot és a sáfrányt."},{"sorszam":2,"leiras":"Felöntjük fehérborral és alaplével, és 20 percig főzzük."},{"sorszam":3,"leiras":"Beletesszük a darabolt halat, 4 perc múlva a kagylót és a garnélát, és fedő alatt addig főzzük, amíg a kagylók kinyílnak."},{"sorszam":4,"leiras":"A ki nem nyílt kagylókat eldobjuk."},{"sorszam":5,"leiras":"Mély tányérban, pirított kovászos kenyérrel tálaljuk."}]'),

(20, 'Vichyssoise',
 'Hidegen tálalt, selymes póréhagymás-burgonyás krémleves tejszínnel és friss kaporral.',
 4, 45, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1594756202469-9ff9799b2e4e?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":280,"feherje_g":5,"szenhidrat_g":24,"zsir_g":18,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A póréhagyma fehér részét felkarikázzuk, és vajon, pirítás nélkül megpároljuk."},{"sorszam":2,"leiras":"Hozzáadjuk a felkockázott burgonyát és az alaplét, majd puhára főzzük."},{"sorszam":3,"leiras":"Teljesen simára turmixoljuk, és szitán átpasszírozzuk."},{"sorszam":4,"leiras":"Belekeverjük a tejszínt, és legalább 3 órára hűtőbe tesszük."},{"sorszam":5,"leiras":"Friss kaporral és egy csepp tejszínnel tálaljuk."}]'),

(21, 'Shoyu ramen lágy tojással',
 'Mély ízű, szójás alaplé friss ramentésztával, pirított sertéshússal, pácolt lágytojással és pak choi-jal.',
 2, 60, 1,
 '{"fo_kep":"https://images.unsplash.com/photo-1638866281450-3933540af86a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":620,"feherje_g":34,"szenhidrat_g":70,"zsir_g":22,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A tojásokat 6 és fél percig főzzük, jeges vízbe tesszük, meghámozzuk, és szójaszószban pácoljuk."},{"sorszam":2,"leiras":"Az alaplét a gyömbérrel, a fokhagymával és a szójaszósszal 20 percig gyöngyöztetjük."},{"sorszam":3,"leiras":"A sertéshúst vékonyra szeleteljük, és forró serpenyőben megpirítjuk."},{"sorszam":4,"leiras":"A tésztát és a pak choi-t kifőzzük, és mély tálakba szedjük."},{"sorszam":5,"leiras":"Felöntjük a forró alaplével, rátesszük a húst és a félbevágott tojásokat, és szezámmal megszórjuk."}]'),

(22, 'Rosé roastbeef tormás tejföllel',
 'Kívül pirított, belül rózsaszín marhabélszín vékony szeletekben, friss tormás tejföllel és rukkolával.',
 4, 50, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1546964053-d018e345e490?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":390,"feherje_g":36,"szenhidrat_g":4,"zsir_g":25,"rost_g":1}',
 '[{"sorszam":1,"leiras":"A bélszínt bedörzsöljük sóval, borssal és aprított rozmaringgal."},{"sorszam":2,"leiras":"Forró serpenyőben minden oldalát lepirítjuk."},{"sorszam":3,"leiras":"180 fokos sütőben 15-20 percig sütjük, amíg a belseje 54 fokos lesz, majd 15 percig pihentetjük."},{"sorszam":4,"leiras":"A tejfölt elkeverjük a frissen reszelt tormával."},{"sorszam":5,"leiras":"A húst vékonyra szeleteljük, és rukkolával, tormás tejföllel tálaljuk."}]'),

(23, 'Bárányborda zöldfűszeres kéregben',
 'Dijoni mustárral kent, rozmaringos-petrezselymes morzsakéregben rózsaszínre sütött báránykaraj.',
 2, 40, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1692106914421-e04e1066bd62?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":650,"feherje_g":38,"szenhidrat_g":12,"zsir_g":50,"rost_g":1.5}',
 '[{"sorszam":1,"leiras":"A zsemlemorzsát összekeverjük az aprított rozmaringgal, petrezselyemmel, fokhagymával és egy kevés olívaolajjal."},{"sorszam":2,"leiras":"A báránykarajt forró serpenyőben minden oldalán lepirítjuk."},{"sorszam":3,"leiras":"A zsíros oldalát vékonyan megkenjük mustárral, és rányomkodjuk a fűszeres morzsát."},{"sorszam":4,"leiras":"200 fokon 12-15 percig sütjük, majd 10 percig pihentetjük."},{"sorszam":5,"leiras":"Bordákra vágva tálaljuk."}]'),

(24, 'Vörösborban párolt marhalábszár burgonyapürével',
 'Órákig párolt, omlós marhalábszár sűrű, vörösboros-zöldséges mártásban, vajas burgonyapürével.',
 4, 180, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1769773183948-d24e3c5a2b82?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":690,"feherje_g":48,"szenhidrat_g":34,"zsir_g":38,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A húst nagy darabokra vágjuk, megsózzuk, és forró zsiradékon minden oldalát lepirítjuk."},{"sorszam":2,"leiras":"Ugyanabban az edényben megpirítjuk a hagymát, a sárgarépát és a fokhagymát, majd hozzáadjuk a paradicsompürét."},{"sorszam":3,"leiras":"Felöntjük vörösborral és alaplével, visszatesszük a húst, és lefedve 160 fokos sütőben 2,5 órán át pároljuk."},{"sorszam":4,"leiras":"A burgonyát puhára főzzük, és vajjal, meleg tejjel krémes pürévé törjük."},{"sorszam":5,"leiras":"A húst a pürére tesszük, és meglocsoljuk a besűrített mártással."}]'),

(25, 'Sertésszűzérme kakukkfüves pecsenyelével',
 'Vajon és kakukkfüvön pirított sertésszűz-medalionok mustáros pecsenyelével és sült édesburgonyával.',
 2, 35, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1755811248299-7a6867dc163d?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":560,"feherje_g":42,"szenhidrat_g":30,"zsir_g":28,"rost_g":4}',
 '[{"sorszam":1,"leiras":"Az édesburgonyát cikkekre vágjuk, és 200 fokon 25 percig sütjük."},{"sorszam":2,"leiras":"A sertésszűzt 3 cm-es érmékre vágjuk, és forró serpenyőben oldalanként 3 percig sütjük."},{"sorszam":3,"leiras":"Hozzáadjuk a vajat és a kakukkfüvet, és a habzó vajjal locsolgatjuk a húst."},{"sorszam":4,"leiras":"A húst kivesszük, a serpenyőt alaplével felöntjük, belekeverjük a mustárt, és mártássá sűrítjük."},{"sorszam":5,"leiras":"Az érméket az édesburgonyával és a mártással tálaljuk."}]'),

(26, 'Coq au vin',
 'Vörösborban lassan párolt csirkecomb füstölt szalonnával, gombával, salottával és kakukkfűvel.',
 4, 120, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1680084564511-450d22500ce3?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":560,"feherje_g":42,"szenhidrat_g":12,"zsir_g":30,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A szalonnát felkockázzuk, és kisütjük, majd a zsírján aranybarnára pirítjuk a csirkecombokat."},{"sorszam":2,"leiras":"Hozzáadjuk a salottát, a gombát és a fokhagymát, és néhány percig pirítjuk."},{"sorszam":3,"leiras":"Felöntjük vörösborral és alaplével, hozzáadjuk a kakukkfüvet."},{"sorszam":4,"leiras":"Lefedve, lassú tűzön 1,5 órán át pároljuk, amíg a hús omlós lesz."},{"sorszam":5,"leiras":"A mártást besűrítjük, és a csirkét a szalonnával és a gombával tálaljuk."}]'),

(27, 'Bélszínérme béarnaise mártással',
 'Rózsaszínre sütött marhabélszín tárkonyos béarnaise mártással és vajban pirított zöldspárgával.',
 2, 35, 2,
 '{"fo_kep":"https://images.unsplash.com/photo-1706650616334-97875fae8521?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":720,"feherje_g":46,"szenhidrat_g":6,"zsir_g":56,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A borecetet a finomra vágott salottával és a tárkony szárával a felére forraljuk, majd leszűrjük."},{"sorszam":2,"leiras":"A tojássárgáját a redukcióval gőz fölött habosra verjük, és lassan belecsorgatjuk az olvasztott vajat. Aprított tárkonnyal ízesítjük."},{"sorszam":3,"leiras":"A bélszínérméket forró serpenyőben oldalanként 3 percig sütjük, majd 5 percig pihentetjük."},{"sorszam":4,"leiras":"A spárgát vajon roppanósra pirítjuk."},{"sorszam":5,"leiras":"A húst a spárgával és a béarnaise mártással tálaljuk."}]'),

(28, 'Zöldspárga buggyantott tojással és parmezánnal',
 'Roppanósra grillezett zöldspárga, lágy buggyantott tojás, citromos barna vaj és parmezánforgács.',
 2, 20, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1627891521377-b5ff2347ca1f?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":290,"feherje_g":16,"szenhidrat_g":8,"zsir_g":22,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A spárga fás végét letörjük, és forró grillserpenyőben 4-5 perc alatt roppanósra sütjük."},{"sorszam":2,"leiras":"A vajat mogyoróbarnára pirítjuk, és citromlével ízesítjük."},{"sorszam":3,"leiras":"A tojásokat gyöngyöző vízben 3 perc alatt megbuggyantjuk."},{"sorszam":4,"leiras":"A spárgára fektetjük a tojást, meglocsoljuk a barna vajjal, és parmezánforgácsot gyalulunk rá."}]'),

(29, 'Ratatouille confit byaldi módra',
 'Vékony szeletekben, spirálban rétegzett cukkini, padlizsán és paradicsom paprikás alapon, kakukkfűvel sütve.',
 4, 75, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1785703285213-c15cbb8a286e?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":190,"feherje_g":4,"szenhidrat_g":18,"zsir_g":12,"rost_g":6}',
 '[{"sorszam":1,"leiras":"A paprikát, a hagymát és a fokhagymát olívaolajon puhára pároljuk, majd simára turmixoljuk. Ez lesz az alap."},{"sorszam":2,"leiras":"A cukkinit, a padlizsánt és a paradicsomot egyforma, vékony karikákra szeleteljük."},{"sorszam":3,"leiras":"Az alapot egy sütőedénybe simítjuk, és a zöldségkarikákat váltakozva, spirálban ráfektetjük."},{"sorszam":4,"leiras":"Olívaolajjal és kakukkfűvel megszórjuk, sütőpapírral letakarjuk, és 160 fokon 60 percig sütjük."}]'),

(30, 'Padlizsán parmigiana',
 'Rétegezett, aranybarnára sült padlizsán, lassan főtt paradicsommártás, mozzarella és parmezán, friss bazsalikommal.',
 4, 70, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1632229095740-8c75082087c5?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":420,"feherje_g":20,"szenhidrat_g":22,"zsir_g":28,"rost_g":8}',
 '[{"sorszam":1,"leiras":"A padlizsánt 1 cm-es szeletekre vágjuk, megsózzuk, és 20 perc után leitatjuk."},{"sorszam":2,"leiras":"Olívaolajon mindkét oldalát aranybarnára sütjük."},{"sorszam":3,"leiras":"A fokhagymát olívaolajon megfuttatjuk, hozzáadjuk a paradicsomot, és 20 percig sűrítjük."},{"sorszam":4,"leiras":"Sütőtálba rétegezzük a padlizsánt, a mártást, a mozzarellát és a parmezánt."},{"sorszam":5,"leiras":"190 fokon 30 percig sütjük, és bazsalikommal tálaljuk."}]'),

(31, 'Céklacarpaccio kecskesajttal és dióval',
 'Papírvékonyra szelt sült cékla, krémes kecskesajt, pirított dió, rukkola és mézes-borecetes öntet.',
 2, 60, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1625937751461-9c5e7d90bfe1?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":320,"feherje_g":12,"szenhidrat_g":22,"zsir_g":22,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A céklát alufóliába csomagolva 200 fokon 45 percig sütjük, majd meghámozzuk."},{"sorszam":2,"leiras":"Kihűlve papírvékonyra szeleteljük, és egy tányéron körbe rendezzük."},{"sorszam":3,"leiras":"A diót száraz serpenyőben megpirítjuk."},{"sorszam":4,"leiras":"Az olívaolajat a borecettel és a mézzel öntetté keverjük."},{"sorszam":5,"leiras":"Ráosztjuk a kecskesajtot, a diót és a rukkolát, és meglocsoljuk az öntettel."}]'),

(32, 'Egészben sült karfiol barna vajjal és mandulával',
 'Egészben, aranybarnára sült karfiol mogyoróvajszínű barna vajjal, pirított mandulával, citrommal és petrezselyemmel.',
 4, 60, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1584638487253-d7e4ba628f73?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":250,"feherje_g":8,"szenhidrat_g":14,"zsir_g":19,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A karfiolt egészben, sós vízben 6 percig előfőzzük, majd lecsepegtetjük."},{"sorszam":2,"leiras":"Olvasztott vajjal és fűszerpaprikával bekenjük, és 210 fokon 40 percig sütjük, közben többször locsolgatjuk."},{"sorszam":3,"leiras":"A maradék vajat mogyoróbarnára pirítjuk a durvára vágott mandulával."},{"sorszam":4,"leiras":"Citromlével ízesítjük, és a karfiolra öntjük."},{"sorszam":5,"leiras":"Petrezselyemmel megszórva, egészben tálaljuk."}]'),

(33, 'Burrata koktélparadicsommal és bazsalikomolajjal',
 'Krémes burrata színes koktélparadicsommal, bazsalikomolajjal, egy csepp borecettel és ropogós kenyérrel.',
 2, 15, 3,
 '{"fo_kep":"https://images.unsplash.com/photo-1649400454485-b8ad827f929d?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":380,"feherje_g":16,"szenhidrat_g":10,"zsir_g":30,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A bazsalikomot az olívaolajjal simára turmixoljuk, és leszűrjük."},{"sorszam":2,"leiras":"A paradicsomokat félbevágjuk, és sóval, egy csepp borecettel összeforgatjuk."},{"sorszam":3,"leiras":"Egy tányér közepére tesszük a burratát, köré rendezzük a paradicsomot."},{"sorszam":4,"leiras":"Meglocsoljuk a bazsalikomolajjal, és pirított kovászos kenyérrel tálaljuk."}]'),

(34, 'Tiramisu',
 'Eszpresszóba mártott babapiskóta, könnyű mascarponés krém és keserű kakaó, egy éjszakán át pihentetve.',
 8, 30, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1639744211487-b27e3551b07c?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":420,"feherje_g":8,"szenhidrat_g":38,"zsir_g":26,"rost_g":1}',
 '[{"sorszam":1,"leiras":"A tojássárgáját a cukorral habosra keverjük, majd hozzáadjuk a mascarponét."},{"sorszam":2,"leiras":"A tojásfehérjét kemény habbá verjük, és óvatosan a krémbe forgatjuk."},{"sorszam":3,"leiras":"A babapiskótákat egyenként, röviden a kihűlt eszpresszóba mártjuk, és egy tál aljára fektetjük."},{"sorszam":4,"leiras":"Rétegesen váltogatjuk a krémmel, a tetejét krém zárja."},{"sorszam":5,"leiras":"Legalább 6 órára hűtőbe tesszük, és tálalás előtt kakaóval megszórjuk."}]'),

(35, 'Crème brûlée',
 'Vaníliás, selymes tejszínes krém vékony, ropogósra égetett karamellkéreggel.',
 4, 60, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1615234435691-3b7bae98085e?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":450,"feherje_g":5,"szenhidrat_g":26,"zsir_g":37,"rost_g":0}',
 '[{"sorszam":1,"leiras":"A tejszínt a vaníliarúd magjaival és héjával forráspontig melegítjük, majd 10 percig állni hagyjuk."},{"sorszam":2,"leiras":"A tojássárgáját a cukorral elkeverjük, és lassan hozzáöntjük a meleg tejszínt."},{"sorszam":3,"leiras":"Leszűrjük, kis tálkákba töltjük, és vízfürdőben, 150 fokon 35 percig sütjük."},{"sorszam":4,"leiras":"Kihűtjük, majd legalább 4 órára hűtőbe tesszük."},{"sorszam":5,"leiras":"Tálalás előtt vékonyan megszórjuk cukorral, és konyhai gázégővel karamellizáljuk."}]'),

(36, 'Csokoládéfondant',
 'Kívül roppanós, belül folyós étcsokoládés kis torta, frissen a sütőből tálalva.',
 4, 25, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1511911063855-2bf39afa5b2e?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":480,"feherje_g":8,"szenhidrat_g":40,"zsir_g":33,"rost_g":3}',
 '[{"sorszam":1,"leiras":"Az étcsokoládét a vajjal gőz fölött felolvasztjuk."},{"sorszam":2,"leiras":"A tojásokat a cukorral habosra verjük, majd hozzáadjuk a csokoládét és a lisztet."},{"sorszam":3,"leiras":"Kivajazott, kakaóval megszórt formákba töltjük."},{"sorszam":4,"leiras":"220 fokos sütőben pontosan 9-10 percig sütjük, hogy a közepe folyós maradjon."},{"sorszam":5,"leiras":"Egy percig pihentetjük, majd tányérra borítjuk, és azonnal tálaljuk."}]'),

(37, 'Vaníliás panna cotta friss eperrel',
 'Remegősre dermesztett vaníliás tejszínkrém friss eperrel és eperöntettel.',
 4, 20, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1613505411792-208b15f862b0?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":360,"feherje_g":4,"szenhidrat_g":24,"zsir_g":28,"rost_g":1}',
 '[{"sorszam":1,"leiras":"A zselatinlapokat hideg vízbe áztatjuk."},{"sorszam":2,"leiras":"A tejszínt a tejjel, a cukorral és a vaníliával felforraljuk."},{"sorszam":3,"leiras":"Lehúzzuk a tűzről, és feloldjuk benne a kinyomkodott zselatint."},{"sorszam":4,"leiras":"Formákba töltjük, és legalább 4 órára hűtőbe tesszük."},{"sorszam":5,"leiras":"Az eper felét cukorral öntetté turmixoljuk, és a kiborított panna cottát friss eperrel tálaljuk."}]'),

(38, 'Pavlova erdei gyümölcsökkel',
 'Kívül ropogós, belül mályvacukros habcsóktorta tejszínhabbal és friss eperrel, málnával, áfonyával.',
 8, 120, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1624300603538-1207400f4116?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":290,"feherje_g":3,"szenhidrat_g":40,"zsir_g":13,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A tojásfehérjét kemény habbá verjük, és fokozatosan hozzáadjuk a cukrot, amíg fényes lesz. Egy csepp citromlevet teszünk bele."},{"sorszam":2,"leiras":"Sütőpapíron kerek korongot formázunk belőle, a közepén kis mélyedéssel."},{"sorszam":3,"leiras":"120 fokon 80 percig sütjük, majd a kikapcsolt sütőben, résnyire nyitott ajtóval hűtjük ki."},{"sorszam":4,"leiras":"Tálalás előtt tejszínhabot halmozunk a közepére."},{"sorszam":5,"leiras":"Bőven megrakjuk friss bogyós gyümölcsökkel."}]'),

(39, 'Citromtorta bogyós gyümölcsökkel',
 'Omlós vajas tésztakosár selymes, savanykás citromkrémmel, friss málnával és áfonyával.',
 8, 90, 4,
 '{"fo_kep":"https://images.unsplash.com/photo-1785695797215-4345de8ab06c?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":390,"feherje_g":6,"szenhidrat_g":44,"zsir_g":22,"rost_g":1.5}',
 '[{"sorszam":1,"leiras":"A lisztet a hideg vajjal, a cukorral és egy tojással omlós tésztává gyúrjuk, és 30 percig hűtjük."},{"sorszam":2,"leiras":"Kinyújtjuk, egy tortaformába igazítjuk, és 180 fokon 20 percig vakon sütjük."},{"sorszam":3,"leiras":"A tojásokat a cukorral, a citrom levével és reszelt héjával gőz fölött sűrű krémmé főzzük, majd belekeverjük a vajat."},{"sorszam":4,"leiras":"A krémet a tésztakosárba öntjük, és 2 órára hűtőbe tesszük."},{"sorszam":5,"leiras":"Friss málnával és áfonyával díszítve tálaljuk."}]'),

(40, 'Avokádós kovászos pirítós buggyantott tojással',
 'Ropogós kovászos kenyér limés avokádókrémmel, lágy buggyantott tojással és egy csepp olívaolajjal.',
 2, 15, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1687276287139-88f7333c8ca4?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":420,"feherje_g":16,"szenhidrat_g":32,"zsir_g":26,"rost_g":8}',
 '[{"sorszam":1,"leiras":"A kovászos kenyeret megpirítjuk."},{"sorszam":2,"leiras":"Az avokádót villával összetörjük, és limelével, sóval, olívaolajjal ízesítjük."},{"sorszam":3,"leiras":"A tojásokat gyöngyöző vízben 3 percig buggyantjuk."},{"sorszam":4,"leiras":"A pirítósra kenjük az avokádót, ráfektetjük a tojást, és frissen tört borssal tálaljuk."}]'),

(41, 'Kókuszos chia puding mangóval',
 'Kókusztejben, egy éjszakán át dermesztett chia puding friss mangóval, limével és mézzel.',
 2, 10, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1757450981154-af0f85502925?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":360,"feherje_g":7,"szenhidrat_g":34,"zsir_g":22,"rost_g":12}',
 '[{"sorszam":1,"leiras":"A chia magot elkeverjük a kókusztejjel és a mézzel."},{"sorszam":2,"leiras":"10 perc múlva újra átkeverjük, hogy ne csomósodjon, majd egy éjszakára hűtőbe tesszük."},{"sorszam":3,"leiras":"A mangót felkockázzuk, és limelével meglocsoljuk."},{"sorszam":4,"leiras":"A pudingot poharakba rétegezzük a mangóval, és reszelt limehéjjal tálaljuk."}]'),

(42, 'Brióspirítós bogyós gyümölcsökkel',
 'Fahéjas tojásos tejbe mártott, vajon aranybarnára sütött brióskalács áfonyával, banánnal és mézzel.',
 2, 20, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":560,"feherje_g":16,"szenhidrat_g":70,"zsir_g":24,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A tojásokat felverjük a tejjel és a fahéjjal."},{"sorszam":2,"leiras":"A brióst vastag szeletekre vágjuk, és mindkét oldalát beáztatjuk a tojásos tejbe."},{"sorszam":3,"leiras":"Közepes lángon, vajon oldalanként 2-3 percig aranybarnára sütjük."},{"sorszam":4,"leiras":"Áfonyával, karikázott banánnal és mézzel tálaljuk."}]'),

(43, 'Joghurtos parfé granolával és bogyós gyümölccsel',
 'Rétegezett krémes natúr joghurt, ropogós granola, eper, áfonya és egy csorgatás méz.',
 2, 10, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1550594645-25c5bd703258?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":350,"feherje_g":12,"szenhidrat_g":48,"zsir_g":12,"rost_g":5}',
 '[{"sorszam":1,"leiras":"Az epret felnegyedeljük."},{"sorszam":2,"leiras":"Poharakba rétegezzük a joghurtot, a granolát és a gyümölcsöket."},{"sorszam":3,"leiras":"A tetejére még egy réteg granolát és áfonyát teszünk."},{"sorszam":4,"leiras":"Mézzel meglocsolva, azonnal tálaljuk, hogy a granola ropogós maradjon."}]'),

(44, 'Croque madame',
 'Sonkás-gruyère-es párizsi melegszendvics besamellel gratinírozva, tükörtojással a tetején.',
 2, 25, 5,
 '{"fo_kep":"https://images.unsplash.com/photo-1531664412848-9610afed156c?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":690,"feherje_g":36,"szenhidrat_g":40,"zsir_g":42,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A vajon megpirítjuk a lisztet, felöntjük tejjel, és sűrű besamelt főzünk."},{"sorszam":2,"leiras":"A kenyérszeletek egyik oldalát besamellel kenjük, rátesszük a sonkát és a gruyère felét, majd összecsukjuk."},{"sorszam":3,"leiras":"A tetejét is megkenjük besamellel, és megszórjuk a maradék sajttal."},{"sorszam":4,"leiras":"200 fokon 8-10 percig, aranybarnára sütjük."},{"sorszam":5,"leiras":"Közben tükörtojást sütünk, és a szendvics tetejére csúsztatjuk."}]'),

(45, 'Pirított fésűkagyló karfiolpürével',
 'Karamellizáltra pirított fésűkagyló selymes karfiolpürével, barna vajjal és ropogós szalonnamorzsával.',
 2, 30, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1605759758891-430e7885631b?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":420,"feherje_g":26,"szenhidrat_g":14,"zsir_g":29,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A karfiolt tejben puhára főzzük, majd vajjal simára turmixoljuk."},{"sorszam":2,"leiras":"A szalonnát apró kockákra vágjuk, és ropogósra sütjük."},{"sorszam":3,"leiras":"A fésűkagylókat papírtörlővel szárazra töröljük, és nagyon forró serpenyőben oldalanként 90 másodpercig pirítjuk."},{"sorszam":4,"leiras":"A serpenyőbe vajat teszünk, mogyoróbarnára pirítjuk, és citromlével ízesítjük."},{"sorszam":5,"leiras":"A pürére fektetjük a kagylókat, meglocsoljuk a barna vajjal, és megszórjuk a szalonnával."}]'),

(46, 'Ropogós bőrű pisztráng mandulás vajjal',
 'Bőrén ropogósra sütött pisztrángfilé pirított mandulás barna vajjal, citrommal és petrezselyemmel.',
 2, 25, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1580959375944-abd7e991f971?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":480,"feherje_g":36,"szenhidrat_g":4,"zsir_g":35,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A pisztrángfilék bőrét szárazra töröljük, és megsózzuk."},{"sorszam":2,"leiras":"Forró serpenyőben, kevés olajon, bőrös oldalukkal lefelé 4 percig sütjük, majd megfordítva még egy percig."},{"sorszam":3,"leiras":"A halat kivesszük, a serpenyőbe vajat és szeletelt mandulát teszünk, és aranybarnára pirítjuk."},{"sorszam":4,"leiras":"Citromlével és aprított petrezselyemmel ízesítjük."},{"sorszam":5,"leiras":"A mandulás vajat a halra kanalazzuk, és azonnal tálaljuk."}]'),

(47, 'Tengeri sügér mentás zöldborsópürével',
 'Bőrén sült tengeri sügér mentás zöldborsópürével és fehérboros, citromos vajmártással.',
 2, 30, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1700481932999-4bba65731015?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":460,"feherje_g":34,"szenhidrat_g":16,"zsir_g":28,"rost_g":5}',
 '[{"sorszam":1,"leiras":"A zöldborsót 3 percig főzzük, majd a mentával és egy kevés vajjal pürésítjük."},{"sorszam":2,"leiras":"A salottát fehérborral a negyedére forraljuk, majd darabonként belekeverjük a hideg vajat, és citromlével ízesítjük."},{"sorszam":3,"leiras":"A sügérfiléket bőrös oldalukkal lefelé forró serpenyőben 4 percig sütjük, majd megfordítjuk."},{"sorszam":4,"leiras":"A pürét tányérra kenjük, ráfektetjük a halat, és körbelocsoljuk a vajmártással."}]'),

(48, 'Gambas al ajillo',
 'Spanyol tapas: fokhagymás olívaolajban sistergő királygarnéla füstös paprikával és petrezselyemmel.',
 2, 15, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1659951226926-a75791782250?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":380,"feherje_g":28,"szenhidrat_g":4,"zsir_g":28,"rost_g":1}',
 '[{"sorszam":1,"leiras":"Egy kis cserépedényben vagy serpenyőben az olívaolajat a vékonyra szeletelt fokhagymával lassan melegítjük."},{"sorszam":2,"leiras":"Amikor a fokhagyma aranyszínű, hozzáadjuk a fűszerpaprikát és a garnélát."},{"sorszam":3,"leiras":"2-3 perc alatt rózsaszínre sütjük."},{"sorszam":4,"leiras":"Petrezselyemmel megszórva, sistergősen, kovászos kenyérrel tálaljuk."}]'),

(49, 'Tonhal tataki szezámkéregben',
 'Kívül pillanatok alatt lepirított, belül nyers tonhal szezámkéregben, limés-gyömbéres öntettel.',
 2, 15, 7,
 '{"fo_kep":"https://images.unsplash.com/photo-1786520403836-bbb95ed8904f?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":320,"feherje_g":34,"szenhidrat_g":6,"zsir_g":17,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A tonhalfilét megsózzuk, és minden oldalát szezámmagba forgatjuk."},{"sorszam":2,"leiras":"Nagyon forró serpenyőben oldalanként 20-30 másodpercig pirítjuk."},{"sorszam":3,"leiras":"A limelevet elkeverjük a reszelt gyömbérrel és az olívaolajjal."},{"sorszam":4,"leiras":"A tonhalat éles késsel vékony szeletekre vágjuk, és az öntettel meglocsolva tálaljuk."}]'),

(50, 'Niçoise saláta friss tonhallal',
 'Provence-i saláta rózsaszínre pirított tonhallal, újburgonyával, zöldbabbal, lágytojással és olajbogyóval.',
 2, 30, 8,
 '{"fo_kep":"https://images.unsplash.com/photo-1669283714145-f97867f6c238?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":510,"feherje_g":38,"szenhidrat_g":26,"zsir_g":28,"rost_g":6}',
 '[{"sorszam":1,"leiras":"A burgonyát héjában megfőzzük, a zöldbabot 4 percig blansírozzuk, a tojásokat 7 percig főzzük."},{"sorszam":2,"leiras":"A mustárt az olívaolajjal, a borecettel és sóval öntetté keverjük."},{"sorszam":3,"leiras":"A tonhalat forró serpenyőben oldalanként 1 percig pirítjuk, majd felszeleteljük."},{"sorszam":4,"leiras":"A salátát, a paradicsomot, a burgonyát, a zöldbabot és az olajbogyót az öntettel összeforgatjuk."},{"sorszam":5,"leiras":"Ráfektetjük a tonhalat és a félbevágott tojásokat, és kapribogyóval megszórjuk."}]'),

(51, 'Cézár saláta grillezett csirkével',
 'Ropogós római saláta házi cézár öntettel, parmezánnal, kovászos krutonnal és grillezett csirkemellel.',
 2, 30, 8,
 '{"fo_kep":"https://images.unsplash.com/photo-1546793665-c74683f339c1?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":520,"feherje_g":40,"szenhidrat_g":20,"zsir_g":32,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A csirkemellet olívaolajjal, sóval és borssal bedörzsöljük, és grillserpenyőben átsütjük."},{"sorszam":2,"leiras":"A kovászos kenyeret kockákra vágjuk, és olívaolajon ropogósra pirítjuk."},{"sorszam":3,"leiras":"A tojássárgáját a mustárral, a fokhagymával és a citromlével elkeverjük, és olívaolajjal majonézszerű öntetté verjük, majd parmezánt keverünk bele."},{"sorszam":4,"leiras":"A salátát az öntettel összeforgatjuk."},{"sorszam":5,"leiras":"Rátesszük a szeletelt csirkét, a krutonokat és a parmezánforgácsot."}]'),

(52, 'Lazacos poke tál',
 'Pácolt nyers lazac rizságyon avokádóval, mangóval, uborkával, szezámmal és szójás-limés öntettel.',
 2, 25, 8,
 '{"fo_kep":"https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":610,"feherje_g":32,"szenhidrat_g":62,"zsir_g":24,"rost_g":6}',
 '[{"sorszam":1,"leiras":"A rizst megfőzzük, és langyosra hűtjük."},{"sorszam":2,"leiras":"A lazacot kockákra vágjuk, és a szójaszósszal, a limelével összeforgatva 10 percig pácoljuk."},{"sorszam":3,"leiras":"Az avokádót, a mangót és az uborkát felszeleteljük."},{"sorszam":4,"leiras":"A rizsre rendezzük a lazacot és a zöldségeket."},{"sorszam":5,"leiras":"Szezámmal megszórjuk, és a maradék páccal meglocsoljuk."}]'),

(53, 'Körtés-gorgonzolás rukkolasaláta dióval',
 'Friss rukkola vékonyra szelt érett körtével, gorgonzolával, pirított dióval és mézes öntettel.',
 2, 15, 8,
 '{"fo_kep":"https://images.unsplash.com/photo-1554469703-52022af2159a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":380,"feherje_g":11,"szenhidrat_g":22,"zsir_g":28,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A diót száraz serpenyőben megpirítjuk."},{"sorszam":2,"leiras":"A körtét vékony szeletekre vágjuk."},{"sorszam":3,"leiras":"Az olívaolajat a borecettel és a mézzel öntetté keverjük."},{"sorszam":4,"leiras":"A rukkolát az öntettel összeforgatjuk, és ráosztjuk a körtét, a morzsolt gorgonzolát és a diót."}]'),

(54, 'Tabbouleh mentával és citrommal',
 'Libanoni petrezselymes-mentás bulgursaláta paradicsommal, uborkával, citrommal és olívaolajjal.',
 4, 25, 8,
 '{"fo_kep":"https://images.unsplash.com/photo-1594040815645-5442fb6d48f6?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":220,"feherje_g":6,"szenhidrat_g":28,"zsir_g":10,"rost_g":6}',
 '[{"sorszam":1,"leiras":"A bulgurt forró vízzel leöntjük, és 15 percig duzzasztjuk."},{"sorszam":2,"leiras":"A petrezselymet és a mentát nagyon finomra vágjuk."},{"sorszam":3,"leiras":"A paradicsomot, az uborkát és a hagymát apró kockára vágjuk."},{"sorszam":4,"leiras":"Mindent összekeverünk a bulgurral, és bőven ízesítjük citromlével, olívaolajjal és sóval."}]'),

(55, 'Rizottó bianco parmezánnal és citrommal',
 'Klasszikus fehér rizottó, türelmesen főzve, vajjal és parmezánnal krémesre keverve, friss citromhéjjal.',
 2, 35, 9,
 '{"fo_kep":"https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":560,"feherje_g":18,"szenhidrat_g":70,"zsir_g":22,"rost_g":2}',
 '[{"sorszam":1,"leiras":"A salottát vajon üvegesre pároljuk, majd hozzáadjuk a rizst, és 2 percig pirítjuk."},{"sorszam":2,"leiras":"Felöntjük a fehérborral, és elforraljuk."},{"sorszam":3,"leiras":"Folyamatos kevergetés mellett, merőkanalanként adagoljuk a forró alaplét, kb. 18 percen át."},{"sorszam":4,"leiras":"Lehúzzuk a tűzről, és a hideg vajjal, a parmezánnal krémesre keverjük (mantecatura)."},{"sorszam":5,"leiras":"Reszelt citromhéjjal tálaljuk."}]'),

(56, 'Tenger gyümölcsei paella',
 'Sáfrányos bomba rizs feketekagylóval, királygarnélával, chorizóval, paprikával és zöldborsóval, egy serpenyőben.',
 4, 60, 9,
 '{"fo_kep":"https://images.unsplash.com/photo-1694685367640-05d6624e57f1?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":620,"feherje_g":36,"szenhidrat_g":68,"zsir_g":20,"rost_g":4}',
 '[{"sorszam":1,"leiras":"A széles serpenyőben olívaolajon megpirítjuk a chorizót, a paprikát és a fokhagymát."},{"sorszam":2,"leiras":"Hozzáadjuk a rizst, és átforgatjuk az olajon."},{"sorszam":3,"leiras":"Felöntjük a sáfránnyal ízesített forró alaplével, és ettől kezdve már nem keverjük."},{"sorszam":4,"leiras":"15 perc után a tetejére rendezzük a garnélát, a kagylót és a zöldborsót, és még 8 percig főzzük."},{"sorszam":5,"leiras":"Az utolsó percben feljebb vesszük a lángot, hogy az alja kissé megpiruljon, majd letakarva 5 percig pihentetjük."}]'),

(57, 'Shakshuka fetával',
 'Fűszeres paradicsomos-paprikás ragu buggyantott tojásokkal, morzsolt fetával és friss korianderrel, kovászos kenyérrel.',
 2, 30, 9,
 '{"fo_kep":"https://images.unsplash.com/photo-1590412200988-a436970781fa?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":430,"feherje_g":22,"szenhidrat_g":30,"zsir_g":24,"rost_g":6}',
 '[{"sorszam":1,"leiras":"A hagymát és a paprikát olívaolajon puhára pároljuk, majd hozzáadjuk a fokhagymát és a fűszerpaprikát."},{"sorszam":2,"leiras":"Beletesszük a paradicsomot, és 10 percig sűrítjük."},{"sorszam":3,"leiras":"Mélyedéseket készítünk a raguban, beütjük a tojásokat, és fedő alatt 5-6 percig főzzük."},{"sorszam":4,"leiras":"Morzsolt fetával és korianderrel megszórjuk, és a serpenyőben, kenyérrel tálaljuk."}]'),

(58, 'Vargányás rizottó',
 'Krémes rizottó pirított vargányával és csiperkével, fehérborral, vajjal, parmezánnal és petrezselyemmel.',
 2, 40, 9,
 '{"fo_kep":"https://images.unsplash.com/photo-1680420574628-225def8eea0a?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":580,"feherje_g":18,"szenhidrat_g":72,"zsir_g":22,"rost_g":3}',
 '[{"sorszam":1,"leiras":"A gombákat vajon aranybarnára pirítjuk, és félretesszük."},{"sorszam":2,"leiras":"A salottát megpároljuk, hozzáadjuk a rizst, és 2 percig pirítjuk, majd fehérborral felöntjük."},{"sorszam":3,"leiras":"Merőkanalanként adagoljuk a forró alaplét, folyamatosan kevergetve, kb. 18 percig."},{"sorszam":4,"leiras":"Visszatesszük a gombák nagyobb részét, és a vajjal, a parmezánnal krémesre keverjük."},{"sorszam":5,"leiras":"A maradék gombával és petrezselyemmel tálaljuk."}]'),

(59, 'Marokkói báránytagine aszalt barackkal',
 'Fahéjjal, gyömbérrel lassan párolt omlós bárány aszalt sárgabarackkal és mandulával, illatos kuszkusszal.',
 4, 150, 9,
 '{"fo_kep":"https://images.unsplash.com/photo-1682370207954-c8a9cccaabb4?auto=format&fit=crop&w=1600&q=80","galeria":[]}',
 '{"kcal":640,"feherje_g":38,"szenhidrat_g":52,"zsir_g":30,"rost_g":7}',
 '[{"sorszam":1,"leiras":"A bárányt kockákra vágjuk, és olívaolajon minden oldalát lepirítjuk."},{"sorszam":2,"leiras":"Hozzáadjuk a hagymát, a fokhagymát, a reszelt gyömbért és a fahéjat, és illatosra pirítjuk."},{"sorszam":3,"leiras":"Felöntjük az alaplével, és lefedve, lassú tűzön 1,5 órán át pároljuk."},{"sorszam":4,"leiras":"Hozzáadjuk az aszalt barackot, és még 30 percig főzzük."},{"sorszam":5,"leiras":"A kuszkuszt forró vízzel leöntjük, és pirított mandulával, korianderrel, a tagine-nal tálaljuk."}]');

-- ---------------------------------------------------------------------
-- Recept – alapanyag összerendelés
-- ---------------------------------------------------------------------
INSERT INTO "recept_alapanyag_osszekoto" ("alapanyag_id", "recept_id") VALUES
-- 1. Francia hagymaleves gruyère-krutonnal
(9, 1), (4, 1), (131, 1), (150, 1), (163, 1), (142, 1), (109, 1),
-- 2. Crêpes Suzette
(1, 2), (2, 2), (3, 2), (5, 2), (4, 2), (85, 2),
-- 3. Kacsamell meggymártással és zellerpürével
(108, 3), (97, 3), (3, 3), (4, 3), (152, 3), (130, 3), (86, 3), (58, 3),
-- 4. Tagliatelle al limone parmezánnal
(154, 4), (4, 4), (30, 4), (53, 4), (157, 4),
-- 5. Miso-mázas sült padlizsán
(37, 5), (129, 5), (58, 5), (92, 5), (13, 5), (139, 5), (138, 5),
-- 6. Eggs Benedict hollandi mártással
(2, 6), (4, 6), (30, 6), (33, 6), (142, 6),
-- 7. Thai vörös curry királygarnélával
(67, 7), (23, 7), (134, 7), (12, 7), (92, 7), (137, 7), (138, 7), (14, 7),
-- 8. Miso-mázas lazac gyömbéres pak choi-jal
(27, 8), (129, 8), (58, 8), (92, 8), (136, 8), (139, 8),
-- 9. Tarte Tatin vaníliás tejszínnel
(29, 9), (5, 9), (4, 9), (132, 9), (54, 9), (133, 9),
-- 10. Ricottás gnocchi pomodoróval és burratával
(118, 10), (1, 10), (2, 10), (53, 10), (11, 10), (10, 10), (94, 10), (116, 10), (13, 10),
-- 11. Cacio e pepe
(15, 11), (156, 11), (157, 11),
-- 12. Garnélás linguine citromos vajjal
(155, 12), (67, 12), (10, 12), (4, 12), (30, 12), (95, 12), (131, 12),
-- 13. Szarvasgombás tagliatelle
(154, 13), (4, 13), (53, 13), (122, 13),
-- 14. Pappardelle vargányával és kakukkfűvel
(154, 14), (121, 14), (152, 14), (131, 14), (4, 14), (163, 14), (53, 14),
-- 15. Pesto genovese friss bazsalikommal
(74, 15), (94, 15), (158, 15), (53, 15), (10, 15), (13, 15), (11, 15),
-- 16. Sült sütőtök-krémleves fetával és zsályával
(42, 16), (9, 16), (10, 16), (149, 16), (54, 16), (51, 16), (143, 16), (13, 16),
-- 17. Andalúz gazpacho
(11, 17), (12, 17), (46, 17), (10, 17), (13, 17), (90, 17), (142, 17),
-- 18. Erdei gombás krémleves szarvasgombával
(35, 18), (121, 18), (152, 18), (149, 18), (54, 18), (4, 18), (163, 18), (122, 18),
-- 19. Bouillabaisse
(113, 19), (67, 19), (115, 19), (11, 19), (9, 19), (10, 19), (128, 19), (131, 19), (149, 19), (13, 19), (142, 19),
-- 20. Vichyssoise
(99, 20), (7, 20), (4, 20), (149, 20), (54, 20), (96, 20),
-- 21. Shoyu ramen lágy tojással
(135, 21), (31, 21), (2, 21), (91, 21), (92, 21), (10, 21), (136, 21), (150, 21), (139, 21),
-- 22. Rosé roastbeef tormás tejföllel
(110, 22), (13, 22), (144, 22), (151, 22), (17, 22), (48, 22), (157, 22),
-- 23. Bárányborda zöldfűszeres kéregben
(111, 23), (89, 23), (106, 23), (144, 23), (95, 23), (10, 23), (13, 23),
-- 24. Vörösborban párolt marhalábszár burgonyapürével
(16, 24), (130, 24), (150, 24), (8, 24), (9, 24), (10, 24), (49, 24), (7, 24), (4, 24), (3, 24),
-- 25. Sertésszűzérme kakukkfüves pecsenyelével
(153, 25), (4, 25), (163, 25), (89, 25), (150, 25), (98, 25),
-- 26. Coq au vin
(69, 26), (130, 26), (34, 26), (35, 26), (152, 26), (10, 26), (150, 26), (163, 26),
-- 27. Bélszínérme béarnaise mártással
(110, 27), (2, 27), (4, 27), (145, 27), (152, 27), (90, 27), (123, 27),
-- 28. Zöldspárga buggyantott tojással és parmezánnal
(123, 28), (2, 28), (4, 28), (30, 28), (53, 28),
-- 29. Ratatouille confit byaldi módra
(36, 29), (37, 29), (11, 29), (12, 29), (9, 29), (10, 29), (13, 29), (163, 29),
-- 30. Padlizsán parmigiana
(37, 30), (11, 30), (52, 30), (53, 30), (94, 30), (10, 30), (13, 30),
-- 31. Céklacarpaccio kecskesajttal és dióval
(100, 31), (117, 31), (28, 31), (48, 31), (58, 31), (90, 31), (13, 31),
-- 32. Egészben sült karfiol barna vajjal és mandulával
(39, 32), (4, 32), (80, 32), (30, 32), (95, 32), (26, 32),
-- 33. Burrata koktélparadicsommal és bazsalikomolajjal
(116, 33), (11, 33), (94, 33), (13, 33), (90, 33), (142, 33),
-- 34. Tiramisu
(147, 34), (119, 34), (2, 34), (5, 34), (146, 34), (59, 34),
-- 35. Crème brûlée
(54, 35), (2, 35), (5, 35), (133, 35),
-- 36. Csokoládéfondant
(19, 36), (4, 36), (2, 36), (5, 36), (1, 36), (59, 36),
-- 37. Vaníliás panna cotta friss eperrel
(54, 37), (3, 37), (5, 37), (133, 37), (161, 37), (82, 37),
-- 38. Pavlova erdei gyümölcsökkel
(2, 38), (5, 38), (54, 38), (82, 38), (83, 38), (84, 38), (30, 38),
-- 39. Citromtorta bogyós gyümölcsökkel
(1, 39), (4, 39), (5, 39), (2, 39), (30, 39), (83, 39), (84, 39),
-- 40. Avokádós kovászos pirítós buggyantott tojással
(142, 40), (124, 40), (2, 40), (137, 40), (13, 40),
-- 41. Kókuszos chia puding mangóval
(81, 41), (23, 41), (125, 41), (137, 41), (58, 41),
-- 42. Brióspirítós bogyós gyümölcsökkel
(141, 42), (2, 42), (3, 42), (60, 42), (4, 42), (84, 42), (20, 42), (58, 42),
-- 43. Joghurtos parfé granolával és bogyós gyümölccsel
(56, 43), (140, 43), (82, 43), (84, 43), (58, 43),
-- 44. Croque madame
(142, 44), (33, 44), (109, 44), (3, 44), (4, 44), (1, 44), (2, 44),
-- 45. Pirított fésűkagyló karfiolpürével
(112, 45), (39, 45), (3, 45), (4, 45), (34, 45), (30, 45),
-- 46. Ropogós bőrű pisztráng mandulás vajjal
(65, 46), (80, 46), (4, 46), (30, 46), (95, 46),
-- 47. Tengeri sügér mentás zöldborsópürével
(115, 47), (43, 47), (162, 47), (4, 47), (131, 47), (152, 47), (30, 47),
-- 48. Gambas al ajillo
(67, 48), (13, 48), (10, 48), (26, 48), (95, 48), (142, 48),
-- 49. Tonhal tataki szezámkéregben
(114, 49), (139, 49), (137, 49), (92, 49), (13, 49),
-- 50. Niçoise saláta friss tonhallal
(114, 50), (2, 50), (44, 50), (7, 50), (50, 50), (11, 50), (47, 50), (148, 50), (13, 50), (89, 50), (90, 50),
-- 51. Cézár saláta grillezett csirkével
(6, 51), (47, 51), (53, 51), (142, 51), (2, 51), (89, 51), (30, 51), (13, 51), (10, 51),
-- 52. Lazacos poke tál
(27, 52), (14, 52), (124, 52), (125, 52), (46, 52), (139, 52), (91, 52), (137, 52),
-- 53. Körtés-gorgonzolás rukkolasaláta dióval
(126, 53), (120, 53), (48, 53), (28, 53), (58, 53), (90, 53), (13, 53),
-- 54. Tabbouleh mentával és citrommal
(72, 54), (95, 54), (162, 54), (11, 54), (46, 54), (30, 54), (13, 54), (9, 54),
-- 55. Rizottó bianco parmezánnal és citrommal
(127, 55), (152, 55), (131, 55), (149, 55), (4, 55), (53, 55), (30, 55),
-- 56. Tenger gyümölcsei paella
(159, 56), (113, 56), (67, 56), (160, 56), (12, 56), (43, 56), (128, 56), (149, 56), (10, 56), (13, 56),
-- 57. Shakshuka fetával
(2, 57), (11, 57), (12, 57), (9, 57), (10, 57), (51, 57), (138, 57), (142, 57), (26, 57), (13, 57),
-- 58. Vargányás rizottó
(127, 58), (121, 58), (35, 58), (152, 58), (131, 58), (149, 58), (4, 58), (53, 58), (95, 58),
-- 59. Marokkói báránytagine aszalt barackkal
(111, 59), (9, 59), (10, 59), (92, 59), (60, 59), (105, 59), (80, 59), (73, 59), (149, 59), (138, 59), (13, 59);

-- ---------------------------------------------------------------------
-- Fiók – allergén összerendelés
-- ---------------------------------------------------------------------
INSERT INTO "allergen_fiok_osszekoto" ("fiok_id", "allergen_id") VALUES
(2, 4),   -- Nagy Bence – mogyoró
(3, 1),   -- Szabó Eszter – glutén
(4, 3),   -- Tóth Gábor – tojás
(4, 5);   -- Tóth Gábor – diófélék

-- ---------------------------------------------------------------------
-- Hűtő (fiók tartozó alapanyagok)
-- ---------------------------------------------------------------------
INSERT INTO "huto" ("alapanyag_id", "profil_id") VALUES
(1, 1), (2, 1), (3, 1), (4, 1), (7, 1), (9, 1),
(24, 2), (23, 2), (14, 2), (21, 2), (22, 2),
(14, 3), (6, 3), (7, 3), (11, 3), (12, 3),
(3, 4), (18, 4), (25, 4), (20, 4);

-- ---------------------------------------------------------------------
-- Mértékegységek (az átváltás az alapegységre vonatkozik)
-- ---------------------------------------------------------------------
INSERT INTO "mertekegysegek" ("id", "nev", "egysegek") VALUES
(1, 'Tömeg',
 '{"alapegyseg":"g","egysegek":[{"jel":"g","nev":"gramm","szorzo":1},{"jel":"dkg","nev":"dekagramm","szorzo":10},{"jel":"kg","nev":"kilogramm","szorzo":1000}]}'),
(2, 'Térfogat',
 '{"alapegyseg":"ml","egysegek":[{"jel":"ml","nev":"milliliter","szorzo":1},{"jel":"cl","nev":"centiliter","szorzo":10},{"jel":"dl","nev":"deciliter","szorzo":100},{"jel":"l","nev":"liter","szorzo":1000},{"jel":"tk","nev":"teáskanál","szorzo":5},{"jel":"ek","nev":"evőkanál","szorzo":15},{"jel":"bögre","nev":"bögre","szorzo":250}]}'),
(3, 'Darab',
 '{"alapegyseg":"db","egysegek":[{"jel":"db","nev":"darab","szorzo":1},{"jel":"csipet","nev":"csipet","szorzo":1},{"jel":"gerezd","nev":"gerezd","szorzo":1},{"jel":"szál","nev":"szál","szorzo":1}]}');

-- ---------------------------------------------------------------------
-- Vélemények receptekről
-- ---------------------------------------------------------------------
INSERT INTO "velemeny_receptrol" ("fiok_id", "recept_id", "velemeny") VALUES
(1, 1, 'A karamellizálás türelmet kér, de a gruyère-es teteje mindent megér.'),
(1, 2, 'Vasárnapi desszertnek tökéletes, a narancsos vaj illata betölti a konyhát.'),
(2, 7, 'Fantasztikus curry, legközelebb még több limet teszek bele.'),
(2, 5, 'Nem gondoltam, hogy a padlizsán ilyen krémes tud lenni. Új kedvenc.'),
(3, 8, 'Gyors és elegáns, a máz szépen karamellizálódott.'),
(3, 3, 'A bőre ropogós lett, a meggymártás pedig igazi éttermi szint.'),
(4, 41, 'Este összekeverem, reggel csak a mangót kell rátenni. Zseniális.'),
(4, 9, 'Omlós és karamelles, kicsit kevesebb cukorral is tökéletes.'),
(1, 13, 'Ünnepi vacsorára készítettem, mindenki odavolt a szarvasgombáért.'),
(2, 11, 'Három hozzávaló, mégis milyen gazdag. Az emulzió a titok.'),
(2, 12, 'Egyszerű és friss, a citromos vaj nagyon jól áll a garnélának.'),
(3, 45, 'A fésűkagyló szépen lepirult, a karfiolpüré selymes lett.'),
(3, 49, 'Pár perc az egész, és úgy néz ki, mint egy étteremben.'),
(3, 46, 'A mandulás vaj nagyon finom a pisztránghoz, ropogós lett a bőre.'),
(4, 52, 'Friss és laktató, a mangó és az avokádó remekül összeillik.'),
(4, 29, 'Szép látvány az asztalon, és meglepően egyszerű elkészíteni.'),
(1, 16, 'A zsálya és a feta nagyon jól ellensúlyozza a tök édességét.'),
(4, 33, 'Nyári estékre a legjobb előétel, csak jó paradicsom kell hozzá.'),
(2, 19, 'A sáfrány különlegessé teszi, mintha a tengerparton ennénk.'),
(1, 56, 'Az egész család imádta, a pirult rizs alja a legjobb rész.');

-- ---------------------------------------------------------------------
-- Ízlés-értékelések (Ízlésteszt). Csak a 2–4. demófióknál, hogy az 1-es
-- (közös bemutató) fiók ajánlási sorrendjét ne befolyásolják.
-- ---------------------------------------------------------------------
INSERT INTO "recept_ertekeles" ("fiok_id", "recept_id", "tetszik") VALUES
(2, 7, TRUE), (2, 5, TRUE), (2, 11, TRUE), (2, 12, TRUE), (2, 19, TRUE), (2, 2, FALSE), (2, 13, FALSE),
(3, 8, TRUE), (3, 3, TRUE), (3, 45, TRUE), (3, 49, TRUE), (3, 46, TRUE), (3, 7, TRUE), (3, 9, FALSE),
(4, 41, TRUE), (4, 9, TRUE), (4, 52, TRUE), (4, 29, TRUE), (4, 33, TRUE), (4, 7, FALSE), (4, 5, TRUE);

-- ---------------------------------------------------------------------
-- Vélemények alapanyagokról
-- ---------------------------------------------------------------------
INSERT INTO "velemeny_alapanyagrol" ("fiok_id", "alapanyag_id", "velemeny") VALUES
(1, 26, 'A szegedi fűszerpaprika íze összehasonlíthatatlan.'),
(2, 24, 'Fűszerezve és jól kisütve szinte bármit helyettesít.'),
(2, 23, 'Zsíros, krémes állagot ad a szószoknak, érdemes a dobozosat választani.'),
(3, 14, 'Gluténmentes étkezéshez nélkülözhetetlen alapanyag.'),
(4, 28, 'Friss dióval sokkal jobb, mint a bolti, régebben tárolttal.'),
(4, 25, 'Tartós és olcsó, a reggeli alapja nálunk.');

-- A fiókok kézzel megadott azonosítói után az új regisztrációk a következő szabad számtól induljanak
SELECT setval(pg_get_serial_sequence('"fiok"', 'id'), (SELECT COALESCE(MAX("id"), 0) + 1 FROM "fiok"), false);

COMMIT;