# Letni izpisek delodajalca (Povzetek obračuna dohodkov): oblika in razčlenjevanje

Stanje na dan 28. 12. 2026. Oznake:

- **PREVERJENO** – vir je bil odprt in trditev prebrana v njem.
- **NEPREVERJENO** – sklep, predlog ali splošno znanje brez odprtega vira.

## 0. Bistvene ugotovitve

1. Dokument se imenuje **»Povzetek obračuna dohodkov, izplačanih v obdobju od 1. 1. do 31. 12. 20xx«**. Izraz »Obvestilo o dohodkih, izplačanih v letu …« v odprtih uradnih virih ni naslov dokumenta.
2. Za davčno leto **2026** (izpiski do 31. 1. 2027) velja **nova oblika** z dodatnima stolpcema za neobdavčene in oproščene dohodke. Razčlenjevalnik mora poznati vsaj novo, staro in FURS-ovo dvodelno različico.
3. Stolpec »Dohodek, ki se všteva v davčno osnovo« **še vedno vsebuje celoten regres (1103), zimski regres (1112) in poslovno uspešnost (1111)**, tudi del, ki se ob letni odmeri ne obdavči. Zato ena vsota ne zadošča: aplikacija potrebuje zneske po šifrah.
4. Delež prispevkov ni fiksnih 22,1–23,1 %. Za 2026 je 23,10 % plus pavšalni OZP, zato je pri nizkih plačah lahko okoli 26 %.
5. Starš ima lahko **več izpiskov** (več delodajalcev, nadomestilo za starševsko varstvo, bolniška neposredno od ZZZS). Vse je treba sešteti.

## 1. Pravna podlaga

| Trditev | Status | Vir |
|---|---|---|
| 337. člen ZDavP-2: podatke je treba dostaviti davčnemu organu in zavezancu do 31. januarja za preteklo leto. Za nekatere dohodke (obresti razen bančnih, dividende, najemnine z odtegnjenim davkom) zavezanca ni treba obvestiti. | PREVERJENO (neuradno besedilo) | https://zakonodaja.com/zakon/zdavp-2/337-clen-avtomaticno-dajanje-podatkov |
| Predpis o obliki: **Pravilnik o dostavi podatkov za odmero dohodnine** (Ur. l. RS, št. 100/13 s spremembami), Priloga, **točka 2.4 »Izgled obvestila Povzetek obračuna dohodkov za rezidente in nerezidente RS«**. | PREVERJENO | https://pisrs.si/api/uradni-list/objava/u2013100.pdf |
| Novo točko 2.4 določa sprememba v Ur. l. RS, št. **92/25** (21. 11. 2025), str. 10296–10298; prvič se uporabi za davčno leto 2026. | PREVERJENO | https://pisrs.si/api/uradni-list/objava/u2025092.pdf |
| Poznejša sprememba iz avgusta 2026 doda točko 2.10 (olajšava javnih uslužbencev); na obliko povzetka za 2026 po dostopnih informacijah ne vpliva. | NEPREVERJENO (le povzetek iskanja) | https://pisrs.si/pregledPredpisa?id=PRAV16239 |
| Prejme ga vsak prejemnik dohodka (ne le zaposleni); izda ga izplačevalec. Podatki morajo biti enaki poročanim FURS. | PREVERJENO | u2025092.pdf |
| Vsebina in stolpci so predpisani, **grafična oblika pa se lahko smiselno prilagaja**; izplačevalec sme vse prikazati tudi v enem dokumentu. | PREVERJENO (FURS, opomba 1) | FURS, 2. izdaja, maj 2026 (spodaj) |

FURS-ov vzorec z zneski (glavni referenčni primer):
https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/REK_obrazci/Opis/Povzetek_obracuna_dohodkov_za_rezidente_in_nerezidente_RS_Izgled_in_vsebina_obvestila_za_prejemnike_na_letn_ravni.doc

## 2. Polja in oznake, kot so natisnjene

### 2.1 Glava (vse PREVERJENO v uradnem obrazcu)

