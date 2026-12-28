# Porodniška: kako se računa v praksi (uradna pojasnila in praksa)

Stanje: 28. 12. 2026. Besedilo zakona (ZSDP-1) se preverja ločeno.

Oznake:
- **PREVERJENO** = stran je bila odprta in trditev je na njej. Strani so bile brane z avtomatskim izvlečkom besedila, zato je pred objavo v aplikaciji ključne navedke smiselno še enkrat pogledati na izvorni strani.
- **NEPREVERJENO** = samo izvleček iz iskalnika, sklep ali brez vira.

## 0. Najpomembnejše

1. Za vlogo v mesecu **M** se kot zadnji šteje **predpretekli mesec (M−2)**, ne M−1.
2. M−2 je mesec **obračuna oziroma izplačila**. Pri plači, izplačani mesec za nazaj, so to **plače ZA mesece M−14 do M−3**, izplačane v mesecih **M−13 do M−2**.
3. Primer za januar 2027: plače **za november 2025 do oktober 2026** (izplačane december 2025 do november 2026).
4. Pripis enkratnih izplačil (božičnica) mesecu ni uradno pojasnjen. To je največja negotovost.

## 1. Katerih 12 mesecev

### Pravilo
- **PREVERJENO** (MDDSZ, zloženka): 12 strnjenih mesecev, zadnji je osnova z obračunanimi prispevki »v predpreteklem mesecu od vložitve prve vloge za dopust«. https://www.gov.si/assets/ministrstva/MDDSZ/Druzina/Pravice-ob-rojstvu-otroka/Publikacija-o-pravicah-ob-rojstvu-otroka.pdf
- **PREVERJENO** (eUprava): enako, z navedbo 43. člena ZSDP-1. https://e-uprava.gov.si/si/podrocja/druzina-otroci-zakonska-zveza/pravice-prejemki-druzine/starsevski-dopust/kaj-se-steje-v-osnovo-za-nadomestilo.html
- **PREVERJENO** (pravilnik o podatkih o osnovi, 2. člen, različica v uporabi od 21. 12. 2024, na neuradnem portalu): enako pravilo; podatki vsebujejo tudi datum in obdobje izplačila. https://www.racunovodstvo.net/zakonodaja/pravilnik-o-podrobnejsi-opredelitvi-podatkov-o-osnovi-od-katere-so-bili-obracunani-prispevki-za-starsevsko-varstvo/2-clen

### Konkretni primeri
| Vir | Primer | Zadnja plača ZA mesec |
|---|---|---|
| CSD, pogosta vprašanja (materinsko) | vloga september 2020: »izplačane plače od julij 2019 do junij 2020« | junij = M−3 |
| CSD, pogosta vprašanja (očetovsko) | vloga 10. 10. 2020: zadnja je plača, »izplačana v avgustu 2020 za julij 2020« | julij = M−3 |
| eTočka | vloga september 2026: julij 2025 do junij 2026 | M−3 |
| mojizracun.si | vloga september 2026: julij 2025 do junij 2026 | M−3 |
| mladipodjetnik.si (s.p.) | vloga november 2026: oktober 2025 do september 2026 | september = M−2 (pri s.p. gre za osnovo za mesec) |

- **PREVERJENO** https://www.csd-slovenije.si/csd-ljubljana/pogosta-vprasanja-in-odgovori/
- **PREVERJENO** https://www.etocka.si/pomoc/starsevsko-nadomestilo/
- **PREVERJENO** https://mojizracun.si/blog/porodniska-nadomestilo-2026 (isti članek drugje piše »12 koledarskih mesecev pred mesecem vložitve«, kar je s primerom v neskladju)
- **PREVERJENO** https://mladipodjetnik.si/podjetniski-koticek/racunovodstvo/prispevki-za-s-p-v-casu-porodniskega-dopusta

Očetovski primer CSD je najjasnejši: oktober − 2 = avgust (mesec izplačila), plača pa je za julij. Po njem je treba razumeti tudi materinski primer (»julij 2019 do junij 2020« so meseci, ZA katere je plača).

Izvleček CSD strani na enem mestu navaja M−1 za starševsko in očetovsko; to je v neskladju z drugimi viri in verjetno napaka izvlečka.

### Napačne ali drugačne razlage na spletu
- **PREVERJENO**: pikapolonica.si piše, da so to meseci do M−1 (marec: od marca lani do februarja). https://pikapolonica.si/vloga-za-porodnisko-kdaj-jo-oddati-in-na-kaj-paziti/
- **PREVERJENO**: druga stran istega portala šteje 12 mesecev pred nastopom dopusta. https://pikapolonica.si/informativni-izracun-porodniske-kako-do-ocene-na-csd/
- **PREVERJENO**: nadlani.si in poslovni.si prav tako poenostavljata (pred nastopom dopusta oziroma M−1). https://www.nadlani.si/novice/porodniska/ , https://poslovni.si/novice/izracun-osnove-za-porodnisko

