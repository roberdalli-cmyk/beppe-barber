(function () {
  'use strict';
  var consentKey = 'bb_external_v2', configPromise, widgetPromise;
  var lang = document.documentElement.lang.slice(0, 2);
  var words = {
    it: { loading: 'Caricamento delle disponibilità…', error: 'Le prenotazioni non sono momentaneamente disponibili.', retry: 'Riprova', external: 'Apri Calendly', demo: 'DEMO · Anteprima delle prenotazioni Calendly. Gli eventuali appuntamenti di prova vengono registrati nel calendario reale di Beppe.' },
    en: { loading: 'Loading available times…', error: 'Online booking is temporarily unavailable.', retry: 'Try again', external: 'Open Calendly', demo: 'DEMO · Calendly booking preview. Any test appointments will be saved in Beppe’s real calendar.' },
    de: { loading: 'Freie Termine werden geladen…', error: 'Die Online-Buchung ist vorübergehend nicht verfügbar.', retry: 'Erneut versuchen', external: 'Calendly öffnen', demo: 'DEMO · Vorschau der Calendly-Buchung. Testtermine werden im echten Kalender von Beppe gespeichert.' }
  }[lang] || { loading: 'Loading…', error: 'Booking unavailable.', retry: 'Retry', external: 'Open Calendly', demo: 'DEMO · Test appointments are saved in Beppe’s real calendar.' };
  function config() {
    if (!configPromise) configPromise = fetch('/booking-config.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('config'); return r.json();
    }).then(function (c) {
      if (c.timeZone !== 'Europe/Rome') throw new Error('zone');
      if (c.url) { var u = new URL(c.url); if (u.origin !== 'https://calendly.com' || !/^\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/?$/.test(u.pathname) || u.search || u.hash) throw new Error('url'); }
      return c;
    }).catch(function (e) { configPromise = null; throw e; });
    return configPromise;
  }
  function widget() {
    if (window.Calendly) return Promise.resolve();
    if (!widgetPromise) widgetPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script'); script.src = 'https://assets.calendly.com/assets/external/widget.js'; script.async = true;
      script.onload = function () { if (window.Calendly) resolve(); else reject(new Error('widget')); };
      script.onerror = function () { script.remove(); widgetPromise = null; reject(new Error('widget')); }; document.head.appendChild(script);
    });
    return widgetPromise;
  }
  function mount(gate) {
    if (gate.dataset.loading === '1' || gate.dataset.loaded === '1') return;
    gate.dataset.loading = '1';
    var status = document.createElement('p'); status.role = 'status'; status.textContent = words.loading; gate.replaceChildren(status);
    config().then(function (c) {
      if (!c.url) throw new Error('inactive');
      return widget().then(function () {
        var host = document.createElement('div'); host.style.minWidth = '320px'; host.style.height = '850px'; host.style.background = '#fff';
        var u = new URL(c.url); u.searchParams.set('locale', lang); u.searchParams.set('hide_event_type_details', '1');
        // The timezone is locked in Calendly itself, rather than relying on a URL parameter.
        gate.replaceChildren(host); gate.style.display = 'block'; gate.style.padding = '0'; gate.style.background = '#fff';
        window.Calendly.initInlineWidget({ url: u.href, parentElement: host, resize: true });
        gate.dataset.loaded = '1';
        var direct = document.createElement('a'); direct.href = c.url; direct.target = '_blank'; direct.rel = 'noopener noreferrer'; direct.textContent = words.external; direct.style.cssText = 'display:block;padding:12px;text-align:center;color:#5f431f'; gate.appendChild(direct);
      });
    }).catch(function () {
      status.textContent = words.error;
      var retry = document.createElement('button'); retry.type = 'button'; retry.className = 'btn btn-brass'; retry.textContent = words.retry;
      retry.onclick = function () { mount(gate); }; gate.replaceChildren(status, retry);
    }).finally(function () { gate.dataset.loading = '0'; });
  }
  function start() {
    config().then(function (c) {
      if (c.preview) {
        var banner = document.createElement('div'); banner.className = 'booking-demo-banner'; banner.textContent = words.demo;
        banner.style.cssText = 'padding:13px 22px;background:#ffe5a7;color:#332710;text-align:center;font:600 13px/1.5 Arial,sans-serif;position:relative;z-index:90'; document.body.prepend(banner);
      }
    }).catch(function () {});
    if (document.body.dataset.bookingPage === 'true') {
      document.querySelectorAll('[data-provider="calendly"]').forEach(function (gate) {
        var button = gate.querySelector('[data-load]');
        if (button) button.onclick = function () { try { localStorage.setItem('bb_calendly_ok', '1'); } catch (e) {} mount(gate); };
        try { if (localStorage.getItem(consentKey) === '1' || localStorage.getItem('bb_calendly_ok') === '1') mount(gate); } catch (e) {}
      });
    }
  }
  window.BBBookings = { mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
