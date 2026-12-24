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

De prijs staat ook in `<meta name="description">` boven in `index.html` en in het slot van de video.

### Foto's

De foto's worden rechtstreeks van era.nl geladen. Haalt de makelaar de advertentie weg, dan verdwijnen ze ook hier.
Zet je eigen bestanden in de map `fotos` als `1.jpg`, `2.jpg` enzovoort, en pas in `assets/gegevens.js` de regel `foto:` aan zoals daar staat.

Of laat GitHub alles in één keer ophalen: ga naar **Actions**, kies **Foto's ophalen** en klik op **Run workflow**.
De site wordt pas omgezet als alle bestanden goed binnen zijn.

### Video op YouTube

Upload de video naar YouTube (`assets/video/rondvlucht.mp4`, of het grotere bestand van betere kwaliteit) en vul in `assets/gegevens.js` bij `youtube:` de code uit de link in
(het deel na `v=`). De pagina toont dan de YouTube-video.

## Bronnen

Gegevens en foto's: ERA Ritter Makelaardij. Maten: plattegronden van Zibber.
Lettertypen Bitter en Fira Sans: SIL Open Font License, zie `assets/fonts/OFL.txt`.
