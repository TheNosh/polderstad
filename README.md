# Polderstad

Een Nederlandstalig stadsbouwspel in de browser, geïnspireerd op klassieke city builders. Alle graphics worden met code getekend; er zijn geen losse afbeeldingen nodig.

**Spelen:** https://thenosh.github.io/polderstad/

Je kunt ook alle bestanden downloaden en `index.html` openen.

**Installeren:** klik op het beginscherm op *Installeren als app* (Chrome en Edge). Op iPhone of iPad: deel-knop, *Zet op beginscherm*. Daarna werkt het spel ook zonder internet.

## Wat zit erin

- Landschap met heuvels, rivieren, kust en watervallen, zelf te bewerken
- Woongebied, kantoren, industrie, zeehaven en vliegveld
- 9 soorten elektriciteitscentrales, waterleiding, pompen en zuivering
- Wegen, snelwegen, tunnels, bruggen, bus, trein en metro
- Begroting, leningen, verordeningen, adviseurs, krant, grafieken en kaarten
- 12 rampen met noodhulp en 5 scenario's

## Bediening

| Actie | Toets of gebaar |
|---|---|
| Schuiven | Rechtermuisknop of spatie en slepen, pijltjes, WASD |
| Zoomen | Scrollwiel, `+` en `-`, of knijpen |
| Draaien | `R` |
| Ondergronds / gebouwen verbergen | `U` / `H` |
| Slopen | `B` |
| Pauze en snelheid | `P` en `1` tot `4` |

Op een telefoon bouwt één vinger en schuiven en zoomen twee vingers.

## Opslaan

Spellen staan in de localStorage van je browser. Met *Bewaar als bestand* neem je een stad mee naar een ander apparaat.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `index.html` | Pagina en opmaak |
| `sim.js` | Simulatie, zonder schermcode en dus los te testen met Node |
| `render.js` | Isometrische weergave en gebouwen |
| `ui.js` | Menu's, vensters, bediening, geluid en opslaan |
| `sw.js`, `manifest.json`, `icon-*.png` | Installeren als app en offline spelen |
