/* Kronfeste online: Anmeldung, Spielstand und Highscore über Supabase */
(() => {
  const C = window.KF_CONFIG || {}, SK = 'kronfeste_sitzung', D = i => document.getElementById(i);
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(SK)); } catch (e) {}
  const MSG = { nick: 'Der Nickname braucht 3 bis 16 Zeichen: Buchstaben, Ziffern, _ oder -.', verboten: 'Dieser Nickname ist nicht erlaubt.', passwort: 'Das Passwort braucht 8 bis 72 Zeichen und darf nicht dein Nickname sein.',
    vergeben: 'Dieser Nickname ist schon vergeben.', falsch: 'Nickname oder Passwort stimmt nicht.', gesperrt: 'Zu viele Versuche. Bitte in 15 Minuten nochmal.', voll: 'Gerade melden sich sehr viele an. Bitte später nochmal.', code: 'Nickname oder Wiederherstellungscode stimmt nicht.', netz: 'Keine Verbindung zum Server.' };
  async function rpc(fn, body) {
    if (!C.url || !C.key) throw new Error('config');
    const r = await fetch(C.url.replace(/\/$/, '') + '/rest/v1/rpc/kf_' + fn, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('http ' + r.status);
    const d = await r.json();
    if (d && d.fehler === 'sitzung') { drop(); location.reload(); }
    return d;
  }
  function drop() { try { localStorage.removeItem(SK); if (sess) { localStorage.removeItem('kronfeste1_' + sess.nick.toLowerCase()); localStorage.removeItem('kronfeste_offen_' + sess.nick.toLowerCase()); } } catch (e) {} }
  /* Neuer Nickname, auch wenn er auf einem anderen Gerät geändert wurde: Spielstand im Browser mitnehmen */
  function umziehen(neu) {
    const a = sess.nick.toLowerCase(), b = neu.toLowerCase();
    try {
      if (a !== b) for (const k of ['kronfeste1_', 'kronfeste_offen_']) { const v = localStorage.getItem(k + a); if (v !== null) localStorage.setItem(k + b, v); }
      localStorage.setItem(SK, JSON.stringify({ token: sess.token, nick: neu })); if (JSON.parse(localStorage.getItem(SK)).nick !== neu) return false;
      if (a !== b) for (const k of ['kronfeste1_', 'kronfeste_offen_']) localStorage.removeItem(k + a);
      return true;
    } catch (e) { return false; }
  }
  const T = () => ({ p_token: sess && sess.token });
  let gast = false; try { gast = !sess && localStorage.getItem('kronfeste_gast') === '1'; } catch (e) {}
  /* Die letzten technischen Fehler für eine Fehlermeldung merken, sie bleiben bis dahin im Browser */
  const FEHLER = [], merk = m => { FEHLER.push(String(m).slice(0, 160)); if (FEHLER.length > 3) FEHLER.shift(); };
  addEventListener('error', e => merk(e.message + ' (' + e.lineno + ':' + e.colno + ')')); addEventListener('unhandledrejection', e => merk(e.reason && e.reason.message || e.reason));
  const KF = window.KF = {
    nick: sess ? sess.nick : '', gast,
    doc: {
      async get() { const d = await rpc('laden', T()); if (d.fehler) throw d; if (d.nick && d.nick !== KF.nick && umziehen(d.nick)) { location.reload(); await new Promise(() => {}); } KF.nachricht = d.nachricht || ''; return { exists: !!d.stand, data: () => d.stand }; },
      async set(v) { await KF.nachtragen(); const d = await rpc('speichern', { ...T(), p_stand: v }); if (d.nachricht) KF.nachricht = d.nachricht; if (d.fehler) throw d; return d; }
    },
    nachricht: '', gelesen() { KF.nachricht = ''; rpc('gelesen', T()).catch(() => {}); },
    tagHolen: () => rpc('tag', T()), turmVersuch: d => rpc('turmversuch', { ...T(), p_tag: d }), aushang: () => rpc('aushang', {}), dank: () => rpc('dank', {}),
    tagStart: () => rpc('start', { ...T(), p_art: 'tag' }),
    duell: (was, b) => rpc('duell' + was, { p_token: sess && sess.token || null, p_gast: KF.nick ? null : duellGast(), ...b }),
    duellNeu: r => rpc('duell', { ...T(), p_regel: r }), duelle: g => rpc('duelle', { ...T(), p_gesehen: g }),
    async duellEnde(g, t) {
      await Promise.race([g.kette, new Promise(r => setTimeout(r, 4000))]);
      for (let i = 0; i < 3; i++) { try { return await rpc('duellende', { p_lauf: g.tag.lauf, p_sek: t, p_kills: g.kills }); } catch (e) { await new Promise(r => setTimeout(r, 1500)); } }
      return { fehler: 'netz' };
    },
    erfolge: () => rpc('erfolge', T()), lieblinge: k => rpc('lieblinge', { ...T(), p_ks: k }),
    pruefungHolen: () => rpc('pruefung', T()),
    pruefungStart: () => rpc('start', { ...T(), p_art: 'pruefung' }),
    async turm(weg, ts) {
      if (!KF.nick) return 'Für die Rangliste brauchst du ein Konto.';
      try { weg = weg.slice(); const v = ts.v, s = Math.ceil(ts.s); await Promise.race([ts.k, new Promise(r => setTimeout(r, 4000))]); const d = await rpc('turm', { ...T(), p_tag: ts.d, p_zuege: weg, p_versuche: Math.max(v, 1), p_sek: s }); return d.fehler ? d.fehler === 'vorbei' ? 'Inzwischen gibt es einen neuen Tagesturm, dieser zählt nicht mehr.' : 'Die Lösung wurde nicht gewertet.' : (d.neu ? 'Damit bist du heute auf ' : 'Dein bestes Ergebnis bleibt auf ') + 'Platz ' + d.platz + '.'; } catch (e) { return 'Keine Verbindung, das Ergebnis wurde nicht übertragen.'; }
    },
    /* Jede Schlacht beim Server an- und abmelden. Was ohne Verbindung nicht klappt, wird vor dem nächsten Speichern nachgereicht */
    offen: (() => { try { const q = JSON.parse(localStorage.getItem('kronfeste_offen_' + sess.nick.toLowerCase())); return Array.isArray(q) ? q.slice(0, 25) : []; } catch (e) { return []; } })(),
    merkeOffen() { try { localStorage.setItem('kronfeste_offen_' + KF.nick.toLowerCase(), JSON.stringify(KF.offen.map(({ g, s, t, id, d }) => ({ g, s, t, id, d })))); } catch (e) {} },
    schlacht(g) { if (KF.nick) g.sid = rpc('angriff', { ...T(), p_gebiet: g.mode === 'level' ? g.L : 0 }).then(d => d.id || null).catch(() => null); },
    vorbei(g) { if (!KF.nick) return; const x = { g: g.mode === 'level' ? g.L : 0, s: g.over > 0, t: Math.floor(g.t), id: null, d: { p_kills: g.kills, p_boss: g.bk, p_held: g.hero, p_bogen: g.w } }; x.w = Promise.race([Promise.resolve(g.sid), new Promise(r => setTimeout(r, 4000))]).then(id => { x.id = id || null; KF.merkeOffen(); }); KF.offen.push(x); if (KF.offen.length > 25) KF.offen.shift(); KF.merkeOffen(); },
    async nachtragen() {
      while (KF.offen.length) {
        const x = KF.offen[0]; if (x.w) await x.w;
        const d = x.id ? await rpc('angriffende', { ...T(), p_id: x.id, p_sieg: x.s, p_sek: x.t, ...x.d }) : await rpc('nachreichen', { ...T(), p_gebiet: x.g, p_sieg: x.s, p_sek: x.t, ...x.d });
        if (d.fehler === 'unbekannt' && x.id) { x.id = null; x.w = null; continue; }
        KF.offen.shift(); KF.merkeOffen();
      }
    },
    begin(g) { if (!KF.nick && !(g.tag && g.tag.duell)) return; if (g.tag) { g.lauf = Promise.resolve(g.tag.lauf); g.puls = 0; g.kette = g.lauf; return; } g.lauf = rpc('start', T()).then(d => d.lauf).catch(() => null); g.puls = 0; g.kette = g.lauf; },
    tick(g) {
      if (!g.lauf) return;
      const p = Math.floor(g.t / 15); if (p <= g.puls || g.over) return; g.puls = p;
      const b = { p_sek: Math.floor(g.t), p_kills: g.kills, p_n: g.n };
      g.kette = g.kette.then(() => g.lauf).then(id => id && rpc(g.tag && g.tag.duell ? 'duellpuls' : 'puls', { ...(g.tag && g.tag.duell ? {} : T()), p_lauf: id, ...b })).catch(() => {});
    },
    async end(g, t) {
      if (KF.gast && g.tag) return 'Für die Rangliste brauchst du ein Konto.';
      if (KF.gast) {
        try { const p = 1 + (await rpc('rangliste', { p_token: null, p_art: 'gesamt' })).liste.filter(x => x.rekord >= t).length; return p <= 100 ? 'Damit wärst du im Highscore auf Platz ' + p + '. Dafür brauchst du ein Konto.' : ''; } catch (e) { return ''; }
      }
      await Promise.race([g.kette, new Promise(r => setTimeout(r, 4000))]);
      const id = await g.lauf; if (!id) return 'Ohne Verbindung gestartet, zählt nicht für den Highscore.';
      for (let i = 0; i < 3; i++) {
        try { const d = await rpc('ende', { ...T(), p_lauf: id, p_sek: t, p_kills: g.kills }); if (g.tag && g.tag.woche) return d.fehler ? d.fehler === 'vorbei' ? 'Die Woche ist um, das Ergebnis zählt nicht mehr.' : 'Das Ergebnis wurde nicht gewertet.' : (d.neu ? 'Damit bist du diese Woche auf ' : 'Dein bester Lauf bleibt auf ') + 'Platz ' + d.platz + '.'; if (g.tag) return d.fehler ? d.fehler === 'vorbei' ? 'Der Tag ist um, das Ergebnis zählt nicht mehr.' : 'Das Ergebnis wurde nicht gewertet.' : (d.neu ? 'Damit bist du heute auf ' : 'Dein bestes Ergebnis bleibt auf ') + 'Platz ' + d.platz + '.'; return d.fehler ? 'Der Highscore wurde nicht gewertet.' : (d.neu ? 'Neu im Highscore, ' : 'Im Highscore bleibst du auf ') + 'Platz ' + d.platz + '. Diese Woche Platz ' + d.woche + '.'; }
        catch (e) { await new Promise(r => setTimeout(r, 1500)); }
      }
      return 'Keine Verbindung, der Highscore wurde nicht übertragen.';
    },
    /* Neue Fassung erkennen: version.js vom Server mit der geladenen vergleichen */
    neu: '', muss: false, zuletzt: 0,
    zeige(offline) {
      const t = 'Version ' + KF_VERSION + (KF.neu ? ', nicht mehr aktuell' : offline ? ', gerade nicht prüfbar' : ', aktuell');
      D('ver').textContent = t; D('upd').hidden = !KF.neu; D('upd').textContent = 'Neue Version ' + KF.neu + ' laden';
    },
    async pruefen(sofort) {
      if (!sofort && Date.now() - KF.zuletzt < 60000) return; KF.zuletzt = Date.now();
      try {
        const s = await (await fetch('version.js', { cache: 'no-store' })).text(), v = /KF_VERSION = '([\d.]+)'/.exec(s)[1], m = /KF_MIN = '([\d.]+)'/.exec(s)[1];
        const alt = (a, b) => { a = a.split('.').map(Number); b = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
        KF.neu = alt(KF_VERSION, v) ? v : ''; KF.muss = alt(KF_VERSION, m); KF.zeige();
      } catch (e) { KF.zeige(true); }
    },
    async laden() { D('upd').textContent = 'Wird geladen …'; for (let i = 0; i < 20 && CL.ready && (CL.dirty || CL.busy); i++) await new Promise(r => setTimeout(r, 200)); location.reload(); },
    profil() {
      D('pnick').textContent = KF.nick || 'Gast'; D('kbtn').hidden = D('weg').hidden = !KF.nick; for (const i of ['nneu', 'pwneu', 'cneu']) D(i).setAttribute('aria-expanded', false); D('anlegen').hidden = !!KF.nick; for (const i of ['cf', 'pwf', 'nf', 'del', 'del1']) D(i).hidden = true; D('datm').textContent = D('nmsg').textContent = '';
      const n = stufe(), p = ruhm(), a = RANK[n], b = RANK[n + 1]; D('pgross').src = portrait(n); D('pgross').alt = 'Porträt: ' + a[1]; D('prang').textContent = a[1];
      D('pbar').firstChild.style.width = (b ? (p - a[0]) / (b[0] - a[0]) * 100 : 100) + '%'; D('pweiter').textContent = b ? 'Noch ' + (b[0] - p) + ' Ruhm bis ' + b[1] + '. Jedes Gebiet und jeder Stern bringt 1 Ruhm.' : 'Höchster Rang erreicht. ' + p + ' Ruhm gesammelt.';
      D('konto').textContent = (S.L - 1) + (S.L === 2 ? ' Gebiet' : ' Gebiete') + ', ' + allStars() + ' Sterne' + (S.best ? ', Rekord ' + S.best + '\u00a0s' : '') + (KF.nick ? '' : '. Dein Spielstand liegt nur in diesem Browser.');
      D('peier').textContent = S.eg.length ? 'Gefundene Easter Eggs: ' + S.eg.length : 'Noch kein Easter Egg gefunden. Schau dich in deiner Burg um!';
      D('profil').hidden = false;
    },
    melden() { D('meld').hidden = false; D('mdank').checked = false; D('mdankl').hidden = !KF.nick; D('mmsg').textContent = ''; D('msend').hidden = false; D('mtext').disabled = D('mdank').disabled = false; D('minfo').textContent = 'Mitgeschickt werden Zeitpunkt, Spielversion, Gebiet, was du gerade gespielt hast, Browser, Betriebssystem, Bildschirmgröße und technische Fehler des Spiels' + (KF.nick ? ' sowie dein Nickname' : '') + '. Bitte keine Passwörter hineinschreiben.'; D('mtext').focus(); },
    lage() { return ['v' + KF_VERSION, 'Gebiet ' + S.L, G ? (G.mode === 'level' ? 'Angriff ' + G.L : 'Belagerung') + ' ' + Math.floor(G.t) + ' s' : 'Burg', innerWidth + 'x' + innerHeight, navigator.userAgent.slice(0, 200)].concat(FEHLER).join(' | ').slice(0, 800); },
    async board(art) {
      const TABS = { gesamt: 'tg', woche: 'tw', pruefung: 'tp', turm: 'tt', schlacht: 'ts' }, pr = art === 'pruefung', tages = pr || art === 'turm' || art === 'schlacht'; D('pspiel').hidden = !pr; for (const k in TABS) D(TABS[k]).className = k === art ? 'main' : ''; KF.tab = art;
      D('thr').textContent = ''; for (const x of ['Platz', 'Spieler'].concat(art === 'turm' ? ['Züge', 'Kraft'] : pr || art === 'schlacht' ? ['Zeit', 'Besiegt'] : ['Zeit', 'Gebiete', 'Sterne'])) { const th = document.createElement('th'); th.textContent = x; D('thr').append(th); }
      D('board').hidden = false; D('hub').hidden = true; D('bi').textContent = 'Wird geladen …'; D('rows').textContent = '';
      try {
        const A = await rpc('rangliste', { ...T(), p_art: art }); let L = A.liste; if (tages) L = L.filter(x => x.wert); if (KF.tab !== art) return; D('rows').textContent = '';
        for (const p of L) {
          const tr = document.createElement('tr'); tr.className = (p.ich ? 'ich' : '') + (p.platz < 4 ? ' p' + p.platz : '');
          for (const v of tages ? [p.platz, p.nick, art === 'turm' ? p.wert : p.wert + ' s', num(p.neben)] : [p.platz, p.nick, p.rekord ? p.rekord + ' s' : '–', p.gebiete, '★ ' + (p.sterne || 0)]) { const td = document.createElement('td'); if (v === p.nick) { const k = document.createElement('button'), t = document.createElement('span'); k.className = 'wer'; k.setAttribute('aria-label', 'Spielerkarte von ' + v); if (p.gebiete !== undefined) { const m = new Image(); m.src = portrait(stufe(p.gebiete + (p.sterne || 0))); m.alt = ''; k.append(m); } t.textContent = v; k.append(t); if (p.krone) { const c = document.createElement('i'); c.className = 'krone'; c.title = 'Sieger der letzten Wochenprüfung'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', c.title); k.append(c); } if (v.length > 11) td.className = 'lang'; k.onclick = () => KF.karte(v, p.ich); td.append(k); if (art === 'turm') { const m = document.createElement('small'); m.textContent = p.versuche ? versuche(p.versuche) + (p.dauer ? ', ' + minuten(p.dauer) : '') : '–'; td.append(m); } } else td.textContent = v; tr.append(td); }
          D('rows').append(tr);
        }
        if (pr) { const w = wochenPlan(A.regel); D('bi').textContent = w.n + ' mit ' + HERO[w.hero].n + '. Gleiche Burg für alle, endet Sonntag um Mitternacht.' + (L.length ? '' : ' Noch niemand dabei. Hol dir den ersten Platz!'); return; }
        D('bi').textContent = tages ? (L.length ? (art === 'turm' ? 'Wenigste Züge zuerst, dann Kraft, Versuche und Spielzeit. Wer ganz gleichauf ist, teilt sich den Platz.' : 'Tagesschlacht, neu um Mitternacht') : 'Heute noch niemand. Hol dir den ersten Platz!') : L.length ? (art === 'woche' ? 'Bester Lauf dieser Woche, neu ab Montag' : 'Gereiht nach der Zeit in der Belagerung') : art === 'woche' ? 'Diese Woche noch niemand. Hol dir den ersten Platz!' : 'Noch niemand dabei. Hol dir den ersten Platz!';
      } catch (e) { D('bi').textContent = MSG.netz; }
    },
    /* Spielerkarte: öffentliche Werte eines Spielers neben den eigenen, der bessere ist golden */
    async karte(nick, ich) {
      D('skname').textContent = nick; D('skrang').textContent = 'Wird geladen …'; D('skbild').style.visibility = 'hidden'; D('sktab').textContent = ''; D('skheld').textContent = D('skabz').textContent = ''; D('skarte').hidden = false; D('skzu').focus();
      try {
        const d = await rpc('karte', { p_nick: nick }); if (D('skname').textContent !== nick) return; if (d.fehler) { D('skrang').textContent = 'Dieser Spieler ist nicht mehr dabei.'; return; }
        const p = d.gebiete + d.sterne, n = stufe(p); D('skbild').src = portrait(n); D('skbild').alt = 'Porträt: ' + RANK[n][1]; D('skbild').style.visibility = ''; D('skrang').textContent = RANK[n][1] + ', ' + num(p) + ' Ruhm';
        const Z = [['Rekord', d.rekord, KF.nick ? S.best : 0, ' s'], ['Gebiete', d.gebiete, S.L - 1], ['Sterne', d.sterne, allStars()]].concat(['burg', 'kas', 'schm', 'sch', 'mine', 'held'].map(k => [BLD[k].n, d.b[k], S.b[k]]), [['Heldentürme', d.turm, S.tu - 1], ['Erfolge', d.erfolge, Object.keys(S.er).length], ['Easter Eggs', d.eier || 0, S.eg.length]]);
        const zeile = (a, t) => { const tr = document.createElement('tr'); a.forEach(([x, c], i) => { const e = document.createElement(t || (i ? 'td' : 'th')); e.textContent = x; if (c) e.className = c; tr.append(e); }); D('sktab').append(tr); };
        if (!ich) zeile([[''], [nick, 'wn' + (nick.length > 14 ? ' sehrlang' : nick.length > 11 ? ' lang' : '')], ['Du']], 'th');
        for (const [t, a, b, e = ''] of Z) { const f = x => x ? num(x) + e : '–'; zeile(ich ? [[t], [f(a)]] : [[t], [f(a), a > b ? 'top' : ''], [f(b), b > a ? 'top' : '']]); }
        D('skheld').textContent = [d.held >= 0 && HERO[d.held] ? 'Lieblingsheld: ' + HERO[d.held].n : '', d.siege ? 'Wochensiege: ' + d.siege : '', d.tage ? 'Tagessiege: ' + d.tage : '', d.duelle ? 'Gewonnene Duelle: ' + d.duelle : ''].filter(Boolean).join('. ');
        for (const k of d.abzeichen || []) if (EINFO[k]) { const e = document.createElement('span'); e.innerHTML = abzeichen(k); e.append(EINFO[k][0]); D('skabz').append(e); }
      } catch (e) { D('skrang').textContent = MSG.netz; }
    }
  };
  /* Am Computer gleich lostippen, am Handy würde sonst die Tastatur aufspringen */
  const tippen = () => { if (matchMedia('(hover:hover) and (pointer:fine)').matches) D('nick').focus(); };
  addEventListener('DOMContentLoaded', () => {
    D('prof').onclick = KF.profil; D('przu').onclick = () => { D('profil').hidden = true; }; D('profil').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') D('profil').hidden = true; });
    D('skzu').onclick = () => { D('skarte').hidden = true; }; D('skarte').onclick = e => { if (e.target === D('skarte')) D('skarte').hidden = true; }; D('skarte').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') D('skarte').hidden = true; });
    D('mzu').onclick = () => { D('meld').hidden = true; }; D('meld').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') D('meld').hidden = true; });
    D('mform').onsubmit = async e => {
      e.preventDefault(); const t = D('mtext').value.trim(); if (t.length < 10) { D('mmsg').textContent = 'Bitte schreib noch ein paar Worte mehr.'; return; }
      D('msend').disabled = true; D('mmsg').textContent = 'Wird gesendet …';
      try { const d = await rpc('melden', { ...T(), p_text: t, p_info: KF.lage(), p_dank: !!KF.nick && D('mdank').checked }); if (d.fehler) D('mmsg').textContent = d.fehler === 'oft' ? 'Gerade sind schon viele Nachrichten eingegangen. Bitte später nochmal.' : 'Dein Text ist zu kurz oder zu lang.'; else { D('mmsg').textContent = 'Danke! Dein Feedback ist angekommen.'; D('mtext').value = ''; D('mtext').disabled = D('mdank').disabled = true; D('msend').hidden = true; } }
      catch (x) { D('mmsg').textContent = MSG.netz + ' Dein Text bleibt hier stehen.'; }
      D('msend').disabled = false;
    };
    D('score').onclick = () => KF.board('gesamt'); D('tg').onclick = () => KF.board('gesamt'); D('tw').onclick = () => KF.board('woche'); D('tt').onclick = () => KF.board('turm'); D('ts').onclick = () => KF.board('schlacht'); D('tp').onclick = () => KF.board('pruefung'); D('pspiel').onclick = () => { D('board').hidden = true; heim(); pruefung(); };
    D('upd').onclick = KF.laden; KF.zeige(); KF.pruefen(true); setInterval(() => KF.pruefen(), 300000);
    const zeigCode = (c, f) => { D('codebox').hidden = false; D('codetxt').textContent = c; D('codeok').onclick = () => { D('codebox').hidden = true; f(); }; };
    D('codecp').onclick = async () => { try { await navigator.clipboard.writeText(D('codetxt').textContent); D('codecp').textContent = 'Kopiert'; } catch (e) { D('codecp').textContent = 'Bitte abschreiben'; } };
    const FORM = { nneu: ['nf', 'nn'], pwneu: ['pwf', 'pa'], cneu: ['cf', 'cpw'] };
    for (const k in FORM) D(k).onclick = () => { const auf = D(FORM[k][0]).hidden; for (const i in FORM) { D(FORM[i][0]).hidden = !(auf && i === k); D(i).setAttribute('aria-expanded', auf && i === k); } if (auf) { D(FORM[k][1]).focus({ preventScroll: true }); D(FORM[k][0]).scrollIntoView({ block: 'center' }); } };
    D('cf').onsubmit = async e => { e.preventDefault(); try { const d = await rpc('code', { ...T(), p_pw: D('cpw').value }); D('cpw').value = ''; if (d.fehler) { D('cmsg').textContent = d.fehler === 'falsch' ? 'Das Passwort stimmt nicht.' : MSG[d.fehler]; return; } D('cmsg').textContent = ''; D('cf').hidden = true; zeigCode(d.code, () => {}); } catch (x) { D('cmsg').textContent = MSG.netz; } };
    D('bback').onclick = () => { D('board').hidden = true; D('hub').hidden = false; };
    D('raus').onclick = async () => { D('raus').disabled = true; try { await CL.doc.set(JSON.parse(JSON.stringify(S))).catch(e => { if (!e || e.fehler !== 'veraltet') throw e; }); await rpc('abmelden', T()); } catch (e) { D('raus').disabled = false; D('konto').textContent = 'Abmelden braucht eine Verbindung, damit dein Spielstand sicher ist.'; return; } drop(); location.reload(); };
    /* Löschen in zwei Schritten: erst nachfragen, dann Wort und Passwort verlangen */
    const wort = () => D('dwort').value.trim().normalize('NFC').toUpperCase() === 'LÖSCHEN', leer = () => { D('del').hidden = D('del1').hidden = true; D('dwort').value = D('dpw').value = D('dmsg').textContent = ''; D('dok').disabled = true; };
    D('weg').onclick = () => { const zu = D('del').hidden && D('del1').hidden; leer(); if (zu) { D('del1').hidden = false; D('dnein').scrollIntoView({ block: 'nearest' }); } };
    D('dnein').onclick = D('dnein2').onclick = leer; D('dja').onclick = () => { leer(); D('del').hidden = false; D('dwort').focus(); };
    D('dwort').oninput = () => { D('dok').disabled = !wort(); };
    D('del').onsubmit = async e => { e.preventDefault(); if (!wort()) return; if (!D('dpw').value) { D('dmsg').textContent = 'Bitte gib auch dein Passwort ein.'; return; } try { const d = await rpc('loeschen', { ...T(), p_pw: D('dpw').value }); if (d.fehler) { D('dmsg').textContent = d.fehler === 'falsch' ? 'Das Passwort stimmt nicht.' : MSG[d.fehler]; return; } drop(); location.reload(); } catch (x) { D('dmsg').textContent = MSG.netz; } };
    D('nf').onsubmit = async e => {
      e.preventDefault(); const n = D('nn').value.trim(); if (!/^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$/.test(n)) { D('nmsg').textContent = MSG.nick; return; }
      D('nmsg').textContent = 'Einen Moment …';
      try {
        await CL.doc.set(JSON.parse(JSON.stringify(S))).catch(() => {});
        const d = await rpc('umbenennen', { ...T(), p_pw: D('npw').value, p_neu: n });
        if (d.fehler) { D('nmsg').textContent = d.fehler === 'warten' ? 'Das geht erst wieder ab ' + new Date(d.ab).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : { pw: 'Das Passwort stimmt nicht.', gleich: 'Dein Nickname darf nicht dein Passwort sein.', selbst: 'So heißt du schon.' }[d.fehler] || MSG[d.fehler] || MSG.netz; return; }
        umziehen(d.nick); location.reload();
      } catch (x) { D('nmsg').textContent = MSG.netz; }
    };
    /* Auskunft: alles, was zum Konto gespeichert ist, als Datei */
    D('daten').onclick = async () => {
      D('datm').textContent = 'Wird zusammengestellt …';
      try {
        const d = KF.nick ? await rpc('daten', T()) : { spielstand: S }; if (d.fehler) throw d;
        const text = JSON.stringify({ hinweis: 'Alle Daten, die Kronfeste zu ' + (KF.nick ? 'deinem Konto' : 'deinem Gastspiel in diesem Browser') + ' gespeichert hat. Zweck, Empfänger, Speicherdauer und deine Rechte stehen unter https://' + ADR + '/recht.html' + (KF.nick ? '. Passwort und Wiederherstellungscode sind nur unlesbar gespeichert und deshalb nicht enthalten.' : '.'), ...d }, null, 2);
        const name = 'Kronfeste Daten ' + (KF.nick || 'Gast') + '.txt', f = new File([text], name, { type: 'text/plain' });
        if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); D('datm').textContent = ''; return; } catch (e) { if (e.name === 'AbortError') { D('datm').textContent = ''; return; } } }
        const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); D('datm').textContent = 'Deine Daten wurden heruntergeladen.';
      } catch (e) { D('datm').textContent = MSG.netz; }
    };
    D('pwf').onsubmit = async e => { e.preventDefault(); D('pmsg').textContent = 'Einen Moment …'; try { const d = await rpc('passwort', { ...T(), p_alt: D('pa').value, p_neu: D('pn').value }); D('pmsg').textContent = d.fehler ? (d.fehler === 'falsch' ? 'Das bisherige Passwort stimmt nicht.' : MSG[d.fehler]) : 'Passwort geändert. Andere Geräte wurden abgemeldet.'; if (!d.fehler) D('pa').value = D('pn').value = ''; } catch (x) { D('pmsg').textContent = MSG.netz; } };
    if (sess) return;
    const GK = 'kronfeste_gast', GS = 'kronfeste1_*gast';
    KF.konto = () => { D('board').hidden = true; D('profil').hidden = true; D('hub').hidden = false; D('gast').textContent = 'Weiter als Gast'; D('uebern').hidden = false; D('login').hidden = false; tippen(); };
    if (duellCode(false) && !KF.gast) { D('lduell').hidden = false; D('gast').className = 'main'; D('reg').className = ''; D('gast').textContent = 'Als Gast antreten'; }
    D('anlegen').onclick = KF.konto;
    D('gast').onclick = () => { D('login').hidden = true; if (KF.gast) return; KF.gast = true; try { localStorage.setItem(GK, '1'); } catch (e) {} hub(); };
    if (KF.gast) save(); else { D('login').hidden = false; tippen(); }
    if (!KF.gast && window.KF_UMZUG && KF_UMZUG.nick) { 
      const neu = () => { D('nick').value = KF_UMZUG.nick; D('lmsg').textContent = 'Kronfeste ist umgezogen. Bitte melde dich hier einmal neu an, dein Spielstand ist schon da.'; D('reg').className = ''; D('anm').className = 'main'; };
      if (!KF_UMZUG.code) neu(); else { D('lmsg').textContent = 'Einen Moment, deine Anmeldung zieht mit um …'; rpc('einziehen', { p_code: KF_UMZUG.code }).then(d => { if (!d.token) return neu(); localStorage.setItem(SK, JSON.stringify({ token: d.token, nick: d.nick })); location.reload(); }).catch(neu); }
    }
    D('login').addEventListener('keydown', e => e.stopPropagation());
    let busy = false;
    const rein = (d, neu) => { const fertig = () => {
        localStorage.setItem(SK, JSON.stringify({ token: d.token, nick: d.nick }));
        /* Beim Registrieren den Gast-Spielstand mitnehmen. Der Rekord zählt nur mit Konto. */
        if (neu && KF.gast) { S.best = 0; localStorage.setItem('kronfeste1_' + d.nick.toLowerCase(), JSON.stringify(S)); localStorage.removeItem(GS); }
        localStorage.removeItem(GK); location.reload(); }; if (d.code) { D('login').hidden = true; zeigCode(d.code, fertig); } else fertig(); };
    D('vergessen').onclick = () => { D('lform').hidden = true; D('rform').hidden = false; D('rn').value = D('nick').value; };
    D('rback').onclick = () => { D('lform').hidden = false; D('rform').hidden = true; };
    D('rform').onsubmit = async e => { e.preventDefault(); if (busy) return; busy = true; D('rmsg').textContent = 'Einen Moment …'; try { const d = await rpc('zuruecksetzen', { p_nick: D('rn').value.trim(), p_code: D('rc').value, p_neu: D('rp').value }); if (d.fehler) D('rmsg').textContent = MSG[d.fehler]; else rein(d); } catch (x) { D('rmsg').textContent = MSG.netz; } busy = false; };
    const go = async fn => {
      if (busy) return; const n = D('nick').value.trim(), p = D('pw').value;
      if (!/^[A-Za-z0-9ÄÖÜäöüß_-]{3,16}$/.test(n)) return D('lmsg').textContent = MSG.nick;
      if (fn === 'registrieren' && p.length < 8) return D('lmsg').textContent = MSG.passwort;
      busy = true; D('lmsg').textContent = 'Einen Moment …';
      try { const d = await rpc(fn, { p_nick: n, p_pw: p }); if (d.fehler) D('lmsg').textContent = MSG[d.fehler]; else rein(d, fn === 'registrieren'); }
      catch (e) { D('lmsg').textContent = e.message === 'config' ? 'Der Server ist gerade nicht erreichbar.' : MSG.netz; }
      busy = false;
    };
    D('lform').onsubmit = e => { e.preventDefault(); go('anmelden'); };
    D('reg').onclick = () => go('registrieren');
  });
})();
