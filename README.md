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

## Prenotazioni Calendly

Le pagine `/prenota/`, `/en/prenota/` e `/de/prenota/` e il modulo nella homepage usano il widget Calendly ufficiale, caricato dopo consenso. Il singolo evento da 30 minuti è collegato al Google Calendar di Beppe e mantiene il fuso bloccato sull’ora di Roma nelle impostazioni Calendly.

Il link pubblico è in `booking-config.json`. La build ne verifica la validità prima della pubblicazione. Configurazione e verifiche: [CALENDLY-SETUP.md](CALENDLY-SETUP.md).
