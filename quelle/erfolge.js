/* Erfolge und Statistik: Der Server zählt und vergibt, hier wird nur angezeigt. S.er merkt sich, welche Belohnung schon gutgeschrieben ist */
var EZ={flagge:'M23 47V15h3.500v32ZM26.500 16l19 7-19 7Z',stern:'M32 14l5 11 12 1.300 -9 8 2.600 11.700 -10.600 -6 -10.600 6 2.600 -11.700 -9 -8 12 -1.300Z',uhr:'M21 15h22v5l-8 10 8 10v5H21v-5l8 -10 -8 -10Z',bogen:'M22 13h4q13 7 14 15.250h4v-4.250l8 6 -8 6v-4.250h-4Q39 40 26 47h-4v-2.500Q34 39 35.800 31.750H12v-3.500h23.800Q34 21 22 15.500Z',turm:'M23 47V26h-3V15h5v4h4.500v-4h5v4H39v-4h5v11h-3v21h-5v-8a4 4 0 0 0 -8 0v8Z',
    schwert:'M16 14l3 0 26 27 -3 3 -26 -27ZM48 14l-3 0 -26 27 3 3 26 -27ZM17 37l10 10 -3 1 -9 -9ZM47 37l-10 10 3 1 9 -9Z',pokal:'M22 14h20v3h7q0 12 -9 13 -2 4 -6 5v6h6v5H24v-5h6v-6q-4 -1 -6 -5 -9 -1 -9 -13h7ZM18 20q1 5 4 6v-6ZM46 20h-4v6q3 -1 4 -6Z',krone:'M15 20l9 9 8 -14 8 14 9 -9 -4 21H19Z',
    gegner:'M17 27l-6 -10 11 4q10 -7 20 0l11 -4 -6 10q3 18 -15 18T17 27ZM24 27a3 3 0 1 0 .1 0ZM40 27a3 3 0 1 0 .1 0ZM25 37q7 5 14 0Z',boss:'M18 26Q12 20 14 12q4 7 10 8 8 -3 16 0 6 -1 10 -8 2 8 -4 14 3 20 -14 20T18 26ZM23 28l7 3 -5 3ZM41 28l-7 3 5 3ZM25 38h14l-3 4h-8Z',burg:'M15 47V24h5v4h4v-4h4V13h8v11h4v4h4v-4h5v23H37v-8a5 5 0 0 0 -10 0v8Z',helm:'M18 45V28q0 -14 14 -14t14 14v17h-10V33h-8v12ZM30 9h4v8h-4Z',schild:'M32 13q8 5 16 4 0 22 -16 31Q16 39 16 17q8 1 16 -4ZM30 21v20h4V21Z'},
  EINFO={g10:['Eroberer','Erobere 10 Gebiete','flagge',1],g25:['Heerführer','Erobere 25 Gebiete','flagge',1],g50:['Landesherr','Erobere 50 Gebiete','flagge',2],g100:['Großkönig','Erobere 100 Gebiete','flagge',3],g200:['Weltenherr','Erobere 200 Gebiete','flagge',3],
    s20:['Sternsammler','Hol in 20 Gebieten alle drei Sterne','stern',1],s50:['Sternjäger','Hol in 50 Gebieten alle drei Sterne','stern',2],s100:['Sternenmeister','Hol in 100 Gebieten alle drei Sterne','stern',3],
    r120:['Standhaft','Halte 120 Sekunden in der Belagerung','uhr',1],r180:['Unbeugsam','Halte 180 Sekunden in der Belagerung','uhr',2],r220:['Bollwerk','Halte 220 Sekunden in der Belagerung','uhr',3],bogen:['Göttlich','Schieß mit dem Götterbogen','bogen',3],
    t10:['Turmsteiger','Erobere 10 Heldentürme','turm',1],ts10:['Turmkenner','Hol in 10 Heldentürmen alle drei Sterne','turm',1],ts50:['Turmflüsterer','Hol in 50 Heldentürmen alle drei Sterne','turm',2],t100:['Turmmeister','Erobere 100 Heldentürme','turm',3],d1:['Erster Sieg','Gewinne ein Duell','schwert',1],d10:['Duellkönig','Gewinne 10 Duelle','schwert',3],
    tag1:['Tagessieger','Gewinne den Turm des Tages oder die Tagesschlacht','pokal',2],woche1:['Wochensieger','Gewinne eine Wochenprüfung','krone',3],k10:['Beschützer','Besiege 10.000 Gegner','gegner',1],k100:['Schrecken','Besiege 100.000 Gegner','gegner',3],
    b100:['Bossjäger','Besiege 100 Bosse','boss',2],sl100:['Veteran','Kämpfe 100 Schlachten','schild',2],burg10:['Baumeister','Bau die Burg auf Stufe 10 aus','burg',2],held20:['Heldenschmiede','Bring einen Helden auf Stufe 20','helm',2]},
  ERF=null,ERFZEIT=0,ERFMELD=[];
