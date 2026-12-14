// Deploy as Beppe, execute as owner. Script properties: BRIDGE_KEY (>=32 chars).
// No secrets belong in this file or in GitHub.
const BB = {
  calendar: 'giuseppepozzani001@gmail.com', zone: 'Europe/Rome', duration: 30,
  horizon: 60, leadMinutes: 0, origin: 'https://beppebarber.com',
  closed: [['2027-01-01', '2027-01-07']], periods: [[510, 780], [900, 1200]]
};
function fail(status, message) { const e = new Error(message); e.status = status; throw e; }
function key_() { const key = PropertiesService.getScriptProperties().getProperty('BRIDGE_KEY'); if (!key || key.length < 32) fail(503, 'Servizio non configurato.'); return key; }
function hex_(bytes) { return bytes.map(b => (b & 255).toString(16).padStart(2, '0')).join(''); }
function mac_(message) { return hex_(Utilities.computeHmacSha256Signature(message, key_(), Utilities.Charset.UTF_8)); }
function equal_(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let n = 0; for (let i = 0; i < a.length; i++) n |= a.charCodeAt(i) ^ b.charCodeAt(i); return n === 0; }
function digest_(text) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)); }
function output_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return output_({ ok: false, error: 'Metodo non consentito.' }); }
function doPost(e) {
  let lock;
  try {
    if (!e || !e.postData || e.postData.contents.length > 10000) fail(400, 'Richiesta non valida.');
    const envelope = JSON.parse(e.postData.contents);
    if (typeof envelope.payload !== 'string' || !equal_(mac_('' + envelope.payload), envelope.signature)) fail(403, 'Richiesta non consentita.');
    const p = JSON.parse(envelope.payload);
    if (!Number.isFinite(p.ts) || Math.abs(Date.now() - p.ts) > 120000 || !/^[a-f0-9]{64}$/.test(p.client)) fail(403, 'Richiesta scaduta.');
    if (!['slots', 'create', 'manage', 'cancel'].includes(p.action)) fail(400, 'Azione non valida.');
    // One lock covers every booking and cancellation from this website.
    lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) fail(503, 'Servizio occupato. Riprova tra pochi secondi.');
    rate_(p.client, p.action);
    const cal = CalendarApp.getCalendarById(BB.calendar);
    if (!cal || cal.getTimeZone() !== BB.zone || !cal.isOwnedByMe()) fail(503, 'Configurazione calendario da verificare.');
    const result = p.action === 'slots' ? slots_(cal, p.input) : p.action === 'create' ? create_(cal, p.input) : manage_(cal, p.input, p.action === 'cancel');
    return output_(Object.assign({ ok: true }, result));
  } catch (error) {
    return output_({ ok: false, status: error.status || 503, error: error.status ? error.message : 'Calendario momentaneamente non disponibile. Riprova.' });
  } finally { if (lock) lock.releaseLock(); }
}
function rate_(client, action) {
  const cache = CacheService.getScriptCache(), bucket = Math.floor(Date.now() / 600000);
  const k = 'rate:' + client + ':' + (action === 'create' ? 'write' : 'read') + ':' + bucket;
  const count = Number(cache.get(k) || 0); if (count >= (action === 'create' ? 8 : 180)) fail(429, 'Troppe richieste. Riprova tra qualche minuto.');
  cache.put(k, String(count + 1), 660);
}
function date_(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(400, 'Data non valida.');
  const d = new Date(date + 'T12:00:00Z'); if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== date) fail(400, 'Data non valida.'); return d;
}
function day_(instant) { return Utilities.formatDate(new Date(instant), BB.zone, 'yyyy-MM-dd'); }
function addDays_(date, n) { const d = date_(date); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function local_(date, minutes) {
  // Resolve a wall-clock time in Rome; never parse a date in the runtime's local timezone.
  const base = Date.parse(date + 'T00:00:00Z') + minutes * 60000;
  let instant = base;
  for (let i = 0; i < 3; i++) {
    const z = Utilities.formatDate(new Date(instant), BB.zone, 'Z');
    const offset = (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5))) * (z[0] === '-' ? -1 : 1);
    instant = base - offset * 60000;
  }
  return new Date(instant);
}
function candidates_(date, now) {
  const d = date_(date), today = day_(now);
  if (date < today || date > addDays_(today, BB.horizon) || [0, 1].includes(d.getUTCDay()) || BB.closed.some(r => date >= r[0] && date <= r[1])) return [];
  const slots = [];
  BB.periods.forEach(range => { for (let m = range[0]; m + BB.duration <= range[1]; m += BB.duration) {
    const start = local_(date, m), end = new Date(+start + BB.duration * 60000);
    if (+start <= +now + BB.leadMinutes * 60000) continue;
    slots.push({ time: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), start: start.toISOString(), end: end.toISOString() });
  }});
  return slots;
}
function busy_(event) {
  return event.getTransparency() !== CalendarApp.EventTransparency.TRANSPARENT && event.getMyStatus() !== CalendarApp.GuestStatus.NO;
}
function overlaps_(slot, event) { return Date.parse(slot.start) < +event.getEndTime() && Date.parse(slot.end) > +event.getStartTime(); }
function slots_(cal, input) {
  const now = new Date(), today = day_(now), date = input.date || today;
  date_(date); const slots = candidates_(date, now);
  const events = slots.length ? cal.getEvents(local_(date, 0), local_(addDays_(date, 1), 0)).filter(busy_) : [];
  return { date, today, maxDate: addDays_(today, BB.horizon), timeZone: BB.zone, slots: slots.filter(s => !events.some(e => overlaps_(s, e))) };
}
function token_(event) {
  const text = JSON.stringify({ e: event.getId(), exp: +event.getEndTime() + 7 * 86400000 });
  const data = Utilities.base64EncodeWebSafe(text, Utilities.Charset.UTF_8).replace(/=+$/, '');
  return data + '.' + mac_('manage:' + data);
}
function readToken_(token) {
  if (typeof token !== 'string' || token.length > 1000) fail(403, 'Link non valido.');
  const parts = token.split('.'); if (parts.length !== 2 || !equal_(mac_('manage:' + parts[0]), parts[1])) fail(403, 'Link non valido.');
  const data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
  if (!data.e || !Number.isFinite(data.exp) || data.exp < Date.now()) fail(410, 'Link scaduto. Contatta la bottega.'); return data;
}
function publicEvent_(event) {
  return { start: event.getStartTime().toISOString(), end: event.getEndTime().toISOString(), timeZone: BB.zone, token: token_(event) };
}
function clean_(text, max) { return typeof text === 'string' ? text.trim().replace(/[\r\n<>\x00-\x1f]/g, ' ').slice(0, max) : ''; }
function create_(cal, input) {
  const date = input.date; date_(date);
  const name = clean_(input.name, 100), phone = clean_(input.phone, 30), email = clean_(input.email, 254), id = input.requestId;
  if (!name || !/^[+\d ()-]{6,30}$/.test(phone) || (email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) || !/^[a-f0-9-]{36}$/.test(id || '') || input.privacy !== true || input.website) fail(400, 'Controlla nome, telefono e informativa privacy.');
  const candidate = candidates_(date, new Date()).find(s => s.time === input.time);
  if (!candidate) fail(409, 'Orario non prenotabile. Scegline un altro.');
  const properties = PropertiesService.getScriptProperties(), recordKey = 'r:' + id;
  const fingerprint = digest_(JSON.stringify([date, input.time, name, phone, email]));
  const saved = properties.getProperty(recordKey);
  if (saved) {
    const record = JSON.parse(saved);
    if (record.hash !== fingerprint) fail(409, 'Richiesta già utilizzata. Ricarica la pagina.');
    const event = cal.getEventById(record.event);
    if (!event) fail(410, 'Questa prenotazione è stata cancellata.');
    return Object.assign(publicEvent_(event), { emailWarning: !!record.emailWarning });
  }
  const start = new Date(candidate.start), end = new Date(candidate.end), marker = '[BEPPE-WEB:' + id + ']';
  // Recover a request whose createEvent succeeded before a response/storage failure.
  const events = cal.getEvents(start, end);
  let event = events.find(e => e.getDescription().includes(marker));
  if (!event && events.some(e => busy_(e) && overlaps_(candidate, e))) fail(409, 'Questo orario è appena stato occupato. Scegline un altro.');
  if (!event) {
    const text = 'Prenotazione dal sito · Orario della bottega (Europe/Rome): ' + date + ' ' + input.time + '\nNome: ' + name + '\nTelefono: ' + phone + (email ? '\nEmail: ' + email : '') + '\n' + marker;
    event = cal.createEvent('Barber Shop Beppe (' + name + ')', start, end, { description: text, location: 'Piazzale Roma, 12, 37016 Garda VR, Italia' });
  }
  // Save before optional invitation work, so retrying cannot create another event.
  const record = { hash: fingerprint, event: event.getId(), expires: +end + 7 * 86400000, emailWarning: !!email };
  properties.setProperty(recordKey, JSON.stringify(record));
  const result = publicEvent_(event);
  const manage = BB.origin + '/prenota/#gestisci=' + result.token;
  try {
    event.setDescription(event.getDescription().split('\nGestisci:')[0] + '\nGestisci: ' + manage);
    event.setGuestsCanModify(false); event.setGuestsCanInviteOthers(false);
  } catch (e) { /* The booking and signed management link remain valid. */ }
  // Plain text confirmation always states the shop's time in Rome.
  if (email) {
    try { MailApp.sendEmail({ to: email, subject: 'Beppe · Prenotazione ' + date + ' alle ' + input.time + ' (ora italiana)', body: 'Ciao ' + name + ',\n\nappuntamento confermato da Barber Shop Beppe.\n' + Utilities.formatDate(start, BB.zone, 'dd/MM/yyyy HH:mm') + ' – ' + Utilities.formatDate(end, BB.zone, 'HH:mm') + '\nOrario italiano · Europe/Rome\nPiazzale Roma, 12, Garda\n\nConserva questo link per controllare o cancellare la prenotazione:\n' + manage + '\n\nBeppe Barber Shop' }); record.emailWarning = false; properties.setProperty(recordKey, JSON.stringify(record)); }
    catch (e) { result.emailWarning = true; }
  }
  try { cleanup_(properties); } catch (e) { /* Cleanup can retry on the next request. */ }
  return result;
}
function manage_(cal, input, cancel) {
  const data = readToken_(input.token), event = cal.getEventById(data.e);
  if (!event) return { cancelled: true, timeZone: BB.zone };
  if (!event.getDescription().includes('[BEPPE-WEB:')) fail(403, 'Prenotazione non gestibile da questo link.');
  const result = publicEvent_(event);
  if (cancel) {
    if (+event.getStartTime() <= Date.now()) fail(409, 'Per questo appuntamento contatta la bottega.');
    event.deleteEvent(); result.cancelled = true;
  }
  return result;
}
function cleanup_(properties) {
  const cache = CacheService.getScriptCache(); if (cache.get('cleanup')) return;
  const all = properties.getProperties(); Object.keys(all).filter(k => k.startsWith('r:')).forEach(k => { if (JSON.parse(all[k]).expires < Date.now()) properties.deleteProperty(k); });
  cache.put('cleanup', '1', 21600);
}
