# Dohodnina: kdo od staršev naj uveljavlja otroke in za koliko mesecev

Stanje na dan 28. 12. 2026. Za odmerna leta 2025, 2026 in 2027.

**Oznake.**
- **VERIFIED**: prebrano v uradnem viru ali preizkušeno v uradnem testnem izračunu FURS. Naveden je vir.
- **UNVERIFIED**: sekundarni vir, sklepanje ali nepotrjena razlaga.

## 0. Povzetek za razvijalca

1. Za isti mesec istega otroka uveljavlja olajšavo en starš. Mesece si starša lahko razdelita, skupaj največ toliko, kolikor mesecev je otrok vzdrževan (največ 12).
2. Vrstni red otrok se določi po rojstvu, ne po vrstnem redu vpisa. Uradni testni izračun šteje **samo otroke, ki jih uveljavlja ta zavezanec**. Če uveljavlja le mlajšega, dobi zanj znesek za prvega otroka.
3. Vrstni red se določi **za celo leto, ne po mesecih**. Že en mesec starejšega otroka zadošča, da ima mlajši pri istem staršu višji znesek za vse svoje mesece.
4. »Vsak starš enega otroka« zato praviloma izgubi del olajšave.
5. Najboljša rešitev je iskanje po vseh razdelitvah 0–12 mesecev za vsakega otroka. Pravilo »uveljavlja naj tisti z višjo plačo« je dober približek, ni pa vedno optimum.
6. Razdelitev neposredno spremeni samo dohodnino. **Posredno** lahko vpliva na pravice iz javnih sredstev (poglavje 8).
7. Rok za vlogo za leto 2026 je **15. februar 2027**, samo prek eDavkov. Stari rok 5. februar ne velja več.

## 1. Parametri po letih

Vsi zneski v tem poglavju: **VERIFIED**.

| Leto | Viri |
|---|---|
| 2025 | [FURS, lestvica 2025][L25] (povzema Uradni list RS, št. 108/24); [FURS, Odmera dohodnine za leto 2025][O25] |
| 2026 | [Pravilnik za 2026, Uradni list RS, št. 104/25][P26]; [FURS, lestvica 2026][L26] |
| 2027 | [Pravilnik za 2027, Uradni list RS, št. 2623/26 z dne 23. 12. 2026][P27]; [FURS, lestvica 2027][L27]. Pravilnik velja od 1. 1. 2027. |

### 1.1 Letna lestvica (122. člen ZDoh-2)

| Leto | Nad | Do | Davek na spodnji meji | Stopnja nad spodnjo mejo |
|---|---:|---:|---:|---:|
| 2025 | 0,00 | 9.210,26 | 0,00 | 16 % |
| 2025 | 9.210,26 | 27.089,00 | 1.473,64 | 26 % |
| 2025 | 27.089,00 | 54.178,00 | 6.122,11 | 33 % |
| 2025 | 54.178,00 | 78.016,32 | 15.061,48 | 39 % |
| 2025 | 78.016,32 | – | 24.358,43 | 50 % |
| 2026 | 0,00 | 9.721,43 | 0,00 | 16 % |
| 2026 | 9.721,43 | 28.592,44 | 1.555,43 | 26 % |
| 2026 | 28.592,44 | 57.184,88 | 6.461,89 | 33 % |
| 2026 | 57.184,88 | 82.346,23 | 15.897,40 | 39 % |
| 2026 | 82.346,23 | – | 25.710,33 | 50 % |
| 2027 | 0,00 | 10.326,59 | 0,00 | 16 % |
| 2027 | 10.326,59 | 30.372,32 | 1.652,25 | 26 % |
| 2027 | 30.372,32 | 60.744,64 | 6.864,14 | 33 % |
| 2027 | 60.744,64 | 87.472,28 | 16.887,01 | 39 % |
| 2027 | 87.472,28 | – | 27.310,79 | 50 % |

### 1.2 Splošna olajšava (111. člen)

Pripada vsakemu rezidentu, ki ga nihče drug ne uveljavlja kot vzdrževanega člana.

| Leto | Osnovna | Prag skupnega dohodka S | Dodatna olajšava, če je S do vključno praga |
|---|---:|---:|---|
| 2025 | 5.260,00 | 16.832,00 | 19.736,99 − 1,17259 × S |
| 2026 | 5.551,93 | 17.766,18 | 20.832,39 − 1,17259 × S |
| 2027 | 5.897,54 | 18.872,12 | 22.129,21 − 1,17259 × S |

- S je bruto dohodek (pred prispevki), ki se všteva v letno osnovo. Oproščeni dohodki niso vključeni. (VERIFIED: [O25], pogl. 8.1)
- Olajšava ni odvisna od razdelitve otrok.
- Tik ob pragu je izraz negativen za nekaj centov. Testni izračun ga ne odreže na 0: pri S = 17.766,18 v letu 2026 vrne 5.551,87. (VERIFIED)
- Napaka v viru: [O25] navaja prag 18.832,00. Pravilno je 16.832,00 ([L25]).

### 1.3 Posebna olajšava za vzdrževane otroke (114. člen)

Letni zneski; mesečni znesek je v oklepaju.

| Otrok | 2025 | 2026 | 2027 |
|---|---:|---:|---:|
| 1. | 2.838,30 (236,53) | 2.995,83 (249,65) | 3.182,32 (265,19) |
| 2. | 3.085,52 (257,13) | 3.256,77 (271,40) | 3.459,50 (288,29) |
| 3. | 5.146,39 (428,87) | 5.432,02 (452,67) | 5.770,16 (480,85) |
| 4. | 7.207,26 (600,61) | 7.607,27 (633,94) | 8.080,82 (673,40) |
| 5. | 9.268,12 (772,34) | 9.782,51 (815,21) | 10.391,47 (865,96) |
| 6. in vsak naslednji: glede na prejšnjega | +2.060,87 | +2.175,25 | +2.310,66 |
| Otrok s posebno nego in varstvom (osnova) | 10.285,40 (857,12) | 10.856,24 (904,69) | 11.532,04 (961,00) |
| Drug vzdrževani član | 2.838,30 (236,53) | 2.995,83 (249,65) | 3.182,32 (265,19) |

