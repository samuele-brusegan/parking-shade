# 🅿️ Parking Shade Finder

PWA installabile che trova il parcheggio migliore in base alla copertura d'ombra. Data la tua posizione e l'ora di partenza, l'app calcola quali parcheggi nelle vicinanze saranno più in ombra, assegnando un codice colore da **verde** (più ombra) a **rosso** (più sole).

## Come funziona

1. **Posizione**: usa il GPS o clicca sulla mappa per impostare la posizione
2. **Ora di partenza**: seleziona quando prevedi di tornare all'auto
3. **Cerca**: l'app scarica da OpenStreetMap gli edifici e i parcheggi nelle vicinanze
4. **Calcolo ombre**: per ogni intervallo di 15 minuti fino alla partenza, calcola la posizione del sole e proietta le ombre degli edifici
5. **Punteggio**: ogni parcheggio riceve un punteggio basato sulla percentuale di tempo trascorso in ombra

## Tecnologie

- **Leaflet.js** — mappa interattiva
- **SunCalc.js** — calcolo posizione solare
- **Overpass API** — dati OpenStreetMap (edifici e parcheggi)
- **Service Worker** — funzionamento offline (PWA)
- Zero dipendenze di build — solo HTML, CSS, JS vanilla

## Installazione

L'app è una PWA: aprila nel browser e clicca "Installa" (o "Aggiungi alla schermata home").

### Deploy locale

```bash
# Qualsiasi server statico
npx serve .
# oppure
python3 -m http.server 8000
```

### GitHub Pages

Il repository è configurato per il deploy su GitHub Pages dal branch `main`.

## Limitazioni

- L'altezza degli edifici non è sempre disponibile su OSM (fallback: 9m / 3 piani)
- Alberi e altre strutture non sono inclusi nel calcolo
- La precisione dipende dalla copertura dati OSM nella zona
- Approssimazione 2D della proiezione ombre

## License

MIT
