/* Zweite Datensicherung: holt jede Nacht die Sicherung aus der Datenbank, verschlüsselt sie und legt sie 14 Tage ab.
   Das Geheimnis PASSWORT trägt der Betreiber selbst in Cloudflare ein. Daraus entstehen der Schlüssel und der Zugang. */
const E = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
async function bits(passwort, salz, zweck) {
  const k = await crypto.subtle.importKey('raw', E.encode(passwort), 'HKDF', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: salz, info: E.encode(zweck) }, k, 256);
}
const stark = p => typeof p === 'string' && p.length >= 24;
const zugang = async p => hex(await bits(p, E.encode('kronfeste'), 'zugang'));
async function sichern(env) {
  if (!stark(env.PASSWORT)) throw new Error('PASSWORT fehlt oder ist kürzer als 24 Zeichen');
  const r = await fetch(env.DB_URL + '/rest/v1/rpc/kf_sicherung', { method: 'POST', headers: { apikey: env.DB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_zugang: await zugang(env.PASSWORT) }) });
  const d = r.ok ? await r.json() : null;
  if (!d || d.fehler || !d.daten) throw new Error('Keine Sicherung erhalten: ' + (d && d.fehler || r.status));
  const klar = new Uint8Array(await new Response(new Response(JSON.stringify(d)).body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey('raw', await bits(env.PASSWORT, salz, 'sicherung'), 'AES-GCM', false, ['encrypt']);
  const g = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, klar)), alles = new Uint8Array(28 + g.length);
  alles.set(salz); alles.set(iv, 16); alles.set(g, 28);
  await env.SICHERUNG.put('sicherung-' + d.tag, 'KF1.' + b64(alles), { expirationTtl: 14 * 86400, metadata: { am: new Date().toISOString(), spieler: d.spieler } });
  return d.tag;
}
export default {
  async scheduled(ereignis, env) { await sichern(env); },
  /* Nur für die Einrichtung erreichbar, danach wird die Adresse abgeschaltet */
  async fetch(anfrage, env) {
    const pfad = new URL(anfrage.url).pathname;
    if (pfad === '/abdruck') return new Response(stark(env.PASSWORT) ? hex(await crypto.subtle.digest('SHA-256', E.encode(await zugang(env.PASSWORT)))) : 'PASSWORT fehlt oder ist zu kurz');
    if (pfad === '/probe' && anfrage.method === 'POST') { try { return new Response('Gesichert: ' + await sichern(env)); } catch (e) { return new Response(e.message, { status: 500 }); } }
    return new Response('Nicht gefunden', { status: 404 });
  }
};