Povečanje glede na vrstni red, prišteje se osnovi (navadni ali za posebno nego):

| Vrstni red | 2025 | 2026 | 2027 |
|---|---:|---:|---:|
| 2. | 247,22 | 260,94 | 277,18 |
| 3. | 2.308,09 | 2.436,19 | 2.587,84 |
| 4. | 4.368,96 | 4.611,44 | 4.898,50 |
| 5. | 6.429,82 | 6.786,68 | 7.209,15 |

- **Posebna nega:** znesek je osnova za posebno nego plus povečanje za vrstni red. Uradni primer za tretjega otroka 2025: 10.285,40 + 2.308,09 = 12.593,49. (VERIFIED: [O25], pogl. 8.4)
- **Mesečni zneski:** v letnem izračunu ne množi zaokroženih mesečnih zneskov. Uporabi `letni znesek × meseci / 12` in zaokroži šele vsoto. (VERIFIED: testni izračun)
- Napaka v viru: [O25] za šestega otroka navaja 2.060,97. Pravilno je 2.060,87 ([L25]).

### 1.4 Druge pogoste olajšave

| Olajšava | 2025 | 2026 | 2027 |
|---|---:|---:|---:|
| Mladi do dopolnjenega 29. leta (113. člen, 6. odst.) | 1.367,60 | 1.443,50 | 1.533,36 |
| Invalid s 100 % telesno okvaro | 19.134,42 | 20.196,38 | 21.453,60 |
| Prostovoljne naloge zaščite in reševanja, vsaj 10 let | 1.578,00 | 1.665,58 | 1.769,26 |
| Študentsko delo (dijak ali študent) | 3.682,00 | 3.886,35 | 4.128,28 |
| Prostovoljno dodatno pokojninsko zavarovanje, najvišji znesek | 3.054,65 | 3.224,18 | 3.424,89 |

- **Mladi:** samo za dohodek iz delovnega razmerja, sorazmerno s številom polnih mesecev zaposlitve. Po 113. členu velja do vključno leta, v katerem zavezanec dopolni 29 let (povzetek besedila zakona; robni primer preveri).
- **Pokojninsko zavarovanje:** le premije, ki jih je plačal zavezanec sam, do 24 % obveznih prispevkov za pokojninsko in invalidsko zavarovanje (oziroma 5,844 %). Premije delodajalca zmanjšajo razpoložljivi limit.
- **Donacije:** niso olajšava. Do 1 % že odmerjene dohodnine se nameni upravičencem, davek se zaradi tega ne spremeni. (VERIFIED: [O25], pogl. 9)

### 1.5 Indeksacija

- 118. in 122. člen: koeficient določi zakon o izvrševanju proračuna in znaša najmanj 50 % rasti povprečne plače (junij na junij), če je rast pozitivna. (VERIFIED: [ZDoh-2][Z])
- Za 2027 je uporabljenih 75 % rasti, kar je zvišanje za **6,225 %**. (VERIFIED: [gov.si, 18. 11. 2026][G27])
- Zneski za 2028 še niso objavljeni. Ne izračunavaj jih vnaprej.

### 1.6 Strojno berljivi parametri

```json
{
  "2025": {
    "lestvica": [
      {"nad": 0, "davek": 0, "stopnja": 0.16},
      {"nad": 9210.26, "davek": 1473.64, "stopnja": 0.26},
      {"nad": 27089.00, "davek": 6122.11, "stopnja": 0.33},
      {"nad": 54178.00, "davek": 15061.48, "stopnja": 0.39},
      {"nad": 78016.32, "davek": 24358.43, "stopnja": 0.50}
    ],
    "splosna": {"osnovna": 5260.00, "prag": 16832.00, "konstanta": 19736.99, "faktor": 1.17259},
    "otrok": {"osnova": 2838.30, "posebnaNega": 10285.40, "povecanje": [0, 247.22, 2308.09, 4368.96, 6429.82], "vsakNaslednji": 2060.87},
    "drugVzdrzevaniClan": 2838.30,
    "mladi": 1367.60, "invalid100": 19134.42, "prostovoljnoResevanje": 1578.00, "student": 3682.00, "pdpzNajvec": 3054.65
  },
  "2026": {
    "lestvica": [
      {"nad": 0, "davek": 0, "stopnja": 0.16},
      {"nad": 9721.43, "davek": 1555.43, "stopnja": 0.26},
      {"nad": 28592.44, "davek": 6461.89, "stopnja": 0.33},
      {"nad": 57184.88, "davek": 15897.40, "stopnja": 0.39},
      {"nad": 82346.23, "davek": 25710.33, "stopnja": 0.50}
    ],
    "splosna": {"osnovna": 5551.93, "prag": 17766.18, "konstanta": 20832.39, "faktor": 1.17259},
    "otrok": {"osnova": 2995.83, "posebnaNega": 10856.24, "povecanje": [0, 260.94, 2436.19, 4611.44, 6786.68], "vsakNaslednji": 2175.25},
    "drugVzdrzevaniClan": 2995.83,
    "mladi": 1443.50, "invalid100": 20196.38, "prostovoljnoResevanje": 1665.58, "student": 3886.35, "pdpzNajvec": 3224.18
  },
  "2027": {
    "lestvica": [
      {"nad": 0, "davek": 0, "stopnja": 0.16},
      {"nad": 10326.59, "davek": 1652.25, "stopnja": 0.26},
      {"nad": 30372.32, "davek": 6864.14, "stopnja": 0.33},
      {"nad": 60744.64, "davek": 16887.01, "stopnja": 0.39},
      {"nad": 87472.28, "davek": 27310.79, "stopnja": 0.50}
    ],
    "splosna": {"osnovna": 5897.54, "prag": 18872.12, "konstanta": 22129.21, "faktor": 1.17259},
    "otrok": {"osnova": 3182.32, "posebnaNega": 11532.04, "povecanje": [0, 277.18, 2587.84, 4898.50, 7209.15], "vsakNaslednji": 2310.66},
    "drugVzdrzevaniClan": 3182.32,
    "mladi": 1533.36, "invalid100": 21453.60, "prostovoljnoResevanje": 1769.26, "student": 4128.28, "pdpzNajvec": 3424.89
  }
}
```

