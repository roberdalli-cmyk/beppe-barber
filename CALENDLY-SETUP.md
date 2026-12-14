# Calendly per Barber Shop Beppe

## Configurazione

- Evento: https://calendly.com/beppebarber/appuntamento, individuale, 30 minuti.
- Proprietario e unico calendario collegato: giuseppepozzani001@gmail.com.
- Calendario controllato per conflitti e calendario di destinazione: Google Calendar principale di Beppe; Famiglia escluso.
- Fuso: ora dell’Europa centrale, Italia; opzione **Lock the timezone** abilitata. Corrisponde all’ora di Roma con cambio ora legale automatico. Il blocco è configurato sul servizio Calendly, non affidato a un parametro dell’embed.
- Martedì–sabato 08:30–13:00 e 15:00–20:00; lunedì e domenica indisponibili.
- Inizi ogni 30 minuti, prenotabilità 60 giorni, preavviso minimo zero ore.
- 1–7 gennaio 2027 inclusi: indisponibili.
- Nome, email e numero di telefono obbligatori; ospiti aggiuntivi disabilitati.
- Conferme e cancellazioni email abilitate. Nessun workflow, SMS o promemoria a pagamento.
- Pagina cliente in italiano; il widget segue la lingua del sito.

## Piano

Configurazione limitata alle funzioni Free: un tipo di evento e un calendario. L’account nuovo mostra una prova iniziale di Teams Plus, senza abbonamento a pagamento, che al termine passa automaticamente al piano Free. Non sono state attivate funzioni necessarie solo alla prova.

## Sito e pubblicazione

Cloudflare Workers Builds pubblica `main` sui domini beppebarber.com e www.beppebarber.com. `sh build.sh` verifica la configurazione e prepara `dist/`. Il widget viene caricato solo dopo consenso; i collegamenti di prenotazione italiani, inglesi e tedeschi portano alle pagine locali.

Verificati prima della pubblicazione: calendario Google collegato, conflitti esistenti esclusi dalla disponibilità, slot delle 12:30 e 19:30, lunedì e domenica chiusi, chiusura 1–7 gennaio, pagina pubblica in italiano e fuso bloccato. Non è stata inviata una prenotazione di prova né verificata la consegna di un’email reale.

Gli appuntamenti Google esistenti restano nel calendario e continuano a bloccare i rispettivi orari. Il vecchio programma Google non viene eliminato da questa modifica al sito. Le app calendario dei clienti possono rappresentare gli eventi nel fuso personale; il blocco riguarda la pagina Calendly.
