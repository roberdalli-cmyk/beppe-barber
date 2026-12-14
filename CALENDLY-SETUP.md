# Calendly Free per Beppe — demo prima della pubblicazione

## Stato e configurazione prevista

Il sito pubblico rimane sul branch `main` con la pagina Google esistente fino all'approvazione della demo. Il branch di lavoro sostituisce la pagina Google con un widget Calendly ufficiale, caricato solo dopo consenso, e aggiunge `/prenota/`, `/en/prenota/`, `/de/prenota/`.

Il link reale dell'unico evento Calendly va in `booking-config.json`. Finché è `null`, il modulo rifiuta il caricamento e una build di produzione viene interrotta. Non usare link dimostrativi di altre persone.

Calendly deve appartenere a `giuseppepozzani001@gmail.com` e usare effettivamente il piano Free, senza funzioni che funzionano soltanto durante una prova gratuita:

- Un solo evento individuale, durata 30 minuti.
- Nome pagina: Barber Shop Beppe; luogo: Piazzale Roma 12, 37016 Garda VR, Italia.
- Unico calendario collegato: il Google Calendar di Beppe. Controllarlo per conflitti e usarlo per creare gli appuntamenti.
- Account, disponibilità ed evento: Europe/Rome. Nelle opzioni della pagina attivare **Lock the timezone**. Non affidarsi al solo parametro `timezone` nell'URL.
- Martedì–sabato 08:30–13:00 e 15:00–20:00; lunedì e domenica indisponibili.
- Inizi ogni 30 minuti, nessun margine, 60 giorni di prenotabilità, nessun preavviso minimo come nel programma attuale.
- Date specifiche 1–7 gennaio 2027 incluse: indisponibili.
- Nome, email e telefono richiesti. Conferme email abilitate; nessun workflow, SMS o promemoria a pagamento.

## Anteprima isolata

L'ambiente Wrangler `demo` si chiama `beppe-barber-demo`, non ha custom domain né route su beppebarber.com. Per pubblicarlo da Cloudflare Builds usare il branch di lavoro e il comando:

```
BEPPE_PREVIEW=true npx wrangler deploy --env demo
```

Il flag deve raggiungere anche il build avviato da Wrangler. Con `BEPPE_PREVIEW=true sh build.sh`, `dist/` conserva il banner demo e i meta noindex; la build normale rimuove tali elementi. Il sito pubblico non va cambiato né va chiuso il programma Google durante la preparazione della demo.

La demo usa il calendario reale per verificare il collegamento. Le prenotazioni di prova creano eventi veri e vanno cancellate dopo il test. Il banner lo rende esplicito. Non contiene elenchi di clienti, chiavi o credenziali.

## Verifica prima del passaggio

1. Verificare che il piano risulti Free e che il singolo evento resti utilizzabile senza prova Standard/Teams.
2. Controllare calendario per conflitti e calendario di destinazione.
3. Aprire il link pubblico e il widget demo da un browser con fuso diverso: gli slot devono continuare a mostrare Roma senza selettore del fuso.
4. Verificare orari, pausa pranzo, slot 12:30 e 19:30, lunedì/domenica chiusi e 1–7 gennaio senza disponibilità.
5. Controllare che gli impegni già registrati su Google tolgano gli slot dalla pagina Calendly.
6. Eseguire una prenotazione di prova autorizzata, verificare conferma email e orario nel Google Calendar di Beppe, poi cancellare tramite il link Calendly e controllare che lo slot torni libero.
7. Far provare la demo al proprietario e attendere l'approvazione esplicita per pubblicare su beppebarber.com.

Solo dopo approvazione pubblicare il branch su `main`, aggiornare il link Google Business e chiudere il vecchio programma Google alle nuove prenotazioni senza cancellare gli eventi esistenti. Le app calendario dei clienti possono ancora visualizzare gli eventi nel proprio fuso; il blocco riguarda la pagina di prenotazione e le conferme Calendly.

Il vecchio progetto Apps Script non va distribuito né autorizzato: questa integrazione non lo utilizza.