## 2. Kdo je vzdrževani otrok (114. in 115. člen)

**VERIFIED**: [FURS, pojasnilo o oznakah][OZ], [navodilo k vlogi][NV], [O25] pogl. 8.4.

| Oznaka | Kdo | Omejitev lastnih dohodkov |
|---|---|---|
| A1 | Do 18. leta. Velja **celo leto**, v katerem dopolni 18 let, ne glede na mesec. | ni |
| A2 | 18–26 let, nadaljuje šolanje na srednji, višji ali visoki stopnji (prekinitev največ eno leto), ni zaposlen in ne opravlja dejavnosti | pod zneskom za drugega vzdrževanega člana (2026: 2.995,83) |
| A3 | Nad 26 let, če se je vpisal do 26. leta: največ 6 let od vpisa na dodiplomski, 4 leta od vpisa na podiplomski študij | enako kot A2 |
| A4 | Nad 18 let, se ne šola, prijavljen pri zavodu za zaposlovanje, isto stalno prebivališče kot starši | enako kot A2 |
| A5 | Posebna nega: pravica do dodatka za nego otroka ali dodatka za pomoč in postrežbo | – |
| B1 | Nad 18 let, status invalida, se šola, ne glede na starost | – |
| B2 | Nad 18 let, status invalida, se ne šola | pod zneskom za posebno nego (2026: 10.856,24) |

- Pri A2 in A3 se ne štejejo družinska pokojnina, štipendije, dohodek prek študentskega servisa ter dohodki, oproščeni po 22. in 29. členu.
- »Otrok« je lastni otrok, posvojenec, pastorek ali otrok zunajzakonskega partnerja. Vnuk ali druga oseba šteje le v posebnih primerih.
- Potrebno je prebivališče v RS, državljanstvo RS ali EU oziroma rezidentstvo države z ustreznim sporazumom.
- Če se med letom spremeni oznaka (razen dopolnitve 18 let), se otrok vpiše z vsako oznako posebej.
- Opozorilo za otroke, ki delajo: v celoti ali delno uveljavljan otrok izgubi (sorazmerni del) svoje splošne olajšave. (VERIFIED: [NV])

## 3. Vrstni red otrok

**Kaj piše v virih**
- Zakon (114. člen, 2. odst.) pozna »drugega«, »tretjega« … »vzdrževanega otroka«, ne pove pa, kako se vrstni red določi. (VERIFIED: [Z])
- FURS: »Za prvega otroka se šteje otrok, ki je prvi rojen, in ne tisti, ki ga davčni zavezanec vpiše kot prvega v napoved za odmero dohodnine.« (VERIFIED: [O25], pogl. 8.4)

FURS s tem ne odgovori izrecno, ali se štejejo vsi otroci v družini ali samo otroci tega zavezanca.

**Kaj izračuna uradni testni izračun za 2026** (VERIFIED: [eDavki][T], 28. 12. 2026)

| Vnos pri enem zavezancu | Olajšava | Kaj pomeni |
|---|---:|---|
| 2015 in 2018, celo leto | 6.252,60 | 1. + 2. |
| enako, vpisano v obratnem vrstnem redu | 6.252,60 | vrstni red vpisa ni pomemben |
| samo 2018 | 2.995,83 | edini uveljavljani otrok je »prvi« |
| 2015 meseci 1–6, 2018 celo leto | 4.754,69 | mlajši je 2. vseh 12 mesecev |
| 2015 meseci 1–6, 2018 meseci 7–12 | 3.126,30 | mlajši je 2., čeprav se meseci ne prekrivajo |
| 2012 mesec 1, 2015 meseca 2–3, 2018 celo leto | 6.224,47 | najmlajši je 3. celo leto |
| 2015 posebna nega + 2018 | 14.113,01 | 10.856,24 + 3.256,77 |
| 2015 + 2018 posebna nega | 14.113,01 | 2.995,83 + 10.856,24 + 260,94 |
| zakonec (C) + otrok 2015 | 5.991,66 | zakonec ne šteje v vrstni red otrok |

**Odgovor na vprašanje »mama prvega, oče drugega«:** po testnem izračunu oče za drugega otroka dobi znesek za **prvega** otroka. Oba skupaj dobita 2 × 2.995,83 = 5.991,66 namesto 6.252,60. Enako svetujejo [data.si][DS] (»bolje je, da vsak starš prijavi oba, ne pa vsak enega«) in računovodje na [forumu Računovodja.com][RF] (2012). Oba vira sta sekundarna.

**Preostala negotovost (UNVERIFIED):** testni izračun pozna samo vnesene otroke, zato ni dokaz, kako FURS ravna, ko ima v evidencah vse otroke obeh staršev. Pisnega pojasnila FURS o tem ni bilo mogoče najti.

**Priporočilo:** med enako dobrimi rešitvami izberi tako, ki je neodvisna od razlage. To je razdelitev, pri kateri vsak starš, ki uveljavlja mlajšega otroka, vsaj en mesec uveljavlja tudi vse starejše. Takrat obe razlagi dasta enak znesek.

## 4. Delitev otroka med starša

- **Po mesecih: da.** FURS predlaga, da si starša razdelita čas tako, da vsota ne preseže 12 različnih mesecev, na primer 1–6 in 7–12. (VERIFIED: [FURS][V])
- **Najmanjša enota je mesec.** Vloga ima polji »od meseca« in »do meseca«. (VERIFIED: [NV])
- **Isti otrok v istem mesecu pri obeh:** olajšava se ne podvoji. Če se starša ne sporazumeta, se vsakemu prizna sorazmerni del, torej polovica za skupni čas (114. člen, 11. odst.). (VERIFIED: [V], [Z])
- **Polovica za starša, ki živita skupaj:** 11. odstavek ne razlikuje med poročenimi, zunajzakonskimi in razvezanimi. Polovica je posledica nesporazuma, ne posebna izbira na vlogi. Načrtno 50 : 50 se doseže s 6 + 6 meseci.
- **Preživnina (12. odst.):** starš, ki po sodbi ali sporazumu prispeva za otroka, lahko uveljavlja olajšavo do višine plačane preživnine, vendar ne več od svojega deleža. Preostanek dobi starš, ki mu je otrok zaupan. (VERIFIED: [NV]) Aplikacija naj razvezanim staršem prikaže opozorilo, da ta primer ni zajet.

