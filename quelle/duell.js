/* Freunde herausfordern: Beide kämpfen mit gleicher Burg, gleichem Helden und gleicher Regel. Der Link gilt sieben Tage */
var DK='kronfeste_duell',DZEIT=0,DPLAN=null,DUELLNEU=[];
/* Ein geöffneter Link wird gemerkt, bis der Spieler angemeldet ist oder als Gast spielt */
(()=>{const m=/^#duell=([A-Za-z0-9]{10})$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname);try{localStorage.setItem(DK,m[1].toUpperCase())}catch(e){DPLAN=m[1].toUpperCase()}})();
addEventListener('hashchange',()=>{const m=/^#duell=([A-Za-z0-9]{10})$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname);if(mode==='hub'&&(KF.nick||KF.gast)){alleZu();duellZeigen(m[1].toUpperCase())}else try{localStorage.setItem(DK,m[1].toUpperCase())}catch(e){}});
function duellCode(nimm){let c=DPLAN;try{c=localStorage.getItem(DK)||c;if(nimm)localStorage.removeItem(DK)}catch(e){}if(nimm)DPLAN=null;return/^[A-Z0-9]{10}$/.test(c||'')?c:''}
function duellGast(){let g='';try{g=localStorage.getItem('kronfeste_duellgast')||'';if(!/^[0-9a-f]{32}$/.test(g)){g=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('kronfeste_duellgast',g)}}catch(e){}return g}
function alleZu(){for(const i of ['board','skarte','profil','verlauf','recht','duelle','erfolgseite','map','turm'])$(i).hidden=true;if(mode==='hub')$('hub').hidden=false;shut()}
var DF={unbekannt:'Dieses Duell gibt es nicht. Prüf bitte den Link oder den Code.',vorbei:'Dieses Duell ist schon abgelaufen.',voll:'Bei diesem Duell sind schon 20 Freunde dabei.',versuche:'Du hast deine drei Versuche schon gespielt.',laeuft:'Ein Freund hat schon gespielt, deine Zeit steht jetzt fest.',offen:'Die erste Zeit steht noch nicht fest. Versuch es etwas später.',zuviele:'Du kannst höchstens zehn Duelle am Tag starten.',oft:'Gerade wird sehr viel gespielt. Bitte versuch es später.'},
  duellFehler=(d,t='Duell')=>card(t,d&&DF[d.fehler]||'Dafür brauchst du eine Verbindung zum Server.',[['Schließen',shut,M]]),
  duellPlan=d=>({...wochenPlan({ks:d.ks,held:d.held,th:d.th}),woche:null,los:Date.parse(d.bis)>=Date.parse('2027-01-09T23:00:00Z')?'d'+d.code:'',b:TB,duell:d.code,gegen:d.selbst?null:{nick:d.nick,wert:d.wert}}),
  tageBis=b=>{const h=Math.max(1,Math.ceil((new Date(b)-Date.now())/36e5));return h>=48?Math.floor(h/24)+' Tage':h>24?'1 Tag':h===1?'1 Stunde':h+' Stunden'};
/* Einladung ansehen, danach direkt losspielen */
async function duellZeigen(code){
  card('Duell','Wird geladen …',[['Schließen',shut]]);let d;try{d=await KF.duell('info',{p_code:code})}catch(e){d=null}
  if($('ti').textContent!=='Duell'||$('veil').hidden)return;if(!d||d.fehler)return duellFehler(d);
  const p=duellPlan(d),rest=3-d.versuche,neu=!S.tut&&S.L===1&&!S.best;
  if(d.selbst)return card('Dein Duell',p.n+' mit '+HERO[p.hero].n+'. '+(d.wert?'Deine Zeit: '+d.wert+' s. ':'')+(d.freunde?'Schon '+(d.freunde===1?'ein Freund':d.freunde+' Freunde')+' dabei.':'Noch hat kein Freund gespielt.'),[...(d.wert?[['Link teilen',()=>duellTeilen(d),M]]:[]),...(rest>0&&!d.freunde?[[d.wert?'Zeit verbessern':'Losspielen',()=>duellLos(p),{main:!d.wert,sub:'Noch '+rest+' von 3 Versuchen'}]]:[]),['Schließen',shut]]);
  if(!d.wert)return duellFehler({fehler:'offen'});
  card(d.nick+' fordert dich heraus',d.wert+' Sekunden in der Belagerung. Schlägst du das? '+p.n+': '+p.d+'. Ihr kämpft beide mit '+HERO[p.hero].n+' und derselben Burg.'+(neu?' Wisch nach links und rechts: Links brechen Fässer für bessere Bögen, rechts bekommst du Soldaten.':'')+(d.mein?' Dein Bestes: '+d.mein+' s.':'')+' Das Duell läuft noch '+tageBis(d.bis)+'.',
    [['Annehmen',()=>duellLos(p),{main:1,off:rest<1,sub:rest<1?'Alle Versuche gespielt':'Noch '+rest+' von 3 Versuchen'}],['Später',shut]]);
}
async function duellLos(p){
  if(KF.muss)return start('endlos');audio();card('Duell','Wird vorbereitet …',[]);let d;try{d=await KF.duell('start',{p_code:p.duell})}catch(e){d=null}
  if(!d||!d.lauf)return duellFehler(d);start('endlos',0,{...p,lauf:d.lauf});
}
async function duellAnlegen(r){card('Duell','Wird angelegt …',[]);let d;try{d=await KF.duellNeu(r)}catch(e){d=null}if(!d||!d.code)return duellFehler(d);duellZeigen(d.code)}
/* Neues Duell: Regel wählen, vorspielen, Link teilen */
function duellNeu(){
  if(!KF.nick)return card('Freund herausfordern','Dafür brauchst du ein Konto, damit dein Freund weiß, wer ihn herausfordert. Herausforderungen annehmen kannst du auch als Gast.',[['Konto anlegen',()=>{heim();KF.konto()},M],['Schließen',shut]]);
  const los=duellAnlegen;
  card('Freund herausfordern','Wähl eine Regel und leg eine Zeit vor. Danach schickst du deinem Freund den Link. Ihr kämpft mit derselben Burg, deine Ausbauten zählen nicht.',
    [...['eil','nebel','zwil','wind'].map(k=>{const r=REGEL.find(x=>x.k===k);return[r.n,()=>los(k),{half:1,sub:r.d}]}),['Überrasch mich',()=>los('zufall'),{sub:'Zwei Regeln auf einmal'}],['Schließen',shut]]);
}
var duellText=d=>'Ich habe in Kronfeste '+d.wert+' Sekunden geschafft. Schlägst du mich?\n'+'https://'+ADR+'/#duell='+d.code;
async function duellTeilen(d){
  const text=duellText(d),nach=t=>{if($('ti').textContent==='Dein Duell'||$('ti').textContent==='Link teilen')$('tx').textContent=t};
  if(navigator.share)try{return await navigator.share({text})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text);nach('Der Link ist kopiert. Füge ihn jetzt in eine Nachricht an deinen Freund ein.')}catch(e){nach('Schick deinem Freund diesen Link: https://'+ADR+'/#duell='+d.code)}
}
/* Ergebnis nach dem Kampf */
function duellEnde(g,t,c,up){
  const p=g.tag;card('Duell vorbei',t+' Sekunden gehalten, '+num(g.kills)+' Gegner besiegt. '+beuteText(g,c)+up+' Ergebnis wird übertragen …',[['Zur Burg',hub,M]]);
  const tx=$('tx').textContent;KF.duellEnde(g,t).then(d=>{
    if($('tx').textContent!==tx||$('veil').hidden)return;const kopf=t+' Sekunden gehalten, '+num(g.kills)+' Gegner besiegt. '+beuteText(g,c)+up+' ',nochmal=d.rest>0?[['Nochmal versuchen',()=>{heim();duellLos(p)},{sub:'Noch '+d.rest+' von 3 Versuchen',main:!d.selbst&&!d.vorn}]]:[];
    if(d.fehler)return card('Duell vorbei',kopf+(d.fehler==='netz'?'Keine Verbindung, das Ergebnis wurde nicht übertragen.':d.fehler==='vorbei'?'Das Duell ist inzwischen abgelaufen.':'Das Ergebnis wurde nicht gewertet.'),[['Zur Burg',hub,M]]);
    if(d.selbst)return card('Dein Duell',kopf+(d.neu?'':'Deine beste Zeit bleibt '+d.mein+' s. ')+'Jetzt ist dein Freund dran!',[['Link teilen',()=>duellTeilen({wert:d.mein,code:p.duell}),M],...nochmal,['Zur Burg',hub]]);
    card(d.vorn?'Du bist vorn!':'Noch nicht geschlagen',kopf+(d.vorn?'Damit schlägst du '+d.nick+' ('+d.gegner+' s).':d.nick+' liegt mit '+d.gegner+' s vorn.'+(d.mein>t?' Dein Bestes: '+d.mein+' s.':'')),[...nochmal,...(KF.nick?[['Selbst jemanden herausfordern',()=>{heim();duellNeu()}]]:[['Konto anlegen',()=>{heim();KF.konto()}]]),['Zur Burg',hub]]);
  });
}
/* Übersicht: eigene und angenommene Duelle */
async function duelleZeigen(){
  alleZu();const L=$('dliste');L.textContent='Wird geladen …';$('duelle').hidden=false;$('hub').hidden=true;$('dneu').hidden=!KF.nick;
  if(!KF.nick){L.textContent='Mit einem Konto siehst du hier alle deine Duelle. Herausforderungen annehmen kannst du auch als Gast.';return}
  let d;try{d=await KF.duelle(true)}catch(e){d=null}if(!d||!d.liste){L.textContent='Dafür brauchst du eine Verbindung zum Server.';return}
  DUELLNEU=[];scene();
  L.textContent='';if(!d.liste.length)L.textContent='Noch keine Duelle. Fordere einen Freund heraus!';
  for(const x of d.liste){
    const s=document.createElement('section'),h=document.createElement('h3'),k=document.createElement('small'),p=wochenPlan({ks:x.ks,held:x.held,th:x.th}),z=(t,c)=>{const e=document.createElement('p');e.textContent=t;if(c)e.className=c;s.append(e)},b=(t,f,m)=>{const e=document.createElement('button');e.textContent=t;if(m)e.className='main';e.onclick=f;s.append(e)};
    k.textContent=p.n+' mit '+HERO[p.hero].n+', '+(x.offen?'läuft noch '+tageBis(x.bis):'beendet');h.textContent=x.selbst?'Dein Duell':x.nick+' gegen dich';s.append(k,h);
    if(x.selbst){z(x.wert?'Deine Zeit: '+x.wert+' s':'Du hast noch keine Zeit vorgelegt.');for(const f of x.freunde)z((f.nick||'Gast '+f.nr)+': '+f.wert+' s, '+(f.vorn?'hat dich geschlagen':'du liegst vorn'),f.vorn?'':'vorn');if(x.wert&&!x.freunde.length)z(x.offen?'Noch hat kein Freund gespielt.':'Es hat niemand gespielt.')}
    else{z(x.nick+': '+x.wert+' s');z(x.mein?'Du: '+x.mein+' s, '+(x.vorn?'du liegst vorn':x.nick+' liegt vorn'):'Du hast noch nicht gespielt.',x.vorn?'vorn':'')}
    /* Revanche: neues Duell mit derselben Regel, den Link schickt man dem Freund wieder selbst */
    const rv=x.selbst?x.freunde.some(f=>f.vorn):x.mein&&!x.vorn&&(!x.offen||x.versuche>2);if(rv)b('Revanche',()=>{duelleWeg();duellAnlegen(x.ks.join('+'))},1);
    if(x.offen){if(x.selbst&&x.wert)b('Link teilen',()=>duellTeilen(x).then(()=>{}),!rv);if(x.selbst?!x.freunde.length&&x.versuche<3:x.versuche<3)b(x.selbst&&x.wert?'Zeit verbessern':'Spielen',()=>{duelleWeg();duellZeigen(x.code)})}
    L.append(s);
  }
}
function duelleWeg(){$('duelle').hidden=true;$('hub').hidden=false}
/* Beim Besuch in der Burg: neue Ergebnisse von Freunden zählen, höchstens alle zwei Minuten nachsehen. Die Arena zeigt die Zahl */
function duelleMerken(d){
  const n=[];for(const x of d.liste)if(x.selbst)for(const f of x.freunde)if(f.neu)n.push((f.nick||'Ein Gast')+' hat '+f.wert+'\u00a0s geschafft, '+(f.vorn?'das schlägt deine '+x.wert+'\u00a0s':'du liegst mit '+x.wert+'\u00a0s vorn'));
  const neu=n.length!==DUELLNEU.length;DUELLNEU=n;if(neu&&mode==='hub'&&!$('hub').hidden)scene();
}
async function duellNeues(){if(!KF.nick||Date.now()-DZEIT<12e4)return;DZEIT=Date.now();const d=await still(()=>KF.duelle(false));if(d&&d.liste)duelleMerken(d)}
function duellHub(){const c=duellCode(true);if(c){duellZeigen(c);return true}return false}
function duelleStart(){
  $('dzu').onclick=duelleWeg;$('dneu').onclick=()=>{duelleWeg();duellNeu()};
  $('dform').onsubmit=e=>{e.preventDefault();const m=/([A-Za-z0-9]{10})\s*$/.exec($('dcode').value.trim());if(!m){$('dcode').setCustomValidity('Bitte den Link oder den Code mit 10 Zeichen einfügen.');$('dcode').reportValidity();return}$('dcode').value='';duelleWeg();duellZeigen(m[1].toUpperCase())};
  $('dcode').oninput=()=>$('dcode').setCustomValidity('');$('duelle').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')duelleWeg()});
}