- `Datum izpisa:`
- `Davčna številka izplačevalca:`
- `Naziv izplačevalca:`
- `Naslov izplačevalca:`
- `Povzetek obračuna dohodkov, izplačanih v obdobju od 1. 1. do 31. 12. 20xx za REZIDENTA RS:` (ali `za NEREZIDENTA RS:`)
- `Davčna številka:`
- `Ime in priimek:`
- `Naslov:`
- `zneski v eurih na dve decimalni mesti`

Vrstni red polj glave se med programi razlikuje (PREVERJENO na treh primerih).

### 2.2 Stolpci po različicah

| Različica | Stolpci (od leve) | Vsota |
|---|---|---|
| **A – uradna od 2026** | `Vrsta dohodka` (`Oznaka`, `Opis`) · `Dohodek, ki se všteva v davčno osnovo` · `Dohodek, ki se ne všteva v davčno osnovo` · `Dohodek, oproščen plačila dohodnine po ZDoh-2` · `Normirani stroški` · `Prispevki za socialno varnost` · `Akontacija dohodnine` | `SKUPAJ` |
| **B – FURS primer 2026, dve obvestili** | obvestilo št. 1: `OZNAKA` · `OPIS` · `DOHODEK, KI SE VŠTEVA V DAVČNO OSNOVO` · `NORMIRANI STROŠKI` · `PRISPEVKI ZA SOCIALNO VARNOST` · `AKONTACIJA DOHODNINE`; obvestilo št. 2: `OZNAKA` · `OPIS` · `ZNESEK` | `SKUPAJ`, v št. 2 še `SEŠTEVEK SKUPAJ` |
| **C – uradna do vključno 2025** | `Vrsta dohodka` / `Oznaka in opis` · `Dohodek` · `Normirani stroški` · `Prispevki za socialno varnost` · `Akontacija dohodnine` · `Odbitek davka plačanega v tujini` (zadnji le pri rezidentu) | `SKUPAJ` |

Vse tri PREVERJENO. Ločenih stolpcev za PIZ, ZZ, zaposlovanje, starševsko varstvo in dolgotrajno oskrbo uradni obrazec **nima**. Stolpca »Olajšave« na povzetku **ni**.

## 3. Šifre vrst dohodka

### 3.1 Dohodki iz delovnega razmerja