## 5. Razlika do celotne višine olajšave

**Pravna podlaga je 114. člen, 10. odstavek** (ne 115. ali 116. člen).

**Pravila (VERIFIED: [NV], [O25])**
- Olajšava se prizna enemu zavezancu, drugemu pa le razlika do celotne višine, če je prvi zaradi prenizke osnove ne more izkoristiti v celoti.
- Drugi starš v vlogi Doh-Vdc izpolni rubriko »Uveljavljam razliko do celotne višine posebne olajšave …«. V tabelo vpiše iste otroke, v rubriko pa ime in davčno številko prvega starša.
- Če razliko za iste otroke uveljavljata oba, se ne upošteva **nobenemu**.
- Olajšave se lahko uveljavljajo tudi v ugovoru zoper informativni izračun.

**Izračun (UNVERIFIED: izpeljano iz pravila, FURS formule ne objavlja)**

```
prosto_A   = max(0, dohodki_A − prispevki_A − stroški_A − splošna_A − druge_olajšave_A)
razlika    = max(0, olajšava_za_otroke_A − prosto_A)
osnova_B   = max(0, osnova_B_pred_olajšavo_za_otroke − razlika)
```

Predpostavka je, da se druge olajšave porabijo pred olajšavo za otroke. Na forumu [Računovodja.com][RF] (2012) uporabniki navajajo, da se pri razliki ohrani višji znesek za četrtega otroka.

**Pomen za optimizacijo:** razlika reši neizkoriščeni del, ni pa nujno najboljša izbira. Najprej namreč izniči osnovo starša z nižjim dohodkom, kjer je prihranek praviloma le 16 %. Pri vektorju D (poglavje 9) je zato slabša od tega, da otroka uveljavlja drugi starš.

## 6. Postopek in roki

| Kaj | Pravilo | Status |
|---|---|---|
| Vloga Doh-Vdc za leto 2026 | do **15. 2. 2027**, samo elektronsko (portal ali mobilna aplikacija eDavki); 270. člen ZDavP-2 | VERIFIED: [FAQ][F], [gov.si, 8. 12. 2026][G12] |
| Vloga za leto 2025 | rok je potekel: 5. 2. 2026 na papirju, 20. 2. 2026 prek eDavkov | VERIFIED: [gov.si][G01] |
| Kdo jo vloži | kdor med letom ni uveljavljal olajšave ali jo želi spremeniti; vsak starš svojo | VERIFIED: [V] |
| Olajšava je bila že upoštevana pri plači | letno jo je mogoče prerazporediti: točka 1 vloge za spremembo časa, točka 2 za otroke, ki naj se **ne** upoštevajo | VERIFIED: [NV] |
| Zamujen rok | ugovor zoper informativni izračun; morebitno vračilo pride pozneje | VERIFIED: [V] |
| Ugovor | 15 dni od vročitve; ta se šteje za opravljeno 15. dan po odpremi | VERIFIED: [O25], pogl. 2.2 |
| Informativnega izračuna ni do 15. 6. | napoved; za leto 2026 do 2. 8. 2027 | VERIFIED: [O25], [FURS, koledar][LO] |
| Vračilo ali doplačilo za 2026 | 1. tranša: vračilo 28. 5. 2027, doplačilo 31. 5. 2027; 2. tranša: 30. 7. 2027 | VERIFIED: [LO] |

- Za eDavke je potrebna prijava v eVročanje. Zavezanec lahko pooblasti drugo osebo.
- Pri prerazporeditvi mora prvi starš otroka umakniti ali mu skrajšati obdobje, drugi pa ga vpisati. Sicer oba uveljavljata iste mesece in nastane delitev na pol. (Sklep iz [NV] in [V].)
- Starš, ki je imel olajšavo že med letom, bo po prerazporeditvi lahko imel doplačilo, drugi pa večje vračilo. Aplikacija naj prikaže oba zneska in skupni učinek.

## 7. Letna davčna osnova zaposlenega

### 7.1 Formula

```
osnova   = Σ dohodki − Σ prispevki delojemalca − Σ priznani stroški
neto     = max(0, osnova − vse olajšave)
dohodnina = lestvica(neto)
izid     = dohodnina − akontacije     (> 0 doplačilo, < 0 vračilo)
```

109., 119. in 123. člen. (VERIFIED: [Z], [O25] pogl. 1.4)

### 7.2 Kaj se všteva

| Dohodek | Obravnava | Status |
|---|---|---|
| Plača, nadomestilo plače, bolniška, bonitete | v celoti | VERIFIED: [O25] pogl. 3.1 |
| Nadomestila iz obveznega socialnega zavarovanja, tudi iz zavarovanja za starševsko varstvo (materinsko, očetovsko, starševsko) | obdavčeno, 37. člen | VERIFIED za besedilo zakona o nadomestilih ([Z]); preverjeno besedilo 6. točke 2. odst. izrecno ureja osebe, ki niso v delovnem razmerju. Za zaposlene je obdavčitev sklep iz 1. odst. in dejstva, da nadomestilo ni med oprostitvami iz 22. člena. |
| Regres za letni dopust | obdavčen le del nad 100 % povprečne mesečne plače za odmerno leto | VERIFIED: [O25], [PR] |
| Poslovna uspešnost (13. plača, božičnica, če izpolnjuje pogoje) | obdavčen le del nad 100 % povprečne mesečne plače; največ dve izplačili na leto; seštejejo se vsi delodajalci | VERIFIED: [PR] |
| Zimski regres 2025 | neobdavčen do ½ minimalne plače (638,86 €), **zunaj** limita za poslovno uspešnost | VERIFIED: [DD] pogl. 3.1.2, [G1R] |
| Zimski regres od 2026 | neobdavčen do ½ minimalne plače, vendar **skupaj** s poslovno uspešnostjo do 100 % povprečne plače | VERIFIED: [DD] pogl. 3.1.2 |
| Pogodbeno delo (avtorska, podjemna pogodba) | 10 % normiranih stroškov, dodatno dejanski prevoz in nočitev | VERIFIED: [O25] pogl. 3.2 |
| Starševski dodatek, pomoč ob rojstvu, otroški dodatek, dodatek za veliko družino, dodatek za nego | oproščeno, 22. člen | VERIFIED: [Z] |
| Preživnina | oproščeno | VERIFIED: [O25] pogl. 1.2 |
| Dividende, obresti, kapitalski dobiček, najemnine, normirani s. p. | dokončni davek, ni v letni osnovi | VERIFIED: [O25] pogl. 1.5 |

