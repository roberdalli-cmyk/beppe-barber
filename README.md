# Beppe Barber

Sito statico multilingua per beppebarber.com. HTML, CSS e JavaScript.

## Struttura
- `/`: italiano; `/en/`, `/de/`: inglese e tedesco
- `/prodotti/`, `/en/products/`, `/de/produkte/`: catalogo
- `/privacy-policy/`, `/cookie-policy/`: informative
- `/fonts/`: font locali
- `/images/`: 14 immagini WebP locali, senza dipendenze da WordPress

## Pubblicazione
Cloudflare Workers Builds segue il branch main. Wrangler esegue `sh build.sh` per copiare pagine, font e immagini in `dist/`.

## Demo Calendly

La bozza sostituisce le prenotazioni Google con Calendly Free. Il fuso viene bloccato su Europe/Rome nell'evento Calendly; `booking-config.json` contiene il link del singolo appuntamento da 30 minuti. Il collegamento è ancora da configurare.

La demo usa un ambiente Cloudflare separato e non modifica il dominio pubblico. Preparazione, prove e passaggio dopo approvazione: [CALENDLY-SETUP.md](CALENDLY-SETUP.md).