function abzeichen(k,an=true){
  const e=EINFO[k];if(!e)return'';const [a,b]=an?[['#d99a5b','#a8672f'],['#dfe4ec','#9aa4b5'],['#ffd45e','#d9921f']][e[3]-1]:['#cdbda8','#b3a28c'];
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 44l-6 18 9 -4 6 6 4 -16ZM44 44l6 18 -9 -4 -6 6 -4 -16Z" fill="${an?'#a32a4c':'#b3a28c'}"/><circle cx="32" cy="30" r="29" fill="${b}"/><circle cx="32" cy="29" r="26.500" fill="${a}"/><circle cx="32" cy="30" r="21.500" fill="${an?'#3a1626':'#a08f7a'}"/><path transform="translate(32 30) scale(.72) translate(-32 -30)" d="${EZ[e[2]]}" fill="${an?a:'#d9ccb8'}" fill-rule="evenodd"/></svg>`;
}
/* In der Burg nachsehen, sobald der Spielstand gespeichert ist */
function erfolgeSehen(){
  if(!KF.nick||Date.now()-ERFZEIT<2e4)return;ERFZEIT=Date.now();
  let n=0;const h=setInterval(()=>{if(mode!=='hub'||++n>20){clearInterval(h);ERFZEIT=0;return}if(CL.ready&&!CL.busy&&!CL.dirty){clearInterval(h);erfolgeHolen()}},700);
}
async function erfolgeHolen(){
  const d=await still(()=>KF.erfolge());if(!d||!d.liste)return null;ERF=d;if(mode!=='hub'||!CL.ready)return d;
  const neu=d.liste.filter(x=>x.am&&!S.er[x.k]&&EINFO[x.k]);
  if(neu.length){for(const x of neu){S.er[x.k]=1;S.gold+=x.gold;ERFMELD.push(x)}save();if(!$('hub').hidden)scene();if(['veil','profil','turm','verlauf','skarte','meld','teil','login'].every(i=>$(i).hidden)&&!$('hub').hidden)erfolgMelden()}
  return d;
}
function erfolgMelden(){
  const n=ERFMELD.sort((a,b)=>EINFO[b.k][3]-EINFO[a.k][3]);ERFMELD=[];if(!n.length)return false;const g=n.reduce((a,x)=>a+x.gold,0),e=EINFO[n[0].k];snd('win');
  if(n.length===1)card('Erfolg: '+e[0],e[1]+'. Geschafft! Du bekommst '+num(g)+' Gold.',[['Alle Erfolge',erfolgeZeigen,M],['Schließen',shut]]);
  else card(n.length+' Erfolge geschafft','Dabei sind '+n.slice(0,3).map(x=>EINFO[x.k][0]).join(', ')+(n.length>3?' und '+(n.length-3)+(n.length===4?' weiterer':' weitere'):'')+'. Du bekommst zusammen '+num(g)+' Gold.',[['Alle Erfolge',erfolgeZeigen,M],['Schließen',shut]]);
  const b=document.createElement('div');b.className='abzreihe';b.innerHTML=n.slice(0,3).map(x=>abzeichen(x.k)).join('');$('acts').prepend(b);return true;
}
var dauer=s=>s>=3600?Math.floor(s/3600)+' Std. '+Math.floor(s%3600/60)+' Min.':Math.floor(s/60)+' Min.';
async function erfolgeZeigen(){
  alleZu();const st=$('estat'),li=$('eliste');st.textContent=li.textContent='';$('erfolgseite').hidden=false;$('hub').hidden=true;$('erfolgseite').scrollTop=0;$('ekonto').hidden=!!KF.nick;
  $('einfo').textContent=KF.nick?'Wird geladen …':'Mit einem Konto sammelst du Erfolge, bekommst dafür Gold und siehst deine Statistik. Das hier wartet auf dich:';
  let d=KF.nick?await erfolgeHolen():{liste:Object.keys(EINFO).map(k=>({k,wert:0,ziel:0})),lieblinge:[]};ERFMELD=[];if($('erfolgseite').hidden)return;
  if(!d){$('einfo').textContent='Dafür brauchst du eine Verbindung zum Server.';return}
  if(KF.nick){
    const s=d.statistik,Z=s?[['Schlachten',num(s.angriffe+s.belagerungen)],['Siegquote',s.angriffe?Math.round(100*s.siege/s.angriffe)+' %':'–'],['Besiegte Gegner',num(s.gegner)],['Besiegte Bosse',num(s.bosse)],['Zeit im Kampf',dauer(s.sekunden)],['Meistgespielt',Math.max(...s.held)?HERO[s.held.indexOf(Math.max(...s.held))].n:'–']]:[];
    for(const [a,b] of Z){const e=document.createElement('p'),v=document.createElement('b');v.textContent=b;e.append(v,a);st.append(e)}
    $('eseit').textContent=s?'Gezählt seit '+s.seit.split('-').reverse().map(Number).join('.')+'. Die Siegquote gilt für Angriffe auf Gebiete.':'Deine Statistik beginnt mit der nächsten Schlacht.';
  }else $('eseit').textContent='';
  const waehlen=async neu=>{
    const alt=d.lieblinge,y=$('erfolgseite').scrollTop;d.lieblinge=neu;zeichne();$('erfolgseite').scrollTop=y;
    const r=await still(()=>KF.lieblinge(neu));if(!r&&d.lieblinge===neu){d.lieblinge=alt;zeichne();$('einfo').textContent='Das hat nicht geklappt. Bitte versuch es noch einmal.'}
  };
  const zeichne=()=>{
    const L=d.lieblinge,da=d.liste.filter(x=>x.am).length;if(KF.nick)$('einfo').textContent=da+' von '+d.liste.length+' geschafft. '+(da?(L.length?'Diese Abzeichen sehen andere auf deiner Spielerkarte. Tippe unten, um sie zu ändern.':'Tippe unten auf bis zu drei Abzeichen für deine Spielerkarte. Bis dahin stehen dort deine neuesten.'):'Für jeden Erfolg bekommst du einmalig Gold.');
    li.textContent='';const w=$('ewahl');w.textContent='';w.hidden=!KF.nick||!da;
    if(!w.hidden)for(let i=0;i<3;i++){const k=L[i],e=document.createElement(k?'button':'span');if(k){e.innerHTML=abzeichen(k);e.append(EINFO[k][0]);e.setAttribute('aria-label',EINFO[k][0]+' von der Karte nehmen');e.onclick=()=>waehlen(L.filter(x=>x!==k))}else e.textContent='Platz frei';w.append(e)}
    for(const x of d.liste){
      const e=EINFO[x.k];if(!e)continue;const b=document.createElement(x.am?'button':'div'),t=document.createElement('b'),p=document.createElement('small'),lieb=L.includes(x.k);b.className='erf'+(x.am?'':' offen')+(lieb?' lieb':'');b.innerHTML=abzeichen(x.k,!!x.am);t.textContent=e[0];p.textContent=e[1];b.append(t,p);
      if(!x.am&&x.ziel>1){const i=document.createElement('i'),j=document.createElement('u'),n=document.createElement('small');j.style.width=100*x.wert/x.ziel+'%';i.append(j);n.textContent=(x.k==='bogen'?'Beste Stufe: ':'')+num(x.wert)+' von '+num(x.ziel);b.append(i,n)}
      if(x.gold&&!x.am){const g=document.createElement('small');g.className='egold';g.textContent=num(x.gold)+' Gold';b.append(g)}
      if(x.am){b.setAttribute('aria-pressed',lieb);const m=document.createElement('small');m.className=lieb?'emark':'eda';m.textContent=lieb?'✓ Auf deiner Karte':'Geschafft am '+new Date(x.am).toLocaleDateString('de-AT',{timeZone:'Europe/Vienna',day:'numeric',month:'numeric',year:'2-digit'});b.append(m);
        b.onclick=()=>{if(!lieb&&L.length>=3){$('einfo').textContent='Alle drei Plätze sind belegt. Tippe zuerst hier auf ein Abzeichen, um es zu entfernen.';$('einfo').scrollIntoView({block:'center'});return}
          waehlen(lieb?L.filter(k=>k!==x.k):[...L,x.k])}}
      li.append(b);
    }
  };
  zeichne();
}
function erfolgeWeg(){$('erfolgseite').hidden=true;$('hub').hidden=false}
function erfolgeStart(){$('ezu').onclick=erfolgeWeg;$('ekonto').onclick=()=>{erfolgeWeg();KF.konto()};$('perf').onclick=erfolgeZeigen;$('erfolgseite').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')erfolgeWeg()})}