### Posledica za aplikacijo
- Vhod naj bo po mesecu **izplačila** (z oznako, za kateri mesec je plača).
- Za vlogo v M: izplačila od M−13 do vključno M−2.
- Kako se obravnava delodajalec, ki plačo izplača še v istem mesecu, ni preverjeno.
- **PREVERJENO**: če si vrste dopusta sledijo neprekinjeno ali s presledkom pod 365 dni, ostane osnova iz prve vrste dopusta (44. člen, neuradno besedilo). Prva vloga torej določi osnovo tudi za starševski dopust. https://zakonodaja.com/zakon/zsdp-1/iii-poglavje-pravica-do-nadomestila

## 2. Božičnica, 13. plača, poslovna uspešnost: kateremu mesecu pripadajo

- **PREVERJENO**: CSD podatke o osnovi pridobi sam od FURS. https://www.csd-slovenije.si/csd-ljubljana/pogosta-vprasanja-in-odgovori/
- **PREVERJENO**: med posredovanimi vrstami dohodka je šifra 1151, plačilo za poslovno uspešnost, z virom iz obračunov akontacije dohodnine (REK). Pri vsakem dohodku sta datum in obdobje izplačila; pravilnik v prebranem delu ne pove, kateri od obeh določi mesec. (povezava na 2. člen zgoraj)
- **NEPREVERJENO (sklep)**: ker zakon govori o prispevkih, obračunanih »v« mesecu, in ker CSD primeri kažejo na mesec izplačila, se decembrsko izplačilo (15. 12., skupaj z novembrsko plačo) najverjetneje šteje v **december**. Zaupanje: **srednje do nizko**.
- Uradnega pojasnila ali objavljene odločbe za tak primer **nisem našel**. Na forumih so le splošne trditve, da božičnica šteje, če so bili plačani prispevki, stare in brez meseca: https://medover.zurnal24.si/forum/tema/porodniska-in-bozicnica-276130/ (**PREVERJENO**, objava iz 2003).

Praktično: če je odločitev odvisna od tega, ali decembrsko izplačilo pade v okno, naj aplikacija to izrecno označi in predlaga preverjanje na CSD. Pri vlogi februarja 2027 ali kasneje je december 2026 v oknu po obeh razlagah (mesec izplačila december ali mesec obdobja november). Pri vlogi januarja 2027 je december 2026 zunaj okna po pravilu M−2; december 2025 je v oknu.

## 3. Katera izplačila zvišajo osnovo

| Izplačilo | V osnovi? | Status |
|---|---|---|
| Bruto plača (z dodatki) | da | PREVERJENO (pravilnik, šifra 1001) |
| Bolniška v breme delodajalca (nadomestilo plače) | da | PREVERJENO (šifra 1001: plače in nadomestila plače) |
| Bolniška v breme ZZZS | da | PREVERJENO (šifra 1082: nadomestilo iz obveznega zdravstvenega zavarovanja) |
| Prejšnje starševsko nadomestilo, nadomestilo za brezposelnost | da | PREVERJENO (šifre 1080, 1083) |
| Poslovna uspešnost / božičnica kot uspešnost | praviloma da | PREVERJENO, da se podatek posreduje; glej opozorilo spodaj |
| 13. plača | verjetno da (kot uspešnost) | NEPREVERJENO |
| Redne nadure | verjetno da | NEPREVERJENO (izključeno je delo zunaj okvirov rednega, npr. komisije, predavanja, delo nad zakonsko omejitvijo) |
| Regres za letni dopust | ne | PREVERJENO |
| Zimski regres (obvezna »božičnica«) do polovice minimalne plače | ne | oprostitev prispevkov PREVERJENA, izključitev iz osnove je sklep |
| Povračila stroškov (prehrana, prevoz, dnevnice, kilometrine) | ne | PREVERJENO |
| Jubilejne nagrade, odpravnine, odškodnine, delnice | ne | PREVERJENO |
| Bonitete | ne, razen če so del pogodbene plače in so plačani prispevki | PREVERJENO (neuradno besedilo 43. člena) |

Viri: eUprava (povezava zgoraj), https://zakonodaja.com/zakon/zsdp-1/43-clen-osnova-za-izracun-nadomestila (neuradno besedilo, starejša različica), pravilnik (2. člen), https://www.konto.si/aktualno/82/placilo_za_poslovno_uspesnost_bozicnica_zimski_regres/

