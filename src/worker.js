const ORIGINS = new Set(['https://beppebarber.com', 'https://www.beppebarber.com']);
const ACTIONS = { '/api/booking/slots': 'slots', '/api/booking/create': 'create', '/api/booking/manage': 'manage', '/api/booking/cancel': 'cancel' };
export function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/booking/')) return env.ASSETS.fetch(request);
    const action = ACTIONS[url.pathname];
    if (!action) return json({ error: 'Pagina non trovata.' }, 404);
    if (request.method !== 'POST') return json({ error: 'Metodo non consentito.' }, 405);
    if (!ORIGINS.has(request.headers.get('Origin')) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'Richiesta non consentita.' }, 403);
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Formato non valido.' }, 415);
    if (env.BOOKING_ENABLED !== 'true' || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(env.BOOKING_BRIDGE_URL || '') || (env.BOOKING_BRIDGE_KEY || '').length < 32) return json({ error: 'Le prenotazioni online non sono ancora attive. Riprova più tardi.' }, 503);
    try {
      // Bound the body even for chunked requests. Never accept a timezone from the client.
      const reader = request.body?.getReader();
      if (!reader) return json({ error: 'Dati mancanti.' }, 400);
      let size = 0, chunks = [];
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > 4096) { await reader.cancel(); return json({ error: 'Richiesta troppo grande.' }, 413); }
        chunks.push(value);
      }
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      const input = JSON.parse(new TextDecoder().decode(bytes));
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', encoder.encode(env.BOOKING_BRIDGE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const ipHash = await crypto.subtle.sign('HMAC', key, encoder.encode('ip:' + ip));
      const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
      const payload = JSON.stringify({ action, input, ts: Date.now(), client: hex(ipHash) });
      const signature = hex(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
      const response = await fetch(env.BOOKING_BRIDGE_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ payload, signature }), signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) throw new Error('bridge');
      const result = await response.json();
      if (typeof result.ok !== 'boolean') throw new Error('bridge');
      const status = result.ok ? 200 : ([400, 403, 404, 409, 410, 429, 503].includes(result.status) ? result.status : 503);
      return json(result, status);
    } catch (error) {
      // A timeout may happen after Google saved the event. The client must reuse its request ID.
      return json({ error: error instanceof SyntaxError ? 'Dati non validi.' : 'Risposta non disponibile. Riprova con lo stesso orario: eviteremo duplicati.' }, error instanceof SyntaxError ? 400 : 503);
    }
  }
};