Nazivi po obrazcu informativnega izračuna (PREVERJENO, https://pisrs.si/api/datoteke/integracije/438048441):

| Šifra | Naziv | V letni davčni osnovi |
|---|---|---|
| 1101 | Plače in nadomestila plače | da |
| 1102 | Bonitete | da |
| 1103 | Regres za letni dopust | le nad 100 % povprečne plače v RS (mesečne) |
| 1104 | Jubilejne nagrade, odpravnine ob upokojitvi, solidarnostne pomoči in povračila stroškov | da, kolikor je v stolpcu »všteva v davčno osnovo« |
| 1105 | Premije za prostovoljno dodatno pokojninsko in invalidsko zavarovanje | da |
| 1106 | Pokojnine iz obveznega PIZ | da (posebno zmanjšanje dohodnine) |
| 1107 | Nadomestila iz obveznega PIZ | da |
| 1108 | Nadomestila in drugi dohodki iz obveznega socialnega zavarovanja (tudi starševska nadomestila, REK VD 1080) | da |
| 1109 | Drugi dohodki iz delovnega razmerja | da |
| 1110 | Dohodek za vodenje družbe (zavarovalna podlaga 040) | da |
| 1111 | Plačilo za poslovno uspešnost | skupaj z 1112 le nad 100 % povprečne plače |
| 1112 | Zimski regres | gl. 1111 |

Pojasnila k obdavčitvi:

- 1103, 1111 in 1112: PREVERJENO v opombah FURS-ovega vzorca. Pri izračunu se davčna osnova presežka zmanjša za sorazmerni del prispevkov (PREVERJENO za 2025: https://edavki.durs.si/OpenPortal/Dokumenti/doh_odm_2025.n.sl.pdf).
- Ugodnejša obravnava 1111 ima pogoje (splošni akt, največ dvakrat letno, vsem upravičencem); sicer gre za drug dohodek. PREVERJENO, isti vir.
- Za davčno leto 2025 velja za 1112 drugo pravilo (neobdavčen do polovice minimalne plače, brez upoštevanja 1111). PREVERJENO, isti vir.
- Stolpec »da/ne« za 1102, 1105, 1107–1110: splošno pravilo, NEPREVERJENO po posamezni šifri.
- Povprečno plačo za 2026 je treba vnesti kot parameter, ko bo objavljena.

Druge šifre, ki se lahko pojavijo (študenti 1211/1212, pogodbeno delo 1230, najemnine 4100, obresti 5400/5500, dividende 5700) niso dohodek iz delovnega razmerja.

Stari nazivi: nekateri programi izpisujejo daljši naziv, npr. `1101 Plače, nadomestilo plače in povračila stroškov v zvezi z delom` (PREVERJENO na vzorcu data.si). Razčlenjevalnik naj se opira na šifro, ne na opis.

### 3.2 Dohodki, ki se ne vštevajo ali so oproščeni (ne seštevati v osnovo)

Na obvestilu št. 2 so lahko oznake polj B (`B04` prehrana, `B05` prevoz, `B011` jubilejna nagrada) in šifre 8xxx (npr. `8054` otroški dodatek, `8311`). PREVERJENO, FURS vzorec. Naslov opozarja: `NE GRE V LETNO ODMERO DOHODNINE (NI VKLJUČENO V INFORMATIVNI IZRAČUN …)`.

Seznam REK vrst dohodka in preslikav (datoteka z letnico 2023, vsebuje že vnose za 2026; PREVERJENO): https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/REK_obrazci/Opis/Seznam_vrst_dohodkov_REK-O_od_1_1_2023.xlsx

## 4. Resnične postavitve

### Primer 1: uradni obrazec (različica A)
PREVERJENO: u2025092.pdf, str. 10297. Okvir z glavo izplačevalca, naslovom, podatki prejemnika in tabelo s sedmimi stolpci (dvovrstična glava, `Oznaka` in `Opis` ločeni), zadnja vrstica `SKUPAJ`. Prazne celice so možne v vsakem stolpcu.

### Primer 2: FURS vzorec (različica B)
PREVERJENO: povezava v razdelku 1.

```
Povzetek obračuna dohodkov, ki se vštevajo v davčno osnovo,
izplačanih v obdobju od 01.01.2026 do 31.12.2026 za REZIDENTA
1101 Plače in nadomestilo plače        34.709,94  0,00  8.055,92  3.318,27
1103 Regres za letni dopust             1.481,88  0,00      0,00      0,00
1111 Plačilo za poslovno uspešnost       1000,00  0,00    231,00      0,00
1112 Zimski regres                        638,86  0,00      0,00      0,00
SKUPAJ                                 37.830,68  0,00  8.286,92  3.318,27
```

Opombe: opis se prelomi v dve vrstici; `1000,00` je brez ločila tisočic; druga stran z neobdavčenimi zneski ima svoj `SKUPAJ`.

### Primer 3: izpis za 2025 (različica C, brez normiranih stroškov)
PREVERJENO: https://data.si/blog/odmera-dohodnine-2025-obvestila-zaposlenim-do-31-1-2026/ (prebrano prek pretvorbe strani v besedilo; slike izvirnika nisem videl). Stolpci: `VD*` (opomba `*vrsta dohodka`) · `Oznaka in opis` · `Dohodek` · `Prispevki za socialno varnost` · `Akontacija dohodnine`.

```
1101  Plače, nadomestilo plače in povračila stroškov v zvezi z delom  36.000,00  8.316,00  3.414,44
1109  Drugi dohodki iz delovnega razmerja                              1.500,00    346,5     247,37
Skupaj                                                                37.500,00  8.662,50  3.661,81
```

### Programi za obračun plač
Vzorcev izpisa iz SAOP, Pantheon, Vasco, Birokrat, MinisterO, MFERAC in e-računi **nisem videl**, zato njihovih različic oznak ne navajam.

- SAOP: izpis »Povzetek obračuna dohodkov«, za 2025 vsebuje `1112 Zimski regres`. PREVERJENO: https://help.saop.si/help/povzetek-obracuna-dohodkov-za-leto-2025-vkljucevanje-zimskega-regresa
- Vasco: povzetek se natisne ali pošlje po e-pošti (šifrirano). PREVERJENO: https://www.vasco.si/podpora/avhw-honorarji-podjemne-pogodbe-najemnine/4-obrazci/4-1-obrazec-za-dohodnino/
- moj-racun.si: en PDF na delavca, obvestili št. 1 in 2. PREVERJENO: https://moj-racun.si/dokumentacija/obracun-plac

Ker se povzetek pogosto pošlje kot PDF, pričakujte tudi **izvirne in z geslom zaščitene PDF-je**, ne le fotografij.

## 5. Informativni izračun dohodnine (drugi možni dokument)

PREVERJENO: Pravilnik o obrazcu informativnega izračuna dohodnine in obrazcu napovedi za odmero dohodnine (100/13, zadnja sprememba 2/26), Priloga 1, ki se prvič uporabi za leto 2025.
- Besedilo pravilnika: https://pisrs.si/api/datoteke/integracije/438048450
- Obrazec: https://pisrs.si/api/datoteke/integracije/438048441

Naslov: `INFORMATIVNI IZRAČUN DOHODNINE ZA LETO ____`, `za zavezanca …, davčna številka …`, oznaka `DAVČNA TAJNOST`.

Tabela: `Oznaka` · `Vrsta dohodka` · `Dohodek` · `Prispevki` · `Stroški` · `Olajšava` · `Akontacija v RS`.

Povzetne vrstice (dobesedno):

1. `Skupaj dohodki`
2. `Skupaj prispevki`
3. `Skupaj stroški`
4. `Skupaj priznane olajšave (za dohodke pod oznakama 1211 in 3100)`
5. `Skupaj spodaj navedene olajšave` (`splošna olajšava`, `osebna olajšava …`, `olajšava za plačane premije PDPZ`, `posebna osebna olajšava do dopolnjenega 29. leta starosti …`, `posebna olajšava za vzdrževane družinske člane (skupaj)`; stolpca `Priznana olajšava`, `Izkoriščena olajšava`; po otrocih `Ime in priimek`, `Davčna številka`, `Leto rojstva`, `Sorodstveno razmerje`, `Čas vzdrževanja od do`)
6. `Osnova za izračun dohodnine`
7. `Zmanjšanje dohodnine v višini 13,5 odstotka …`
8. `Zmanjšanje dohodnine v višini 7 odstotkov … za nove rezidente`
9. `Odmerjena dohodnina`
10. `Skupaj akontacije`
11. `DOPLAČILO/VRAČILO (10 = 8 – 9)` (tako je natisnjeno, čeprav se številke ne ujemajo)

Za vnos sta uporabni predvsem vrstice po šifrah in vrstica 10. FURS ga vroča spomladi za preteklo leto (najpozneje do 15. junija po 2. členu pravilnika). Za 1103/1111/1112 NEPREVERJENO, ali stolpec `Dohodek` kaže celoten ali le obdavčeni znesek; uporabnik naj to potrdi. Vrstice za 1112 obrazec nima.

## 6. Najmanjši nabor vnosov na starša

| Vnos | Obvezen | Iz povzetka (A/B/C) | Iz informativnega izračuna |
|---|---|---|---|
| (a1) Bruto plača in drugi redni obdavčljivi dohodki (1101, 1102, 1104, 1105, 1108, 1109, 1110) | da | `Dohodek, ki se všteva v davčno osnovo` / `Dohodek` | `Dohodek` |
| (a2) Regres za letni dopust (1103) | da (lahko 0) | isti stolpec, vrstica 1103 | vrstica 1103 |
| (a3) Poslovna uspešnost (1111) | da (lahko 0) | vrstica 1111 | vrstica 1111 |
| (a4) Zimski regres (1112) | da (lahko 0) | vrstica 1112 | – |
| (b) Prispevki delojemalca, skupaj | da | `Prispevki za socialno varnost`, `SKUPAJ` | `2. Skupaj prispevki` |
| (b1) Prispevki v vrsticah 1103, 1111, 1112 | da, če je znesek > 0 (za sorazmerni del) | isti stolpec po vrsticah | `Prispevki` po vrsticah |
| (c) Akontacija dohodnine | da (za vračilo/doplačilo) | `Akontacija dohodnine`, `SKUPAJ` | `10. Skupaj akontacije` |
| (d1) Normirani stroški | neobvezno | `Normirani stroški` | `3. Skupaj stroški` |
| (d2) Davek, plačan v tujini | neobvezno, sicer opozorilo | `Odbitek davka plačanega v tujini` | – |
| (d3) Pokojnina (1106) | neobvezno, ločeno | vrstica 1106 | vrstica 1106 |

Zunaj obsega: s. p. (tudi normiranec), najemnine, kapital. Olajšave (otroci, meseci vzdrževanja, invalidnost, PDPZ, starost) uporabnik vnese ročno.

**OZP** (obvezni zdravstveni prispevek) zmanjšuje davčno osnovo (PREVERJENO: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Dohodek_iz_zaposlitve/Opis/Dohodek_iz_delovnega_razmerja.doc). Na REK se vodi v ločenem polju A072a, ki je všteto v skupne prispevke A075 (PREVERJENO: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/REK_obrazci/Opis/Navodila_za_predlozitev_REK.doc). Da je zato vključen tudi v stolpec prispevkov na povzetku, je **NEPREVERJENO** (verjetno). Ne prištevajte ga posebej; pri ročnem vnosu uporabnika opozorite, naj vnese znesek iz povzetka.

## 7. Strategija razčlenjevanja

### 7.1 Zajem
1. PDF z besedilno plastjo: preberi besedilo in koordinate neposredno (pdf.js), brez OCR. Podpri vnos gesla.
2. Sken ali fotografija: Tesseract v brskalniku z modelom `slv` (razpoložljivost NEPREVERJENO). Knjižnico in model gostite lokalno, brez zunanjih CDN.
3. Predobdelava: poravnava nagiba, sivinska slika, približno 300 dpi, odstranitev črt tabele.
4. Uporabljajte okvirje besed (x, y). Pri različici A prazne celice onemogočajo štetje številk po vrsti: stolpce določite po x-položaju naslovov. Pri B se opis prelomi, številke so lahko v vrstici s šifro.

### 7.2 Normalizacija in sidra
Besedilo pred ujemanjem: NFD brez diakritičnih znakov, male črke, navpične črte in oklepaji v presledke, stisnjeni presledki.

```js
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[|\[\]]/g, ' ').replace(/[ \t]+/g, ' ');

const R = {
  povzetek:  /pov[zs2]etek\s+obracuna\s+dohodkov/,
  iid:       /informativni\s*izracun/,   // preveri NAJPREJ izloceno
  izloceno:  /ne\s+gre\s+v\s+letno\s+odmero|se\s+ne\s+vstevajo\s+oziroma/,
  leto:      /(?:od\s*)?0?1\.\s*0?1\.(?:\s*\d{4})?\s*do\s*31\.\s*12\.\s*(20\d\d)/,
  vsteva:    /dohodek,?\s*ki\s*se\s*v[s5]teva/,
  neVsteva:  /se\s*ne\s*v[s5]teva/,
  oproscen:  /oproscen/,
  stroski:   /norm[il1]ran[il1]\s*stro[s5]k/,
  prispevki: /pr[il1]spevk/,
  akontacija:/akontac/,
  tujina:    /tuj[il1]n/,
  skupaj:    /^\s*(?:sestevek\s+)?s[kl]upaj\b/,
  sifra:     /^\s*([1il][1il][0o][0-9ol]|[1il][1il][1il][0-2oil])(?=\s|$)/,   // nato o→0, i/l→1
  znesek:    /(?<![\d.,])(?:\d{1,3}(?:[. ]\d{3})+|\d+),\d{2}(?![\d,])/g
};
```

Regularni izrazi `sifra`, `znesek`, `skupaj` in `leto` so preizkušeni na vrsticah iz primera 2 (brez pravega OCR); ostali so predlog.

- `izloceno`: stavek o neobdavčenih dohodkih je lahko tudi v opombi ali glavi stolpca, zato ga uporabite le na naslovu strani (nad tabelo).
- `informativni izracun` se pojavi tudi v opozorilu na obvestilu št. 2. Za prepoznavo dokumenta `iid` zahtevajte naslov z `za leto` in odsotnost `povzetek`.

Številke: `12.345,67` → odstrani pike in presledke, vejico zamenjaj s piko; računajte v centih (celih številih). Rezervni primeri: pika namesto vejice (`34.709.94`), presledek za vejico, ena sama decimalka (`346,5`, videno v primeru 3; dovolite `,\d{1,2}` in označite kot negotovo).

### 7.3 Izbira vrstic in vsote
1. Obdelajte vsako stran posebej; strani oziroma bloke »ne gre v letno odmero« prezrite (lahko jih le pokažete).
2. Vrstice s šifro so glavni vir. `SKUPAJ` je kontrola: vzemite tisti, ki sledi zadnji vrstici s šifro v isti tabeli. Nikoli `SEŠTEVEK SKUPAJ`.
3. Če se vsota vrstic ne ujema s `SKUPAJ` (dovoljeno odstopanje 0,02 EUR), označite polja, ne popravljajte potiho.

### 7.4 Pogoste napake OCR (predlog, NEPREVERJENO)
`č→c/é`, `š→s/5`, `ž→z/2`; `1→l/I`, `0→O/D`, `5→S`, `8→B`, `3↔8`; izgubljena vejica ali pika; `.`↔`,`; zlepljena zneska v sosednjih celicah; izginula vrstica z ničlami.

### 7.5 Preverjanja
- Vsote po stolpcih = `SKUPAJ`.
- Delež prispevkov: `(prispevki) / (dohodek brez 1103 in 1112)`. Za 2026 so stopnje delojemalca 15,50 + 6,36 + 1,00 + 0,10 + 0,14 = **23,10 %**, poleg tega OZP 39,36 EUR mesečno od 1. 3. 2026, prej 37,17 EUR (PREVERJENO, FURS dokument o delovnem razmerju). Sprejmite približno 22,9 % do (23,1 % + 475 EUR / osnova), sicer le **mehko opozorilo** (minimalna osnova, krajši delovni čas, olajšave pri prispevkih, del leta). Za 2025: 22,1 % do junija, 23,1 % od julija.
- `0 ≤ akontacija < dohodek`; opozorilo, če presega 50 %.
- `prispevki < dohodek`; nobenih negativnih vrednosti.
- Leto iz naslova = leto izračuna; sicer jasno opozorilo.
- Davčna številka (8 mest) se lahko uporabi za ločevanje izplačevalcev in zaznavo dvakrat naloženega izpiska; ne shranjujte je. Kontrolno vsoto po modulu 11 preverite pred uporabo (NEPREVERJENO).

### 7.6 Potrditev uporabnika
- Vedno pokažite urejljivo tabelo: šifra, opis, dohodek, prispevki, akontacija, z izrezom slike ob vsaki vrstici.
- Označite negotova polja (nizka zanesljivost OCR, neujemanje vsot).
- Pokažite leto, izplačevalca in ime prejemnika ter vprašajte, kateremu staršu pripada.
- Ponudite »Dodaj še en izpisek« in vprašajte: »Ste v tem letu prejeli nadomestilo za starševsko varstvo, bolniško od ZZZS ali plačo drugega delodajalca?«
- Brez potrditve ne računajte. Ročni vnos naj bo vedno na voljo.

## 8. Odprta vprašanja

- Ali programi v stolpec prispevkov vključijo OZP (potreben anonimiziran resničen izpisek).
- Dejanske postavitve SAOP, Pantheon, Vasco, Birokrat, MinisterO, MFERAC, e-računi za leto 2026.
- Povprečna plača za 2026 (meja za 1103 ter 1111+1112).
- Kaj informativni izračun prikazuje za delno neobdavčene dohodke.
- OCR ni bil preizkušen na resničnih slikah.
