# Olajšave – izračuni za starše

Spletna aplikacija z dvema izračunoma za starše v Sloveniji:

1. **Olajšava za otroke.** Iz letnih dohodkov matere in očeta ter podatkov o otrocih izračuna, kdo naj v letni odmeri dohodnine uveljavlja katerega otroka in za katere mesece, da družina skupaj plača najmanj dohodnine. Zneske lahko vpišete ali jih preberete s slike oziroma PDF-ja letnega »Povzetka obračuna dohodkov«.
2. **Porodniška.** Iz predvidenega datuma poroda in bruto plač po mesecih izračuna, v katerem mesecu oddati prvo vlogo za materinski dopust, da bo nadomestilo najvišje.

Izračuni so informativni. Niso pravni ali davčni nasvet in ne nadomestijo odločbe Finančne uprave ali centra za socialno delo.

## Zasebnost

Aplikacija je zbirka statičnih datotek. Vse izračune in branje dokumentov opravi brskalnik na vaši napravi.

- **Strežnika za podatke ni.** Aplikacija nima zalednega dela, analitike, piškotkov ali zunanjih pisav in skript.
- **Vnosi se ne shranjujejo.** Aplikacija ne uporablja shrambe brskalnika. Ko zavihek zaprete ali stran osvežite, vnosi izginejo.
- **Izvoz je na vašo zahtevo.** Datoteka z vnosi nastane samo, ko kliknete »Izvozi vnose«. Brskalnik jo shrani na vašo napravo in je ne pošlje nikamor. Vnosi v njej so berljivi, zato zanjo skrbite sami. Uvoz datoteko prebere v brskalniku.
- **Brskalnik ima navodilo, naj podatkov ne pošilja drugam.** Pravilo Content-Security-Policy v [index.html](index.html) dovoli nalaganje in povezave v ozadju samo z naslova te strani. Povezave na druge strani se odprejo samo ob kliku.
- **Branje dokumentov je lokalno.** Knjižnici za branje PDF-jev in slik sta priloženi v mapi [vendor](vendor/) kot nespremenjeni objavljeni paketi; njihove kontrolne vsote so v [vendor/README.md](vendor/README.md).
- **Brez gradnje.** Kar je v tem repozitoriju, je natanko to, kar streže spletna stran.

Kot pri vsaki spletni strani gostitelj (GitHub Pages) vidi vaš naslov IP, podatke o brskalniku in katere datoteke strani ste naložili. Podatkov, ki jih vpišete, ne vidi, ker brskalnika ne zapustijo.

### Kako to preverite sami

- Odprite stran, izklopite internet in jo uporabljajte naprej. Izračuni delujejo. (Branje dokumenta ob prvi uporabi naloži dodatne datoteke s te strani, zato ga enkrat zaženite pred izklopom.)
- Odprite razvijalska orodja brskalnika, zavihek »Network«, in opazujte, da vnašanje podatkov ne sproži nobene zahteve.
- Preberite kodo. Test [tests/privacy.test.js](tests/privacy.test.js) ujame običajne primere: omrežne klice, shrambo brskalnika, naslove zunanjih strežnikov in nepričakovane datoteke. Datoteke v mapi [vendor](vendor/) primerja s kontrolnimi vsotami. Test ne more dokazati, da obvoda ni, zato šteje tudi pregled kode.

## Pravna podlaga

Pravila izračunov, viri in odprta vprašanja so opisani v mapi [docs/zakonodaja](docs/zakonodaja/):

- [dohodnina.md](docs/zakonodaja/dohodnina.md): lestvica, olajšave in pravila za vzdrževane otroke (ZDoh-2) za leta 2025–2027.
- [izpisek-delodajalca.md](docs/zakonodaja/izpisek-delodajalca.md): oblika letnega »Povzetka obračuna dohodkov«.
- [porodniska-zakon.md](docs/zakonodaja/porodniska-zakon.md) in [porodniska-praksa.md](docs/zakonodaja/porodniska-praksa.md): osnova in roki za materinsko in starševsko nadomestilo (ZSDP-1).

Zneski, ki se spreminjajo vsako leto (lestvica, olajšave, povprečna in minimalna plača, obvezni zdravstveni prispevek), so v [js/calc/dohodnina-params.js](js/calc/dohodnina-params.js) in [js/calc/porodniska-params.js](js/calc/porodniska-params.js), vsak z navedbo vira.

## Razvoj

Potrebujete Node.js 22 ali novejši. Odvisnosti ni.

```sh
npm start   # lokalni strežnik na http://127.0.0.1:5173
npm test    # enotski testi izračunov, razčlenjevalnika in varovalke zasebnosti
```

Struktura:

- `index.html`, `assets/`: stran, slogi, pisava.
- `js/calc/`: izračuni brez vmesnika, pokriti s testi.
- `js/features/`: vmesnik obeh izračunov.
- `js/ingest/`: lokalno branje PDF-jev in slik.
- `js/ui/`, `js/pages/`: skupne komponente in strani.
- `vendor/`: priložene knjižnice tretjih oseb.
- `tests/`: testi in izmišljeni vzorčni izpiski.

## Licenca

Koda je na voljo pod licenco [MIT](LICENSE): uporabljate, spreminjate in razširjate jo lahko prosto, ob navedbi avtorstva in brez jamstva. Priložene knjižnice in pisava imajo svoje licence, navedene v [vendor/README.md](vendor/README.md) in [assets/fonts](assets/fonts/).
