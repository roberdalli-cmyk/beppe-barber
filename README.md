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

## Prenotazioni
La pagina `/prenota/` mostra gli orari sempre in `Europe/Rome`. Il servizio usa il calendario esistente di Beppe tramite un bridge Apps Script autenticato dal Worker. Email facoltativa, link privato per gestione e cancellazione.

Attivazione, quote gratuite e limiti di sincronizzazione: [BOOKING-SETUP.md](BOOKING-SETUP.md). Non abilitare `BOOKING_ENABLED` prima di aver autorizzato e verificato il collegamento. I secret non devono essere salvati nel repository.

Verifiche: `node --test tests/*.test.mjs`. Build: `sh build.sh`.

