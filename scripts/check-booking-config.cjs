const fs = require('node:fs');
const config = JSON.parse(fs.readFileSync('booking-config.json', 'utf8'));
if (config.timeZone !== 'Europe/Rome') throw new Error('Il fuso delle prenotazioni deve essere Europe/Rome.');
if (!config.url) {
  if (process.env.BEPPE_PREVIEW !== 'true') throw new Error('Collegamento Calendly non configurato: pubblicazione interrotta.');
} else {
  const url = new URL(config.url);
  if (url.origin !== 'https://calendly.com' || !/^\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname) || url.search || url.hash) throw new Error('URL Calendly non valido.');
}