Pri dohodku iz delovnega razmerja običajni zaposleni nima normiranih ali dejanskih stroškov. Povračila stroškov do predpisanih zneskov niso v osnovi. Izjema je delo pri tujem delodajalcu v tujini (45. člen).

**Povprečna mesečna plača za prag**
- 2026: uradni testni izračun uporablja **2.711,48 €**. (VERIFIED kot vrednost v orodju, 28. 12. 2026.) Dokončni podatek za leto 2026 bo znan šele leta 2027.
- 2025: 2.536,03 €. (UNVERIFIED: medijski povzetek podatkov SURS.)
- 2027: ni znano.

Najvarneje je, da uporabnik vnese **že obdavčljivi del** iz povzetka obračuna dohodkov.

### 7.3 Prispevki delojemalca

**VERIFIED**: [DD], pogl. 5.4 in 5.5.

| Obdobje | Stopnja | Obvezni zdravstveni prispevek (OZP) na mesec |
|---|---:|---:|
| 1–2/2025 | 22,10 % | 35,00 |
| 3–6/2025 | 22,10 % | 37,17 |
| 7–12/2025 | 23,10 % | 37,17 |
| 1–2/2026 | 23,10 % | 37,17 |
| od 3/2026 | 23,10 % | 39,36 |

- Sestava 23,10 %: 15,50 pokojninsko + 6,36 zdravstveno + 1,00 dolgotrajna oskrba + 0,10 starševsko + 0,14 brezposelnost.
- **OZP znižuje davčno osnovo** enako kot drugi prispevki. (VERIFIED: [DD] pogl. 3 in 5.5)
- OZP za celo leto 2026: 2 × 37,17 + 10 × 39,36 = **467,94 €**.
- OZP se 1. marca uskladi z rastjo plač. Znesek od 3/2027 ob pripravi ni bil najden. Tudi stopnje za 2027 niso posebej potrjene.
- Pri zaposlenih za neizkoriščeni čas ali z nizko plačo je lahko osnova za prispevke višja od plače. Zato uporabi dejansko plačane prispevke, oceno po stopnji pa le kot pomoč.

### 7.4 Vnosna polja oziroma podatki iz letnega obvestila

Oznake dohodkov iz obrazca Doh. (VERIFIED: [T])

| Oznaka | Vrsta |
|---|---|
| 1101 | Plače in nadomestila plače |
| 1102 | Bonitete |
| 1103 | Regres za letni dopust |
| 1104 | Jubilejne nagrade, odpravnine, solidarnostne pomoči, povračila stroškov |
| 1105 | Premije za dodatno pokojninsko zavarovanje |
| 1108 | Nadomestila in drugi dohodki iz obveznega socialnega zavarovanja |
| 1109 | Drugi dohodki iz delovnega razmerja |
| 1111 | Poslovna uspešnost (v testnem izračunu skupaj z zimskim regresom) |
| 1112 | Zimski regres (oznaka v poročilih izplačevalcev) |
| 1211 / 1212 | Študentsko delo z olajšavo / brez olajšave |
| 1230 | Drugo pogodbeno razmerje |

Za vsako oznako so potrebni **dohodek, prispevki in akontacija**. Najmanjši uporaben nabor na starša: skupni obdavčljivi dohodek, skupni prispevki, plačana akontacija, ali je mlajši od 29 let in koliko mesecev je bil zaposlen. Akontacija ne vpliva na optimum, le na prikaz vračila ali doplačila.

## 8. Na kaj razdelitev še vpliva

**Ne vpliva** na bruto plačo, prispevke, splošno olajšavo ali višino materinskega nadomestila. Pri mesečni akontaciji spremeni samo čas: dokončna je letna odmera (123. člen).

**Posredno lahko vpliva na pravice iz javnih sredstev** (otroški dodatek, plačilo vrtca, državna štipendija, subvencije):
- Dohodek se upošteva po odbitku prispevkov in **dohodnine**, praviloma iz odločbe ali informativnega izračuna. Manj dohodnine pomeni višji upoštevani dohodek. (UNVERIFIED glede veljavnega besedila: [prepis pravilnika][R6].)
- Če se upošteva tekoča neto plača, jo medletno uveljavljanje olajšave zviša. (UNVERIFIED: starejše pojasnilo ministrstva v [mediju][ZU].)
- Praviloma šteje skupni družinski dohodek, zato je pomemben skupni prihranek in ne to, kdo uveljavlja. Učinek nastane le, če družina prestopi mejo razreda.

Trditev »vpliva samo na dohodnino« torej ni povsem točna. Predlagano besedilo za aplikacijo: »Izračun upošteva samo dohodnino. Nižja dohodnina lahko nekoliko zviša dohodek, ki ga upošteva center za socialno delo.«

## 9. Testni vektorji za leto 2026

Prispevki so v osnovnih vektorjih 23,1 % bruto zneska brez OZP, da jih je lahko preveriti. **Stolpec Dohodnina je v vseh vrsticah izpis uradnega testnega izračuna FURS** ([T], 28. 12. 2026). Referenčna izvedba algoritma iz poglavja 10 je te zneske ponovila do centa.

### 9.1 Trije primeri po korakih

**A: bruto 30.000, en otrok**

