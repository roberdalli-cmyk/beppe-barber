const zone = 'Europe/Rome';
const language = ['en','de'].includes(new URLSearchParams(location.search).get('lang')) ? new URLSearchParams(location.search).get('lang') : 'it';
const text = {
it:{eyebrow:'LA TUA POLTRONA A GARDA',title:'Un momento per te.',intro:'Scegli giorno e ora per il tuo appuntamento di 30 minuti.',zone:'Tutti gli orari sono quelli di Roma, Italia (Europe/Rome), anche se ti trovi all’estero.',where:'Dove siamo',choose:'Scegli il tuo orario',day:'Giorno',times:'Orari disponibili · Roma',details:'I tuoi dati',name:'Nome e cognome',phone:'Telefono',email:'Email (facoltativa, per ricevere la conferma)',privacy:'Ho letto l’informativa sul trattamento dei dati per la prenotazione.',confirm:'Conferma appuntamento',keep:'Conserva il link privato per controllare o cancellare il tuo appuntamento.',manage:'Link della prenotazione',copy:'Copia link',ics:'Aggiungi al calendario',cancel:'Cancella appuntamento',sure:'Vuoi cancellare questo appuntamento?',yes:'Sì, cancella',no:'Mantieni appuntamento',new:'Nuova prenotazione',home:'Torna al sito',hours:'Mar–Sab 08:30–13:00 / 15:00–20:00 · Lun e Dom chiuso',loading:'Carico le disponibilità…',empty:'Nessun orario disponibile in questa giornata. Scegli un altro giorno.',select:'Seleziona un orario per continuare.',sending:'Conferma in corso…',booked:'Appuntamento confermato',scheduled:'Il tuo appuntamento',cancelled:'Appuntamento cancellato',saved:'Prenotazione salvata. Se hai indicato l’email, riceverai una conferma. Conserva comunque il link qui sotto.',warning:'Prenotazione salvata, ma l’email non è stata inviata. Conserva il link qui sotto.',copied:'Link copiato.',error:'Servizio momentaneamente non disponibile. Riprova tra poco.',copyFail:'Apri il link della prenotazione e copialo dalla barra degli indirizzi.'},
en:{eyebrow:'YOUR CHAIR IN GARDA',title:'A moment for you.',intro:'Choose a day and time for your 30-minute appointment.',zone:'All times are in Rome, Italy (Europe/Rome), even if you are abroad.',where:'Find us',choose:'Choose your appointment',day:'Day',times:'Available times · Rome',details:'Your details',name:'Full name',phone:'Phone',email:'Email (optional, for confirmation)',privacy:'I have read the privacy notice for booking data.',confirm:'Confirm appointment',keep:'Keep this private link to view or cancel your appointment.',manage:'Your booking link',copy:'Copy link',ics:'Add to calendar',cancel:'Cancel appointment',sure:'Do you want to cancel this appointment?',yes:'Yes, cancel',no:'Keep appointment',new:'New booking',home:'Back to website',hours:'Tue–Sat 08:30–13:00 / 15:00–20:00 · Mon and Sun closed',loading:'Loading available times…',empty:'No times available on this day. Choose another day.',select:'Choose a time to continue.',sending:'Confirming…',booked:'Appointment confirmed',scheduled:'Your appointment',cancelled:'Appointment cancelled',saved:'Booking saved. If you entered an email, you will receive confirmation. Keep the link below.',warning:'Booking saved, but the email could not be sent. Keep the link below.',copied:'Link copied.',error:'Service temporarily unavailable. Please try again shortly.',copyFail:'Open the booking link and copy it from the address bar.'},
de:{eyebrow:'DEIN PLATZ IN GARDA',title:'Ein Moment für dich.',intro:'Wähle Tag und Uhrzeit für deinen 30-minütigen Termin.',zone:'Alle Uhrzeiten gelten für Rom, Italien (Europe/Rome), auch wenn du im Ausland bist.',where:'Anfahrt',choose:'Wähle deinen Termin',day:'Tag',times:'Freie Termine · Rom',details:'Deine Angaben',name:'Vor- und Nachname',phone:'Telefon',email:'E-Mail (optional, für die Bestätigung)',privacy:'Ich habe die Datenschutzhinweise zur Buchung gelesen.',confirm:'Termin bestätigen',keep:'Bewahre diesen privaten Link auf, um deinen Termin anzusehen oder abzusagen.',manage:'Dein Buchungslink',copy:'Link kopieren',ics:'Zum Kalender hinzufügen',cancel:'Termin absagen',sure:'Möchtest du diesen Termin absagen?',yes:'Ja, absagen',no:'Termin behalten',new:'Neue Buchung',home:'Zurück zur Website',hours:'Di–Sa 08:30–13:00 / 15:00–20:00 · Mo und So geschlossen',loading:'Freie Termine werden geladen…',empty:'An diesem Tag sind keine Termine frei. Wähle einen anderen Tag.',select:'Wähle eine Uhrzeit, um fortzufahren.',sending:'Wird bestätigt…',booked:'Termin bestätigt',scheduled:'Dein Termin',cancelled:'Termin abgesagt',saved:'Buchung gespeichert. Falls du eine E-Mail angegeben hast, erhältst du eine Bestätigung. Bewahre den Link unten auf.',warning:'Buchung gespeichert, aber die E-Mail wurde nicht gesendet. Bewahre den Link unten auf.',copied:'Link kopiert.',error:'Der Dienst ist vorübergehend nicht verfügbar. Bitte versuche es später erneut.',copyFail:'Öffne den Buchungslink und kopiere ihn aus der Adressleiste.'}
}[language];
document.documentElement.lang = language;
document.querySelectorAll('[data-i18n]').forEach(e => e.textContent = text[e.dataset.i18n]);
const $ = id => document.getElementById(id), form = $('booking-form');
let chosen, appointment, token, requestId, sentFingerprint, loading = 0, submitting = false;
function status(message = '', error = false) { $('status').textContent = message; $('status').classList.toggle('error', error); }
async function api(action, input) {
  const response = await fetch('/api/booking/' + action, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(input), credentials:'same-origin', cache:'no-store' });
  const data = await response.json();
  if (!response.ok || !data.ok) { const e = new Error(language === 'it' ? (data.error || text.error) : text.error); e.status = response.status; throw e; }
  if (data.timeZone !== zone) throw new Error(text.error);
  return data;
}
function format(event) {
  const locale = {it:'it-IT',en:'en-GB',de:'de-DE'}[language];
  return new Intl.DateTimeFormat(locale,{timeZone:zone,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(event.start)) + ' · ' +
    new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(event.start)) + ' – ' +
    new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(event.end)) + ' · Roma';
}
async function loadSlots() {
  const seq = ++loading; chosen = null; $('slots').replaceChildren(); $('details').hidden = true; $('selection').textContent = ''; status(text.loading);
  try {
    const data = await api('slots', { date: $('date').value || undefined }); if (seq !== loading) return;
    $('date').min = data.today; $('date').max = data.maxDate; $('date').value = data.date; $('booking').hidden = false;
    if (!data.slots.length) { status(text.empty); return; }
    data.slots.forEach(slot => {
      const label = document.createElement('label'), radio = document.createElement('input'), span = document.createElement('span');
      radio.type = 'radio'; radio.name = 'time'; radio.value = slot.time; radio.required = true; span.textContent = slot.time;
      radio.addEventListener('change', () => { chosen = slot; $('details').hidden = false; $('selection').textContent = format(slot); status(); });
      label.append(radio, span); $('slots').append(label);
    }); status(text.select);
  } catch (error) { if (seq === loading) status(error.message, true); }
}
function showResult(data, fresh = false) {
  appointment = data; token = data.token || token; $('booking').hidden = true; $('result').hidden = false;
  $('result-title').textContent = data.cancelled ? text.cancelled : (fresh ? text.booked : text.scheduled);
  $('appointment').textContent = data.start ? format(data) : '';
  $('result-note').textContent = fresh ? (data.emailWarning ? text.warning : text.saved) : '';
  $('manage-actions').hidden = !!data.cancelled; $('cancel-confirm').hidden = true;
  if (token) {
    const url = new URL('/prenota/', location.origin); if (language !== 'it') url.searchParams.set('lang', language); url.hash = 'gestisci=' + token;
    $('manage-link').href = url.href; history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  $('result').focus(); status();
}
$('date').addEventListener('change', loadSlots);
form.addEventListener('submit', async e => {
  e.preventDefault(); if (!chosen || submitting || !form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form));
  const input = { date:values.date, time:chosen.time, name:values.name, phone:values.phone, email:values.email, website:values.website, privacy:values.privacy === 'on' };
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(input)))), v => v.toString(16).padStart(2, '0')).join('');
  if (fingerprint !== sentFingerprint) { requestId = crypto.randomUUID(); sentFingerprint = fingerprint; }
  // Keep the ID after a network failure or reload, including failures after Google saved the event.
  try { const stored = JSON.parse(sessionStorage.getItem('bb_pending') || 'null'); if (stored?.fingerprint === fingerprint) requestId = stored.id; sessionStorage.setItem('bb_pending', JSON.stringify({fingerprint, id:requestId})); } catch {}
  submitting = true; $('submit').disabled = true; $('date').disabled = true; form.querySelectorAll('[name=time]').forEach(e=>e.disabled=true); status(text.sending);
  try { const data = await api('create', {...input, requestId}); try { sessionStorage.removeItem('bb_pending'); } catch {} showResult(data, true); }
  catch (error) { if ([409,410].includes(error.status)) { await loadSlots(); requestId = null; sentFingerprint = null; try { sessionStorage.removeItem('bb_pending'); } catch {} } status(error.message, true); }
  finally { submitting = false; $('submit').disabled = false; $('date').disabled = false; form.querySelectorAll('[name=time]').forEach(e=>e.disabled=false); }
});
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('manage-link').href); status(text.copied); } catch { status(text.copyFail); } });
$('cancel').addEventListener('click', () => { $('cancel-confirm').hidden = false; $('cancel-yes').focus(); });
$('cancel-no').addEventListener('click', () => { $('cancel-confirm').hidden = true; $('cancel').focus(); });
$('cancel-yes').addEventListener('click', async () => {
  $('cancel-yes').disabled = true; status(text.sending);
  try { showResult(await api('cancel',{token})); } catch (e) { status(e.message,true); } finally { $('cancel-yes').disabled = false; }
});
$('ics').addEventListener('click', () => {
  const stamp = d => new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Beppe Barber//Prenotazioni//IT','BEGIN:VEVENT','UID:'+token.split('.')[1]+'@beppebarber.com','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(appointment.start),'DTEND:'+stamp(appointment.end),'SUMMARY:Barber Shop Beppe','LOCATION:Piazzale Roma 12 - Garda','DESCRIPTION:Orario della bottega (Europe/Rome): '+format(appointment),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'})), a = document.createElement('a'); a.href = url; a.download = 'beppe-appuntamento.ics'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
});
token = new URLSearchParams(location.hash.slice(1)).get('gestisci');
if (token) { status(text.loading); api('manage',{token}).then(data=>showResult(data)).catch(e=>status(e.message,true)); }
else loadSlots();
