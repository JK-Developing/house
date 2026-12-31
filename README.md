# Ab Degenplein 4, Maarssen

Website voor de verkoop van Ab Degenplein 4, met een interactief 3D-model en een video.
De site is gewone HTML, CSS en JavaScript. Er hoeft niets gebouwd te worden.

## Publiceren

1. Ga in GitHub naar **Settings**, dan **Pages**.
2. Kies bij *Source* voor **Deploy from a branch**, met branch **main** en map **/ (root)**. Klik op **Save**.
3. Na een paar minuten staat de site op https://jk-developing.github.io/house/

GitHub Pages werkt met een gratis account alleen bij een openbare repository.
Openbaar maken kan onder **Settings**, **General**, **Danger Zone**, **Change repository visibility**.

## Aanpassen

| Wat | Waar |
| --- | --- |
| Teksten, prijs, kenmerken | `index.html` |
| Foto's, volgorde, omschrijvingen, teksten per kamer | `assets/gegevens.js` |
| Kleuren en vormgeving | `assets/stijl.css` |
| 3D-model (maten, meubels, kleuren) | `bron/bouw-model.mjs`, daarna `node bron/bouw-model.mjs` |
| Bouwmodel "Haal het huis uit elkaar" | onderdelen in `bron/cad`, daarna `node bron/bouw-bouwmodel.mjs` (duurt ongeveer een minuut) |

De prijs staat ook in `<meta name="description">` boven in `index.html` en in het slot van de video.

### Bouwmodel

Het bouwmodel is gemaakt in 3D Builds. In `bron/cad/onderdelen` staat de beschrijving van elk onderdeel, in `bron/cad/stl` de vorm en in `bron/cad/onderdelen.json` de naam, het materiaal, de kleur en de laag.
De teksten, aanzichten en bediening staan in `index.html` en `assets/bouwmodel.js`.

### Foto's

De foto's staan in de map `fotos` als `1.jpg`, `2.jpg` enzovoort, de plattegronden als `plattegrond-201.jpg` enzovoort.
Een foto vervangen? Zet een nieuw bestand met dezelfde naam in die map.

### Video op YouTube

Upload de video naar YouTube (`assets/video/rondvlucht.mp4`, of het grotere bestand van betere kwaliteit) en vul in `assets/gegevens.js` bij `youtube:` de code uit de link in
(het deel na `v=`). De pagina toont dan de YouTube-video.

## Bronnen

Gegevens en foto's: ERA Ritter Makelaardij. Maten: plattegronden van Zibber.
Lettertypen Bitter en Fira Sans: SIL Open Font License, zie `assets/fonts/OFL.txt`.
