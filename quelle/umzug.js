/* Umzug auf die eigene Adresse. Browser speichern je Adresse getrennt, deshalb reist ein Gastspielstand im Teil hinter # mit.
   Dieser Teil bleibt im Browser und wird an keinen Server geschickt. */
(() => {
  const ALT = 'kronfeste.pages.dev', NEU = 'https://kronfeste.vui.cool/', G = 'kronfeste_gast', S = 'kronfeste1_*gast', K = 'kronfeste_sitzung', V = 'kronfeste_version';
  const pack = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), aus = t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
  const ls = localStorage;
  try {
    if (location.hostname === ALT) {
      const sitzung = JSON.parse(ls.getItem(K) || 'null'), o = { v: ls.getItem(V) || '' }, los = () => location.replace(NEU + '#umzug=' + pack(o));
      if (sitzung && sitzung.nick) {
        /* Mit Konto erst gehen, wenn der letzte Stand sicher auf dem Server liegt. Die Anmeldung reist als Einmalcode mit, der eine Minute gilt */
        o.n = sitzung.nick; let laeuft = false;
        const C = window.KF_CONFIG, t = setInterval(async () => {
          if (laeuft || typeof CL === 'undefined' || !CL.ready || CL.dirty || CL.busy || window.G) return; laeuft = true;
          try {
            const r = await fetch(C.url + '/rest/v1/rpc/kf_umzug', { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: sitzung.token }) });
            if (!r.ok) throw 0; const d = await r.json(); if (window.G || CL.dirty) { laeuft = false; return; }
            if (d.code) o.c = d.code; clearInterval(t); los();
          } catch (e) { setTimeout(() => { laeuft = false; }, 15000); }
        }, 500);
      } else { if (ls.getItem(G) === '1' && ls.getItem(S)) o.s = JSON.parse(ls.getItem(S)); if (o.s) los(); else location.replace(NEU); }
    } else if (location.hash.startsWith('#umzug=')) {
      const h = location.hash.slice(7); history.replaceState(null, '', location.pathname);
      if (h.length < 12000 && !ls.getItem(K) && !ls.getItem(S)) {
        const o = aus(h);
        if (/^\d+\.\d+\.\d+$/.test(o.v)) ls.setItem(V, o.v);
        if (o.s && typeof o.s === 'object' && !Array.isArray(o.s)) { ls.setItem(S, JSON.stringify(o.s)); ls.setItem(G, '1'); window.KF_UMZUG = {}; }
        else if (/^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$/.test(o.n)) window.KF_UMZUG = { nick: o.n, code: /^[0-9a-f]{64}$/.test(o.c) ? o.c : '' };
      }
    }
  } catch (e) {}
})();