| Korak | Znesek |
|---|---:|
| Dohodek | 30.000,00 |
| − prispevki | 6.930,00 |
| − splošna olajšava | 5.551,93 |
| − olajšava za otroka | 2.995,83 |
| = neto osnova | 14.522,24 |
| 1.555,43 + 26 % × (14.522,24 − 9.721,43) | 2.803,64 |
| Izpis FURS (glej zaokroževanje, 10.2) | **2.803,63** |

Pri akontaciji 3.000,00 je vračilo 196,37.

**B: bruto 60.000, dva otroka**

| Korak | Znesek |
|---|---:|
| Dohodek − prispevki (13.860,00) | 46.140,00 |
| − splošna olajšava | 5.551,93 |
| − otroka (2.995,83 + 3.256,77) | 6.252,60 |
| = neto osnova | 34.335,47 |
| 6.461,89 + 33 % × (34.335,47 − 28.592,44) | 8.357,09 |
| Izpis FURS | **8.357,08** |

**C: bruto 14.000, en otrok, olajšava ni v celoti izkoriščena**

| Korak | Znesek |
|---|---:|
| Dohodek − prispevki (3.234,00) | 10.766,00 |
| Splošna: 5.551,93 + 20.832,39 − 1,17259 × 14.000 | 9.968,06 |
| Prosto za olajšavo za otroka | 797,94 |
| Olajšava za otroka | 2.995,83 |
| Dohodnina | **0,00** |
| Neizkoriščena razlika, na voljo drugemu staršu (izpeljano, ni izpis FURS) | 2.197,89 |

### 9.2 Vsi preverjeni vektorji

| Bruto | Prispevki | Otroci (letnica: meseci) | Splošna | Olajšava za otroke | Dohodnina |
|---:|---:|---|---:|---:|---:|
| 30.000,00 | 6.930,00 | brez | 5.551,93 | 0,00 | 3.582,55 |
| 30.000,00 | 6.930,00 | 2018: 12 | 5.551,93 | 2.995,83 | 2.803,63 |
| 30.000,00 | 7.397,94 (z OZP) | 2018: 12 | 5.551,93 | 2.995,83 | 2.681,98 |
| 60.000,00 | 13.860,00 | 2015: 12, 2018: 12 | 5.551,93 | 6.252,60 | 8.357,08 |
| 60.000,00 | 13.860,00 | 2015: 6, 2018: 12 | 5.551,93 | 4.754,69 | 8.851,38 |
| 60.000,00 | 13.860,00 | 2015: 12, 2018: 6 | 5.551,93 | 4.624,22 | 8.894,47 |
| 60.000,00 | 13.860,00 | 2015: 1–6, 2018: 7–12 | 5.551,93 | 3.126,30 | 9.388,78 |
| 60.000,00 | 13.860,00 | 2012: 1, 2015: 2, 2018: 12 | 5.551,93 | 6.224,47 | 8.366,37 |
| 60.000,00 | 13.860,00 | 2015: 12, 2026: 5–12 | 5.551,93 | 5.167,01 | 8.715,35 |
| 60.000,00 | 13.860,00 | 2015 posebna nega: 12, 2018: 12 | 5.551,93 | 14.113,01 | 5.911,38 |
| 120.000,00 | 27.720,00 | 6 otrok: 12 | 5.551,93 | 41.032,16 | 12.106,03 |
| 17.000,00 | 3.927,00 | brez | 6.450,29 | 0,00 | 1.059,63 |
| 17.000,00 | 3.927,00 | 2015: 12, 2018: 12 | 6.450,29 | 6.252,60 | 59,22 |
| 14.000,00 | 3.234,00 | 2018: 12 | 9.968,06 | 2.995,83 | 0,00 |
| 47.000,00 | 10.857,00 | 2012: 1–9 | 5.551,93 | 2.246,87 | 6.397,34 |
| 48.000,00 | 11.088,00 | 2012: 10–12, 2015: 12, 2018: 12 | 5.551,93 | 9.437,75 | 4.727,66 |
| 18.000,00 | 4.158,00 | 2012: 1, 2015: 1, 2018: 12 | 5.551,93 | 5.953,07 | 373,92 |
| 18.000,00 | 4.158,00 | 2012: 2–12, 2015: 2–12 | 5.551,93 | 5.731,55 | 409,36 |
| 54.000,00 | 12.474,00 | 2016: 12, 2020: 12, 2026: 5–12 | 5.551,93 | 9.873,95 | 5.813,88 |

Drugi preizkusi:

| Vnos | Izpis |
|---|---|
| 35.000 / 8.085, rojen 2001, zaposlen 3–12 | olajšava za mlade 1.202,92; dohodnina 4.269,50 |
| 30.000 / 6.930 in 3.500 pod 1103 | obdavčljivih 788,52 regresa; dohodnina 3.787,58 |
| 30.000 / 6.930 in 5.000 / 1.155 pod 1111 | obdavčljivih 2.288,52; priznani prispevki 528,65; dohodnina 4.040,12 |

### 9.3 Vektorji za optimizacijo

Posamezni zneski dohodnine so iz enake referenčne izvedbe kot zgoraj. Vsote so v evrih.

| Vektor | Mati, oče (bruto) | Otroci | Vse mati | Vse oče | Najboljša vsota | Primer optimuma |
|---|---|---|---:|---:|---:|---|
| D | 14.000, 30.000 | 2018 | 3.582,55 | 2.931,30 | **2.931,30** | vse oče |
| E | 30.000, 60.000 | 2015, 2018 | 12.377,34 | 11.939,63 | **11.939,63** | vse oče |
| F | 47.000, 48.000 | 2012, 2015, 2018 | 11.318,74 | 11.264,91 | **11.125,00** | mati 2012 meseci 1–9; oče ostalo |
| G | 18.000, 18.000 | 2012, 2015, 2018 | 1.326,41 | 1.326,41 | **783,28** | mati 2012 in 2015 mesec 1, 2018 celo leto; oče 2012 in 2015 meseci 2–12 |