**Opozorilo:** 43. člen izključuje tudi »druge prejemke, ki so bili delavcu izplačani poleg plače«. Poslovne uspešnosti ne omenja. Pravilnik jo med podatki navaja, zato se v praksi očitno upošteva, vendar izrecnega uradnega stavka »božičnica šteje« nisem našel. Enkratna nagrada, ki ni poslovna uspešnost, je lahko izključena.

Dodatno:
- **PREVERJENO** (konto.si): od poslovne uspešnosti se plačajo vsi prispevki, tudi kadar je oproščena dohodnine. Zimski regres je do polovice minimalne plače oproščen prispevkov in dohodnine.
- **NEPREVERJENO**: meja za zimski regres, izplačan 2026, je 740,94 EUR.
- **PREVERJENO**: za manjkajoči mesec brez prispevkov se upošteva 55 % minimalne plače (v 2026: 815,03 EUR). https://zakonodaja.com/zakon/zsdp-1/43-clen-osnova-za-izracun-nadomestila , https://mojizracun.si/blog/porodniska-nadomestilo-2026

## 4. Roki in začetek dopusta

- **PREVERJENO**: vloga za materinski dopust največ **60 dni** pred predvidenim datumom poroda. https://e-uprava.gov.si/si/podrocja/druzina-otroci-zakonska-zveza/pravice-prejemki-druzine/materinski-dopust.html
- **Najkasnejši rok, viri se razhajajo** (vsi **PREVERJENO**):
  - MDDSZ zloženka: najpozneje do nastopa materinskega dopusta.
  - CSD pogosta vprašanja in pikapolonica.si: najkasneje 30 dni pred predvidenim datumom poroda.
- **PREVERJENO**: dopust praviloma nastopi 28 dni pred predvidenim datumom poroda in traja 105 dni; če se ne začne prej, se začne z dnem rojstva. (eUprava)
- **PREVERJENO**: delodajalca je treba obvestiti najkasneje 30 dni pred nastopom. (eUprava)
- **Ali lahko mati vloži kasneje (tudi po porodu) in premakne okno?** Uradnega pritrdilnega vira ni. mladipodjetnik.si piše, da se ob zamudi dopust in nadomestilo priznata šele od rojstva; pikapolonica.si, da se ob vlogi po rojstvu pravica prizna od rojstva, a odločba in denar zamujata. Če to drži, se izgubi del pred porodom (do 28 dni). Ali se pri taki vlogi okno res premakne: **NEPREVERJENO**.
- Priporočilo za aplikacijo: predlagati samo mesece znotraj zakonitega roka (od D−60 do D−30, previdnejša meja). To so praviloma le 1 do 2 različna koledarska meseca, izjemoma 2 do 3, če se upošteva kasnejša meja D−28.

## 5. Zneski

| | 2026 | 2027 |
|---|---|---|
| Materinsko nadomestilo, zgornja meja | ni omejitve | ni znane spremembe |
| Očetovsko in starševsko, zgornja meja | 2,5 × povprečna plača; 6.340,08 EUR | 2,5 × povprečna plača za 2026; znesek še ni znan |
| Najnižje izplačilo (polna odsotnost) | 55 % minimalne plače; 815,03 EUR | 55 % nove minimalne plače; znesek še ni znan |

- **PREVERJENO**: materinsko navzgor neomejeno; očetovsko in starševsko omejeno z 2,5-kratnikom povprečne plače (MDDSZ zloženka).
- **PREVERJENO**: najnižje 55 % minimalne plače. https://zakonodaja.com/zakon/zsdp-1/46-clen-najvisje-in-najnizje-izplacilo-nadomestila
- **PREVERJENO** (neuradna vira): 6.340,08 EUR = 2,5 × 2.536,03 EUR. https://www.etocka.si/pomoc/starsevsko-nadomestilo/ , https://brezbirokracije.si/kalkulator-porodniska.html . Uradne objave zneska nisem našel.
- **Neskladje:** mojizracun.si navaja strop 2.862,74 EUR. To je malo nad enkratnikom povprečne plače in se ne ujema z 2,5-kratnikom; verjetno napaka.
- **Zastarelo:** data.si navaja strop 3.843,99 EUR (stran iz 2022).
- **NEPREVERJENO**: minimalna plača 2027 po napovedih okoli 1.532 do 1.537 EUR (najnižje nadomestilo bi bilo okoli 843 do 845 EUR); uradni znesek bo znan januarja 2027.

## 6. Bruto v neto

**PREVERJENO** (FURS):
- Od nadomestila zaposlenih se plačujejo prispevki po enakih vrstah in stopnjah kot od plače. https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Prispevki_za_socialno_varnost/Opis/Brosura_o_placevanju_prispevkov_za_socialno_varnost.doc (poglavje 10)
- Delež upravičenca plača sam (odtegne se od nadomestila), delež delodajalca plača država. (isto)
- Stopnje delojemalca. https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Dohodek_iz_zaposlitve/Opis/Dohodek_iz_delovnega_razmerja.doc

