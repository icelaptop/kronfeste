/* Verwaltung: nur mit angemeldetem Verwalterkonto und zusätzlichem Passwort. Alle Texte von Spielern werden als reiner Text gezeigt */
(() => {
  const C = window.KF_CONFIG, $ = i => document.getElementById(i); let sess = null, vw = '', D = null, tab = 'spieler', neu = false;
  try { sess = JSON.parse(localStorage.getItem('kronfeste_sitzung')); } catch (e) {}
  const rpc = async (fn, b) => { const r = await fetch(C.url + '/rest/v1/rpc/kf_' + fn, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); if (!r.ok) throw new Error('http ' + r.status); return r.json(); };
  const T = () => ({ p_token: sess && sess.token, p_vw: vw });
  const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
  const zeit = x => x ? new Date(x).toLocaleString('de-AT', { timeZone: 'Europe/Vienna', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'nie', num = x => Number(x || 0).toLocaleString('de-DE');
  const sag = (t, schlecht) => { $('meldung').textContent = t; $('meldung').style.background = schlecht ? '#a3262f' : ''; $('meldung').hidden = !t; if (t && !schlecht) setTimeout(() => { $('meldung').hidden = true; }, 5000); };
  const F = { anmelden: 'Bitte melde dich zuerst im Spiel mit deinem Konto an und lade diese Seite dann neu.', verboten: 'Dieses Konto hat hier keinen Zugang.', gesperrt: 'Zu viele Versuche. Bitte in 15 Minuten nochmal.', falsch: 'Das Passwort stimmt nicht.', code: 'Bitte gib noch den Code aus deiner Authenticator-App ein.', codefalsch: 'Der Code stimmt nicht oder wurde schon benutzt. Warte auf den nächsten.', schwach: 'Bitte mindestens 12 Zeichen und nicht dein Spielpasswort.', abgelaufen: 'Deine Sitzung ist abgelaufen. Bitte melde dich neu an.', unbekannt: 'Das gibt es nicht mehr.', laenge: 'Der Titel braucht 3 bis 80 Zeichen, der Text 10 bis 1200.', zeitraum: 'Das Ende muss nach dem Beginn und in der Zukunft liegen.', eingabe: 'Bitte prüf Datum und Uhrzeit.', zuviele: 'Es gibt schon 100 Ankündigungen. Bitte lösch zuerst alte.', version: 'Bitte gib die Version so ein: 1.22.1', zeit: 'Diese Sicherung gibt es nicht mehr.', fehlt: 'In dieser Sicherung ist der Spieler noch nicht enthalten.' };
  const ART = { gestrichen: 'Gold gestrichen', abgelehnt: 'Ausbau abgelehnt', gast: 'Gast-Spielstand gekürzt', helden: 'Heldenerfahrung gekürzt' }, TAT = { nachricht: 'Nachricht', zurueck: 'Zurückgesetzt', rekord: 'Rekord entfernt', markierung: 'Markierung gelöscht', meldung: 'Meldung', ankuendigung: 'Ankündigung', ankweg: 'Ankündigung', dank: 'Dank im Changelog' };
  const RUHE = 15 * 6e4; let zuletzt = 0, info = null;
  function raus(t) {
    vw = ''; D = info = null; for (const i of ['lage', 'reiter', 'inhalt', 'ft', 'fx', 'ff']) $(i).textContent = ''; $('frage').hidden = true; $('fj').onclick = null; $('co').value = ''; $('lp3').hidden = true;
    $('haupt').hidden = true; $('oben').hidden = true; $('login').hidden = false; $('pw').value = $('pw2').value = ''; sag(t || '', true);
  }
  // Nach 15 Minuten ohne Eingabe verschwinden alle Daten vom Bildschirm, auch nach dem Aufwachen des Geräts
  const ruhe = () => { if (vw && Date.now() - zuletzt > RUHE) { rpc('vwraus', T()).catch(() => {}); raus('Nach 15 Minuten ohne Eingabe abgemeldet.'); } };
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { ruhe(); zuletzt = Date.now(); }, { passive: true, capture: true });
  setInterval(ruhe, 1e4); document.addEventListener('visibilitychange', ruhe); addEventListener('pagehide', () => { if (vw) raus(); });
  async function laden() { const w = vw, d = await rpc('vwdaten', T()); if (w !== vw) return; if (d.fehler) return raus(F[d.fehler]); D = d; zeigen(); }
  function frage(titel, text, feld, tun, ja) {
    $('fj').textContent = ja || 'Ja, ausführen'; $('fj').className = ja ? 'main' : 'rot';
    $('ft').textContent = titel; $('fx').textContent = text; $('ff').textContent = $('ffehl').textContent = ''; if (feld) $('ff').append(feld); $('frage').hidden = false; $('fj').disabled = false;
    $('fj').onclick = async () => { $('fj').disabled = true; try { const d = await tun(); if (d.fehler === 'abgelaufen') { $('frage').hidden = true; return raus(F.abgelaufen); } if (d.fehler && ja) { $('fj').disabled = false; $('ffehl').textContent = F[d.fehler] || 'Das hat nicht geklappt.'; return; } $('frage').hidden = true; if (d.fehler) sag(F[d.fehler] || 'Das hat nicht geklappt.', true); else { sag('Erledigt.'); await laden(); } } catch (e) { $('fj').disabled = false; sag('Keine Verbindung zum Server.', true); } };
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
  function code(text, aktion, dann) {
    const f = el('input'); f.inputMode = 'numeric'; f.maxLength = 30; f.autocomplete = 'one-time-code'; f.setAttribute('aria-label', 'Code');
    const b = knopf(text, async () => { b.disabled = true; try { const d = await rpc('vwfaktor', { ...T(), p_aktion: aktion, p_code: f.value }); if (d.fehler === 'abgelaufen') return raus(F.abgelaufen); if (d.fehler) sag(F[d.fehler] || 'Das hat nicht geklappt.', true); else await dann(d); } catch (e) { sag('Keine Verbindung zum Server.', true); } b.disabled = false; }, aktion === 'aus' ? 'rot' : 'main');
    return [f, b];
  }
  function sicherheit() {
    const L = [karte('Vorherige Anmeldung', info && info.davor ? zeit(info.davor) : 'keine', 'Fehlversuche seither: ' + (info ? info.fehl : 0) + '. Einzelheiten stehen im Verlauf.')], k = el('div', null, 'karte'); L.push(k);
    k.append(el('b', 'Zweiter Faktor: ' + (D.faktor ? 'eingeschaltet' : 'ausgeschaltet')));
    if (D.faktor) { k.append(el('p', 'Für ein neues Handy schaltest du ihn hier aus und richtest ihn danach neu ein. Dazu brauchst du einen frischen Code aus der App.'), ...code('Ausschalten', 'aus', async () => { await laden(); sag('Der zweite Faktor ist aus.'); })); return L; }
    k.append(el('p', 'Zusätzlich zum Passwort fragt die Verwaltung dann nach einem Code, den nur dein Handy kennt.'));
    k.append(knopf('Jetzt einrichten', async () => {
      try {
        const d = await rpc('vwfaktor', { ...T(), p_aktion: 'start' }); if (d.fehler) return d.fehler === 'abgelaufen' ? raus(F.abgelaufen) : sag('Das hat nicht geklappt.', true);
        const a = el('a', 'In der Passwort-App öffnen', 'knopf'); a.href = 'otpauth://totp/' + encodeURIComponent('Kronfeste Verwaltung:' + sess.nick) + '?secret=' + d.geheim + '&issuer=' + encodeURIComponent('Kronfeste Verwaltung');
        k.textContent = ''; k.append(el('b', 'Zweiten Faktor einrichten'), el('p', '1. Öffne deine Passwort- oder Authenticator-App mit diesem Knopf.'), a, el('p', 'Oder trag dort diesen Schlüssel von Hand ein:'), el('p', d.geheim.replace(/(.{4})(?=.)/g, '$1 '), 'geheim'), el('p', '2. Gib hier den sechsstelligen Code aus der App ein.'),
          ...code('Einschalten', 'an', async x => { const fertig = knopf('Notiert, weiter', () => laden().catch(() => sag('Keine Verbindung zum Server.', true)), 'main'); k.textContent = ''; k.append(el('b', 'Dein Notfallcode'), el('p', 'Schreib ihn auf und bewahre ihn sicher auf. Er wird nur jetzt gezeigt und gilt einmal, falls du dein Handy verlierst.'), el('p', x.notfall, 'geheim'), fertig); sag('Der zweite Faktor ist eingeschaltet.'); }));
      } catch (e) { sag('Keine Verbindung zum Server.', true); }
    }, 'main')); return L;
  }
  /* Ankündigungen: Entwurf, geplant, online oder vorbei. Alle Zeiten sind Wiener Zeit */
  const LAGE = { entwurf: 'Entwurf', geplant: 'Geplant', online: 'Online', vorbei: 'Vorbei' }, wz = x => x ? x.slice(8, 10) + '.' + x.slice(5, 7) + '.' + x.slice(0, 4) + ', ' + x.slice(11) + ' Uhr' : '';
  function aushangForm(a) {
    const f = el('div'), feld = (t, e, v) => { const l = el('label', t); e.value = v; l.append(e); f.append(l); return e; }, haken = (t, v) => { const l = el('label', null, 'haken'), c = el('input'); c.type = 'checkbox'; c.checked = v; l.append(c, el('span', t)); f.append(l); return c; }, dt = () => { const e = el('input'); e.type = 'datetime-local'; return e; };
    const ti = feld('Titel', el('input'), a.titel || ''), tx = feld('Text', el('textarea'), a.text || ''), ab = feld('Veröffentlichen ab (leer: sofort)', dt(), a.ab || ''), bis = feld('Sichtbar bis (leer: bis du sie löschst)', dt(), a.bis || ''); ti.maxLength = 80; tx.maxLength = 1200; tx.rows = 7;
    const w = haken('Wichtig: geht beim nächsten Besuch von selbst auf', !!a.wichtig), e = haken('Nur als Entwurf speichern, niemand sieht sie', !!a.entwurf); f.append(el('small', 'Alle Zeiten gelten in Wiener Zeit.'));
    frage(a.id ? 'Ankündigung bearbeiten' : 'Neue Ankündigung', 'Zum gewählten Zeitpunkt erscheint sie von selbst auf der Tafel in der Burg.', f, () => tun('ankuendigung', a.id || 0, JSON.stringify({ titel: ti.value, text: tx.value, ab: ab.value, bis: bis.value, wichtig: w.checked, entwurf: e.checked })), 'Speichern');
  }
  function aushang(a) {
    const k = karte(a.titel, a.text), h = el('p', null, 'leise'), t = el('div', null, 'taten'); h.append(el('span', LAGE[a.lage], 'marke' + (a.lage === 'online' ? ' gut' : '')), ' ' + [a.wichtig ? 'Wichtig' : '', a.ab ? 'ab ' + wz(a.ab) : '', a.bis ? 'bis ' + wz(a.bis) : ''].filter(Boolean).join(', ')); k.firstChild.after(h); if (a.lage === 'vorbei') k.classList.add('fertig'); else if (a.lage !== 'online') k.classList.add('offen');
    t.append(knopf('Bearbeiten', () => aushangForm(a)), knopf('Löschen', () => frage('Ankündigung löschen', a.titel + ' verschwindet endgültig.', null, () => tun('ankweg', a.id)))); k.append(t); return k;
  }
  /* Dank im Changelog, nur wenn der Spieler im Feedback zugestimmt hat */
  function danken(m) { const f = el('input'); f.placeholder = '1.22.1'; f.maxLength = 10; f.inputMode = 'decimal'; f.setAttribute('aria-label', 'Version'); frage('Danke an ' + m.nick, (m.danke ? 'Steht schon bei ' + m.danke + '. ' : '') + 'Bei welcher Version soll der Name stehen? Leer lassen, um jeden Dank an ' + m.nick + ' zu entfernen.', f, () => tun('dank', m.id, f.value.trim()), 'Speichern'); }
  function zeigen() {
    const std = D.sicherungen.find(x => x.art === 'stunde'), nacht = D.sicherungen.find(x => x.art === 'nacht'), alt = (x, h) => !x || new Date(D.jetzt) - new Date(x) > h * 36e5, offen = D.meldungen.filter(m => !m.erledigt).length;
    $('lage').textContent = ''; for (const [t, w, schlecht, k] of [['Spieler', num(D.anzahl)], ['Stündliche Sicherung', zeit(std && std.am), alt(std && std.am, 2)], ['Nächtliche Sicherung', zeit(nacht && nacht.am), alt(nacht && nacht.am, 26)], ['Zweite Sicherung', zeit(D.aussen), alt(D.aussen, 26)], ['Datenbank', Math.round(D.groesse / 1048576) + ' von 500 MB', D.groesse > 4e8], ['Zweiter Faktor', D.faktor ? 'Ein' : 'Aus', !D.faktor, 1]]) { const d = k ? knopf(null, () => { tab = 'sicherheit'; zeigen(); $('inhalt').scrollIntoView({ block: 'start' }); }) : el('div'); if (k && schlecht) d.className = 'aus'; d.append(el('small', t), el('b', w)); if (schlecht) d.append(el('span', k ? 'Hier einrichten' : 'Bitte prüfen', 'marke')); $('lage').append(d); }
    $('reiter').textContent = ''; for (const [k, t] of [['spieler', 'Spieler'], ['auffaellig', 'Auffällig'], ['protokoll', 'Schummelprotokoll'], ['meldungen', 'Meldungen' + (offen ? ' (' + offen + ')' : '')], ['aushang', 'Ankündigungen'], ['verlauf', 'Verlauf'], ['sicherheit', 'Sicherheit']]) $('reiter').append(knopf(t, () => { tab = k; zeigen(); }, tab === k ? 'main' : ''));
    const I = $('inhalt'); I.textContent = ''; let L = [];
    if (tab === 'spieler') { const s = el('input'); s.placeholder = 'Nickname suchen'; s.setAttribute('aria-label', 'Nickname suchen'); const box = el('div'), zeig = () => { box.textContent = ''; for (const x of D.spieler.filter(x => x.nick.toLowerCase().includes(s.value.toLowerCase()))) box.append(spieler(x)); }; s.oninput = zeig; zeig(); I.append(s, box); return; }
    if (tab === 'auffaellig') L = D.spieler.filter(s => s.markiert).map(spieler);
    if (tab === 'protokoll') L = D.protokoll.map(p => karte(p.nick + ': ' + (ART[p.art] || p.art), num(p.betrag) + ' zu viel, möglich waren ' + num(p.moeglich) + '. Gebiet ' + p.gebiet + ', ' + p.anzahl + (p.anzahl === 1 ? ' Versuch' : ' Versuche') + ', ' + zeit(p.am) + '.'));
    if (tab === 'meldungen') L = D.meldungen.map(m => { const k = karte((m.nick || 'Gast') + ', ' + zeit(m.am) + (m.erledigt ? ' (erledigt)' : ''), m.text, m.dank ? el('p', 'Darf im Changelog genannt werden' + (m.danke ? ', steht bei ' + m.danke : '') + '.', 'leise') : null, el('small', m.info, 'text')), f = el('div', null, 'fuss'); k.classList.add(m.erledigt ? 'fertig' : 'offen'); f.append(knopf(m.erledigt ? 'Wieder öffnen' : '✓ Als erledigt markieren', async e => { e.target.disabled = true; try { const d = await tun('meldung', m.id); if (d.fehler) return d.fehler === 'abgelaufen' ? raus(F.abgelaufen) : sag(F[d.fehler], true); await laden(); } catch (x) { e.target.disabled = false; sag('Keine Verbindung zum Server.', true); } }, m.erledigt ? 'still' : 'main')); if (m.dank && m.nick) f.prepend(knopf('Danken', () => danken(m), 'still')); k.append(f); return k; });
    if (tab === 'verlauf') L = D.verlauf.map(v => karte((TAT[v.aktion] || v.aktion) + (v.betrifft ? ': ' + v.betrifft : ''), v.einzelheit, el('small', zeit(v.am) + (v.wer ? ', ' + v.wer : ''))));
    if (tab === 'aushang') { I.append(knopf('Neue Ankündigung', () => aushangForm({}), 'main breit')); L = (D.aushang || []).map(aushang); }
    if (tab === 'sicherheit') L = sicherheit();
    if (!L.length) L = [el('p', 'Hier ist gerade nichts.')]; I.append(...L);
  }
  $('login').onsubmit = async e => {
    e.preventDefault(); if ($('lb').disabled) return; if (neu && $('pw').value !== $('pw2').value) return sag('Die beiden Passwörter sind verschieden.', true); $('lb').disabled = true; sag('');
    try { const d = await rpc('verwaltung', { p_token: sess && sess.token, p_pw: $('pw').value, p_neu: neu, p_code: $('co').value }); if (d.vw) { vw = d.vw; info = d; zuletzt = Date.now(); neu = false; $('co').value = ''; $('lp3').hidden = true; $('lp2').hidden = true; $('lt').textContent = 'Bitte gib dein Verwaltungspasswort ein.'; $('lb').textContent = 'Anmelden'; await laden(); if (D) { $('login').hidden = true; $('haupt').hidden = false; $('oben').hidden = false; $('pw').value = $('pw2').value = ''; if (d.fehl) sag('Seit deiner letzten Anmeldung gab es ' + d.fehl + (d.fehl === 1 ? ' Fehlversuch.' : ' Fehlversuche.') + ' Schau in den Verlauf, falls du das nicht warst.', true); } } else { if (d.fehler === 'code' || d.fehler === 'codefalsch') { $('lp3').hidden = false; $('co').value = ''; $('co').focus(); } sag(F[d.fehler] || 'Das hat nicht geklappt.', d.fehler !== 'code'); } } catch (x) { sag('Keine Verbindung zum Server.', true); }
    $('lb').disabled = false;
  };
  $('nl').onclick = async () => { $('nl').disabled = true; try { await laden(); if (D) sag('Aktualisiert.'); } catch (e) { sag('Keine Verbindung zum Server.', true); } $('nl').disabled = false; };
  $('ab').onclick = () => { rpc('vwraus', T()).catch(() => {}); raus(); };
  (async () => {
    $('wer').textContent = sess ? 'Angemeldet als ' + sess.nick : 'Nicht angemeldet'; const zu = t => { $('lt').textContent = t; $('lp').hidden = $('lb').hidden = true; };
    if (!sess) return zu(F.anmelden);
    try { const d = await rpc('vwstand', { p_token: sess.token }); if (d.fehler) return zu(F[d.fehler]); neu = d.neu; $('lp2').hidden = !neu; $('lb').textContent = neu ? 'Passwort festlegen' : 'Anmelden'; $('lt').textContent = neu ? 'Leg hier einmalig dein Verwaltungspasswort fest: mindestens 12 Zeichen und nicht dein Spielpasswort.' : 'Bitte gib dein Verwaltungspasswort ein.'; } catch (e) { zu('Keine Verbindung zum Server.'); }
  })();
})();