- **D z razliko:** če otroka uveljavlja mati, oče pa razliko 2.197,89, je vsota 0,00 + 3.011,10 = 3.011,10. To je bolje od »vse mati«, vendar slabše od »vse oče«.
- **E, vsak enega otroka:** 2.803,63 + 9.431,82 = 12.235,45, torej 295,82 slabše od optimuma.
- **F:** najboljša rešitev brez delitve mesecev je 11.264,91. Delitev mesecev prihrani še 139,90, ker oba ostaneta v razredu 26 %.
- **G:** najboljša rešitev brez delitve mesecev je 1.173,07. V optimumu mati za najmlajšega dobi znesek za tretjega, oče pa za prva dva zneska za prvega in drugega.

Pri F in G je veliko enakovrednih razdelitev. Test naj preverja **vsoto** z dovoljenim odstopanjem 0,03 €, ne natančne razdelitve.

## 10. Algoritem

### 10.1 Dohodnina ene osebe

```
vhod:
  leto
  dohodki[]: {obdavčljivi_bruto, prispevki, stroski}   // brez oproščenih delov
  druge_olajsave                                        // mladi, PDPZ, invalid ...
  otroci[]: {rojstvo, posebna_nega, meseci}             // 0..12 pri tej osebi
  akontacije

funkcija olajsava_za_otroke(otroci, P):
  uveljavljani = otroci z meseci > 0, urejeni po datumu rojstva (najstarejši prvi)
  vsota = 0
  za i = 0 .. n−1:
    osnova    = posebna_nega ? P.otrok.posebnaNega : P.otrok.osnova
    povecanje = i < 5 ? P.otrok.povecanje[i]
                      : P.otrok.povecanje[4] + (i − 4) × P.otrok.vsakNaslednji
    vsota += (osnova + povecanje) × meseci / 12
  vrni zaokrozi2(vsota)

funkcija splosna(S, P):
  a = P.splosna.osnovna
  če S <= P.splosna.prag:
    a += P.splosna.konstanta − P.splosna.faktor × S
  vrni zaokrozi2(a)

funkcija lestvica(x, P):
  razred = zadnji razred, za katerega je razred.nad < x (sicer prvi)
  vrni razred.davek + (x − razred.nad) × razred.stopnja

S         = Σ obdavčljivi_bruto
osnova    = S − Σ prispevki − Σ stroski
neto      = max(0, osnova − splosna(S) − druge_olajsave − olajsava_za_otroke)
dohodnina = lestvica(neto)
izid      = dohodnina − akontacije
```

Pri dvojčkih je vrstni red poljuben. Pri enaki osnovi se vsota ne spremeni; če ima eden posebno nego in si starša mesece delita neenako, preveri oba vrstna reda.

### 10.2 Zaokroževanje

FURS izpiše dohodnino, ki se od neposrednega izračuna po lestvici razlikuje do nekaj centov. Vse preizkušene zneske natančno ponovi:

```
povprecna_stopnja = zaokrozi4(100 × lestvica(neto) / neto)   // v odstotkih
dohodnina_prikaz  = zaokrozi2(neto × povprecna_stopnja / 100)
```

Pravilo je ugotovljeno s preizkušanjem in ga FURS ne opisuje. Uporabi ga **samo za prikaz**. Optimiziraj z nezaokroženim zneskom, sicer bodo razlike po en cent izbirale nesmiselne razdelitve. Računaj v decimalnem zapisu ali v centih.

### 10.3 Optimizacija

```
spremenljivke: m[k] ∈ {0, 1, ..., N[k]}   // meseci otroka k pri materi
               o[k] = N[k] − m[k]          // meseci pri očetu
N[k]:          meseci v letu, ko otrok izpolnjuje pogoje (0..12)

minimiziraj    D_mati(m) + D_oce(o)
```

1. Preglej vse kombinacije. Za n otrok jih je največ 13^n: pri treh 2.197, pri štirih 28.561, pri petih 371.293. Davek je odvisen le od vsote olajšave, zato se zneski za vsakega starša lahko izračunajo vnaprej.
2. Za več kot pet otrok obdeluj otroke od najstarejšega in hrani stanje (število že uveljavljanih otrok pri vsakem staršu, vsota olajšave pri materi, vsota pri očetu). Dominirana stanja zavrzi.
3. Kot ločeni možnosti izračunaj še »A uveljavlja vse, B razliko« in obratno (poglavje 5). Prikaži ju le, če sta boljši, in ju označi kot oceno.
4. Med rešitvami, ki so od optimuma slabše za manj kot 1 €, izberi najpreprostejšo:
   1. neodvisna od razlage vrstnega reda (poglavje 3),
   2. najmanj otrok z razdeljenimi meseci,
   3. najmanj sprememb glede na že uveljavljeno med letom.
5. Izpis: za vsakega otroka in starša »od meseca – do meseca«. Mati dobi prvih m[k] razpoložljivih mesecev, oče preostale. Tako se obdobja ne prekrivajo.
6. Prikaži tudi prihranek glede na »vse mati«, »vse oče« in trenutno stanje.

Zakaj enostavno pravilo ne zadošča: davek je odsekoma linearen, zneski pa so odvisni od nabora otrok pri posameznem staršu. Rešitev je lahko na meji razreda ali tam, kjer eden od staršev ravno izkoristi svojo osnovo.

### 10.4 Robni primeri

| Primer | Obravnava | Status |
|---|---|---|
| Rojstvo med letom | N = 13 − mesec rojstva, mesec rojstva šteje cel | UNVERIFIED: [Geko][GE]; zakon pravi »čas, ko je zavezanec takega člana dejansko preživljal«, vloga sprejme samo cele mesece |
| Otrok dopolni 18 let | N = 12, oznaka A1 | VERIFIED: [NV] |
| Konec šolanja, zaposlitev, preseženi dohodki | pogoji A2–A4 po mesecih; uporabnik vnese število mesecev | mesečna meja UNVERIFIED |
| Otrok 26+ | samo pogoji A3 | VERIFIED: [OZ] |
| Smrt, tujina, rejništvo, zavod | ni zajeto, opozorilo | – |
| Starš rezident le del leta | olajšave in lestvica sorazmerno (121. člen); ni zajeto | VERIFIED: [Z] |
| Starš brez obdavčljivih dohodkov | vse uveljavlja drugi; preveri še olajšavo za vzdrževanega zakonca (oznaka C) | VERIFIED za pogoje: [OZ] |
| Partner, uveljavljan kot vzdrževani član | izgubi (sorazmerni del) splošne olajšave | VERIFIED: [NV] |
| Isti otrok z dvema oznakama v letu | v optimizaciji naj ostane en otrok. Testni izračun ga je brez davčne številke štel kot dva (3.126,30 namesto 2.995,83) | posebnost orodja |
| Normirani s. p. | dohodek ni v letni osnovi, olajšava se pri njem ne izkoristi | VERIFIED: [O25] pogl. 1.5 |