| Prispevek | Stopnja |
|---|---|
| pokojninsko in invalidsko | 15,50 % |
| zdravstveno | 6,36 % |
| dolgotrajna oskrba | 1,00 % |
| starševsko varstvo | 0,10 % |
| brezposelnost | 0,14 % |
| skupaj | **23,10 %** |
| obvezni zdravstveni prispevek | 39,36 EUR na mesec (od marca 2026) |

Primer (samo prispevki): bruto 2.000,00 EUR → 462,00 EUR prispevkov in 39,36 EUR OZP → 1.498,64 EUR pred akontacijo dohodnine. eTočka za isti bruto oceni neto približno 1.310,30 EUR (samo splošna olajšava; neuraden izračun, **PREVERJENO**, da ga stran navaja).

Akontacija dohodnine:
- **PREVERJENO** (FURS): glavni delodajalec računa po lestvici, drug izplačevalec po 25 % brez olajšav.
- **NEPREVERJENO**: kako izplačevalec nadomestila (ministrstvo) obravnava prejemnico (po lestvici ali 25 %) in ali se OZP odtegne enako kot pri plači. Aplikacija naj neto prikaže kot oceno.

## 7. Obstoječi kalkulatorji in nasveti o času oddaje

- **mladipodjetnik.si** (**PREVERJENO**): kasnejša vloga premakne okno naprej; pred izbiro meseca primerjati, kateri meseci imajo višje osnove, in preveriti, da so prispevki v vseh mesecih res obračunani.
- **brezbirokracije.si** (**PREVERJENO**): povprečje 12 osnov, zadnji je predpretekli mesec; vnaša se osnova za prispevke, ne neto; manjkajoči meseci z nadomestno osnovo; rezultat je informativen. https://brezbirokracije.si/kalkulator-porodniska.html
- **mojizracun.si** (**PREVERJENO** članek): povprečje 12 plač, manjkajoči meseci po 815,03 EUR; strop napačen (glej zgoraj).
- **eTočka** (**PREVERJENO**): okno se konča tri mesece (plač) pred mesecem vloge; najnižjega nadomestila kalkulator ne upošteva.

Pasti:
- zamenjava meseca izplačila z mesecem, za katerega je plača (zamik za en mesec);
- štetje od nastopa dopusta namesto od vloge;
- vštevanje regresa, zimskega regresa in povračil stroškov;
- neto namesto bruto osnove;
- vloga, odložena čez rok;
- prva vloga določi osnovo tudi za nadaljnji dopust;
- strop velja za očetovsko in starševsko, ne za materinsko, zato je treba pri visokih plačah prikazati oboje.

## 8. Spremembe zakona

- **PREVERJENO**: 3. 2. 2026 je bila sprejeta novela ZSDP-1 (otroški dodatek, dodatek za veliko družino, dopust za rejnike, enostarševske družine). Poročilo MDDSZ ne omenja spremembe osnove. https://www.gov.si/assets/ministrstva/MDDSZ/sociala/Mesecno-porocilo-socialni-transferji-julij-2026.docx
- **NEPREVERJENO**: začetek uporabe novele 1. 6. 2026.
- Napovedanih ali sprejetih sprememb za 2027 glede nadomestila **nisem našel** (to ni dokaz, da jih ni).

## 9. Preverjanje trditev, ki so bile izhodišče

| Trditev | Ocena |
|---|---|
| Povprečje bruto osnov v 12 zaporednih mesecih | drži |
| Vštevajo se plača, bolniška, božičnica, uspešnost, 13. plača | plača in bolniška držita; enkratna izplačila praviloma, če gre za poslovno uspešnost; zimski regres ne |
| Vloga največ 60 dni pred predvidenim porodom | drži |
| Zadnji mesec je drugi mesec pred mesecem vložitve | drži (mesec obračuna oziroma izplačila) |
| Januar 2027: plače od decembra 2025 do novembra 2026 | drži samo za mesece **izplačila**; to so plače za november 2025 do oktober 2026 |

## 10. Odprta vprašanja za CSD

1. Kateremu mesecu se pripiše božičnica ali uspešnost, izplačana decembra skupaj z novembrsko plačo?
2. Kako se šteje pri delodajalcu, ki plačo izplača v istem mesecu?
3. Ali vloga po porodu premakne okno in kaj se ob tem izgubi?
4. Kateri je dejanski zadnji rok: 30 dni pred predvidenim porodom ali nastop dopusta?
5. Kako se obračuna akontacija dohodnine od nadomestila?
