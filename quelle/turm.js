/* ---------- Heldenturm ---------- Rätsel: Räume in kluger Reihenfolge erobern, bis der Held stärker ist als der Boss.
   Räume: g Gegner, t Trank, x Verdoppler, f Falle, k Schlüssel, c Truhe. Drei Räume je Stockwerk, Raum 0 ist unten links. */
var T=null,TAG=null;
function zufall(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function nachbarn(c,n){return[c%3>0?c-1:-1,c%3<2?c+1:-1,c-3,c+3].filter(q=>q>=0&&q<n)}
/* Der Turm entsteht entlang eines gültigen Weges, deshalb ist er immer lösbar */
function turmBauen(nr){
  const z=zufall(nr*7919+13),h=nr<3?3:nr<7?4:nr<14?5:6,n=h*3,r=[],da=new Set(),st=[],m=(a,b)=>Math.max(a,Math.floor(b));let p=8+Math.floor(z()*6),p0=p,offen=[0,1,2],keys=0,kg=0,xs=0,oben=0;
  for(let i=1;i<=n;i++){
    const c=offen.splice(Math.floor(z()*offen.length),1)[0],x=z(),w=z();da.add(c);let a,v;
    if(i>4&&nr>2&&xs<1&&x<.12){a='x';v=2;xs=1;p*=2}
    else if(i>1&&nr>3&&kg<(h>4?2:1)&&x<.24){a='k';v=0;kg++;keys++}
    else if(keys>0&&x<.45){a='c';v=m(2,p*(.5+.4*w));keys--;p+=v}
    else if(i>1&&nr>1&&x>.88){a='f';v=m(1,p*(.12+.25*w));p-=v}
    else if(i>1&&x>.76){a='t';v=m(1,p*(.1+.25*w));p+=v}
    else{a='g';v=m(1,p*(.25+.55*w));p+=v}
    r[c]=[a,v];st.push(p);if(c>=n-3&&!oben)oben=i;for(const q of nachbarn(c,n))if(!da.has(q)&&!offen.includes(q))offen.push(q);
  }
  const k=Math.max(oben,Math.ceil(n*Math.min(.75,.6+nr*.01)));return{h,p:p0,boss:m(1,st[k-1]*.95),r};
}
/* Neue Kraft nach einem Raum, null wenn es nicht geht */
function wirkung([a,v],p,keys){return a==='g'?p>v?p+v:null:a==='t'?p+v:a==='x'?p*2:a==='f'?p>v?p-v:null:a==='c'?keys>0?p+v:null:p}
/* Kürzester Weg samt höchster Kraft. Für jede Raummenge zählt nur die größte erreichbare Kraft */
function loesen(t){
  const n=t.r.length,top=7<<(n-3),nb=t.r.map((_,c)=>nachbarn(c,n).reduce((m,q)=>m|1<<q,0)),kb=t.r.reduce((m,x,c)=>x[0]==='k'?m|1<<c:m,0),cb=t.r.reduce((m,x,c)=>x[0]==='c'?m|1<<c:m,0),bc=x=>{let k=0;while(x){x&=x-1;k++}return k};
  let L=new Map([[0,t.p]]);
  for(let i=1;i<=n;i++){const N=new Map();let best=0;
    for(const [m,p] of L){const keys=bc(m&kb)-bc(m&cb);for(let c=0;c<n;c++){if(m>>c&1||!(c<3||nb[c]&m))continue;const q=wirkung(t.r[c],p,keys);if(q==null)continue;const u=m|1<<c;if(!(N.get(u)>=q)){N.set(u,q);if(u&top&&q>t.boss&&q>best)best=q}}}
    if(best)return{zuege:i+1,kraft:best};L=N}
  return null;
}
var RB={t:'<path d="M20 6h8v8l8 14a9 9 0 0 1-8 14H20a9 9 0 0 1-8-14l8-14Z" fill="#e8f6ff"/><path d="M15 26h18l3 5a8 8 0 0 1-7 10H19a8 8 0 0 1-7-10Z" fill="#3fae6a"/><path d="M18 3h12v6H18Z" fill="#8a5426"/>',
  x:'<path d="M20 6h8v8l8 14a9 9 0 0 1-8 14H20a9 9 0 0 1-8-14l8-14Z" fill="#f3e8ff"/><path d="M14 24h20l2 7a8 8 0 0 1-7 10H19a8 8 0 0 1-7-10Z" fill="#8a4fd0"/><path d="M18 3h12v6H18Z" fill="#ffc23d"/><path d="M24 26l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5Z" fill="#ffe94d"/>',
  f:'<path d="M4 40L11 14L18 40ZM17 40L24 8L31 40ZM30 40L37 14L44 40Z" fill="#c9ced6"/><path d="M11 14L18 40H11ZM24 8L31 40H24ZM37 14L44 40H37Z" fill="#8b95a3"/><path d="M3 38h42v6H3Z" fill="#5a3426"/>',
  k:'<circle cx="16" cy="24" r="10" fill="none" stroke="#ffc23d" stroke-width="6"/><path d="M26 21h19v6h-4v6h-5v-6h-3v4h-4v-4h-3Z" fill="#ffc23d"/>',
  c:'<path d="M6 22Q6 10 24 10T42 22Z" fill="#b5692e"/><path d="M6 22h36v19H6Z" fill="#8a4a1d"/><path d="M6 20h36v5H6ZM11 11h4v30h-4ZM33 11h4v30h-4Z" fill="#ffc23d"/><circle cx="24" cy="26" r="5" fill="#3a1626"/>'};
var BILDER={},bildVon=(k,f)=>BILDER[k]=BILDER[k]||f();
function zellBild(a,v,p0,c){return a==='g'?bildVon('g'+T.th+(v>p0*6?1:(c*7+v)%3===0?3:0),()=>art(T.th).f[v>p0*6?1:(c*7+v)%3===0?3:0].toDataURL()):'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'+RB[a]+'</svg>')}
function turmStart(tag,nr=S.tu){
  frisch();
  const t=tag?TAG.turm:turmBauen(nr);audio();shut();
  T={...t,tag,nr,th:tag?new Date(TAG.tag).getDate()%8:(nr-1)%8,weg:[],par:null,fertig:false};if(tag){T.ts=tagLesen();T.weg=T.ts.w.slice()}$('turm').hidden=false;$('theld').src=FACE(S.hero);turmZeichnen();setTimeout(()=>{if(T)T.par=loesen(T)},60);
}
/* Turm des Tages: Versuche und Spielzeit. Ein Neubeginn zählt, sobald wieder der erste Zug fällt. Neuladen setzt nichts zurück */
var TSK=()=>'kronfeste_turm_'+(KF.nick?KF.nick.toLowerCase():'*gast'),minuten=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')+'\u00a0min',versuche=n=>n+(n===1?' Versuch':' Versuche');
function tagLesen(){
  let o;try{o=JSON.parse(localStorage.getItem(TSK()))}catch(e){}const t=TAG.turm,m=(TAG.meine||{}).turm||{},r={d:TAG.tag,v:0,s:0,w:[],k:Promise.resolve()};
  if(o&&o.d===r.d){r.v=clamp(Math.floor(+o.v||0),0,999);r.s=clamp(+o.s||0,0,86400);let p=t.p,k=0;for(const c of Array.isArray(o.w)?o.w:[]){if(!t.r[c]||r.w.includes(c)||!(c<3||nachbarn(c,t.r.length).some(q=>r.w.includes(q)))||(p=wirkung(t.r[c],p,k))==null)break;k+=t.r[c][0]==='k'?1:t.r[c][0]==='c'?-1:0;r.w.push(c)}}
  r.v=Math.max(r.v,m.versuche||0);return r;
}
function tagMerken(){if(!T||!T.tag)return;const s=T.ts;s.w=T.fertig?[]:T.weg.slice();try{localStorage.setItem(TSK(),JSON.stringify({d:s.d,v:s.v,s:Math.round(s.s*10)/10,w:s.w}))}catch(e){}}
function tagVersuch(){const s=T.ts;s.v=Math.min(999,s.v+1);if(KF.nick)s.k=s.k.then(()=>still(()=>KF.turmVersuch(s.d))).then(d=>{if(d&&d.versuch>s.v)s.v=d.versuch})}
/* Die Uhr läuft nur, solange der Turm offen und zu sehen ist */
var TUHR=0;
setInterval(()=>{const n=performance.now(),d=Math.min(1.5,(n-TUHR)/1000);TUHR=n;if(!T||!T.tag){$('tuz').textContent='';return}if(!T.fertig&&!document.hidden&&$('veil').hidden&&!$('turm').hidden){const a=Math.floor(T.ts.s/3);T.ts.s=Math.min(86400,T.ts.s+d);if(a!==Math.floor(T.ts.s/3))tagMerken()}$('tuz').textContent='Versuch '+Math.max(1,T.ts.v+(T.weg.length||T.fertig?0:1))+', '+minuten(T.ts.s)},250);
addEventListener('pagehide',()=>tagMerken());
function turmStand(){let p=T.p,k=0;for(const c of T.weg){p=wirkung(T.r[c],p,k);if(T.r[c][0]==='k')k++;if(T.r[c][0]==='c')k--}return{p,k}}
function turmZeichnen(){
  const {p,k}=turmStand(),da=new Set(T.weg),n=T.r.length,hier=T.weg[T.weg.length-1],box=$('raeume');
  $('tuti').textContent=T.tag?'Turm des Tages':'Heldenturm '+T.nr;const zug=T.weg.length+(T.fertig?1:0);$('tuin').textContent=zug+(zug===1?' Zug':' Züge')+(k?', '+k+' Schlüssel':'');$('tkraft').textContent=num(p);$('tzur').disabled=$('tneu').disabled=!T.weg.length||T.fertig;
  box.textContent='';box.style.gridTemplateRows=`1.25fr repeat(${T.h},1fr)`;
  const knopf=(bild,text,cls,name,f)=>{const b=document.createElement('button');b.className='raum '+cls;b.setAttribute('aria-label',name);if(bild){const m=new Image();m.src=bild;m.alt='';b.append(m)}if(text){const t=document.createElement('b');t.textContent=text;b.append(t)}b.onclick=f;box.append(b);return b},setz=(b,z,s)=>{b.style.gridRow=z;b.style.gridColumn=s;return b};
  const oben=T.weg.some(c=>c>=n-3);setz(knopf(T.fertig?FACE(S.hero):bildVon('b'+T.th,()=>art(T.th).b[0].toDataURL()),T.fertig?'':num(T.boss),'boss'+(oben?'':' zu')+(p>T.boss?' gut':' stark'),'Boss mit Kraft '+T.boss,()=>turmTipp('B')),'1','1 / 4');
  for(let y=T.h-1;y>=0;y--)for(let x=0;x<3;x++){
    const c=y*3+x,[a,v]=T.r[c],frei=c<3||nachbarn(c,n).some(q=>da.has(q)),geht=wirkung(T.r[c],p,k)!=null;let b;
    if(da.has(c))b=knopf(c===hier&&!T.fertig?FACE(S.hero):'','','leer'+(c===hier&&!T.fertig?' hier':''),'Leerer Raum',()=>{});
    else b=knopf(zellBild(a,v,T.p,c),{g:num(v),t:'+'+num(v),x:'×2',f:'−'+num(v),k:'',c:'+'+num(v)}[a],(frei?'':'zu ')+(geht?'gut':'stark')+(a==='g'?'':' ding'),{g:'Gegner mit Kraft '+v,t:'Trank plus '+v,x:'Verdoppler',f:'Falle minus '+v,k:'Schlüssel',c:'Truhe plus '+v}[a],()=>turmTipp(c));
    setz(b,T.h-y+1,x+1);b.dataset.c=c;
  }
  /* Türen sitzen auf den Wänden und stehen offen, sobald einer der beiden Räume leer ist */
  const tuer=(z,s,art,auf)=>{const t=document.createElement('i');t.className='tuer '+art+(auf?' auf':'');setz(t,z,s);box.append(t)};
  for(let c=0;c<n;c++){const x=c%3,z=T.h-Math.floor(c/3)+1;if(x<2)tuer(z,x+1,'rechts',da.has(c)||da.has(c+1));tuer(z,x+1,'oben',da.has(c)||da.has(c+3));if(c<3)tuer(z,x+1,'unten',true)}
}
function ruettel(b,t){b.classList.remove('nein');void b.offsetWidth;b.classList.add('nein');$('tuin').textContent=t;snd('hurt')}
/* Weg des Helden durch die leeren Räume. S ist der Platz vor dem Turm, B der Boss */
function turmWeg(ziel){
  const n=T.r.length,da=new Set(T.weg),von=T.weg.length?T.weg[T.weg.length-1]:'S',vor=new Map([[von,null]]),Q=[von];
  const nb=q=>q==='S'?[0,1,2]:[...nachbarn(q,n),...(q<3?['S']:[]),...(q>=n-3?['B']:[])];
  while(Q.length){const q=Q.shift();if(q===ziel)break;for(const w of nb(q))if(!vor.has(w)&&(w===ziel||w==='S'||da.has(w))){vor.set(w,q);Q.push(w)}}
  if(!vor.has(ziel))return null;const o=[];for(let q=ziel;q!=null;q=vor.get(q))o.unshift(q);return o;
}
async function laufen(weg){
  const box=$('raeume'),R=box.getBoundingClientRect(),p=weg.map(q=>{if(q==='S')return[R.width/2,R.height+24];const r=(q==='B'?box.firstChild:box.querySelector('[data-c="'+q+'"]')).getBoundingClientRect();return[r.left-R.left+r.width/2,r.top-R.top+r.height/2]});
  if(!Element.prototype.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const h=box.querySelector('.hier img');if(h)h.style.visibility='hidden';
  const m=new Image();m.src=FACE(S.hero);m.alt='';m.className='laeufer';box.append(m);
  await m.animate(p.map(([x,y])=>({transform:`translate(${x-26}px,${y-26}px)`})),{duration:Math.min(750,150+130*(p.length-1)),easing:'linear',fill:'forwards'}).finished.catch(()=>{});m.remove();
}
/* Schnelles Tippen: weitere Räume warten, bis der Held angekommen ist */
async function turmTipp(ziel){
  const t=T;if(!t||t.fertig)return;if(t.lauf){if(t.folge.length<20)t.folge.push(ziel);return}
  t.lauf=true;t.folge=[ziel];
  while(T===t&&!t.fertig&&t.folge.length)if(!await(ziel=t.folge.shift(),ziel==='B'?turmBoss():turmZug(ziel)))t.folge=[];
  t.lauf=false;
}
async function turmZug(c){
  const t=T,{p,k}=turmStand(),[a,v]=T.r[c],b=$('raeume').querySelector('[data-c="'+c+'"]');if(T.weg.includes(c))return true;
  const weg=turmWeg(c);if(!weg)return ruettel(b,'Leere zuerst einen Raum direkt daneben');
  if(wirkung(T.r[c],p,k)==null)return ruettel(b,a==='c'?'Dafür brauchst du einen Schlüssel':a==='f'?'Diese Falle überlebst du noch nicht':'Zu stark! Du brauchst mehr als '+num(v));
  await laufen(weg);if(T!==t)return false;
  T.weg.push(c);if(T.tag){if(T.weg.length===1)tagVersuch();tagMerken()}snd({g:'pop',t:'gate',x:'weapon',f:'hurt',k:'coin',c:'coin'}[a]);turmZeichnen();return true;
}
async function turmBoss(){
  const t=T,{p}=turmStand(),b=$('raeume').firstChild,weg=turmWeg('B');
  if(!weg)return ruettel(b,'Kämpf dich erst bis ganz nach oben');if(p<=T.boss)return ruettel(b,'Zu stark! Du brauchst mehr als '+num(T.boss));
  await laufen(weg);if(T!==t)return false;T.fertig=true;tagMerken();snd('win');turmZeichnen();$('tkraft').textContent=num(p+T.boss);setTimeout(()=>{if(T===t)turmEnde(p)},700);
}
function sternGross(st){sternKlang(st);$('act0').style.cssText='text-align:center;font-size:36px;line-height:1;color:#d9921f;opacity:1;margin:0'}
function turmEnde(p){
  T.par=T.par||loesen(T);const z=T.weg.length+1,d=z-T.par.zuege,st=d<=0?3:d<=2?2:1,sterne='★★★'.slice(0,st)+'☆☆☆'.slice(st),kurz='Du hast '+z+' Züge gebraucht'+(d>0?', es geht in '+T.par.zuege+'.':', kürzer geht es nicht!');
  const zu=()=>{T=null;$('turm').hidden=true;hub()},nochmal=()=>{shut();T.weg=[];T.fertig=false;turmZeichnen()};
  if(T.tag){
    const erst=S.td!==TAG.tag,g=100+20*S.L;if(erst){S.td=TAG.tag;S.gold+=g;S.hx[S.hero]=(S.hx[S.hero]||0)+10+S.L;save()}
    card('Tagesturm geschafft',kurz+' '+versuche(T.ts.v)+', '+minuten(T.ts.s)+'.'+(erst?' Belohnung: '+num(g)+' Gold.':''),[[sterne,()=>{},{off:1}],['Nochmal versuchen',nochmal],['Rangliste',()=>{zu();shut();KF.board('turm')}],['Zur Burg',zu,M]]);sternGross(st);
    const tx=$('tx').textContent;KF.turm(T.weg,T.ts).then(s=>{if($('tx').textContent===tx)$('tx').textContent=tx+' '+s});return;
  }
  if(T.nr<S.tu)return turmNachholen(st,kurz,sterne,zu,nochmal);
  turmMerken(S.tu,Math.max(st,S.tb));const alt=S.tb,g=st>alt?Math.round((50+14*S.L)*((alt?0:1)+.25*(st-alt))):0;if(st>alt){S.gold+=g;S.tz+=st-alt;S.tb=st;if(!alt)S.hx[S.hero]=(S.hx[S.hero]||0)+5+Math.round(S.L/2);save()}
  const weiter=()=>{S.tu++;S.tb=0;save();turmStart(false)};
  card('Turm '+S.tu+' erobert',kurz+(g?' Beute: '+num(g)+' Gold.':''),[[sterne,()=>{},{off:1}]].concat(st<3?[['Nochmal für 3 Sterne',nochmal]]:[],[['Nächster Turm',weiter,M],['Zur Burg',zu]]));sternGross(st);
}
/* ---------- Alle Türme ---------- S.ti hat je Turm eine Ziffer: Sterne oder 0 für unbekannt. Früher zählte nur die Summe S.tz */
var turmFehlt=()=>Math.max(0,3*(S.tu-1)-(S.tz-S.tb)),turmSterne=nr=>turmFehlt()?+(S.ti[nr-1]||0):3;
function turmMerken(nr,st){if(nr>3000)return;const a=S.ti.padEnd(nr,'0');S.ti=a.slice(0,nr-1)+Math.max(st,+a[nr-1])+a.slice(nr)}
function turmNachholen(st,kurz,sterne,zu,nochmal){
  const nr=T.nr,f=turmFehlt(),alt=turmSterne(nr)||Math.max(1,3-f),neu=Math.min(f,Math.max(0,st-alt)),g=Math.round((50+14*S.L)*.25*neu);turmMerken(nr,st);if(neu){S.tz+=neu;S.gold+=g}save();
  card('Turm '+nr+' geschafft',kurz+(neu?' '+(neu===1?'Ein neuer Stern':neu+' neue Sterne')+', dazu '+num(g)+' Gold.':''),[[sterne,()=>{},{off:1}]].concat(st<3?[['Nochmal für 3 Sterne',nochmal]]:[],[['Alle Türme',()=>{zu();alleTuerme(Math.ceil((S.tu-1)/20)-Math.ceil(nr/20))},M],['Zur Burg',zu]]));sternGross(st);
}
function alleTuerme(blatt){
  const n=S.tu-1,B=Math.max(1,Math.ceil(n/20)),f=turmFehlt(),b=clamp(blatt||0,0,B-1),von=(B-1-b)*20+1,bis=Math.min(n,von+19);
  card('Alle Türme',f?'Dir '+(f===1?'fehlt noch 1 Stern':'fehlen noch '+num(f)+' Sterne')+'. Tipp auf einen Turm und hol sie nach. Bei ? kennt das Spiel deine Sterne noch nicht.':'Alle '+num(n*3)+' Sterne geholt. Der Turmwächter verneigt sich.',[['Zurück',()=>turmMenue(),M]]);
  const g=document.createElement('div'),z=document.createElement('div'),s=document.createElement('span'),k=(t,x,name)=>{const e=document.createElement('button');e.textContent=t;e.disabled=x<0||x>=B;e.setAttribute('aria-label',name);e.onclick=()=>alleTuerme(x);return e};g.className='tgitter';z.className='tblatt';
  for(let i=von;i<=bis;i++){const st=turmSterne(i),e=document.createElement('button'),m=document.createElement('small');e.textContent=i;m.textContent=st?'★★★'.slice(0,st)+'☆☆☆'.slice(st):'?';e.append(m);if(st===3)e.className='voll';e.setAttribute('aria-label','Turm '+i+', '+(st?st+' Sterne':'Sterne unbekannt'));e.onclick=()=>turmStart(false,i);g.append(e)}
  s.textContent=von<bis?'Turm '+von+' bis '+bis:'Turm '+von;z.append(k('‹',b+1,'Frühere Türme'),s,k('›',b-1,'Spätere Türme'));if(B>1)$('acts').prepend(g,z);else $('acts').prepend(g);
}
/* ---------- Heldenturm und Arena ---------- */
var TB={burg:10,kas:10,schm:10,sch:10,mine:1,held:10},TR=['wind','eil','nebel','zwil','wind+eil','nebel+eil','zwil+wind','nebel+zwil','wind+nebel','zwil+eil'];
function tagesPlan(tag){const n=Math.floor(Date.parse(tag+'T00:00:00Z')/864e5),ks=TR[n*7%10].split('+'),a=ks.map(k=>REGEL.find(r=>r.k===k));return{los:tag>'2027-01-02'?'t'+tag:'',hero:n%4,th:n*3%8,ks,n:a.map(x=>x.n).join(' + '),d:a.map(x=>x.d).join('. '),hp:a.reduce((p,x)=>p*x.hp,1),z:a.length}}
var wienHeute=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna'}).format(new Date()),tagNr=t=>Math.floor(Date.parse(t+'T00:00:00Z')/864e5),
  montagWien=()=>{const n=tagNr(wienHeute());return new Date((n-(n+3)%7)*864e5).toISOString().slice(0,10)},still=async f=>{try{const d=await f();return d&&!d.fehler?d:null}catch(e){return null}},offen=t=>$('ti').textContent===t&&!$('veil').hidden;
/* Neu ist eine Wochenregel, die der Spieler noch nicht gesehen hat, und jedes Duellergebnis eines Freundes */
var arenaNeu=()=>S.L>4?(S.wo!==montagWien())+DUELLNEU.length:DUELLNEU.length;
function wocheGesehen(m){if(S.wo!==m){S.wo=m;save();if(mode==='hub')scene()}}
function turmErklaeren(){if(S.tu===1&&!S.tz)card('So geht der Turm','Räume leeren bringt Kraft. Besiegen kannst du nur, wer schwächer ist als du. Dein Held geht durch offene Türen, also in jeden Raum direkt neben, über oder unter einem leeren. Schräg geht es nicht. Schlag den Boss ganz oben in möglichst wenigen Zügen.',[['Los geht’s',shut,M]])}
async function turmMenue(){
  if(S.tb){S.tu++;S.tb=0;save();scene()}
  const zeig=(sub,off,sieger)=>card('Heldenturm','Räume leeren bringt Kraft. Schlag den Boss ganz oben in möglichst wenigen Zügen.'+(sieger?' Gestern vorn: '+sieger+'.':''),[
    ['Turm '+S.tu,()=>{turmStart(false);turmErklaeren()},{main:1,sub:'Dein nächster Turm'}],
    ['Turm des Tages',()=>{turmStart(true);turmErklaeren()},{off,sub}],
    ...(S.tu>1?[['Alle Türme',()=>alleTuerme(),{sub:turmFehlt()?num(turmFehlt())+(turmFehlt()===1?' Stern fehlt':' Sterne fehlen')+' dir noch':'Alle Sterne geholt'}]]:[]),
    ['Rangliste',()=>{shut();KF.board('turm')},{half:1}],['Schließen',shut,{half:1}]]);
  zeig('Wird geladen …',true);const d=await still(()=>KF.tagHolen());if(!offen('Heldenturm'))return;
  if(!d||!d.turm)return zeig('Dafür brauchst du eine Verbindung zum Server',true);
  TAG=d;const m=(d.meine||{}).turm;zeig(m&&m.wert?'Dein Bestes: '+m.wert+' Züge, Kraft '+num(m.neben)+(m.beste?', '+versuche(m.beste):''):'Für alle gleich, die wenigsten Züge gewinnen',false,(d.gestern||{}).turm);
}
async function arena(){
  card('Arena','Wird geladen …',[['Schließen',shut]]);const auf=S.L>5;
  const [d,w,u]=await Promise.all([auf?still(()=>KF.tagHolen()):null,still(()=>KF.pruefungHolen()),KF.nick?still(()=>KF.duelle(false)):null]);
  if(!offen('Arena'))return;if(u&&u.liste)duelleMerken(u);
  const p=d&&tagesPlan(d.tag),m=d&&(d.meine||{}).schlacht;if(p)p.best=m&&m.wert||0;const v=m?m.versuche:0,r=w&&w.regel,q=r&&wochenPlan(r),x=r&&w.meine||{},rest=r?7-tagNr(wienHeute())+tagNr(r.montag):0,netz='Dafür brauchst du eine Verbindung zum Server',vorn=(d&&d.gestern||{}).schlacht,D=DUELLNEU;
  card('Arena','Hier kämpfen alle mit derselben Burg. Deine Ausbauten zählen nicht, nur dein Können.'+(vorn?' Gestern in der Tagesschlacht vorn: '+vorn+'.':'')+(KF.nick?'':' Für die Ranglisten brauchst du ein Konto.'),[
    ['Wochenprüfung',()=>pruefung(),{main:1,off:!r,sub:r?q.n+' mit '+HERO[q.hero].n+', '+(rest>1?'noch '+rest+' Tage':'nur noch heute')+'. '+(x.wert?'Dein\u00a0Bestes:\u00a0'+x.wert+'\u00a0s, Platz\u00a0'+x.platz:'Du warst noch nicht dabei'):netz}],
    ['Tagesschlacht',()=>tagesschlacht(p),{main:1,off:!p||v>=3,sub:!auf?'Öffnet sich, sobald du 5 Gebiete erobert hast':!p?netz:p.n+' mit '+HERO[p.hero].n+'. '+(m&&m.wert?'Dein\u00a0Bestes:\u00a0'+m.wert+'\u00a0s. ':'')+(KF.nick?v>=3?'Heute schon 3-mal gespielt':'Noch\u00a0'+(3-v)+'\u00a0von\u00a03\u00a0Versuchen':'')}],
    ['Duelle',duelleZeigen,{main:D.length>0,sub:D.length===1?D[0]:D.length?D.length+' neue Ergebnisse von deinen Freunden':'Fordere deine Freunde heraus'}],
    ['Ranglisten',()=>{shut();KF.board('pruefung')},{half:1}],['Schließen',shut,{half:1}]]);
  if(r)wocheGesehen(r.montag);
}
/* Wochenprüfung: gleiche Burg für alle, die Regel der Woche kommt vom Server */
function wochenPlan(w){const a=w.ks.map(k=>REGEL.find(r=>r.k===k)).filter(Boolean);return{los:w.montag>='2027-01-04'?'w'+w.montag:'',hero:w.held,th:w.th,ks:w.ks,n:a.map(x=>x.n).join(' + '),d:a.map(x=>x.d).join('. '),hp:a.reduce((p,x)=>p*x.hp,1),z:a.length,woche:w.montag}}
async function pruefung(){
  card('Wochenprüfung','Wird geladen …',[['Schließen',shut]]);let d;try{d=await KF.pruefungHolen()}catch(e){d=null}
  if($('ti').textContent!=='Wochenprüfung'||$('veil').hidden)return;
  if(!d||!d.regel){$('tx').textContent='Dafür brauchst du eine Verbindung zum Server.';return}
  wocheGesehen(d.regel.montag);const p=wochenPlan(d.regel),m=d.meine||{};p.best=m.wert||0;
  card('Wochenprüfung','Diese Woche: '+p.n+'. '+p.d+'. Alle kämpfen mit '+HERO[p.hero].n+' und derselben Burg, deine Ausbauten zählen hier nicht. Du hast bis Sonntag um Mitternacht beliebig viele Versuche, der beste zählt.'+(m.wert?' Dein Bestes: '+m.wert+' s, Platz '+m.platz+' von '+d.dabei+'.':d.dabei?' Schon dabei: '+num(d.dabei)+'.':'')+(d.sieger?' Letzte Woche hat '+d.sieger+' gewonnen und trägt die Krone.':' Wer gewinnt, trägt nächste Woche eine Krone.')+(KF.nick?'':' Für die Rangliste brauchst du ein Konto.'),
    [['Los geht’s',()=>pruefungLos(p),M],['Rangliste',()=>{shut();KF.board('pruefung')},{half:1}],['Schließen',shut,{half:1}]]);
}
async function pruefungLos(p){
  if(KF.muss)return start('endlos');audio();let l=null;
  if(KF.nick){card('Wochenprüfung','Wird vorbereitet …',[]);let d;try{d=await KF.pruefungStart()}catch(e){d=null}
    if(!d||d.fehler||!d.lauf){card('Wochenprüfung','Keine Verbindung zum Server. Bitte versuch es später nochmal.',[['Schließen',shut,M]]);return}l=d.lauf}
  start('endlos',0,{...p,b:TB,lauf:l});
}
async function tagesschlacht(p){
  if(KF.muss)return start('endlos');audio();let l=null;
  if(KF.nick){card('Tagesschlacht','Wird vorbereitet …',[]);let d;try{d=await KF.tagStart()}catch(e){d=null}
    if(!d||d.fehler){card('Tagesschlacht',d&&d.fehler==='versuche'?'Du hast deine drei Versuche für heute schon gespielt. Morgen geht es weiter.':'Keine Verbindung zum Server. Bitte versuch es später nochmal.',[['Schließen',shut,M]]);return}l=d.lauf}
  start('endlos',0,{b:TB,...p,lauf:l});
}
