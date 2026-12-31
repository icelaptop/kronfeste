/* Verwaltung: nur mit angemeldetem Verwalterkonto und zusätzlichem Passwort. Alle Texte von Spielern werden als reiner Text gezeigt */
(() => {
  const C = window.KF_CONFIG, $ = i => document.getElementById(i); let sess = null, vw = '', D = null, tab = 'spieler', neu = false;
  try { sess = JSON.parse(localStorage.getItem('kronfeste_sitzung')); } catch (e) {}
  const rpc = async (fn, b) => { const r = await fetch(C.url + '/rest/v1/rpc/kf_' + fn, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
  const T = () => ({ p_token: sess && sess.token, p_vw: vw });
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const zeit = x => x ? new Date(x).toLocaleString('de-AT', { timeZone: 'Europe/Vienna', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'nie', num = x => Number(x || 0).toLocaleString('de-DE');
  const sag = (t, schlecht) => { $('meldung').textContent = t; $('meldung').style.background = schlecht ? '#a3262f' : ''; $('meldung').hidden = !t; if (t && !schlecht) setTimeout(() => { $('meldung').hidden = true; }, 5000); };
  const F = { anmelden: 'Bitte melde dich zuerst im Spiel mit deinem Konto an und lade diese Seite dann neu.', verboten: 'Dieses Konto hat hier keinen Zugang.', gesperrt: 'Zu viele Versuche. Bitte in 15 Minuten nochmal.', falsch: 'Das Passwort stimmt nicht.', schwach: 'Bitte mindestens 12 Zeichen und nicht dein Spielpasswort.', abgelaufen: 'Deine Sitzung ist abgelaufen. Bitte melde dich neu an.', unbekannt: 'Das gibt es nicht mehr.', zeit: 'Diese Sicherung gibt es nicht mehr.', fehlt: 'In dieser Sicherung ist der Spieler noch nicht enthalten.' };
  const ART = { gestrichen: 'Gold gestrichen', abgelehnt: 'Ausbau abgelehnt', gast: 'Gast-Spielstand gekürzt', helden: 'Heldenerfahrung gekürzt' }, TAT = { nachricht: 'Nachricht', zurueck: 'Zurückgesetzt', rekord: 'Rekord entfernt', markierung: 'Markierung gelöscht', meldung: 'Meldung' };
  function raus(t) { vw = ''; D = null; $('haupt').hidden = true; $('ab').hidden = true; $('login').hidden = false; $('pw').value = $('pw2').value = ''; if (t) sag(t, true); }
  async function laden() { const d = await rpc('vwdaten', T()); if (d.fehler) return raus(F[d.fehler]); D = d; zeigen(); }
  function frage(titel, text, feld, tun) {
    $('ft').textContent = titel; $('fx').textContent = text; $('ff').textContent = ''; if (feld) $('ff').append(feld); $('frage').hidden = false; $('fj').disabled = false;
    $('fj').onclick = async () => { $('fj').disabled = true; try { const d = await tun(); if (d.fehler === 'abgelaufen') { $('frage').hidden = true; return raus(F.abgelaufen); } $('frage').hidden = true; if (d.fehler) sag(F[d.fehler] || 'Das hat nicht geklappt.', true); else { sag('Erledigt.'); await laden(); } } catch (e) { $('fj').disabled = false; sag('Keine Verbindung zum Server.', true); } };
  }
  $('fn').onclick = () => { $('frage').hidden = true; };
  const tun = (a, z, t) => rpc('vwtun', { ...T(), p_aktion: a, p_ziel: z, p_text: t == null ? null : t });
  const knopf = (t, f, c) => { const b = el('button', t, c); b.type = 'button'; b.onclick = f; return b; };
  function spieler(s) {
    const k = el('details', null, 'karte'), h = el('summary'); h.append(el('b', s.nick)); for (const m of (s.markiert || '').split(' ').filter(Boolean)) h.append(el('span', m, 'marke')); if (s.nachricht) h.append(el('span', 'Nachricht offen', 'marke gut'));
    h.append(el('small', num(s.gebiete) + ' Gebiete, ' + num(s.sterne) + ' Sterne, Rekord ' + (s.rekord ? s.rekord + ' s' : 'keiner') + ', zuletzt ' + zeit(s.zuletzt))); k.append(h);
    const b = s.burg || {}; k.append(el('p', 'Gold ' + num(s.gold) + '. Burg ' + (b.burg || 1) + ', Kaserne ' + (b.kas || 1) + ', Schmiede ' + (b.schm || 1) + ', Schießstand ' + (b.sch || 1) + ', Goldmine ' + (b.mine || 1) + ', Heldenhalle ' + (b.held || 1) + '.'), el('p', 'Heute ' + s.heute + ' Gebiete. Rekord vom ' + zeit(s.rekord_am) + '. Konto seit ' + zeit(s.erstellt) + '.', 'leise'));
    if (s.nachricht) k.append(el('p', 'Wartende Nachricht: ' + s.nachricht, 'text'));
    const t = el('div', null, 'taten');
    t.append(knopf('Nachricht schicken', () => { const f = el('textarea'); f.maxLength = 400; f.rows = 5; f.value = s.nachricht || ''; f.setAttribute('aria-label', 'Nachricht'); frage('Nachricht an ' + s.nick, 'Erscheint beim nächsten Besuch in der Burg. Leer lassen, um eine wartende Nachricht zurückzunehmen.', f, () => tun('nachricht', s.id, f.value)); }));
    t.append(knopf('Zurücksetzen', () => { const f = el('select'); f.setAttribute('aria-label', 'Sicherung'); for (const x of D.sicherungen) { const o = el('option', zeit(x.am) + (x.art === 'nacht' ? ' (nächtlich)' : '')); o.value = x.am; f.append(o); } if (!f.options.length) return sag('Es gibt noch keine Sicherung.', true); frage(s.nick + ' zurücksetzen', 'Spielstand, Ausbauten, Gebiete und Rekord kommen aus dieser Sicherung. Der jetzige Stand wird vorher gesichert.', f, () => tun('zurueck', s.id, f.value)); }));
    if (s.rekord) t.append(knopf('Rekord entfernen', () => frage('Rekord von ' + s.nick + ' entfernen', 'Der Rekord von ' + s.rekord + ' s verschwindet aus dem Highscore, der Wochenwertung und der Wochenprüfung.', null, () => tun('rekord', s.id))));
    if (s.markiert) t.append(knopf('Markierung löschen', () => frage('Markierung löschen', s.nick + ' gilt danach nicht mehr als auffällig: ' + s.markiert, null, () => tun('markierung', s.id))));
    k.append(t); return k;
  }
  const karte = (kopf, ...z) => { const k = el('div', null, 'karte'); k.append(el('b', kopf)); for (const x of z) if (x) k.append(typeof x === 'string' ? el('p', x, 'text') : x); return k; };
  function zeigen() {
    const std = D.sicherungen.find(x => x.art === 'stunde'), nacht = D.sicherungen.find(x => x.art === 'nacht'), alt = (x, h) => !x || new Date(D.jetzt) - new Date(x) > h * 36e5, offen = D.meldungen.filter(m => !m.erledigt).length;
    $('lage').textContent = ''; for (const [t, w, schlecht] of [['Spieler', num(D.anzahl)], ['Stündliche Sicherung', zeit(std && std.am), alt(std && std.am, 2)], ['Nächtliche Sicherung', zeit(nacht && nacht.am), alt(nacht && nacht.am, 26)], ['Zweite Sicherung', zeit(D.aussen), alt(D.aussen, 26)], ['Datenbank', Math.round(D.groesse / 1048576) + ' von 500 MB', D.groesse > 4e8]]) { const d = el('div'); d.append(el('small', t), el('b', w)); if (schlecht) d.append(el('span', 'Bitte prüfen', 'marke')); $('lage').append(d); }
    $('reiter').textContent = ''; for (const [k, t] of [['spieler', 'Spieler'], ['auffaellig', 'Auffällig'], ['protokoll', 'Schummelprotokoll'], ['meldungen', 'Meldungen' + (offen ? ' (' + offen + ')' : '')], ['verlauf', 'Verlauf']]) $('reiter').append(knopf(t, () => { tab = k; zeigen(); }, tab === k ? 'main' : ''));
    $('reiter').append(knopf('Neu laden', () => laden().catch(() => sag('Keine Verbindung zum Server.', true))));
    const I = $('inhalt'); I.textContent = ''; let L = [];
    if (tab === 'spieler') { const s = el('input'); s.placeholder = 'Nickname suchen'; s.setAttribute('aria-label', 'Nickname suchen'); const box = el('div'), zeig = () => { box.textContent = ''; for (const x of D.spieler.filter(x => x.nick.toLowerCase().includes(s.value.toLowerCase()))) box.append(spieler(x)); }; s.oninput = zeig; zeig(); I.append(s, box); return; }
    if (tab === 'auffaellig') L = D.spieler.filter(s => s.markiert).map(spieler);
    if (tab === 'protokoll') L = D.protokoll.map(p => karte(p.nick + ': ' + (ART[p.art] || p.art), num(p.betrag) + ' zu viel, möglich waren ' + num(p.moeglich) + '. Gebiet ' + p.gebiet + ', ' + p.anzahl + (p.anzahl === 1 ? ' Versuch' : ' Versuche') + ', ' + zeit(p.am) + '.'));
    if (tab === 'meldungen') L = D.meldungen.map(m => karte((m.nick || 'Gast') + ', ' + zeit(m.am) + (m.erledigt ? ' (erledigt)' : ''), m.text, el('small', m.info, 'text'), knopf(m.erledigt ? 'Wieder öffnen' : 'Als erledigt markieren', async e => { e.target.disabled = true; try { const d = await tun('meldung', m.id); if (d.fehler) return d.fehler === 'abgelaufen' ? raus(F.abgelaufen) : sag(F[d.fehler], true); await laden(); } catch (x) { e.target.disabled = false; sag('Keine Verbindung zum Server.', true); } })));
    if (tab === 'verlauf') L = D.verlauf.map(v => karte((TAT[v.aktion] || v.aktion) + (v.betrifft ? ': ' + v.betrifft : ''), v.einzelheit, el('small', zeit(v.am) + ', ' + v.wer)));
    if (!L.length) L = [el('p', 'Hier ist gerade nichts.')]; I.append(...L);
  }
  $('login').onsubmit = async e => {
    e.preventDefault(); if ($('lb').disabled) return; if (neu && $('pw').value !== $('pw2').value) return sag('Die beiden Passwörter sind verschieden.', true); $('lb').disabled = true; sag('');
    try { const d = await rpc('verwaltung', { p_token: sess && sess.token, p_pw: $('pw').value, p_neu: neu }); if (d.vw) { vw = d.vw; neu = false; $('lp2').hidden = true; $('lt').textContent = 'Bitte gib dein Verwaltungspasswort ein.'; $('lb').textContent = 'Anmelden'; await laden(); if (D) { $('login').hidden = true; $('haupt').hidden = false; $('ab').hidden = false; $('pw').value = $('pw2').value = ''; } } else sag(F[d.fehler] || 'Das hat nicht geklappt.', true); } catch (x) { sag('Keine Verbindung zum Server.', true); }
    $('lb').disabled = false;
  };
  $('ab').onclick = () => { rpc('vwraus', T()).catch(() => {}); raus(); };
  (async () => {
    $('wer').textContent = sess ? 'Angemeldet als ' + sess.nick : 'Nicht angemeldet'; const zu = t => { $('lt').textContent = t; $('lp').hidden = $('lb').hidden = true; };
    if (!sess) return zu(F.anmelden);
    try { const d = await rpc('vwstand', { p_token: sess.token }); if (d.fehler) return zu(F[d.fehler]); neu = d.neu; $('lp2').hidden = !neu; $('lb').textContent = neu ? 'Passwort festlegen' : 'Anmelden'; $('lt').textContent = neu ? 'Leg hier einmalig dein Verwaltungspasswort fest: mindestens 12 Zeichen und nicht dein Spielpasswort.' : 'Bitte gib dein Verwaltungspasswort ein.'; } catch (e) { zu('Keine Verbindung zum Server.'); }
  })();
})();