## 11. Odprta vprašanja

1. **Vrstni red pri delitvi otrok med starša.** Podpirata ga testni izračun in praksa, pisnega pojasnila FURS ni. Priporočljivo je vprašati FURS. Robustna izbira je opisana v poglavju 3.
2. **Točen izračun razlike** do celotne višine olajšave.
3. **Mesec rojstva** kot cel mesec.
4. **Povprečna mesečna plača** kot prag za regres in poslovno uspešnost v letih 2026 in 2027.
5. **OZP od marca 2027** in morebitne spremembe prispevkov v letu 2027.
6. **Vpliv na pravice iz javnih sredstev**: preveriti veljavno besedilo ZUPJS in pravilnika.
7. **Zakonsko besedilo** je bilo prebrano v neuradnem prečiščenem besedilu PISRS (NPB 36), deloma kot povzetek. Pravilnik za 2027 med spremembami ZDoh-2 ne navaja nobene novejše od Uradnega lista RS, št. 40/25. Besedilo pravilnika za 2025 ni bilo dostopno neposredno; zneski so iz dokumenta FURS.

## 12. Viri

[L25]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Letna_odmera_dohodnine/Opis/Lestvica_za_leto_2025.docx
[L26]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Letna_odmera_dohodnine/Opis/Lestvica_za_leto_2026.docx
[L27]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Letna_odmera_dohodnine/Opis/Lestvica_za_leto_2027.docx
[P26]: https://pisrs.si/api/datoteke/integracije/419843757
[P27]: https://pisrs.si/api/uradni-list/objava/u20262623.pdf
[Z]: https://pisrs.si/api/datoteke/integracije/358727637
[O25]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Letna_odmera_dohodnine/Opis/Odmera_dohodnine_za_leto_2025.doc
[V]: https://fu.gov.si/zivljenjski_dogodki_prebivalci/vzdrzevani_druzinski_clani/
[NV]: https://edavki.durs.si/OpenPortal/Dokumenti/doh_vdc.n.sl.pdf
[OZ]: https://www.fu.gov.si/fileadmin/Internet/Zivljenjski_dogodki/Pojasnilo_o_oznakah_sorodstvenih_razmerij.docx
[F]: https://www.fu.gov.si/fileadmin/Internet/Zivljenjski_dogodki/Vloga_DOH_VDC_Pogosta_vprasanja.docx
[T]: https://edavki.durs.si/EdavkiPortal/OpenPortal/CommonPages/Documents/New_Doh_Odm.aspx
[LO]: https://www.fu.gov.si/davki_in_druge_dajatve/podrocja/dohodnina/letna_odmera_dohodnine/
[DD]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Dohodek_iz_zaposlitve/Opis/Dohodek_iz_delovnega_razmerja.doc
[PR]: https://www.fu.gov.si/fileadmin/Internet/Davki_in_druge_dajatve/Podrocja/Dohodnina/Letna_odmera_dohodnine/Opis/Primeri_pravilne_izpolnitve_obrazca_ugovora_in_napovedi_za_regres_in_poslovno_uspesnost.docx
[G27]: https://www.gov.si/novice/2026-11-18-tudi-prihodnje-leto-75-odstotna-uskladitev-olajsav-in-dohodninske-lestvice/
[G12]: https://www.gov.si/novice/2026-12-08-po-novem-vloge-za-olajsavo-za-vzdrzevane-druzinske-clane-le-elektronsko-nic-vec-na-papirju/
[G01]: https://www.gov.si/novice/2026-01-05-uveljavljanje-posebne-olajsave-za-vzdrzevane-druzinske-clane-pri-odmeri-dohodnine-za-leto-2025/
[G1R]: https://www.gov.si/novice/2026-01-27-pri-testnem-izracunu-dohodnine-se-ne-uposteva-zimskega-regresa/
[DS]: https://data.si/blog/razdelitev-olajsave-za-vzdrzevane/
[RF]: https://forum.racunovodja.com/viewtopic.php?t=36828&start=12
[R6]: https://www.racunovodja.com/clanki_test.asp?clanek=6147
[ZU]: https://www.zurnal24.si/slovenija/tako-si-lahko-zvisate-otroski-dodatek-in-pocenite-vrtec-334732
[GE]: https://geko.si/starsem/kdaj-se-prijavi-vzdrzevanega-clana-po-rojstvu/

**Uradni**
- Zakon: [ZDoh-2, neuradno prečiščeno besedilo NPB 36][Z]
- Pravilnika: [2026][P26], [2027][P27]
- FURS, zneski: [2025][L25], [2026][L26], [2027][L27]
- FURS, opisi: [Odmera dohodnine za leto 2025][O25], [Vzdrževani družinski člani][V], [Letna odmera][LO], [Dohodek iz delovnega razmerja][DD], [Regres in poslovna uspešnost][PR]
- Vloga Doh-Vdc: [navodilo][NV], [pogosta vprašanja][F], [oznake sorodstvenih razmerij][OZ]
- [Testni izračun dohodnine 2026][T]
- gov.si: [uskladitev 2027][G27], [nova oddaja vloge][G12], [vloga za 2025][G01], [zimski regres v testnem izračunu][G1R]

**Sekundarni**: [data.si][DS], [forum Računovodja.com][RF], [prepis pravilnika o upoštevanju dohodkov][R6], [Žurnal24][ZU], [Geko][GE]
