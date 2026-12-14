# Prenotazioni Beppe nel fuso Europe/Rome

## Architettura e costi

Pagina `/prenota/` sul sito esistente; Worker Cloudflare come proxy firmato; Google Apps Script eseguito dall'account di Beppe per leggere e scrivere nel suo calendario. Nessun database, servizio SMS, nuovo calendario o piano a pagamento. Quote gratuite da monitorare: Workers 100.000 richieste/giorno, Apps Script limiti per account (incluso MailApp 100 destinatari/giorno per Gmail). Il raggiungimento di una quota restituisce un errore, non una conferma fittizia.

Il browser non riceve credenziali Google, chiave del bridge, nomi o dati degli altri clienti. Email facoltativa; conferma italiana con orario Roma e link privato. Il cliente può sempre conservare il link senza email. Nessun promemoria automatico è previsto in questa versione.

## Attivazione

1. Nell'account `giuseppepozzani001@gmail.com`, creare un progetto Apps Script e incollare `google/Code.gs`. Mostrare il manifesto nelle impostazioni e sostituirlo con `google/appsscript.json`.
2. Nelle proprietà dello script aggiungere `BRIDGE_KEY`: valore casuale di almeno 32 caratteri, segreto. Lo stesso valore va nel secret Cloudflare `BOOKING_BRIDGE_KEY`. Non salvarlo nel repository.
3. Dopo approvazione del proprietario, autorizzare il progetto a gestire Calendar e a inviare le conferme email. Distribuire come applicazione web, esegui come proprietario, accesso chiunque. L'endpoint è pubblico ma ogni richiesta operativa richiede una firma HMAC valida e recente. Non pubblica il calendario.
4. Copiare l'URL `/exec` nel secret Cloudflare `BOOKING_BRIDGE_URL`. Il Worker ammette solo URL ufficiali Apps Script.
5. Pubblicare il branch mantenendo `BOOKING_ENABLED=false`. In questa fase la nuova pagina rifiuta prenotazioni. Non sostituire i link del sito in produzione fino alla verifica del backend.
6. Verificare una richiesta firmata di sola lettura, poi una prenotazione identificata come test, gestione e cancellazione. Confrontare lo stesso istante nel sito e nel calendario, verificare sia le date invernali sia quelle estive. Provare due invii concorrenti dello stesso slot e retry con stesso `requestId`.
7. Interrompere le nuove prenotazioni del vecchio programma Google senza cancellare gli appuntamenti già fissati. Aggiornare anche il link di prenotazione del profilo Google Business. Solo dopo impostare `BOOKING_ENABLED=true` nel file Wrangler, pubblicare e verificare il dominio reale.

Il manifesto Wrangler è la fonte per `BOOKING_ENABLED`: le variabili testuali gestite solo dal pannello possono essere sovrascritte al deploy. I secret sono gestiti esclusivamente dal pannello o da `wrangler secret put`.

## Disponibilità e limiti

Configurazione unica in `BB` dentro `google/Code.gs`: mar–sab 08:30–13:00 e 15:00–20:00, slot 30 minuti, lun/dom chiusi, massimo 60 giorni, nessun preavviso minimo, 1–7 gennaio 2027 chiuso. I nuovi slot sono sempre calcolati in Europe/Rome con offset corretto per la data. Il fuso del telefono non decide l'orario prenotato. Le app calendario esterne possono comunque visualizzare l'evento nel proprio fuso.

Google non espone via Calendar API le regole del programma di appuntamenti: **modificare il vecchio programma Google non aggiorna `BB`**. Per chiusure occasionali dopo l'attivazione, Beppe può creare un evento `Occupato` nel calendario; gli eventi giornalieri e ricorrenti sono letti come impedimenti reali. Per cambiare orari regolari o intervalli chiusi aggiornare `BB` e ridistribuire lo script.

Un lock serializza le richieste di questo sito; controllo finale degli impegni e registrazione della richiesta impediscono duplicati da doppio clic/retry. Una richiesta recupera anche un evento creato prima di un errore di risposta. **Google Calendar non offre inserimenti condizionati all'assenza di conflitti**: scritture manuali contemporanee o un altro sistema indipendente possono ancora sovrapporsi. Per questo il vecchio programma pubblico deve essere disattivato al passaggio e vanno evitati inserimenti manuali nello stesso istante.

Il link privato consente gestione e cancellazione solo di eventi creati dal sito; chiunque lo riceve può usarlo. Scade sette giorni dopo l'appuntamento. Le cancellazioni aggiornano il calendario; non viene inviata una seconda email di cancellazione. I vecchi appuntamenti Google continuano a usare i propri link originali.

I dati di contatto restano nell'evento Google secondo l'informativa del titolare. Lo script conserva solo ID evento, impronta della richiesta e scadenza per deduplicare; pulizia dopo sette giorni dall'evento. I limiti per client usano un hash dell'IP e cache a breve scadenza, non l'IP in chiaro. Non abilitare log dei payload.

## Verifica locale

`node --test tests/*.test.mjs` (nessuna dipendenza da installare). Ripetere i test con `TZ=America/Los_Angeles` e `TZ=Asia/Tokyo` per rilevare dipendenze dal fuso del sistema. `sh build.sh` copia solo asset pubblici, mai codice Google o secret. `BOOKING_ENABLED=false` è il comportamento sicuro se il collegamento non è stato completato.

Riferimenti: https://developers.google.com/apps-script/guides/web e https://developers.google.com/apps-script/reference/calendar/calendar-app e https://developers.google.com/apps-script/guides/services/quotas.
