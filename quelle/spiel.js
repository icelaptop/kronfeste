/* ---------- Spielstand ---------- */
var $=i=>document.getElementById(i),KEY='kronfeste1_'+(KF.nick?KF.nick.toLowerCase():'*gast'),R=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,num=v=>Math.round(v).toLocaleString('de-DE'),
  /* Große Zahlen in der Schlacht kurz: 68,8 Mio. */
  EINH=['Mio.','Mrd.','Bio.','Brd.','Trio.','Trd.'],kurz=v=>{if(v<999950)return num(v);let i=0;v/=1e6;while(v>=999.95&&i<5){v/=1e3;i++}return v.toLocaleString('de-DE',{maximumFractionDigits:v<99.95?1:0})+'\u00a0'+EINH[i]};
var S={L:1,gold:0,best:0,snd:true,fail:0,hero:0,seen:0,mus:true,fw:true,tn:true,ti:'',ei:{d:'',k:[]},eg:[],ak:[],auto:false,nj:0,tut:0,tip:0,tu:1,tb:0,tz:0,td:'',wo:'',er:{},know:{},hx:[0,0,0,0],st:{},day:{d:'',p:{},c:[]},ts:Date.now(),b:{burg:1,kas:1,schm:1,sch:1,mine:1,held:1}};
var EIER=['drache','mond','sonne','katze','bull'];
function sauber(o){
  o=o&&typeof o==='object'?o:{};const z=(v,d,a,b)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},g=(v,d,a,b)=>Math.floor(z(v,d,a,b)),r={};
  r.L=g(o.L,1,1,9999);r.gold=g(o.gold,0,0,1e9);r.best=g(o.best,0,0,3600);r.snd=o.snd!==false;r.mus=o.mus===undefined?r.snd:o.mus!==false;r.fw=o.fw!==false;r.tn=o.tn==='n'?'n':o.tn!==false;r.ti=/^[0-3]{0,3000}$/.test(o.ti)?o.ti:'';const ei=o.ei&&typeof o.ei==='object'?o.ei:{};r.ei={d:/^\d{4}-\d\d-\d\d$/.test(ei.d)?ei.d:'',k:Array.isArray(ei.k)?['drache','mond','sonne','katze'].filter(x=>ei.k.includes(x)):[]};r.eg=EIER.filter(x=>r.ei.k.includes(x)||Array.isArray(o.eg)&&o.eg.includes(x));r.ak=Array.isArray(o.ak)?o.ak.map(Number).filter(x=>x>0&&x<1e9).slice(-20):[];r.auto=o.auto===true;r.nj=g(o.nj,0,0,9999);r.rn=g(o.rn,0,0,9999);r.tut=g(o.tut,0,0,1);r.tip=o.tip===undefined?(r.L>1)+2*(r.L>2)+4*(r.L>3)+8*(r.L>5)+16*(r.L>10):g(o.tip,0,0,63);r.tu=g(o.tu,1,1,99999);r.tb=g(o.tb,0,0,3);r.tz=g(o.tz,0,0,299997);r.td=/^\d{4}-\d\d-\d\d$/.test(o.td)?o.td:'';r.wo=/^\d{4}-\d\d-\d\d$/.test(o.wo)?o.wo:'';r.er={};for(const k in o.er&&typeof o.er==='object'?o.er:{})if(EINFO[k])r.er[k]=1;r.fail=g(o.fail,0,0,99);r.hero=g(o.hero,0,0,3);r.seen=g(o.seen,0,0,1);r.ts=z(o.ts,Date.now(),0,Date.now());
  r.know={};for(const k of [2,3,4])if(o.know&&o.know[k])r.know[k]=1;r.hx=[0,1,2,3].map(i=>g(o.hx&&o.hx[i],0,0,1e7));
  r.st={};for(const k of Object.keys(o.st||{}))if(/^[0-9]{1,4}$/.test(k))r.st[k]=g(o.st[k],0,0,7);
  r.b={};for(const k of ['burg','kas','schm','sch','mine','held'])r.b[k]=g(o.b&&o.b[k],1,1,999);
  const d=o.day||{};r.day={d:String(d.d||'').slice(0,10).replace(/[^0-9-]/g,''),p:{},c:[]};for(const k of ['kills','crates','boss','wins','troops','skill','stars','gold']){if(d.p&&d.p[k])r.day.p[k]=g(d.p[k],0,0,1e9);if(Array.isArray(d.c)&&d.c.includes(k))r.day.c.push(k)}
  return r;
}
try{const o=localStorage.getItem(KEY);if(o)S=sauber(JSON.parse(o))}catch(e){}
/* Gespeichert wird doppelt: sofort im Browser und dauerhaft im privaten Speicher des Kontos */
var CL={doc:null,ready:false,busy:false,dirty:false,st:'load'};
function save(){if(!KF.nick&&!KF.gast)return;let ok=true;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){ok=false}if(KF.gast)return status(ok?'gast':'off');CL.dirty=true;push()}
var further=(a,b)=>{const sum=o=>Object.values(o||{}).reduce((x,y)=>x+(+y||0),0),k=s=>[s.rn||0,s.L||1,sum(s.b),sum(s.hx),sum(s.st),s.gold||0],p=k(a),q=k(b);for(let i=0;i<6;i++)if(p[i]!==q[i])return p[i]>q[i];return false};
function status(s){CL.st=s;const e=$('saved');if(e)e.textContent={load:'Spielstand wird geladen …',ok:'Spielstand gespeichert',busy:'Wird gespeichert …',gast:'Gast, nur in diesem Browser gespeichert',off:'Dauerhaftes Speichern hier nicht möglich',err:'Speichern fehlgeschlagen, neuer Versuch folgt'}[s]}
async function push(){
  if(!CL.ready||CL.busy||!CL.dirty)return;
  CL.busy=true;CL.dirty=false;status('busy');let ok=true;
  try{const d=await CL.doc.set(JSON.parse(JSON.stringify(S)));if(d&&(d.zuviel>0||d.hx)){if(d.hx)S.hx=d.hx.map(Number);S.gold=Math.max(0,S.gold-(d.zuviel||0));try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(mode==='hub'&&!$('hub').hidden)scene()}}catch(e){ok=false;CL.dirty=true;if(e&&e.fehler==='gold'&&e.stand){S=sauber(e.stand);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(x){}CL.busy=CL.dirty=false;status('ok');if(mode==='hub'&&!$('hub').hidden)hub();return}if(e&&e.fehler==='veraltet'){CL.busy=CL.dirty=false;return pull()}}
  CL.busy=false;status(ok?'ok':'err');
  if(CL.dirty)setTimeout(push,ok?0:5000);
}
async function pull(){
  for(let i=0;i<6;i++){
    try{
      const n=await CL.doc.get();
      if(!(n.metadata&&n.metadata.fromCache)){
        const d=n.exists?sauber(n.data()):null;CL.ready=true;if(d){S.er={...d.er,...S.er};S.tip|=d.tip;S.eg=EIER.filter(x=>d.eg.includes(x)||S.eg.includes(x));S.ak=[...new Set([...d.ak,...S.ak])].slice(-20)}
        if(d&&further(d,S)){S={...S,...d,er:S.er,tip:S.tip,eg:S.eg,ak:S.ak,b:{...S.b,...d.b},best:Math.max(S.best,d.best||0)};save();nachladen()}
        else{if(d)S.best=Math.max(S.best,d.best||0);save();if(!S.seen||duellCode(false)||tippOffen()||aushangNeu().length)nachladen()}
        return;
      }
    }catch(e){}
    await new Promise(r=>setTimeout(r,2000));
  }
  status(CL.ready?'ok':'err');if(!CL.ready)setTimeout(pull,15000);
}
async function cloud(){if(!KF.nick)return;CL.doc=KF.doc;await pull()}
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var AREA=['Ahorntal','Rabenfurt','Nebelpass','Eichenwall','Moorbruck','Silbersteig','Falkenried','Sturmkluft','Goldauen','Kronberg','Dünenwacht','Geistermoor','Rotlaub','Skorpiontal','Eisklamm','Schattenhain','Krähensumpf','Sandfeste','Aschenschlund','Mondgrab','Kristallgrotte','Brandungstor','Firnkamm','Drachenhort','Schlackenfeld','Krakenbucht','Nachtschlucht','Splitterhalle','Salzwüste','Gezeitenfels','Irrlichtmoor','Amethystgang','Wrackküste','Galgenforst','Vulkanrand','Prismentor','Perlenriff','Karawanengrab','Tiefenglanz','Sturmkap'];
/* Helden: Stufe n braucht insgesamt 20·n·(n-1) Erfahrung */
var lvOf=x=>{let l=1;while(20*l*(l+1)<=x)l++;return l},hlv=i=>lvOf(S.hx[i]||0);
/* Sterne je Gebiet: 1 Sieg, 2 schnell, 4 kaum Treffer */
var STAR=[[1,'Gebiet erobert'],[2,'Sieg in höchstens 64 Sekunden'],[4,'Höchstens 5 Treffer eingesteckt']];
var bits=m=>(m&1)+(m>>1&1)+(m>>2&1),starsAt=l=>S.st[l]||(l<S.L?1:0);
function allStars(){let n=0;for(let l=1;l<S.L;l++)n+=bits(starsAt(l));return n}
var income=()=>S.b.mine+allStars()*.1;
/* Tagesaufgaben: jeden Tag drei aus dem Vorrat */
var TASK=[['kills','Besiege {n} Gegner',500],['crates','Zerschieß {n} Fässer',120],['boss','Besiege {n} Bosse',8],['wins','Gewinne {n} Schlachten',3],['troops','Gewinne {n} Soldaten dazu',1200],['skill','Setz {n}-mal die Heldenkraft ein',8],['stars','Hol {n} neue Sterne',3],['gold','Erbeute {n} Gold in Schlachten',600]];
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function daily(){const d=today();if(!S.day||S.day.d!==d)S.day={d,p:{},c:[]};let x=0;for(const ch of d)x=(x*31+ch.charCodeAt(0))%9973;const T=TASK.slice(),o=[];for(let i=0;i<3;i++){x=(x*137+41)%9973;o.push(T.splice(x%T.length,1)[0])}return o}
var prize=()=>50+12*S.L,ready=()=>daily().filter(t=>(S.day.p[t[0]]||0)>=t[2]&&!S.day.c.includes(t[0])).length;
function tally(g){if(g.done)return;g.done=1;daily();const p=S.day.p,a=(k,v)=>p[k]=(p[k]||0)+Math.round(v);a('kills',g.kills);a('crates',g.crates);a('boss',g.bk);a('troops',g.rec);a('skill',g.sk);if(g.over>0)a('wins',1)}
/* Landschaft je Gebiet: 0 Herbstwald, 1 Schneepass, 2 Moor, 3 Glutberge */
var LAND=[0,2,1,0,2,1,0,3,0,3,4,5,0,4,1,5,2,4,3,5,6,7,1,6,3,7,5,6,4,7,2,6,7,5,3,6,7,4,6,7],theme=l=>LAND[(l-1)%40],CHEF=['Krötenfürst','Frostkoloss','Sumpfhexe','Glutkäfer','Sandskorpion','Geisterkönig','Kristalldrache','Riesenkrake'],DER=['Der','Der','Die','Der','Der','Der','Der','Der'];
/* Ab Gebiet 11 hat jede Schlacht eine Sonderregel. Die Belagerung bleibt davon frei, damit Rekorde vergleichbar sind */
var REGEL=[{k:'gold',n:'Goldrausch',d:'Doppeltes Gold, zähere Gegner',hp:1.1},{k:'eil',n:'Eilmarsch',d:'Gegner sind schneller, aber schwächer',hp:.85},{k:'zwil',n:'Zwillinge',d:'Zwischenbosse kommen zu zweit',hp:1},{k:'nebel',n:'Dichter Nebel',d:'Du siehst Gegner erst spät',hp:.95},{k:'wind',n:'Seitenwind',d:'Der Wind treibt deine Pfeile ab',hp:.95},{k:'held',n:'Heldenstunde',d:'Heldenkraft lädt doppelt so schnell',hp:1.1}],PAAR=[[4,1],[2,0],[3,5],[1,3],[4,2],[0,1],[5,4],[2,3],[1,5],[0,4],[2,1],[3,4],[5,2],[0,3],[1,4]],
  regel=l=>{if(l<11)return null;const a=l<21?[REGEL[(l-11)%6]]:PAAR[(l-21)%15].map(i=>REGEL[i]);return{ks:a.map(x=>x.k),n:a.map(x=>x.n).join(' + '),d:a.map(x=>x.d).join('. '),hp:a.reduce((p,x)=>p*x.hp,1),z:a.length}},
  /* Ab Gebiet 21 wachsen die Gegner schneller mit */
  HART=l=>l>20?Math.pow(1+HA*(l-20),HB):1,HA=.1,HB=1;
var NEU={3:['Läufer','Schnell, fang sie früh ab'],2:['Schildträger','Zuerst den Schild zerschießen'],4:['Schleuderer','Weich den Würfen aus']};
var EXTRA=[
  {k:'pierce',n:'Durchschlagpfeile',d:'Jeder Pfeil trifft bis zu drei Gegner',once:1},
  {k:'burn',n:'Brandpfeile',d:'Getroffene Gegner brennen weiter',once:1},
  {k:'shield',n:'Schutzschild',d:'Fängt Verluste ab und lädt alle 15 Sekunden neu',once:1},
  {k:'spread',n:'Streuschuss',d:'Zusätzliche Pfeile schräg nach links und rechts',once:1},
  {k:'troop',n:'Verstärkung',d:'Sofort 40 % mehr Soldaten'},
  {k:'fast',n:'Schnellfeuer',d:'20 % schnelleres Schießen'},
  {k:'boss',n:'Bosstöter',d:'50 % mehr Schaden gegen Bosse'},
  {k:'crate',n:'Fassbrecher',d:'40 % mehr Schaden gegen Fässer'}];
/* Rang nach Ruhm: jedes eroberte Gebiet und jeder Stern zählt einen Punkt */
var RANK=[[0,'Bauer'],[2,'Knappe'],[6,'Ritter'],[14,'Freiherr'],[24,'Graf'],[38,'Fürst'],[58,'König'],[90,'Kriegskönig'],[140,'Legende'],[190,'Drachenreiter'],[260,'Sturmkaiser'],[340,'Unsterblicher'],[450,'Sagenheld'],[600,'Drachenfürst'],[800,'Sternenkönig'],[1050,'Ewiger Kaiser']],ruhm=()=>S.L-1+allStars(),stufe=(p=ruhm())=>RANK.filter(r=>p>=r[0]).length-1;
var HERO=[{n:'Runa',s:'Feuer-regen',d:'verbrennt alle Gegner auf der Brücke',b:1},{n:'Falk',s:'Pfeil-sturm',d:'lässt den Trupp kurz doppelt so schnell schießen',b:2},{n:'Isa',s:'Frost-hauch',d:'friert alle Gegner für einige Sekunden ein',b:3},{n:'Orik',s:'Donner-schlag',d:'schleudert alle Gegner weit zurück',b:8}];
var rank=()=>RANK[stufe()][1],area=l=>AREA[(l-1)%40]+(l>40?' '+(Math.floor((l-1)/40)+1):'');
/* Ausbau als „jetzt → danach“ */
var pfeil=(a,b)=>b?a+'\u00a0→\u00a0'+b:''+a,proz=(l,k)=>'+'+(l-1)*k+'\u00a0%';
/* Was die Kraft eines Helden gerade bewirkt. Isa und Falk haben eine Höchstdauer, dann hilft ihnen die Halle nicht mehr */
var MAXZEIT={1:[5,12],2:[4,8]},heldKraft=i=>1+.15*(S.b.held-1)+.1*(hlv(i)-1),heldVoll=i=>!!MAXZEIT[i]&&heldKraft(i)*MAXZEIT[i][0]>=MAXZEIT[i][1];
function heldText(i){
  const h=HERO[i],n=h.s.replace('-',''),m=MAXZEIT[i],k=m&&Math.min(m[1],heldKraft(i)*m[0]),z=m&&(Math.round(k*10)/10).toLocaleString('de-DE')+'\u00a0Sekunden';
  return m?n+(i===1?': '+z+' lang doppelt so schnell schießen':': '+z+' lang sind alle Gegner eingefroren')+(heldVoll(i)?', mehr geht nicht':''):n+' '+h.d+', Kraft\u00a0+'+num(Math.round((heldKraft(i)-1)*100))+'\u00a0%';
}
var BLD={
  burg:{n:'Burg',d:(l,n)=>'Andere Gebäude bis Stufe '+pfeil(l*3,n&&n*3)+(HERO.some(h=>h.b===l+1)?'. Nächste Stufe bringt '+HERO.find(h=>h.b===l+1).n:''),c:l=>Math.round(120*Math.pow(l,1.7))},
  kas:{n:'Kaserne',d:(l,n)=>pfeil(l+1,n&&n+1)+' Soldaten zu Beginn jeder Schlacht'},
  schm:{n:'Schmiede',d:(l,n)=>pfeil(proz(l,10),n&&proz(n,10))+'\u00a0Schaden'},
  sch:{n:'Schießstand',d:(l,n)=>pfeil(proz(l,6),n&&proz(n,6))+'\u00a0Schusstempo'},
  mine:{n:'Goldmine',d:(l,n)=>pfeil(proz(l,10),n&&proz(n,10))+'\u00a0Beute. '+pfeil(l,n)+' Gold pro Minute, auch wenn du nicht spielst (bis 8 Stunden)'},
  held:{n:'Heldenhalle',d:(l,n)=>pfeil(proz(l,15),n&&proz(n,15))+'\u00a0Heldenkraft'}
};
function cost(k){const l=S.b[k];return BLD[k].c?BLD[k].c(l):Math.round(45*Math.pow(l,1.35)/5)*5}
function capped(k){return k!=='burg'&&S.b[k]>=S.b.burg*3}
function buy(k){const c=cost(k);if(S.gold<c||capped(k))return false;S.gold-=c;S.b[k]++;save();return true}

/* ---------- Schlacht ---------- */
var G=null,FZ=22,FAR=95,BOSS=[20,38,56];
var WEAP=[['Bogen','#ffd36b',1],['Langbogen','#8fe3ff',1.4],['Armbrust','#ffffff',1.9],['Feuerbogen','#ff8a3c',2.6],['Blitzbogen','#d58bff',3.5],['Sternbogen','#ffe94d',4.7],['Drachenbogen','#ff5a5a',6.2],
  ['Frostbogen','#7df0ff',0,'Treffer bremsen Gegner'],['Sturmbogen','#5ff2b0',0,'Jeder fünfte Pfeil trifft zwei Gegner'],['Schattenbogen','#8a5cff',0,'Stärker gegen Bosse'],['Sonnenbogen','#ffb300',0,'Treffer explodieren'],['Kometenbogen','#ff6a2a',0,'Kometen schlagen ein'],['Götterbogen','#ffffff',0,'Alle Kräfte zugleich']];
/* Ab Stufe 8 alle paar Stufen ein neuer Bogen. Seine Kraft ersetzt einen Teil des Schadens (BK), damit Rekorde vergleichbar bleiben */
var BAB=[8,10,12,14,17,20],BK=[.86,.88,.88,.9,.82,.76],bogen=w=>w<8?Math.min(w,6):6+BAB.filter(x=>w>=x).length;
function slotR(i){const v=i<8?1:i<14?2:i<20?3:i<26?5:i<32?10:i<40?20:99;return{hp:5*Math.pow(1.215,i),v,i}}
function slotL(i){const w=i%4===2;return{hp:4*Math.pow(1.27,i)*(w?1.6:.7),w,i}}
function newRun(mode,L,tag){
  const b=tag?tag.b:S.b,help=mode==='level'&&L===S.L?1+.12*Math.min(S.fail,6):1;
  const g={mode,L,t:0,n:b.kas+1,x:0,tx:0,dmg:(1+.1*(b.schm-1))*help,rate:3.2*(1+.06*(b.sch-1)),w:0,loot:0,kills:0,peak:b.kas+1,
    en:[],bl:[],fx:[],boss:[],bi:0,cd:0,tr:.2,cool:6,storm:0,frost:0,shake:0,over:0,hp:1+.15*(b.held-1)+.1*((tag?5:hlv(S.hero))-1),hero:tag?tag.hero:S.hero,hl:tag?5:hlv(S.hero),tag:tag||null,hcd:1,hs:0,hits:0,crates:0,rec:0,sk:0,bk:0,q:[[],[]],sl:[0,0],hit:[0,0],th:tag?tag.th:theme(L),ex:{},pick:0,guard:0,gt:0,sh:[],slow:0,zone:null,ban:null,ts:7,cr:[0,0],wind:0,tinte:0,paar:{}};
  const r=tag||(mode==='level'?regel(L):null);g.rg={};if(r)for(const k of r.ks)g.rg[k]=1;g.hf=(r?r.hp:1)*(mode==='level'?HART(L):1);g.cdm=g.rg.held?10:20;if(r)g.ban=r.z>1?{t:4.5,a:'Zwei Sonderregeln',b:r.n}:{t:4,a:r.n,b:r.d};
  for(let i=0;i<30;i++){g.q[0].push(slotL(i));g.q[1].push(slotR(i))}
  for(const q of g.q)for(const s of q)s.max=s.hp;
  return g;
}
function diff(g){return g.hf*.95*Math.pow(1+.25*(g.L-1),2.45)}
function power(g){return g.n*g.dmg*WEAP[Math.min(g.w,6)][2]*Math.pow(1.3,Math.max(0,g.w-6))*g.rate}
function hurt(g,v){if(g.guard>0){const a=Math.min(g.guard,v);g.guard-=a;v-=a}if(v>0){addN(g,-v);g.hits++}return v}
function shieldMax(g){return Math.ceil(6+g.n*.25)}
/* In Tagesschlacht, Wochenprüfung und Duellen bekommen alle dieselben Extras in derselben Reihenfolge */
function offer(g){
  const A=g.tag&&g.tag.los;if(A){let h=2166136261;for(const x of A+':'+(g.of=(g.of||0)+1))h=Math.imul(h^x.charCodeAt(0),16777619);const z=zufall(h);return EXTRA.map(e=>[z(),e]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter(e=>!(e.once&&g.ex[e.k])).slice(0,3)}
  return EXTRA.filter(e=>!(e.once&&g.ex[e.k])).sort(()=>Math.random()-.5).slice(0,3);
}
function take(g,k){
  g.ex[k]=(g.ex[k]||0)+1;g.pick=Math.max(0,g.pick-1);
  if(k==='troop')addN(g,Math.ceil(g.n*.4));if(k==='fast')g.rate*=1.2;if(k==='shield'){g.guard=shieldMax(g);g.gt=15}
}
function foeAt(g,k,x,z,hp){g.en.push({x,z,hp,o:R(-.2,.2),ph:R(0,6),k,sh:k===2?hp*2.5:0,cd:R(.5,2),burn:0,bt:0});
  if(NEU[k]&&!S.know[k]&&mode!=='sim'){S.know[k]=1;g.ban={t:3.2,a:'Neu: '+NEU[k][0],b:NEU[k][1]}}}
function fx(g,o){if(g.fx.length<170)g.fx.push(Object.assign({a:0,life:.5},o))}
function say(g,x,z,txt,c){fx(g,{k:'t',x,z,txt,c,life:1.1})}
/* Mehrere Meldungen derselben Stelle kurz nacheinander werden zu einer, die mitzählt */
function sammeln(g,k,x,z,n,gold,waffe){
  let f=g.fx.find(f=>f.sk===k&&f.a<.45&&Math.abs(f.x-x)<.9);if(!f){say(g,x,z,'','');f=g.fx[g.fx.length-1];if(!f||f.k!=='t'||f.txt)return;f.sk=k;f.su=[0,0,'']}
  f.a=Math.min(f.a,.12);f.su[0]+=n;f.su[1]+=gold;if(waffe)f.su[2]=waffe;const [a,b,c]=f.su,t=b?'+'+num(b)+' Gold':'';
  f.txt=c||(a?'+'+num(a):t);f.c=c?'#7c1f3c':a?'#1d6fb8':'#a86a10';f.zus=c?t:'';
}
function addN(g,v){if(v>0)g.rec+=v;g.n=Math.max(0,Math.round(g.n+v));if(g.n>g.peak)g.peak=g.n}
function einschlag(g,m,d,rx,rz,gross){
  for(const e of g.en)if(e.hp>0&&e!==m&&Math.abs(e.z-m.z)<rz&&Math.abs(e.x-m.x)<rx){if(e.sh>0)e.sh-=d;else{e.hp-=d;if(e.hp<=0)kill(g,e)}}
  if(gross){for(const o of g.boss)if(Math.abs(o.z-m.z)<rz&&Math.abs(o.x-m.x)<.4){o.hp-=d;o.hit=.08}if(m.o!==undefined&&m.hp>0){m.hp-=d;if(m.hp<=0)kill(g,m)}g.shake=Math.max(g.shake,.35);snd('komet')}
  fx(g,{k:gross?'m':'e',x:m.x,z:m.z,life:gross?.6:.28});
}
function kill(g,e){g.kills++;fx(g,{k:'p',x:e.x,z:e.z,big:e.k,life:.45})}
function skill(g){
  if(g.cool>0||g.over)return;g.cool=g.cdm;g.sk++;g.hs=1;const h=g.hero;klang(['runa','falk','isa','orik'][h]);
  if(h===0){const d=power(g)*g.hp;for(const e of g.en)if(e.z<75){e.hp-=d*.8;if(e.hp<=0)kill(g,e)}g.en=g.en.filter(e=>e.hp>0);for(const o of g.boss)o.hp-=d*2.5;
    for(let i=0;i<26;i++)fx(g,{k:'f',x:R(-.5,.5),z:R(6,75),life:R(.4,1)});g.shake=1}
  if(h===1)g.storm=Math.min(12,5*g.hp);
  if(h===2)g.frost=Math.min(8,4*g.hp);
  if(h===3){const d=power(g)*g.hp;for(const e of g.en)if(e.z<75){e.hp-=d*.4;e.z=Math.min(93,e.z+26);if(e.hp<=0)kill(g,e)}g.en=g.en.filter(e=>e.hp>0);for(const o of g.boss){o.hp-=d*1.5;o.z=Math.min(94,o.z+13)}for(let i=0;i<22;i++)fx(g,{k:'p',x:R(-.5,.5),z:R(6,60),big:1,life:R(.3,.7)});g.shake=1.4}
}
function crack(g,i){g.crates++;g.cr[i]++;
  const q=g.q[i],s=q.shift(),x=i?.76:-.76,n=q[q.length-1].i+1,m=i?slotR(n):slotL(n);m.max=m.hp;q.push(m);g.sl[i]=1;
  for(let j=0;j<4;j++)fx(g,{k:'w',x:x+R(-.12,.12),z:FZ+R(-1,1),vx:R(-.5,.5),life:R(.35,.6)});
  if(i){addN(g,s.v);sammeln(g,1,x-.1,FZ-3,s.v,0);snd('gate')}
  else if(s.w){g.w++;const i=bogen(g.w),neu=BAB.includes(g.w);sammeln(g,0,x+.15,FZ-3,0,0,WEAP[i][0]+' '+g.w);if(neu){g.neu=1.6;g.ban={t:2.4,a:WEAP[i][0]+'!',b:WEAP[i][3]};for(let j=0;j<10;j++)fx(g,{k:'g',x:g.x+R(-.3,.3),z:R(0,12),c:WEAP[i][1],life:R(.5,1)})}snd(neu?'bogen':'weapon')}
  else{const c=Math.round((1+s.i*.2)*(g.rg.gold?2:1));g.loot+=c;sammeln(g,0,x+.15,FZ-3,0,c);snd('coin')}
}
function step(g,dt){
  if(g.over)return;
  if(g.tut&&g.tut.halt){g.x+=clamp((g.tx-g.x)*14*dt,-3.6*dt,3.6*dt);return}
  g.t+=dt;g.tinte-=dt;if(g.rg.wind)g.wind=Math.sin(g.t*.45)*.5;g.cool-=dt;g.storm-=dt;g.frost-=dt;g.slow-=dt;g.shake=Math.max(0,g.shake-dt*3);
  const b=diff(g),E=Math.exp((g.mode==='level'?.118:.112)*g.t),fz=g.frost>0?0:1;
  for(const i of [0,1]){g.sl[i]=Math.max(0,g.sl[i]-dt*7);g.hit[i]=Math.max(0,g.hit[i]-dt)}
  /* Nachschub der Gegner */
  g.tr-=dt*fz;
  const last=g.mode==='level'&&g.bi>=BOSS.length;
  if(g.tr<=0){
    g.tr=last?1.4:.62;
    if(last||g.t%9<6.3){
      const k=Math.min(11,3+Math.floor(g.t/6+Math.random()));
      for(let i=0;i<k&&g.en.length<300;i++){const br=Math.random()<.035&&g.t>10,hp=1.35*E/(3+g.t/6)*b*(br?9:1);const sd=!br&&g.L>2&&g.t>8&&Math.random()<.09;foeAt(g,br?1:sd?2:0,R(-.4,.4),FAR+R(0,4),hp)}
    }
  }
  g.ts-=dt*fz;
  if(g.ts<=0&&g.L>1&&!last){
    g.ts=R(6,8.5);const hp=1.35*E/(3+g.t/6)*b;
    if(g.L>3&&Math.random()<.5&&g.en.filter(e=>e.k===4).length<4)for(const x of [-.3,.3])foeAt(g,4,x+R(-.08,.08),FAR,hp*3);
    else{const x=R(-.25,.25);for(let i=0;i<6;i++)foeAt(g,3,x+R(-.12,.12),FAR+i*1.6,hp*.7)}
  }
  const at=g.mode==='level'?BOSS[g.bi]:18+g.bi*18;
  if(g.t>=at){
    const fin=g.mode==='level'&&g.bi===BOSS.length-1,hp=(fin?30:17)*E*b;g.bi++;
    const zw=g.rg.zwil&&!fin,h=zw?hp*.58:hp;for(const x of zw?[-.24,.24]:[0])g.boss.push({x,z:FAR,hp:h,max:h,hit:0,sm:0,ph:x*4,at:1.6,leap:0,dig:0,fin,nr:g.bi,sz:fin?1:zw?.6:.72});snd('boss');
  }
  /* Trupp und Schüsse */
  g.x+=clamp((g.tx-g.x)*14*dt,-3.6*dt,3.6*dt);g.cd-=dt;
  if(g.cd<=0){
    const rt=g.rate*(g.storm>0?2:1)*(g.slow>0?.5:1);g.cd+=1/rt;
    const k=Math.min(g.n,13),w=.032*Math.sqrt(Math.min(g.n,70)),d=power(g)/g.rate/k,bi=bogen(g.w),alle=bi===12;
    for(let i=0;i<k;i++)g.bl.push({x:g.x+(k>1?(i/(k-1)*2-1)*w:0)+R(-.012,.012),z:R(2,5),d,vx:g.wind,pc:(g.ex.pierce?2:0)+((bi===8||alle)&&(g.pf=(g.pf||0)+1)%5===0?1:0),hs:null,b:bi});if(g.ex.spread)for(const v of [-1,1])g.bl.push({x:g.x+v*w,z:3,d:d*k*.15,vx:v*.42,pc:g.ex.pierce?2:0,hs:null});snd('shot');
  }
  for(const a of g.bl){
    const z0=a.z;a.z+=85*dt;a.x+=a.vx*dt;
    if(z0<FZ&&a.z>=FZ-1){
      const i=a.x<-.5?0:a.x>.5?1:-1;
      if(i>=0){if(g.sl[i]<.3){const s=g.q[i][0];s.hp-=a.d*(1+.4*(g.ex.crate||0));g.hit[i]=.08;if(s.hp<=0)crack(g,i)}a.d=0;continue}
      if(a.b>6)a.d*=BK[a.b-7];
    }
    if(a.z>80){a.d=0;continue}
    for(const o of g.boss)if(a.d>0&&o.hp>0&&!(o.dig>0)&&Math.abs(a.z-o.z)<2.5&&Math.abs(a.x-o.x)<.3*o.sz){o.hp-=a.d*(1+.5*(g.ex.boss||0))*(a.b===9||a.b===12?1.3:1);o.hit=.08;a.d=0;if(Math.random()<.4)fx(g,{k:'s',x:a.x,z:o.z-1,life:.15})}
    if(a.d>0)for(const e of g.en)if(e.hp>0&&Math.abs(a.z-e.z)<1.3&&Math.abs(a.x-e.x)<(e.k===1?.12:e.k===2?.085:.065)){
      if(a.hs&&a.hs.includes(e))continue;
      if(e.sh>0){e.sh-=a.d;a.d=0;if(e.sh<=0)fx(g,{k:'w',x:e.x,z:e.z,vx:R(-.5,.5),life:.5});break}
      if(g.ex.burn){e.burn=Math.max(e.burn,a.d*.6);e.bt=2.5}
      if(a.h===1){e.burn=Math.max(e.burn,a.d*.6);e.bt=2.5}if(a.h===3)e.fr=2.5;if(a.h===4)e.z+=1.6;
      if(a.b===7||a.b===12)e.fr=Math.max(e.fr||0,.7);if((a.b===10||a.b===12)&&Math.random()<.12)einschlag(g,e,a.d*.6,.13,3);
      const h=e.hp;e.hp-=a.d;if(e.hp<=0)kill(g,e);
      if(a.pc>0){a.pc--;(a.hs=a.hs||[]).push(e)}else{a.d-=h;if(a.d<=0)break;}
    }
  }
  g.bl=g.bl.filter(a=>a.d>0);
  /* Kometenbogen: alle paar Sekunden ein Einschlag im dichtesten Gedränge */
  g.neu=Math.max(0,(g.neu||0)-dt);
  if(bogen(g.w)>10&&g.n>0&&(g.km=(g.km===undefined?1:g.km)-dt)<=0){
    const Z=g.boss.filter(o=>o.z<70&&!(o.dig>0)).concat(g.en.filter(e=>e.z<70&&e.z>8));g.km=Z.length?2.6:.3;
    if(Z.length){let z=Z[0],m=-1;for(let i=0;i<6;i++){const p=Z[Math.floor(Math.random()*Z.length)],n=g.en.filter(e=>Math.abs(e.z-p.z)<6&&Math.abs(e.x-p.x)<.22).length;if(n>m){m=n;z=p}}einschlag(g,z,power(g)*.35,.24,6,1)}
  }
  /* Der Held greift selbst an */
  g.hcd-=dt;g.hs=Math.max(0,g.hs-dt*1.5);
  if(g.hcd<=0&&g.n>0){
    g.hcd=.9;g.hs=Math.max(g.hs,.6);const d=power(g)*.1*(1+.1*(g.hl-1));
    for(const v of g.hero===1?[-.12,.12]:[0])g.bl.push({x:g.x+v*.4,z:4,d:g.hero===1?d*.6:d,vx:v,pc:g.hero===1?4:2,hs:null,h:g.hero+1});
  }
  /* Gegner */
  for(const e of g.en){
    if(e.hp<=0)continue; /* schon gezählt, sonst zählen brennende Gegner doppelt */
    e.z-=[7.6,6.2,5.8,13.5,7.6][e.k]*(g.rg.eil?1.25:1)*dt*fz*(e.fr>0?.5:1);if(e.fr>0)e.fr-=dt;
    if(e.bt>0){e.bt-=dt;e.hp-=e.burn*dt;if(e.hp<=0){kill(g,e);continue}}
    if(e.k===4&&e.z<38){e.z=38;e.cd-=dt*fz;if(e.cd<=0){e.cd=2.8;g.sh.push({x0:e.x,z0:38,x1:g.x,t:0,T:1.35})}continue}
    if(e.z<FZ)e.x+=(g.x+e.o-e.x)*dt*(e.z<11?4:1.1)*fz;
    if(e.hp>0&&e.z<2.5){e.hp=0;hurt(g,e.k===1?Math.max(3,Math.ceil(g.n*.08)):Math.max(1,Math.ceil(g.n*.012)));fx(g,{k:'p',x:e.x,z:2,life:.4});g.shake=Math.max(g.shake,e.k===1?.7:.2);snd('hurt')}
  }
  g.en=g.en.filter(e=>e.hp>0);
  /* Würfe und Glutfelder */
  for(const w of g.sh){w.t+=dt;if(w.t>=w.T&&Math.abs(g.x-w.x1)<.19){const v=hurt(g,Math.max(1,Math.ceil(g.n*(w.ice?.08:.04))));if(w.ice)g.slow=1.6;if(v)say(g,g.x,3,'-'+v,'#a3262f');g.shake=Math.max(g.shake,.5);snd('hurt')}if(w.t>=w.T)fx(g,{k:'p',x:w.x1,z:1,life:.4})}
  g.sh=g.sh.filter(w=>w.t<w.T);
  if(g.zone){const q=g.zone;q.t-=dt;if(q.t<=0){for(const x of q.x2!=null?[q.x,q.x2]:[q.x])for(let i=0;i<14;i++)fx(g,{k:'f',x:x+R(-.3,.3),z:R(-3,18),life:R(.4,.8)});g.shake=1;snd('tower');if(Math.abs(g.x-q.x)<.36||q.x2!=null&&Math.abs(g.x-q.x2)<.36){const v=hurt(g,Math.max(3,Math.ceil(g.n*.2)));if(v)say(g,g.x,3,'-'+v,'#a3262f')}g.zone=null}}
  if(g.ex.shield){g.gt-=dt;if(g.gt<=0){g.gt=15;g.guard=shieldMax(g)}}
  if(g.ban&&(g.ban.t-=dt)<=0)g.ban=null;
  for(const o of g.boss){
    if(o.leap>0){o.leap-=dt*fz;if(o.z>9)o.z-=24*dt*fz}
    if(o.fin&&o.z<82&&(o.at-=dt*fz)<=0){
      if(g.th===0){o.at=3;o.leap=.5}
      if(g.th===1){o.at=2.6;for(const d of [-.45,0,.45])g.sh.push({x0:o.x,z0:o.z,x1:clamp(g.x+d,-.8,.8),t:0,T:1.4,ice:1})}
      if(g.th===2){o.at=3;for(let i=0;i<5;i++){fx(g,{k:'p',x:o.x+R(-.2,.2),z:o.z,big:1,life:.5});foeAt(g,3,o.x+R(-.2,.2),o.z-2+i,1.35*E/(3+g.t/6)*b*.7)}o.x=R(-.36,.36)}
      if(g.th===3){o.at=3.2;g.zone={x:g.x<-.33?-.66:g.x>.33?.66:0,t:1.4}}
      if(g.th===4){o.at=4.2;if(o.z>12){o.dig=.9;for(let i=0;i<8;i++)fx(g,{k:'p',x:o.x+R(-.25,.25),z:o.z,big:1,life:.6})}}
      if(g.th===6){o.sv=!o.sv;o.at=o.sv?1.6:3.4;g.zone={x:g.x<-.33?-.66:g.x>.33?.66:0,t:1.2}}
      if(g.th===7){o.at=3.8;g.tinte=2.6;for(const d of [-.42,0,.42])g.sh.push({x0:o.x,z0:o.z,x1:clamp(g.x+d,-.8,.8),t:0,T:1.5,dk:1})}
      if(g.th===5){o.at=3.6;const f=g.x<-.33?0:g.x>.33?2:1,frei=(f+(Math.random()<.5?1:2))%3,z=[-.66,0,.66].filter((_,i)=>i!==frei);g.zone={x:z[0],x2:z[1],t:1.9}}
    }
    if(o.dig>0&&(o.dig-=dt*fz)<=0){o.x=R(-.36,.36);for(const d of [-.3,.3])g.sh.push({x0:o.x,z0:o.z,x1:clamp(g.x+d,-.8,.8),t:0,T:1.4});for(let i=0;i<8;i++)fx(g,{k:'p',x:o.x+R(-.25,.25),z:o.z,big:1,life:.6})}
    o.hit=Math.max(0,o.hit-dt);o.ph+=dt*fz;
    if(o.z>7)o.z-=5*dt*fz;else{o.sm+=dt*fz;if(o.sm>1){o.sm=0;const v=Math.max(2,Math.ceil(g.n*.18));const u=hurt(g,v);if(u)say(g,g.x,3,'-'+u,'#a3262f');g.shake=1;snd('pop')}}
    if(o.z<FZ)o.x+=(g.x-o.x)*dt*fz;
    if(o.hp<=0){
      for(let i=0;i<14;i++)fx(g,{k:'p',x:o.x+R(-.3,.3),z:o.z+R(-2,2),big:1,life:R(.5,1)});g.shake=1;
      g.bk++;const c=Math.round((3+2*g.bi)*(1+.1*g.L)*(g.rg.gold?2:g.rg.zwil&&!o.fin?.5:1));g.loot+=c;sammeln(g,2,o.x,o.z,0,c);snd('tower');
      if(o.fin){g.over=1;g.en=[];snd('win')}else if(!g.paar[o.nr]&&!g.boss.some(p=>p.nr===o.nr&&p.hp>0)){g.paar[o.nr]=1;g.pick++}
    }
  }
  g.boss=g.boss.filter(o=>o.hp>0);
  if(g.n<=0&&!g.over){g.over=-1;snd('lose')}
}

/* ---------- Ton ---------- */
var AC=null,last={};
function snd(k){
  if(!AC||!S.snd||mode==='sim')return;
  const now=AC.currentTime;if(now-(last[k]||0)<(k==='shot'?.09:.06))return;last[k]=now;
  const d={shot:[[480,280,.05,.022]],pop:[[180,60,.15,.12]],hurt:[[150,80,.12,.09]],gate:[[620,820,.09,.07]],coin:[[988,988,.05,.05],[1318,1318,.12,.05,.05]],tower:[[140,40,.35,.18]],
    weapon:[[440,440,.1,.1],[554,554,.1,.1,.09],[740,740,.22,.1,.18]],bogen:[[523,523,.1,.1],[659,659,.1,.1,.08],[784,784,.1,.1,.16],[1046,1318,.4,.12,.24]],komet:[[700,70,.3,.09],[90,40,.35,.13,.22]],skill:[[200,900,.4,.14]],boss:[[90,60,.7,.2],[70,50,.7,.2,.35]],win:[[523,523,.14,.12],[659,659,.14,.12,.13],[784,784,.14,.12,.26],[1046,1046,.35,.12,.39]],lose:[[300,120,.7,.14]],build:[[220,220,.07,.12],[220,220,.07,.12,.12],[660,880,.2,.1,.24]]}[k];
  for(const [a,b,l,v,w=0] of d){const o=AC.createOscillator(),g=AC.createGain();o.type=k==='shot'?'triangle':'square';o.frequency.setValueAtTime(a,now+w);o.frequency.exponentialRampToValueAtTime(b,now+w+l);g.gain.setValueAtTime(v*.5,now+w);g.gain.exponentialRampToValueAtTime(.0001,now+w+l);o.connect(g).connect(AC.destination);o.start(now+w);o.stop(now+w+l)}
}
function audio(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}}

/* ---------- Musik ---------- eigene kleine Stücke, Note für Note in Achteln (MIDI-Zahlen, 0 = Pause) */
var LIED={
  burg:{s:.4,a:[[43,55,59,62],[42,54,57,62],[40,55,59,64],[36,52,55,60],[43,55,59,62],[45,57,60,64],[38,54,57,62],[43,55,59,62]],
    m:[74,0,0,71,0,0,67,0, 69,0,0,66,0,0,62,0, 67,0,0,71,0,0,76,0, 72,0,71,0,69,0,67,0, 71,0,0,74,0,0,79,0, 76,0,74,0,72,0,71,0, 69,0,0,66,0,0,69,0, 67,0,0,0,0,0,0,0]},
  kampf:{s:.217,a:[[38,50,53,57],[38,50,53,57],[34,50,53,58],[36,52,55,60],[38,50,53,57],[41,53,57,60],[43,55,58,62],[45,52,57,61]],
    m:[62,0,65,0,69,0,67,65, 64,0,62,0,57,0,0,0, 58,0,62,0,65,0,67,65, 64,0,60,0,64,0,0,0, 62,0,65,0,69,0,70,69, 72,0,69,0,65,0,0,0, 67,0,70,0,74,0,72,70, 69,0,64,0,61,0,0,0]}};
var MU={g:null,t:0,i:0,n:''},HZ=n=>440*Math.pow(2,(n-69)/12);
function ton(art,f,t,l,v,f2){const o=AC.createOscillator(),g=AC.createGain();o.type=art;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(MU.g);o.start(t);o.stop(t+l+.02)}
function takt(){
  if(!AC||AC.state!=='running')return;
  if(!MU.g){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2200;MU.g=AC.createGain();MU.g.gain.value=0;MU.g.connect(f).connect(AC.destination)}
  const now=AC.currentTime,n=!S.mus||!$('login').hidden?'':G?'kampf':'burg';
  if(n!==MU.n){MU.n=n;MU.i=0;MU.t=now+.35;MU.g.gain.cancelScheduledValues(now);MU.g.gain.setTargetAtTime(0,now,.06);if(n)MU.g.gain.setTargetAtTime(3,now+.3,.05)}
  if(!n)return;if(MU.t<now)MU.t=now+.05;
  const q=LIED[n];
  while(MU.t<now+.4){
    const i=MU.i%64,b=q.a[i>>3],j=i&7,t=MU.t,m=q.m[i],second=MU.i%128>=64;
    if(n==='burg'){ton('triangle',HZ(b[[0,1,2,3,2,1,2,1][j]]),t,.7,j?.028:.05);if(m){ton('triangle',HZ(m),t,1.1,.045);if(second)ton('sine',HZ(m+12),t,.6,.012)}}
    else{
      const ruhig=mode==='pause'||mode==='wahl'||mode==='end',boss=G&&G.boss.some(o=>o.fin);
      ton('triangle',HZ(b[0]+(j===3||j===6?12:0)),t,.2,ruhig?.03:.065);
      if(!ruhig){if(j===0||j===3||j===4)ton('sine',130,t,.16,.1,45);if(boss&&j%2)ton('sine',210,t,.07,.045,120);if(m)ton('square',HZ(m),t,.26,.016);if(second&&j%2===0)ton('triangle',HZ(b[1+(j>>1)%3]+12),t,.18,.02)}
    }
    MU.t+=q.s;MU.i++;
  }
}
setInterval(takt,120);

/* ---------- Figuren ---------- */
function mk(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');q.lineJoin=q.lineCap='round';f(q);c.addEventListener('contextlost',()=>{VERL=true});return c}
var VERL=false,VERLT=0;
function el(q,x,y,a,b,c,r=0){q.fillStyle=c;q.beginPath();q.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,7);q.fill()}
function pa(q,d,c,s,w){const p=new Path2D(d);if(c){q.fillStyle=c;q.fill(p)}if(s){q.strokeStyle=s;q.lineWidth=w;q.stroke(p)}}
/* Wache von hinten: Umhang, Federbarett, Bogen quer */
var guardNeu=()=>[['#a32a4c','#7c1f3c','#fff4e0'],['#a32a4c','#7c1f3c','#ffc23d'],['#5b3a9e','#432878','#ffc23d'],['#2f8fb8','#1f6688','#e8fdff'],['#33264f','#1f1633','#b394ff'],['#f2e6cc','#d3bd8c','#ff8a3c']].map(([a,b,t])=>mk(110,120,q=>{
  el(q,55,112,32,7,'#0002');pa(q,'M42 96v14M68 96v14',null,'#3a2a22',11);
  pa(q,'M55 42C34 46 26 72 24 100Q55 112 86 100C84 72 76 46 55 42Z',a);pa(q,'M55 42C76 46 84 72 86 100Q74 106 62 107C70 82 68 56 55 42Z',b);
  pa(q,'M25 92Q55 105 85 92L86 100Q55 112 24 100Z',t);
  el(q,55,32,18,18,'#6b4226');pa(q,'M32 26Q34 6 56 6T80 24Q56 34 32 26Z',a);pa(q,'M56 6Q78 6 80 24Q70 29 58 29Q66 16 56 6Z',b);pa(q,'M36 20Q18 6 26 -2Q42 0 46 14Z',t);
  pa(q,'M10 52Q55 22 100 52',null,'#8a5426',6);pa(q,'M10 52L100 52',null,'#fff4e0',2);
}));
var guard=guardNeu();
/* Moorling */
function bog(q,a,b,big){
  el(q,50,112,30,7,'#0002');pa(q,'M38 96v13M62 96v13',null,b,12);
  pa(q,'M22 58Q4 60 2 44Q18 40 28 48ZM78 58Q96 60 98 44Q82 40 72 48Z',a);
  pa(q,'M50 24C24 24 16 54 20 80C23 98 36 103 50 103S77 98 80 80C84 54 76 24 50 24Z',a);pa(q,'M50 24C76 24 84 54 80 80C77 98 64 103 50 103C72 90 72 48 50 24Z',b);
  el(q,38,54,9,9,'#fff3a8');el(q,62,54,9,9,'#fff3a8');el(q,39,56,3,6,'#1d2a12');el(q,61,56,3,6,'#1d2a12');
  pa(q,'M34 74Q50 68 66 74Q62 86 50 86T34 74Z','#1d2a12');pa(q,'M40 73l3 7 4-8zM54 72l4 8 3-7z','#fff');
  if(big){pa(q,'M20 34Q50 4 80 34L78 44Q50 30 22 44Z','#6b4a34');pa(q,'M30 22L22 4L42 14ZM70 22L78 4L58 14Z','#f5e6c8')}
  else pa(q,'M50 25Q46 10 34 10M50 25Q56 12 66 14',null,'#4f7a2a',5);
}
/* Je Landschaft eigene Farben: Moorling, Brocken, Schildträger, Läufer, Schleuderer */
var FARB=[['#7fb23e','#5a8a2c','#3f9a86','#2b7365'],['#a9d3ea','#76a9cc','#6d8fd0','#4c6bab'],['#a77bc4','#7c549c','#5d8f5a','#406b42'],['#e07a34','#b2521f','#8a3d3d','#642a30'],['#e3b45a','#b98632','#b5633a','#8a4526'],['#a5bfe0','#7189b8','#7a68b3','#53458a'],['#8fdcf0','#5aaccd','#a97ddc','#784db3'],['#ff9f70','#d96c3f','#3f93b3','#286a84']];
function troop(t){
  const [a,b,d,e]=FARB[t];
  return[mk(100,120,q=>bog(q,a,b)),mk(100,120,q=>bog(q,d,e,1)),
    mk(110,120,q=>{q.translate(5,0);bog(q,a,b);q.translate(9,40);q.scale(.82,.64);pa(q,'M12 50Q50 38 88 50V84Q74 108 50 114Q26 108 12 84Z','#8a5426','#3a2a22',5);pa(q,'M50 44Q70 44 88 50V84Q74 108 50 114Z','#6b3f1c');pa(q,'M12 66H88M50 44V112',null,'#c9ced2',5);el(q,50,72,11,11,'#c9ced2')}),
    mk(100,120,q=>{q.translate(14,14);q.scale(.72,.86);bog(q,'#f0c23a','#c4931f');pa(q,'M20 40Q50 28 80 40L78 50Q50 38 22 50Z','#a3262f');pa(q,'M78 42L104 34L98 48Z','#a3262f')}),
    mk(120,120,q=>{q.translate(4,0);bog(q,b,e);pa(q,'M84 74L98 26M98 26L86 10M98 26L112 12',null,'#6b3f1c',8);pa(q,'M86 10Q98 26 112 12',null,'#fff4e0',3);el(q,99,16,8,8,'#d8443c');pa(q,'M22 34Q50 0 78 34Z','#5b4456')})];
}
/* Krötenfürst */
function toad(q,a,b){
  el(q,150,246,120,16,'#0003');
  pa(q,'M44 236Q10 200 46 160ZM256 236Q290 200 254 160Z',b);
  pa(q,'M150 74C62 74 30 140 34 196C36 236 80 246 150 246S264 236 266 196C270 140 238 74 150 74Z',a);
  pa(q,'M150 74C238 74 270 140 266 196C264 236 220 246 150 246C226 222 232 116 150 74Z',b);
  el(q,146,204,74,38,'#efe2a0');
  el(q,92,82,32,32,a);el(q,208,82,32,32,b);el(q,92,80,22,22,'#fff3a8');el(q,208,80,22,22,'#fff3a8');el(q,96,82,17,7,'#1d2a12');el(q,204,82,17,7,'#1d2a12');
  pa(q,'M60 54L118 74M240 54L182 74',null,'#26331a',10);
  pa(q,'M64 140Q150 182 236 140Q226 178 150 180T64 140Z','#26331a');pa(q,'M88 150l8 18 10-12zM196 156l10 12 8-18z','#fff');
  for(const [x,y,r] of [[60,176,9],[238,170,8],[180,112,7],[122,108,6]])el(q,x,y,r,r*.8,'#ffffff40');
  pa(q,'M112 62L104 22L130 42L150 12L170 42L196 22L188 62Q150 50 112 62Z','#ffc23d');el(q,150,48,8,8,'#a32a4c');
  pa(q,'M40 238h38M222 238h38',null,b,18);
}
/* Frostkoloss */
function golem(q){
  el(q,150,248,120,14,'#0003');pa(q,'M96 190L84 250H136L140 196ZM204 190L216 250H164L160 196Z','#5f8db8');
  pa(q,'M58 104L14 132L20 214L62 222L82 140Z','#8fc3e4');pa(q,'M242 104L286 132L280 214L238 222L218 140Z','#5f8db8');
  pa(q,'M92 64L52 112L66 196L124 224H190L236 192L250 108L206 62Z','#a9d8f0');pa(q,'M206 62L250 108L236 192L190 224H160L196 140Z','#6d9fc9');
  pa(q,'M92 64L120 104L196 140L206 62Z','#cdeefc');pa(q,'M66 196L120 104L124 224Z','#8fc3e4');
  pa(q,'M104 70L112 22L150 8L190 22L198 70L150 88Z','#cdeefc','#4f86b3',4);pa(q,'M190 22L198 70L150 88L160 30Z','#8fc3e4');
  pa(q,'M112 22L98 -4L126 14ZM150 8L152 -10L164 10ZM190 22L206 0L176 14Z','#ffffff');
  pa(q,'M118 42L144 50L120 58ZM182 42L156 50L180 58Z','#17395c');el(q,126,50,4,4,'#ffc23d');el(q,174,50,4,4,'#ffc23d');pa(q,'M128 72L138 66L150 74L162 66L172 72',null,'#17395c',5);
  pa(q,'M150 122L172 150L150 184L128 150Z','#ffc23d');pa(q,'M150 122L172 150L150 184Z','#d9921f');
}
/* Sumpfhexe */
function witch(q){
  el(q,150,248,100,13,'#0003');pa(q,'M150 96C96 104 70 190 52 246Q150 262 248 246C230 190 204 104 150 96Z','#5b3a7e');pa(q,'M150 96C204 104 230 190 248 246Q200 258 168 254C196 190 184 130 150 96Z','#43285f');
  pa(q,'M60 224L82 246L104 226L128 252L152 230L176 252L200 226L222 246L242 224L250 252H50Z','#7fa648');
  pa(q,'M96 150Q48 150 40 108M204 150Q246 156 254 128',null,'#6a4590',26);el(q,40,102,13,13,'#8fbf5a');el(q,254,122,13,13,'#8fbf5a');
  el(q,150,96,46,42,'#9ccb62');pa(q,'M150 54Q196 58 196 96Q194 132 158 138Q186 96 150 54Z','#75a446');
  pa(q,'M108 80Q92 130 100 164M192 80Q208 130 200 164',null,'#d8d2c0',12);
  el(q,132,92,11,9,'#fff3a8');el(q,168,92,11,9,'#fff3a8');el(q,134,93,4,6,'#26142f');el(q,166,93,4,6,'#26142f');pa(q,'M148 94L140 116L154 112Z','#6a963e');pa(q,'M128 122Q150 136 174 120',null,'#26142f',5);
  pa(q,'M70 72Q150 36 230 72Q150 96 70 72Z','#2f1a42');pa(q,'M106 62Q128 20 176 -6Q170 20 194 62Q150 78 106 62Z','#43285f');pa(q,'M106 62Q150 78 194 62L190 50Q150 64 110 50Z','#ffc23d');
  pa(q,'M254 40V246',null,'#6b3f1c',11);el(q,254,34,22,22,'#b6f25a');el(q,247,27,8,8,'#f1ffd0');
}
/* Glutkäfer */
function beetle(q){
  el(q,150,248,126,14,'#0003');pa(q,'M58 150L10 124M52 186L4 190M62 218L18 246M242 150L290 124M248 186L296 190M238 218L282 246',null,'#3b2027',16);
  pa(q,'M150 60C60 60 36 140 46 196C54 240 100 250 150 250S246 240 254 196C264 140 240 60 150 60Z','#5b2a33');pa(q,'M150 60C240 60 264 140 254 196C246 240 200 250 150 250Z','#40202a');
  pa(q,'M150 64V170M96 84L78 124L102 150L84 196M204 84L222 124L198 150L216 196M118 74L128 110M182 74L172 110',null,'#ff7a1f',8);pa(q,'M96 84L78 124L102 150L84 196M204 84L222 124L198 150L216 196',null,'#ffd35a',3);
  pa(q,'M92 168Q150 134 208 168Q214 236 150 244Q86 236 92 168Z','#2f171e');
  pa(q,'M112 158Q84 96 124 58Q116 108 138 148ZM188 158Q216 96 176 58Q184 108 162 148Z','#2f171e');pa(q,'M124 58Q116 108 138 148M176 58Q184 108 162 148',null,'#6b3a42',5);
  el(q,122,184,15,13,'#ffd35a');el(q,178,184,15,13,'#ffd35a');el(q,125,186,6,8,'#2f171e');el(q,175,186,6,8,'#2f171e');pa(q,'M104 164L138 176M196 164L162 176',null,'#ff7a1f',7);
  pa(q,'M118 212Q150 200 182 212Q178 236 150 238T118 212Z','#ff7a1f');pa(q,'M126 211l7 13 9-14zM158 210l9 14 7-13z','#fff');
}
/* Sandskorpion */
function scorpion(q){
  el(q,150,248,128,14,'#0003');pa(q,'M92 196L40 176L22 214M96 214L50 216L40 246M208 196L260 176L278 214M204 214L250 216L260 246',null,'#8a4f1e',13);
  pa(q,'M172 150C250 140 262 60 196 34',null,'#a8662a',38);pa(q,'M172 146C244 134 252 64 194 38',null,'#d99a45',24);pa(q,'M236 116l-24 -10M240 84l-26 4M222 56l-18 16',null,'#8a4f1e',5);
  pa(q,'M206 14C176 6 150 20 146 56C162 42 176 48 196 54C214 46 218 24 206 14Z','#7c1f3c');pa(q,'M146 56C152 34 168 22 188 24',null,'#e0637f',5);
  pa(q,'M88 178Q48 168 44 128M212 178Q248 176 256 150',null,'#b9762f',24);
  pa(q,'M44 136C8 128 4 84 30 62C26 86 36 94 46 96C48 82 58 72 72 74C84 104 74 134 44 136Z','#e0a552');pa(q,'M46 96C48 82 58 72 72 74C84 104 74 134 44 136C60 122 60 108 46 96Z','#b9762f');
  pa(q,'M256 158C226 152 220 118 240 98C240 116 248 122 256 124C260 112 268 104 280 106C290 132 280 156 256 158Z','#c98a3b');
  pa(q,'M150 122C92 122 74 160 78 200C82 236 112 248 150 248S218 236 222 200C226 160 208 122 150 122Z','#e0a552');pa(q,'M150 122C208 122 226 160 222 200C218 236 188 248 150 248C196 226 198 156 150 122Z','#b9762f');
  pa(q,'M100 150Q150 136 200 150M90 172Q150 156 210 172',null,'#8a4f1e',5);
  el(q,124,190,15,14,'#fff3a8');el(q,176,190,15,14,'#fff3a8');el(q,127,192,6,9,'#3a1626');el(q,173,192,6,9,'#3a1626');pa(q,'M104 172L140 184M196 172L160 184',null,'#5a2e10',8);
  pa(q,'M116 218Q150 206 184 218Q178 238 150 240T116 218Z','#3a1626');pa(q,'M126 216l8 15 9-16zM157 215l9 16 8-15z','#fff');
}
/* Geisterkönig */
function geist(q){
  el(q,150,250,104,11,'#0003');
  pa(q,'M150 46C84 46 66 110 60 172Q56 214 40 244L74 226L92 250L118 226L148 252L178 226L206 250L226 226L260 244Q244 214 240 172C234 110 216 46 150 46Z','#b9d8f0');
  pa(q,'M150 46C216 46 234 110 240 172Q244 214 260 244L226 226L206 250L190 236C214 180 206 84 150 46Z','#8ba9d6');
  pa(q,'M78 158Q40 150 28 112M222 158Q260 150 272 112',null,'#a5c4e6',24);for(const [x,d] of [[28,-1],[272,1]])pa(q,`M${x} 112l${d*12} -22M${x} 112l0 -28M${x} 112l${-d*12} -22`,null,'#e8f4ff',8);
  pa(q,'M98 150Q150 176 202 150L198 216Q150 236 102 216Z','#53458a');pa(q,'M150 164Q180 162 202 150L198 216Q176 226 150 227Z','#3d3169');pa(q,'M112 178Q150 194 188 178M112 198Q150 214 188 198',null,'#e8f4ff',6);
  el(q,150,104,52,48,'#e8f4ff');pa(q,'M150 56Q202 60 202 104Q200 148 160 152Q192 106 150 56Z','#c3daf0');
  el(q,130,102,14,17,'#2b2350');el(q,172,102,14,17,'#2b2350');el(q,131,104,6,8,'#6ff5d2');el(q,171,104,6,8,'#6ff5d2');pa(q,'M150 114l-7 14h14Z','#2b2350');pa(q,'M126 136H174M136 130v12M150 130v12M164 130v12',null,'#2b2350',4);
  pa(q,'M98 72L88 22L120 46L150 10L180 46L212 22L202 72Q150 56 98 72Z','#ffc23d');pa(q,'M150 10L180 46L212 22L202 72Q178 62 150 62Z','#d9921f');el(q,150,46,9,9,'#6ff5d2');el(q,150,46,4,4,'#fff');
}
/* Kristalldrache */
function dragon(q){
  el(q,150,250,120,13,'#0003');
  pa(q,'M112 150C70 90 26 70 2 84C22 96 22 112 14 134C36 126 44 136 46 158C64 146 78 156 88 182ZM188 150C230 90 274 70 298 84C278 96 278 112 286 134C264 126 256 136 254 158C236 146 222 156 212 182Z','#7349ad');pa(q,'M112 150C76 108 40 88 2 84M104 158C72 128 44 122 14 134M188 150C224 108 260 88 298 84M196 158C228 128 256 122 286 134',null,'#4d2f80',6);
  pa(q,'M150 128C98 128 78 172 82 206C86 240 114 250 150 250S214 240 218 206C222 172 202 128 150 128Z','#5fb8dc');pa(q,'M150 128C202 128 222 172 218 206C214 240 186 250 150 250C188 226 190 160 150 128Z','#3b8bb5');
  pa(q,'M150 158C126 158 114 186 118 212C122 238 178 238 182 212C186 186 174 158 150 158Z','#d8f6ff');pa(q,'M121 184H179M118 202H182M122 220H178',null,'#8fcfe6',5);
  pa(q,'M98 238l-14 12M112 244l-6 10M202 238l14 12M188 244l6 10',null,'#e8f9ff',9);
  pa(q,'M104 58L84 6L122 38ZM196 58L216 6L178 38Z','#d58bff');pa(q,'M104 58L84 6L100 26ZM196 58L216 6L204 32Z','#f0d0ff');pa(q,'M136 34L150 -8L164 34Z','#d58bff');pa(q,'M150 -8L164 34H152Z','#9a52cf');
  pa(q,'M150 26C108 26 92 56 98 86C102 112 118 142 150 142S198 112 202 86C208 56 192 26 150 26Z','#7bd0ee');pa(q,'M150 26C192 26 208 56 202 86C198 112 182 142 150 142C176 108 178 56 150 26Z','#4ba2cb');
  pa(q,'M102 66L138 80M198 66L162 80',null,'#2c1d52',8);el(q,122,86,13,11,'#fff3a8');el(q,178,86,13,11,'#fff3a8');el(q,125,87,4,9,'#2c1d52');el(q,175,87,4,9,'#2c1d52');
  el(q,140,112,4,3,'#2c1d52');el(q,160,112,4,3,'#2c1d52');pa(q,'M118 120Q150 134 182 120Q176 144 150 146T118 120Z','#2c1d52');pa(q,'M124 121l6 12 7-9zM163 124l7 9 6-12z','#fff');
}
/* Riesenkrake */
function kraken(q){
  el(q,150,250,128,13,'#0003');
  for(const [d,c0] of [['M96 190C50 186 20 214 10 176C4 152 30 146 32 164','#a83f5c'],['M204 190C250 186 280 214 290 176C296 152 270 146 268 164','#8a2f4b'],['M104 206C70 214 60 250 26 240','#c9546f'],['M196 206C230 214 240 250 274 240','#a83f5c'],['M126 212C120 236 104 244 84 252','#d9657f'],['M174 212C180 236 196 244 216 252','#b8486a']])pa(q,d,null,c0,24);
  for(const [x,y] of [[60,196],[34,196],[240,196],[266,196],[66,226],[46,240],[234,226],[254,240],[112,236],[188,236]])el(q,x,y,4.5,4.5,'#ffd0c4');
  pa(q,'M150 12C82 12 58 74 72 130C80 166 92 214 150 214S220 166 228 130C242 74 218 12 150 12Z','#e0708a');pa(q,'M150 12C218 12 242 74 228 130C220 166 208 214 150 214C204 160 200 64 150 12Z','#b8486a');
  for(const [x,y,z] of [[104,60,10],[128,38,6],[196,58,9],[176,36,5],[92,92,6]])el(q,x,y,z,z*.8,'#ffffff30');
  pa(q,'M88 100L136 122M212 100L164 122',null,'#4a1330',11);el(q,116,134,22,20,'#fff3a8');el(q,184,134,22,20,'#fff3a8');el(q,120,136,16,7,'#2a0a1c');el(q,180,136,16,7,'#2a0a1c');
  pa(q,'M122 172Q150 160 178 172Q172 198 150 200T122 172Z','#4a1330');pa(q,'M150 166l-9 13 9 13 9 -13Z','#ffb25a');
  pa(q,'M112 34L104 -4L128 14L150 -12L172 14L196 -4L188 34Q150 20 112 34Z','#ffc23d');pa(q,'M150 -12L172 14L196 -4L188 34Q170 26 150 26Z','#d9921f');el(q,150,16,7,7,'#6ff5d2');
}
/* Helden von hinten für die Schlacht, Brustbild für die Halle */
var HF=[['#d9472b','#a62f1f','#ff9a3c','#7a2a1c'],['#3f8a4a','#2b6536','#c99a55','#5a3a22'],['#3b7fc4','#2a5c96','#eef6fb','#c3d9e8'],['#c98a1f','#96621a','#6b3f1c','#4a2a12']];
var heroSNeu=()=>HF.map(([a,b,hair,h2],i)=>mk(150,170,q=>{
  q.translate(20,20);el(q,55,140,38,8,'#0003');pa(q,'M42 116v22M68 116v22',null,'#3a2a22',12);
  pa(q,'M55 48C26 54 16 88 12 128Q55 146 98 128C94 88 84 54 55 48Z',a);pa(q,'M55 48C84 54 94 88 98 128Q80 136 62 138C76 104 72 68 55 48Z',b);pa(q,'M13 118Q55 136 97 118L98 128Q55 146 12 128Z','#ffc23d');
  if(i===1){pa(q,'M55 4C28 4 24 34 30 54Q55 64 80 54C86 34 82 4 55 4Z',a);pa(q,'M55 4C82 4 86 34 80 54Q70 59 60 60C72 40 68 16 55 4Z',b);pa(q,'M2 62Q55 10 108 62',null,'#7a4a24',8);pa(q,'M2 62L108 62',null,'#fff4e0',2);el(q,92,40,11,14,'#8a5a34');el(q,92,28,8,8,'#fff4e0');pa(q,'M99 27l7 3-7 3Z','#ffc23d')}
  else{pa(q,i?'M55 6C28 6 28 40 24 92Q55 104 86 92C82 40 82 6 55 6Z':'M55 6C28 6 26 36 18 74L34 66L38 84L52 70L62 86L72 68L92 74C84 36 82 6 55 6Z',hair);pa(q,i?'M55 6C82 6 82 40 86 92Q76 97 64 98C74 60 72 26 55 6Z':'M55 6C82 6 84 36 92 74L72 68L66 78C76 50 70 22 55 6Z',i?h2:'#e06a24');
    pa(q,'M36 22Q55 12 74 22',null,'#ffc23d',6);pa(q,'M104 34V138',null,'#7a4a24',7);if(i===3){pa(q,'M104 20V44',null,'#7a4a24',7);pa(q,'M78 -8H130V24H78Z','#9aa5b1');pa(q,'M104 -8H130V24H104Z','#6f7a87');pa(q,'M78 -2H130M78 18H130',null,'#ffc23d',4)}else if(i)pa(q,'M104 -10L118 14L104 40L90 14Z','#8fd4ff','#ffffff',3);else{pa(q,'M104 -12Q124 10 114 28Q104 40 94 28Q86 12 104 -12Z','#ff8a3c');pa(q,'M104 6Q114 18 108 28Q104 32 99 27Q96 18 104 6Z','#ffe08a')}}
}));
var heroS=heroSNeu();
function face(i){const [a,b,hair,h2]=HF[i];return mk(120,120,q=>{
  el(q,60,60,58,58,['#ffd9a0','#dfe6b8','#cfe6f5','#f3d3a4'][i]);q.beginPath();q.arc(60,60,58,0,7);q.clip();
  if(i!==1)pa(q,i?'M60 16C26 16 28 60 20 112H100C92 60 94 16 60 16Z':'M60 14C22 14 26 54 12 84L30 80L28 104H92L90 80L108 84C94 54 98 14 60 14Z',hair);
  pa(q,'M16 122Q20 92 60 90T104 122Z',a);pa(q,'M60 90Q100 92 104 122H66Z',b);pa(q,'M50 78h20v18q-10 8 -20 0Z','#d99b74');
  el(q,60,60,24,28,'#f0bd96');pa(q,'M60 32Q84 34 84 60Q82 86 64 88Q78 60 60 32Z','#e0a67e');
  if(i===1){pa(q,'M60 10C22 12 24 62 30 92Q36 80 36 56Q44 38 60 38T84 56Q84 80 90 92C96 62 98 12 60 10Z',a);pa(q,'M60 10C98 12 96 62 90 92Q84 80 84 56Q76 38 60 38Z',b);pa(q,'M44 74Q60 96 76 74Q72 92 60 92T44 74Z',h2)}
  else{pa(q,i?'M36 58Q34 26 60 26T84 58Q74 44 60 44T36 58Z':'M34 60Q32 24 60 24T86 60Q80 42 66 46Q52 52 44 42Q36 48 34 60Z',hair);pa(q,'M38 40Q60 28 82 40',null,'#ffc23d',5)}
  for(const x of [51,69]){el(q,x,62,4.5,5.5,'#fff');el(q,x,63,2.6,3.8,['#5a2a1c','#2b4a22','#1f4f86','#4a2a12'][i])}pa(q,'M44 53l11 2M76 53l-11 2',null,h2,3.5);
  if(i===3){pa(q,'M36 64Q36 104 60 110Q84 104 84 64Q76 74 68 73Q60 69 52 73Q44 74 36 64Z',hair);pa(q,'M60 110Q84 104 84 64Q76 74 70 74Q74 94 60 110Z',h2);pa(q,'M54 98h12v7h-12Z','#ffc23d')}
  if(i!==1)pa(q,'M52 76Q60 82 68 76',null,'#9c4a3c',3);
}).toDataURL()}
/* Porträts für das Profil, eines je Rang */
var PORT=[];
function portrait(n){return PORT[n]=PORT[n]||mk(240,240,q=>{
  q.scale(2,2);q.beginPath();q.arc(60,60,59,0,7);q.clip();
  const el2=(x,y,a,b,f,r)=>el(q,x,y,a,b,f,r),p=(d,f,s,w)=>pa(q,d,f,s,w);
  /* Hintergrund */
  const B=[['#bfe0f2','#8fb24a'],['#f3dcae','#c9a566'],['#d5dce6','#8d9bb0'],['#efc9b0','#b8653f'],['#c9d8c0','#5f7a4c'],['#d9c6ee','#6a4a9e'],['#ffe3a0','#c8872a'],['#e9785f','#6d2440'],['#3a1626','#1a0a12'],['#7fc4a0','#2f6b4f'],['#22305e','#141b3c'],['#1a1140','#0d0826'],['#ffd9a0','#b5642c'],['#4a0f14','#1c0508'],['#0f1f5c','#070d2e'],['#fff3c4','#d99a2b']][n];
  el2(60,60,60,60,B[0]);p('M0 84Q60 66 120 84V120H0Z',B[1]);
  if(n===0){for(let i=0;i<9;i++)p(`M${6+i*14} 104q${i%2?4:-4} -16 0 -30`,null,'#e0b848',3);}
  if(n===7)for(const s of [1,-1]){q.save();q.translate(60,66);q.scale(s,1);p('M16 40L52 -34L58 -44L58 -32L24 44Z','#dfe5ea');p('M20 42L58 -32L58 -44Z','#a9b4bf');q.restore()}
  if(n===8){for(let i=0;i<16;i++){const a=i*Math.PI/8;p(`M60 56L${60+80*Math.cos(a-.09)} ${56+80*Math.sin(a-.09)}L${60+80*Math.cos(a+.09)} ${56+80*Math.sin(a+.09)}Z`,'#ffc23d55')}el2(60,54,46,46,'#ff8a3c66');p('M4 120Q-4 78 16 58Q16 80 28 84Q26 64 36 52Q42 82 30 120ZM116 120Q124 78 104 58Q104 80 92 84Q94 64 84 52Q78 82 90 120Z','#ff7a1f');p('M10 120Q8 92 18 78Q22 96 26 120ZM110 120Q112 92 102 78Q98 96 94 120Z','#ffe08a')}
  if(n===9){p('M70 124C70 96 104 92 100 62C98 48 112 42 122 50V124Z','#2f8f5a');p('M100 62C96 50 76 52 72 40C82 40 82 30 92 28L90 14L102 26C116 28 122 40 122 54Z','#46b374');p('M102 26C116 28 122 40 122 54L108 60Q112 40 102 26Z','#2f8f5a');el2(98,38,3.6,3.6,'#ffe94d');el2(98,38,1.4,3,'#1d2a12');p('M72 40Q84 46 96 48',null,'#1d5a38',2);p('M76 42l2 6 4 -5ZM86 45l2 6 4 -5Z','#fff')}
  if(n===10){for(const d of ['M18 -4L28 24L20 26L34 58L26 40L34 38Z','M104 -6L92 22L101 24L86 58L96 42L88 40Z','M4 44L16 62L10 64L22 88L14 72L20 70Z','M118 40L106 62L112 64L98 90L108 72L102 70Z'])p(d,'#8fe3ff');el2(24,20,26,10,'#ffffff22');el2(98,16,28,11,'#ffffff22')}
  if(n===11){for(let i=0;i<40;i++)el2((i*47)%120,(i*83)%120,.6+i%3*.6,.6+i%3*.6,i%4?'#fff':'#6ff5d2');el2(60,54,50,50,'#b58bff33');el2(60,54,42,42,'#8fe3ff33');for(let i=0;i<12;i++){const a=i*Math.PI/6;p(`M${60+44*Math.cos(a-.06)} ${54+44*Math.sin(a-.06)}L${60+(i%2?54:64)*Math.cos(a)} ${54+(i%2?54:64)*Math.sin(a)}L${60+44*Math.cos(a+.06)} ${54+44*Math.sin(a+.06)}Z`,'#ffe9a8')}}
  /* Die höchsten Ränge */
  if(n===12){for(let i=0;i<12;i++){const a=Math.PI+i*Math.PI/11;p(`M60 58L${60+90*Math.cos(a-.05)} ${58+90*Math.sin(a-.05)}L${60+90*Math.cos(a+.05)} ${58+90*Math.sin(a+.05)}Z`,'#fff0c855')}el2(60,58,40,40,'#fff0c877')}
  if(n===13){p('M-4 120C2 92 -6 70 10 44C10 60 22 62 22 76C30 64 24 50 34 38C40 60 34 90 26 122ZM124 120C118 92 126 70 110 44C110 60 98 62 98 76C90 64 96 50 86 38C80 60 86 90 94 122Z','#ff6a1f');p('M6 122C8 100 4 88 14 72C18 88 24 96 20 122ZM114 122C112 100 116 88 106 72C102 88 96 96 100 122Z','#ffd04a')}
  if(n===14){for(let i=0;i<46;i++)el2((i*53)%120,(i*37)%120,.5+i%4*.5,.5+i%4*.5,i%5?'#fff':'#8fe3ff');el2(60,54,48,48,'#5f8bff44');q.save();q.translate(60,54);q.rotate(-.35);q.strokeStyle='#dfe9ff';q.lineWidth=3;q.beginPath();q.ellipse(0,0,56,20,0,0,7);q.stroke();q.restore();for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,x=60+47*Math.cos(a),y=52+47*Math.sin(a);p(`M${x} ${y-6}l1.700 4.300 4.300 1.700 -4.300 1.700 -1.700 4.300 -1.700 -4.300 -4.300 -1.700 4.300 -1.700Z`,'#ffe9a8')}}
  if(n===15){for(let i=0;i<24;i++){const a=i*Math.PI/12,l=i%2?62:80;p(`M${60+36*Math.cos(a-.08)} ${54+36*Math.sin(a-.08)}L${60+l*Math.cos(a)} ${54+l*Math.sin(a)}L${60+36*Math.cos(a+.08)} ${54+36*Math.sin(a+.08)}Z`,i%2?'#ffffff':'#ffc23d')}el2(60,54,45,45,'#fffbe6');el2(60,54,38,38,'#ffe38a')}
  /* Umhang und Schultern */
  const st=['#9a6a3c','#c9b48a','#a32a4c','#7c1f3c','#3f6b4a','#5b3a9e','#a32a4c','#3a1626','#7c1f3c','#2f6b4f','#2a4fa0','#e9e2ff','#1f7a78','#8c1620','#2b3f9e','#fff8e8'][n],sd=['#7a5029','#a8926a','#7c1f3c','#5a1029','#2b4d34','#432878','#7c1f3c','#24101a','#5a1029','#1f4c38','#1c3672','#b9a8e8','#145452','#5a0d14','#1a2870','#e6d2a4'][n];
  p('M8 124Q12 94 42 88H78Q108 94 112 124Z',st);p('M66 88H78Q108 94 112 124H74Z',sd);
  p('M50 78h20v16q-10 9 -20 0Z','#d99b74');
  if(n===0){p('M44 88L60 106L76 88L72 86L60 96L48 86Z','#f0dcc0');p('M30 94V124M90 94V124',null,'#5a3a1c',7)}
  if(n===1){p('M46 88L60 102L74 88L70 86L60 94L50 86Z','#fff4e0');p('M24 92L92 124',null,'#6b3f1c',8);el2(58,108,5,5,'#ffc23d')}
  if(n===2||n===3){p('M40 90Q60 112 80 90L84 98Q60 124 36 98Z','#aeb6c0');for(let i=0;i<5;i++)p(`M${42+i*9} 99q4 6 8 0`,null,'#7b8592',2)}
  if(n>=3&&n!==5&&n!==6){const g=n>=7,a=n===13?'#d8343c':n===14?'#dfe9ff':n===9?'#46b374':n===10?'#dfe9f5':n===11?'#fff6d8':g?'#ffc23d':'#c9ced6',b=n===13?'#8c1620':n===14?'#8d9fe0':n===9?'#2f8f5a':n===10?'#8fa6c4':n===11?'#d9c48a':g?'#c8871a':'#8b95a3';for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M22 96Q34 82 50 94Q60 104 56 118Q40 104 24 108Z',s>0?b:a);p('M24 108Q40 104 56 118L55 124Q38 112 22 116Z',s>0?a:b);if(n>=7)p('M40 88L48 70L52 94Z',s>0?b:a);q.restore()}}
  if(n===4||n>=7){p('M36 96Q60 108 84 96L82 124H38Z',n===13?'#a81e28':n===14?'#b9c8f5':n===9?'#3f9f68':n===10?'#b9cbe0':n===11?'#fff0c0':n>=7?'#e0a52c':'#b8c0ca');p('M60 103Q74 102 84 96L82 124H60Z',n===13?'#6e1119':n===14?'#7f92d6':n===9?'#2a7a4c':n===10?'#8199ba':n===11?'#dcc37e':n>=7?'#b87a14':'#8b95a3');p('M60 102V124M42 110Q60 118 78 110',null,n>=7?'#7c4a08':'#ffc23d',2.5)}
  if(n===5||n===6){p('M22 98Q36 82 48 88Q60 104 72 88Q84 82 98 98Q88 112 60 114Q32 112 22 98Z','#fff8ee');p('M72 88Q84 82 98 98Q88 112 60 114Q78 106 72 88Z','#e2d5cc');for(const [x,y] of [[34,98],[46,103],[60,108],[74,103],[86,98]])el2(x,y,1.8,3.2,'#3a1626');p('M44 94Q60 118 76 94',null,'#ffc23d',4);el2(60,109,6,6,n===6?'#ffc23d':'#6fd0ff');el2(60,109,3,3,n===6?'#a32a4c':'#ffffff')}
  /* Kopf */
  const hair=['#8a5426','#6b4226','#6b4226','#5a3420','#4a2c1c','#4a2c1c','#8b8078','#4a2c1c','#f4ead8','#2a1a14','#dfe9f5','#ffffff','#c4692a','#2a1014','#e8ecff','#fffaf0'][n];
  if(n<2||n===3||n>=5)p('M32 62Q30 30 60 28T88 62L84 76H36Z',hair);
  if(n===2||n===4)p('M32 58Q32 28 60 28T88 58L86 88Q60 104 34 88Z','#aeb6c0');
  el2(36,62,4,6,'#e0a67e');el2(84,62,4,6,'#e0a67e');el2(60,60,24,28,'#f0bd96');p('M60 32Q84 34 84 60Q82 86 64 88Q78 60 60 32Z','#e0a67e');
  /* Bart, ab dem Grafen immer stattlicher */
  if(n>=4){const l=[0,0,0,0,86,92,102,96,108,94,106,114,100,98,110,118][n];p(`M37 62Q38 ${l-4} 60 ${l}Q82 ${l-4} 83 62Q76 72 68 71Q60 67 52 71Q44 72 37 62Z`,hair);p(`M60 ${l}Q82 ${l-4} 83 62Q76 72 70 72Q74 ${l-10} 60 ${l}Z`,'#00000022')}
  if(n===3)p('M52 80Q60 92 68 80Q60 84 52 80Z',hair);
  const gl=n===8||n>9,au=n===8?'#ff8a1f':n===10?'#2f9fff':n===11?'#b58bff':n===12?'#1f9a8c':n===13?'#ff4a1f':n===14?'#5f8bff':n===15?'#e0a010':'#3a2418';for(const x of [51,69]){el2(x,61,4.6,n>=7?4:5.4,gl?'#fff8d8':'#fff');el2(x,62,2.6,n>=7?3:3.8,au)}
  p(n<2?'M45 53q6 -3 11 0M75 53q-6 -3 -11 0':'M44 52l12 3M76 52l-12 3',null,n===6||n===8||n>9?hair:'#4a2c1c',n>=4?4:3);
  p('M60 62l-3 9h5',null,'#c98a63',2);
  p(n<2?'M51 76Q60 84 69 76':'M53 78Q60 80 67 77',null,'#9c4a3c',3);
  if(n===7)p('M72 48L77 72',null,'#b5533f',2.5);
  if(n===0){p('M66 79L84 86',null,'#e0b848',2.5);el2(50,71,4,2.5,'#e8967a88');el2(70,71,4,2.5,'#e8967a88')}
  /* Kopfbedeckung */
  if(n===0){el2(60,40,46,10,'#d9a83c');el2(60,38,46,9,'#f0c862');p('M36 38Q38 12 60 12T84 38Q60 46 36 38Z','#f0c862');p('M60 12Q82 14 84 38Q74 42 66 42Q74 24 60 12Z','#d9a83c');p('M36 36Q60 46 84 36',null,'#a32a4c',5)}
  if(n===1){p('M32 50Q32 22 60 22T88 50Q74 40 60 40T32 50Z','#8a5a34');p('M60 22Q88 22 88 50Q78 42 68 41Q74 30 60 22Z','#6b4226');p('M32 50Q46 40 60 40T88 50',null,'#4d2f1a',4)}
  if(n===2){p('M32 52Q32 16 60 14T88 52Z','#c9ced6');p('M60 14Q88 16 88 52H68Q74 30 60 14Z','#949eac');p('M30 52H90',null,'#7b8592',6);p('M56 48h8v22l-4 4l-4 -4Z','#aeb6c0')}
  if(n===3){p('M28 46Q26 18 62 18T94 42Q60 52 28 46Z','#a32a4c');p('M62 18Q94 20 94 42Q80 48 68 48Q78 30 62 18Z','#7c1f3c');p('M30 46Q60 54 92 42',null,'#ffc23d',4);p('M34 40Q10 22 22 6Q42 8 44 32Z','#fff4e0');p('M36 36Q26 22 23 9',null,'#d8c8b8',2)}
  if(n===4){p('M60 18Q52 -6 22 4Q34 10 34 22Q44 14 60 18Z','#a32a4c');p('M32 50Q32 16 60 14T88 50L84 72L80 50Q60 42 40 50L36 72Z','#d5dae1');p('M60 14Q88 16 88 50L84 72L80 50Q74 47 68 46Q74 28 60 14Z','#98a2b0');p('M33 50Q60 38 87 50',null,'#ffc23d',4);p('M60 14V42',null,'#ffc23d',4)}
  if(n===5){p('M36 44L34 26L46 34L60 20L74 34L86 26L84 44Q60 34 36 44Z','#ffc23d');p('M60 20L74 34L86 26L84 44Q74 39 62 38Z','#d9921f');for(const [x,y] of [[34,25],[60,18],[86,25]])el2(x,y,3.4,3.4,'#6fd0ff')}
  if(n===6){p('M36 30Q36 8 60 8T84 30V42H36Z','#a32a4c');p('M60 8Q84 8 84 30V42H70Q74 20 60 8Z','#7c1f3c');p('M34 46L28 18L44 30L48 10L60 26L72 10L76 30L92 18L86 46Q60 36 34 46Z','#ffc23d');p('M60 26L72 10L76 30L92 18L86 46Q74 40 62 40Z','#d9921f');for(const [x,y] of [[28,17],[48,9],[72,9],[92,17]])el2(x,y,3.6,3.6,'#fff4e0');for(const [x,f] of [[46,'#6fd0ff'],[60,'#a32a4c'],[74,'#6fd0ff']])el2(x,36,3.2,3.2,f)}
  if(n===7){for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M24 42Q50 38 56 6Q44 12 38 12Q42 20 30 20Q34 28 22 30Z',s>0?'#e2d5cc':'#fff8ee');p('M26 38Q42 32 48 18M25 34Q34 30 36 24',null,'#b9a89c',2);q.restore()}
    p('M32 52Q30 14 60 12T88 52L83 78L79 52Q60 42 41 52L37 78Z','#ffc23d');p('M60 12Q90 14 88 52L83 78L79 52Q74 48 68 47Q76 26 60 12Z','#c8871a');p('M33 50Q60 38 87 50',null,'#7c4a08',3);p('M57 10h6v34h-6Z','#fff0b8');el2(60,38,5,5,'#a32a4c');el2(59,37,2,2,'#ffb0b8')}
  if(n===8){for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M20 34Q48 32 50 -2Q34 8 28 18Z',s>0?'#d8c8a8':'#fff4e0');p('M28 48Q50 50 58 30Q44 34 30 34Z',s>0?'#a32a4c':'#c93a55');q.restore()}
    p('M30 54Q28 14 60 10T90 54L84 82L79 54Q60 42 41 54L36 82Z','#ffc23d');p('M60 10Q92 14 90 54L84 82L79 54Q74 49 68 47Q78 26 60 10Z','#d9861a');p('M44 44L60 18L76 44Q60 36 44 44Z','#a32a4c');p('M60 18L76 44Q68 40 60 40Z','#7c1f3c');p('M42 34l10 4M78 34l-10 4',null,'#7c4a08',3);el2(48,36,2.6,2.6,'#fff3a8');el2(72,36,2.6,2.6,'#fff3a8');p('M33 52Q60 38 87 52',null,'#fff0b8',3);p('M60 20l5 8l-5 9l-5 -9Z','#6ff5d2')}
  if(n===9){for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M22 34Q40 30 52 4Q54 26 32 46Z',s>0?'#d8c8a8':'#fff4e0');p('M26 52L42 50L30 60L40 64L27 70Z',s>0?'#2f8f5a':'#46b374');q.restore()}p('M31 54Q30 14 60 12T89 54L84 80L79 54Q60 42 41 54L36 80Z','#46b374');p('M60 12Q90 14 89 54L84 80L79 54Q74 49 68 47Q77 26 60 12Z','#2f8f5a');p('M46 44L60 8L74 44Q60 36 46 44Z','#ffc23d');p('M60 8L74 44Q68 40 60 40Z','#d9921f');for(const [x,y] of [[40,34],[80,34],[44,24],[76,24]])p(`M${x-4} ${y}q4 6 8 0`,null,'#1f6b42',2);p('M33 53Q60 40 87 53',null,'#ffc23d',4);el2(60,30,4,5,'#a32a4c')}
  if(n===10){p('M34 48L22 14L40 30L42 2L54 26L60 -6L66 26L78 2L80 30L98 14L86 48Q60 36 34 48Z','#8fe3ff');p('M60 -6L66 26L78 2L80 30L98 14L86 48Q74 41 60 41Z','#4fa8dc');p('M33 50Q60 38 87 50',null,'#eef6ff',6);el2(60,43,5.5,5.5,'#ffe94d');for(const x of [42,78])el2(x,46,3,3,'#2a4fa0')}
  if(n===11){p('M36 46L30 22L46 32L60 6L74 32L90 22L84 46Q60 34 36 46Z','#fff6d8');p('M60 6L74 32L90 22L84 46Q74 39 60 39Z','#e6cf8e');p('M60 12l3.500 8 8.500 .8 -6.500 5.700 2 8.500 -7.500 -4.500 -7.500 4.500 2 -8.500 -6.500 -5.700 8.500 -.8Z','#b58bff');p('M35 48Q60 36 85 48',null,'#ffc23d',3);for(const [x,y] of [[30,21],[90,21]])el2(x,y,3.4,3.4,'#6ff5d2')}
  if(n===12){for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M25 48Q30 30 58 14Q56 24 50 28Q54 28 57 26Q52 38 44 40Q48 42 51 40Q42 52 26 56Z',s>0?'#e2d5cc':'#fff8ee');p('M28 48Q40 40 50 26',null,'#b9a89c',2);q.restore()}
    p('M32 54Q31 16 60 13T88 54Q60 38 32 54Z','#3fb8a8');p('M60 13Q89 16 88 54Q78 48 68 47Q76 28 60 13Z','#23847a');p('M31 54Q60 38 89 54',null,'#ffc23d',6);p('M60 12V44',null,'#ffc23d',5);el2(60,42,6,6,'#fff4e0');el2(60,42,3.6,3.6,'#d9921f');for(const x of [42,78])el2(x,47,2.6,2.6,'#a32a4c')}
  if(n===13){for(const s of [1,-1]){q.save();q.translate(60,0);q.scale(s,1);p('M18 34Q50 34 46 0Q58 26 44 44Q34 52 22 48Z',s>0?'#2a1014':'#4a1a20');p('M27 40Q40 38 45 24M24 44Q32 46 40 42',null,'#ff8a3c',1.8);p('M26 54L46 52L33 61L44 67L28 72Z',s>0?'#8c1620':'#d8343c');q.restore()}
    p('M31 56Q28 14 60 11T89 56L83 84L79 56Q60 42 41 56L37 84Z','#d8343c');p('M60 11Q92 14 89 56L83 84L79 56Q74 50 68 48Q78 26 60 11Z','#8c1620');for(const y of [22,31,40])p(`M54 ${y+4}L60 ${y-7}L66 ${y+4}Z`,'#ffc23d');for(const [x,y] of [[44,28],[76,28],[40,40],[80,40]])p(`M${x-4} ${y}q4 6 8 0`,null,'#5a0d14',2);p('M33 54Q60 40 87 54',null,'#ffc23d',4)}
  if(n===14){p('M34 48L26 20L42 32L48 8L60 24L72 8L78 32L94 20L86 48Q60 36 34 48Z','#eef3ff');p('M60 24L72 8L78 32L94 20L86 48Q74 41 60 41Z','#a9b9ee');for(const [x,y,z] of [[26,17,5],[48,5,5],[72,5,5],[94,17,5],[60,14,8]])p(`M${x} ${y-z}l${z*.28} ${z*.72} ${z*.72} ${z*.28} ${-z*.72} ${z*.28} ${-z*.28} ${z*.72} ${-z*.28} ${-z*.72} ${-z*.72} ${-z*.28} ${z*.72} ${-z*.28}Z`,'#ffe04a');p('M33 50Q60 38 87 50',null,'#5f8bff',5);el2(60,43,5,5,'#8fe3ff');el2(59,42,2,2,'#fff')}
  if(n===15){p('M33 48L22 18L40 28L42 2L55 20L60 -4L65 20L78 2L80 28L98 18L87 48Q60 35 33 48Z','#ffd04a');p('M60 -4L65 20L78 2L80 28L98 18L87 48Q75 41 60 41Z','#e0961a');p('M32 51Q60 37 88 51',null,'#fff8e8',7);for(const [x,f] of [[42,'#5f8bff'],[51,'#d8343c'],[69,'#d8343c'],[78,'#5f8bff']])el2(x,x<50||x>70?47:44.500,2.600,2.600,f);el2(60,43,5,6,'#46b374');el2(59,41,1.800,2,'#d6ffe6');for(const [x,y] of [[22,17],[42,2],[78,2],[98,17]])el2(x,y,3.4,3.4,'#fff');el2(60,2,4,4,'#fff')}
  q.strokeStyle=n===12?'#3fb8a8':n===13?'#d8343c':n===14?'#a9c0ff':n===15?'#fff3c4':n===9?'#46b374':n===10?'#8fe3ff':n===11?'#d9c8ff':n===8?'#ffc23d':n>=5?'#d9921f':'#3a1626';q.lineWidth=5;q.beginPath();q.arc(60,60,57.5,0,7);q.stroke();
}).toDataURL()}
var CHEFS=[q=>toad(q,'#6f9a3a','#4c7227'),golem,witch,beetle,scorpion,geist,dragon,kraken];
function chief(t){const d=q=>{q.translate(0,12);CHEFS[t](q)};return[mk(300,274,d),mk(300,274,q=>{d(q);q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='#ffffff99';q.fillRect(0,0,300,274)})]}
var CACHE={},art=t=>CACHE[t]=CACHE[t]||{f:troop(t),b:chief(t)};
var barrelNeu=()=>[0,1].map(h=>mk(100,110,q=>{
  pa(q,'M18 14Q4 55 18 98Q50 110 82 98Q96 55 82 14Z',h?'#e9a05c':'#b5692e');pa(q,'M62 8Q74 55 62 104Q76 102 82 98Q96 55 82 14Z',h?'#d08544':'#8c4a1d');
  el(q,50,14,32,10,h?'#ffd29a':'#d08a49');pa(q,'M12 36Q50 48 88 36M12 78Q50 90 88 78',null,'#4d3a3a',7);
}));
var barrel=barrelNeu();

/* Browser werfen gezeichnete Bilder bei Speichermangel oder nach langer Pause weg, dann wären Figuren und Fässer unsichtbar.
   Deshalb vor jeder Schlacht, nach jeder Rückkehr und bei gemeldetem Verlust alles neu zeichnen */
function frisch(){barrel=barrelNeu();guard=guardNeu();heroS=heroSNeu();CACHE={};BILDER={};BANNER=null;VERL=false}
/* ---------- Bild ---------- */
var cv=$('cv'),c=cv.getContext('2d'),W=0,H=0,hw=0,hy=0,by=0,bg=null;
function s(z){return 1/(1+z/30)}
function X(x,z){return W/2+x*hw*s(z)}
function Y(z){return hy+(by-hy)*s(z)}
/* Als App am Homescreen schneiden runde Bildschirmecken ganz unten Text ab */
var UNTEN=0;
function size(){UNTEN=(navigator.standalone||matchMedia('(display-mode:standalone)').matches)&&innerHeight>innerWidth*1.7&&innerWidth<600?25:0;document.documentElement.style.setProperty('--unten',UNTEN+'px');const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);hw=Math.min(W*.47,H*.37);hy=H*.15;by=H*.75;bg=mk(W,H,paint)}
function poly(q,p,col){q.fillStyle=col;q.beginPath();p.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.fill()}
function tree(q,x,y,r,a,b){q.fillStyle='#5a3426';q.fillRect(x-r*.1,y-r*.4,r*.2,r*.6);el(q,x,y-r,r*.72,r*.85,a);el(q,x+r*.25,y-r*.9,r*.42,r*.62,b)}
var WELT=[
  {s:['#e9785f','#ffdc9e'],sun:'#fff1c2',m:['#c9707a','#a5506a'],g:['#c9674a','#6d2440'],t:[['#e08a3a','#c26a28'],['#d4572f','#ad3f27'],['#efb04a','#d08a30'],['#a8443a','#85302f']],r:'#d9cdd0',p:'#c3b4ba',w:['#8d7788','#b7a4b1','#6b5266'],n:'#ffe6c4'},
  {s:['#5b8fc4','#e4f1f7'],sun:'#ffffff',m:['#a9c8df','#86abc9'],g:['#e3eff5','#8fb4cf'],t:[['#4f8a86','#3b6d6c'],['#5c988f','#44786f'],['#e9f5fa','#c0d9e6'],['#477c7c','#346060']],r:'#eef5f8',p:'#cfdfe8',w:['#7d95ad','#ffffff','#5a718c'],n:'#ffffff'},
  {s:['#4a5470','#a7b58c'],sun:'#e8f0c0',m:['#67786f','#506258'],g:['#5f7a4c','#27392f'],t:[['#55703a','#3f562c'],['#6d7f3c','#51612c'],['#47603f','#33482f'],['#7b6a4a','#5c4e36']],r:'#c4bfa6',p:'#a9a488',w:['#6f7462','#979c84','#4c5145'],n:'#d8e6b8'},
  {s:['#4b1f2e','#f0793a'],sun:'#ffd35a',m:['#6b2b33','#4a2029'],g:['#8a3226','#2b1219'],t:[['#5a3038','#3e2029'],['#6d343a','#4c242c'],['#4a2831','#321a22'],['#7a3f34','#552a26']],r:'#b9a39d',p:'#99827d',w:['#6a4a50','#947077','#432b33'],n:'#ff9a50'},
  {s:['#ee9a52','#ffe9b8'],sun:'#fffbe2',m:['#dd9d60','#c58048'],g:['#eac67e','#b3783c'],t:[['#5f8f4a','#457036'],['#cf9a5c','#a87440'],['#6f9a4c','#517a38'],['#d9a868','#b07c46']],r:'#eedfbd',p:'#d6c095',w:['#c49a66','#e8c993','#936c40'],n:'#fff2c8'},
  {s:['#161b3f','#5a5c9c'],sun:'#eef2ff',m:['#343c70','#272e59'],g:['#35426a','#151a31'],t:[['#454a75','#30345a'],['#3b4068','#292d4e'],['#4f5583','#383d67'],['#41386a','#2e2750']],r:'#b3b5d2',p:'#9699bc',w:['#5a5f8b','#8b91bd','#3e4269'],n:'#a8ffe6'},
  {s:['#1c133f','#6a4399'],sun:'#d9c8ff',m:['#402b70','#2e1f55'],g:['#4d3482','#1b1137'],t:[['#7de3ff','#3f9fd0'],['#d58bff','#9a52cf'],['#ff9ad8','#c65aa0'],['#93a4ff','#5c6ad2']],r:'#cabde2',p:'#ab9dca',w:['#6d599c','#a690d6','#483871'],n:'#c9f6ff'},
  {s:['#3c7dad','#ffdfae'],sun:'#fff4d2',m:['#5aa5bd','#3687a5'],g:['#46b0bd','#1b5c79'],t:[['#5aa552','#3b7c3b'],['#8693a1','#5d6978'],['#6cb35a','#458a42'],['#9a8f86','#6e645d']],r:'#eedfb8',p:'#d8c595',w:['#9c8c76','#d2c1a1','#726552'],n:'#ffffff'}];
var TH=0,WAND=null;
function plant(q,x,y,r,a,b,i){
  if(TH===1){for(let j=0;j<3;j++){const k=r*(1-.24*j),t=y-r*(.35+.55*j);poly(q,[[x-k*.75,t],[x,t-r*.95],[x+k*.75,t]],a);poly(q,[[x+k*.15,t],[x,t-r*.95],[x+k*.75,t]],b)}poly(q,[[x-r*.24,y-r*1.95],[x,y-r*2.4],[x+r*.24,y-r*1.95]],'#ffffff');return}
  if(TH===3){poly(q,[[x-r*.7,y],[x-r*.25,y-r*1.7],[x+r*.1,y-r*2],[x+r*.7,y]],a);poly(q,[[x+r*.1,y],[x+r*.1,y-r*2],[x+r*.7,y]],b);if(i%3===0){q.strokeStyle='#ff7a1f';q.lineWidth=Math.max(1,r*.1);q.beginPath();q.moveTo(x-r*.2,y-r*1.3);q.lineTo(x,y-r*.8);q.lineTo(x-r*.25,y-r*.2);q.stroke()}return}
  if(TH===4){if(i%2){poly(q,[[x-r*.8,y],[x-r*.4,y-r*.8],[x+r*.2,y-r*.95],[x+r*.8,y]],a);poly(q,[[x+r*.1,y],[x+r*.2,y-r*.95],[x+r*.8,y]],b)}else{q.lineCap='round';q.strokeStyle=a;q.lineWidth=r*.42;q.beginPath();q.moveTo(x,y);q.lineTo(x,y-r*1.8);q.stroke();q.strokeStyle=b;q.lineWidth=r*.27;q.beginPath();q.moveTo(x,y-r*.7);q.lineTo(x+r*.55,y-r*.8);q.lineTo(x+r*.55,y-r*1.35);q.moveTo(x,y-r*.95);q.lineTo(x-r*.5,y-r*1.05);q.lineTo(x-r*.5,y-r*1.5);q.stroke()}return}
  if(TH===6){for(const [d,h,v] of [[-.5,1.1,.3],[.45,1.4,.34],[0,2.1,.42]]){const X0=x+d*r,l=d*r*.35;poly(q,[[X0-r*v,y],[X0-r*v*.8+l,y-r*h*.72],[X0+l,y-r*h],[X0+r*v*.8+l,y-r*h*.72],[X0+r*v,y]],a);poly(q,[[X0+r*v*.1,y],[X0+l,y-r*h],[X0+r*v*.8+l,y-r*h*.72],[X0+r*v,y]],b)}return}
  if(TH===7){if(i%2){el(q,x,y,r*1.1,r*.25,'#ffffff66');poly(q,[[x-r*.8,y],[x-r*.5,y-r*.8],[x+r*.1,y-r*1.1],[x+r*.8,y]],a);poly(q,[[x+r*.1,y],[x+r*.1,y-r*1.1],[x+r*.8,y]],b)}else{el(q,x,y,r*.9,r*.24,'#eedfb8');q.lineCap='round';q.strokeStyle='#8a5a34';q.lineWidth=r*.2;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+r*.1,y-r,x+r*.35,y-r*1.7);q.stroke();for(const [u,v,k] of [[-.9,.1,a],[-.6,-.55,a],[.2,-.75,b],[.85,-.35,b],[.95,.25,b],[-.3,.45,a]]){const px=x+r*.35,py=y-r*1.7;q.fillStyle=k;q.beginPath();q.moveTo(px,py);q.quadraticCurveTo(px+u*r*.6,py+v*r*.6-r*.35,px+u*r,py+v*r);q.quadraticCurveTo(px+u*r*.5,py+v*r*.5,px,py);q.fill()}}return}
  if(TH===5){q.lineCap='round';q.strokeStyle=i%2?a:b;q.lineWidth=r*.26;q.beginPath();q.moveTo(x,y);q.lineTo(x+r*.08,y-r*1.3);q.stroke();q.lineWidth=r*.14;q.beginPath();q.moveTo(x,y-r*.8);q.lineTo(x-r*.6,y-r*1.6);q.moveTo(x+r*.05,y-r*1.1);q.lineTo(x+r*.62,y-r*1.9);q.moveTo(x+r*.08,y-r*1.3);q.lineTo(x-r*.12,y-r*2.1);q.stroke();if(i%4===0){el(q,x+r*.7,y-r*.5,r*.26,r*.26,'#6ff5d244');el(q,x+r*.7,y-r*.5,r*.1,r*.1,'#d8fff4')}return}
  tree(q,x,y,r,a,b);
  if(TH===2&&i%2){q.strokeStyle=b;q.lineWidth=Math.max(1,r*.09);for(let j=-2;j<3;j++){q.beginPath();q.moveTo(x+j*r*.26,y-r*.8);q.lineTo(x+j*r*.28,y-r*.1);q.stroke()}}
}
function paint(q){
  const F=fest(),B=weltFarben(),N=B.N,V={...WELT[TH],m:B.m,g:B.g,sun:B.sun};WAND=V.w.map(x=>misch(x,'#12143e',N*.42));
  let g=q.createLinearGradient(0,0,0,hy*1.3);g.addColorStop(0,B.s[0]);g.addColorStop(1,B.s[1]);q.fillStyle=g;q.fillRect(0,0,W,H);if(N>.4)for(let i=0;i<40;i++)el(q,(i*97)%101/101*W,(i*53)%47/47*hy,.7+i%3*.4,.7+i%3*.4,'#ffffffb0');
  if(N<.6)el(q,W*.3,hy*.8,30,30,V.sun);else if(!F)pa(q,`M${W*.3+6} ${hy*.5-20}a21 21 0 1 0 13 32a17 17 0 1 1 -13 -32Z`,'#fff3c4');
  pa(q,`M0 ${hy*1.3}V${hy*.7}L${W*.13} ${hy*.45}L${W*.27} ${hy*.95}L${W*.42} ${hy*.6}L${W*.6} ${hy*1.05}L${W*.8} ${hy*.4}L${W} ${hy*.8}V${hy*1.3}Z`,V.m[0]);
  if(TH===1)for(const [x,y] of [[.13,.45],[.42,.6],[.8,.4]])poly(q,[[W*x-W*.05,hy*(y+.16)],[W*x,hy*y],[W*x+W*.055,hy*(y+.17)],[W*x+W*.015,hy*(y+.12)]],'#fff');
  pa(q,`M0 ${hy*1.4}V${hy*1.05}Q${W*.25} ${hy*.8} ${W*.5} ${hy*1.08}T${W} ${hy}V${hy*1.4}Z`,V.m[1]);
  g=q.createLinearGradient(0,hy,0,H);g.addColorStop(0,V.g[0]);g.addColorStop(1,V.g[1]);q.fillStyle=g;q.fillRect(0,hy*1.1,W,H);
  for(let i=0;i<130;i++){const z=78-i*.66,k=s(z),x=((i*61)%100/50-1)*(W*.5+hw*1.7*k),[a,b]=V.t[i%4];plant(q,W/2+x,Y(z)+hw*.42*k+6,hw*.24*k+3,a,b,i)}
  q.globalAlpha=TH===2?.26:.16;for(let i=0;i<9;i++)el(q,W*((i*37%100)/100),hy*1.3+i*H*.09,W*.42,16+i*3,V.n);q.globalAlpha=1;
  const w=hw*.5,L=[[X(-.52,900),Y(900)],[X(.52,900),Y(900)],[X(.52,FZ+3),Y(FZ+3)],[X(1.03,FZ),Y(FZ)],[X(1.03,-9),Y(-9)],[X(-1.03,-9),Y(-9)],[X(-1.03,FZ),Y(FZ)],[X(-.52,FZ+3),Y(FZ+3)]];
  poly(q,[[X(-.56,900),Y(900)],[X(.56,900),Y(900)],[X(.56,FZ),Y(FZ)],[X(1.1,FZ),Y(FZ)],[X(1.1,FZ),Y(FZ)+w*.6],[X(1.1,-9),Y(-9)+w],[X(-1.1,-9),Y(-9)+w],[X(-1.1,FZ),Y(FZ)+w*.6],[X(-1.1,FZ),Y(FZ)],[X(-.56,FZ),Y(FZ)]],V.w[2]);
  poly(q,L,V.r);
  q.fillStyle=V.p;for(let r=0;r<34;r++){const z=-6+r*r*.13+r*1.6,k=s(z),m=z<FZ?.95:.45;for(let j=0;j<3;j++){const x=((r*47+j*71)%100/50-1)*m;q.fillRect(X(x,z)-hw*.05*k,Y(z),hw*.11*k,hw*.035*k)}}
  if(N>.05){q.globalAlpha=F?1:N*.8;const n=q.createLinearGradient(0,hy*.4,0,H);n.addColorStop(0,'rgba(18,20,62,.68)');n.addColorStop(.45,'rgba(18,20,62,.56)');n.addColorStop(1,'rgba(18,20,62,.46)');q.fillStyle=n;q.fillRect(0,hy*.4,W,H);q.globalAlpha=1}
}
function wall(z,x){const k=s(z),h=hw*.13*k,w=hw*.12*k,a=X(x,z),y=Y(z);c.fillStyle=WAND[0];c.fillRect(a-w/2,y-h,w,h*1.2);c.fillStyle=WAND[1];c.fillRect(a-w*.6,y-h*1.15,w*1.2,h*.3)}
function txt(t,x,y,px,f='#fff',o='#3a1626'){c.font=`${px}px "Lilita One",Nunito,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=px*.2;c.strokeStyle=o;c.strokeText(t,x,y);c.fillStyle=f;c.fillText(t,x,y)}
function sprite(im,x,z,wd,bob=0){const k=s(z),w=hw*wd*k,h=w*im.height/im.width;c.drawImage(im,X(x,z)-w/2,Y(z)-h*.95-bob*w,w,h)}
function stern(x,y,r,f){c.fillStyle=f;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.fill()}
/* Zierrat der Bögen ab Stufe 8, hinter dem Bogen gezeichnet */
function zier(i,t){
  if(i===7)for(let j=0;j<6;j++){const a=j*Math.PI/3,x=Math.cos(a),y=Math.sin(a);poly(c,[[x*11-y*3,y*11+x*3],[x*25,y*25],[x*11+y*3,y*11-x*3]],j%2?'#e8fdff':'#7df0ff')}
  if(i===8){c.strokeStyle='#5ff2b0';c.lineWidth=3;for(let j=0;j<3;j++){const a=j*2.1+t*2;c.beginPath();c.arc(0,0,15+j*4,a,a+1.7);c.stroke()}}
  if(i===9){el(c,0,0,23,23,'#2a1552');el(c,7,-5,19,19,'#8a5cff88');for(let j=0;j<4;j++)el(c,Math.cos(j*1.6+t)*20,Math.sin(j*1.6+t)*20,3.2,3.2,'#c7adff')}
  if(i===10)for(let j=0;j<12;j++){const a=j*Math.PI/6+t*.5,l=j%2?22:27;poly(c,[[Math.cos(a-.16)*14,Math.sin(a-.16)*14],[Math.cos(a)*l,Math.sin(a)*l],[Math.cos(a+.16)*14,Math.sin(a+.16)*14]],j%2?'#ffe08a':'#ffb300')}
  if(i===11){poly(c,[[-6,-15],[-30,20],[8,16]],'#ff6a2a99');poly(c,[[-3,-10],[-20,22],[7,14]],'#ffd36b');el(c,2,-2,16,16,'#b5301a')}
  if(i===12)for(let j=0;j<6;j++){c.strokeStyle=`hsl(${j*60+t*60},95%,65%)`;c.lineWidth=5;c.beginPath();c.arc(0,0,22,j*Math.PI/3,(j+1)*Math.PI/3);c.stroke()}
}
function bow(x,y,r,col,i=0,t=0){c.save();c.translate(x,y);c.rotate(-.6);c.scale(r/20,r/20);if(i>6)zier(i,calm?0:t);else el(c,0,0,21,21,col+'66');pa(c,'M-14 8Q0 -24 14 8',null,'#3a1626',9);pa(c,'M-14 8Q0 -24 14 8',null,col,5);pa(c,'M-14 8L14 8',null,'#fff',2);pa(c,'M0 14V-16M-4 -11L0 -17L4 -11',null,'#fff',3);c.restore()}
/* Rampe: Position 0 steht vorn auf dem Damm, danach geht es im Kreis nach oben */
function ramp(side,p){
  const d=side?1:-1,k=s(FZ),r=Math.min(hw*.3,(W/2-hw*.42*k)*.42),cx=W/2+d*(hw*.52*k+r*1.12),x0=X(d*.76,FZ),y0=Y(FZ),lh=hw*.3;
  if(p<2){const u=p/2,a=-d*0+Math.PI/2,tx=cx+Math.cos(a)*r,ty=y0-lh*.62+r*.3;return{x:x0+(tx-x0)*u,y:y0+(ty-y0)*u,f:1,r,cx,lh}}
  const a=Math.PI/2-d*(p-2)*.74;return{x:cx+Math.cos(a)*r,y:y0-lh*.62-(p-2)*.74/6.283*lh+Math.sin(a)*r*.3,f:Math.sin(a),r,cx,lh};
}
function spiral(g,i){
  const N=26,ref=ramp(i,0),top=ramp(i,N),yb=Y(FZ)+hw*.3,T=[],bw=hw*.13;
  for(let p=0;p<N+1;p+=.34){const a=ramp(i,p),b=ramp(i,p+.4);T.push([a.f>=0,p-.5,0,a,b])}
  for(let j=N-1;j>=0;j--){const p=j+g.sl[i]*(j?1:.6);if(p<=N){const a=ramp(i,p);T.push([a.f>=0,j?p:99,1,a,g.q[i][j],j])}}
  T.sort((a,b)=>a[1]-b[1]);
  const run=t=>{
    if(!t[2]){c.lineCap='butt';c.strokeStyle='#5b4456';c.lineWidth=bw*.62;c.beginPath();c.moveTo(t[3].x,t[3].y+5);c.lineTo(t[4].x,t[4].y+5);c.stroke();c.strokeStyle=t[0]?'#a692a2':'#7d6779';c.lineWidth=bw*.42;c.beginPath();c.moveTo(t[3].x,t[3].y);c.lineTo(t[4].x,t[4].y);c.stroke();return}
    const {x,y}=t[3],q=t[4],w=t[5]?bw*.92:bw*1.35,h=w*1.1;
    c.drawImage(barrel[t[5]===0&&g.hit[i]>0?1:0],x-w/2,y-h*.92,w,h);
    /* Schilder hinter dem Turm weglassen, sie verdecken nur die vorderen */
    const zeig=t[5]===0||t[3].f>(i?.12:0)||!i&&Math.abs(x-ref.cx)>ref.r*.8;
    if(i&&zeig){const a=w*(q.v>9?1.25:1.05),z=w*.72;c.fillStyle=q.v>9?'#f0a81c':'#2f86d6';c.fillRect(x-a/2,y-h*.95-z,a,z);c.fillStyle='#ffffff45';c.fillRect(x-a/2,y-h*.95-z,a,z*.18);txt('+'+q.v,x,y-h*.95-z*.47,z*(q.v>9?.62:.78))}
    else if(!i&&q.w&&zeig){let n=g.w+1;for(let j=0;j<t[5];j++)if(g.q[0][j].w)n++;bow(x,y-h*1.25,w*.52,WEAP[bogen(n)][1],bogen(n),g.t);txt(n,x+w*.42,y-h*1.02,Math.max(13,w*.5))}
    if(t[5]===0){const b=kurz(Math.max(1,Math.ceil(q.hp)));txt(b,x,y-h*.42,Math.min(w*.46,w*1.9/b.length))}
  };
  el(c,ref.cx,yb,ref.r*.75,ref.r*.2,'#0003');
  T.filter(t=>!t[0]).forEach(run);
  const cw=ref.r*.52,ty=top.y-ref.lh*.4;c.fillStyle='#8d7788';c.fillRect(ref.cx-cw,ty,cw*2,yb-ty);c.fillStyle='#6b5266';c.fillRect(ref.cx+cw*.25,ty,cw*.75,yb-ty);
  c.fillStyle='#a32a4c';c.beginPath();c.moveTo(ref.cx-cw*1.3,ty);c.lineTo(ref.cx,ty-cw*1.9);c.lineTo(ref.cx+cw*1.3,ty);c.fill();c.fillStyle='#7c1f3c';c.beginPath();c.moveTo(ref.cx+cw*.2,ty);c.lineTo(ref.cx,ty-cw*1.9);c.lineTo(ref.cx+cw*1.3,ty);c.fill();
  T.filter(t=>t[0]).forEach(run);
}
function draw(g,now){
  const A=art(g.th);c.save();c.drawImage(bg,0,0,W,H);if(fest()&&now&&!calm)feuerwerk(c,now,W,hy*1.75,6,Math.min(W,H)*.19,1,.42);
  if(g.shake&&!calm)c.translate(R(-5,5)*g.shake,R(-5,5)*g.shake);
  for(let z=92;z>FZ+2;z-=6){wall(z,-.56);wall(z,.56)}
  const L=[];for(const e of g.en)L.push([e.z,0,e]);for(const o of g.boss)L.push([o.z,1,o]);L.push([FZ+.5,2]);if(g.rg.nebel)L.push([41,3]);L.sort((a,b)=>b[0]-a[0]);
  for(const [,k,o] of L){
    if(k===0){
      sprite(A.f[o.k===2&&o.sh<=0?0:o.k],o.x,o.z,[.185,.33,.215,.2,.225][o.k],g.frost>0||(o.k===4&&o.z<=38)?0:Math.abs(Math.sin(now*(o.k===3?16:9)+o.ph))*.12);
      if(o.bt>0){const k=s(o.z),x=X(o.x,o.z),y=Y(o.z);el(c,x,y-hw*.2*k,hw*.035*k,hw*.055*k,'#ff8a3c');el(c,x,y-hw*.19*k,hw*.018*k,hw*.03*k,'#ffe08a')}
    }
    else if(k===2){spiral(g,0);spiral(g,1)}
    else if(k===3){const a=hy*.8,b=Y(38),n=c.createLinearGradient(0,a,0,b),f=g.th===5?'160,172,214':'236,240,238';n.addColorStop(0,`rgba(${f},0)`);n.addColorStop(.3,`rgba(${f},.94)`);n.addColorStop(.72,`rgba(${f},.94)`);n.addColorStop(1,`rgba(${f},0)`);c.fillStyle=n;c.fillRect(-9,a,W+18,b-a)}
    else if(o.dig>0){const x=X(o.x,o.z),y=Y(o.z),r=hw*.3*s(o.z);el(c,x,y,r*1.3,r*.4,'#b3783c');el(c,x,y-r*.15,r*.8,r*.3,'#eac67e')}
    else{
      const u=o.sm>.7?(o.sm-.7)*.6:Math.abs(Math.sin(o.ph*3.4))*.07;sprite(A.b[o.hit?1:0],o.x,o.z,.92*o.sz,u);
      const kz=s(o.z),w=Math.max(54,hw*.62*kz*o.sz),x=X(o.x,o.z),y=Y(o.z)-hw*.9*kz*o.sz-20;
      c.fillStyle='#3a1626';c.fillRect(x-w/2-2,y-2,w+4,14);c.fillStyle='#d8443c';c.fillRect(x-w/2,y,w*clamp(o.hp/o.max,0,1),10);txt(kurz(Math.max(0,o.hp)),x,y+4,15);
    }
  }
  if(g.tinte>0){c.globalAlpha=Math.min(1,g.tinte*1.6)*.8;for(const [x,z,q] of [[0,62,.62],[-.2,48,.42],[.22,44,.44],[-.05,36,.46],[.3,33,.26],[-.34,31,.24],[.05,27,.24]]){const k=s(z);el(c,X(x,z),Y(z)-hw*.12*k,hw*q*k*1.5,hw*q*k,'#1c1433')}c.globalAlpha=1}
  if(g.frost>0){c.fillStyle='#bfeaff55';poly(c,[[X(-.52,95),Y(95)],[X(.52,95),Y(95)],[X(1,0),Y(0)],[X(-1,0),Y(0)]],'#bfeaff66')}
  for(let z=FZ-1;z>-9;z-=5.4){wall(z,-1.07);wall(z,1.07)}
  c.lineCap='round';const wi=bogen(g.w),wp=WEAP[wi];c.strokeStyle=wp[1];
  for(const b of g.bl)if(b.h){const x=X(b.x,b.z),k=s(b.z),y=Y(b.z)-hw*.12*k,q=hw*.05*k+3,C=[['#ff7a1f','#ffe08a'],['#7ed957','#f1ffd0'],['#4fb2f2','#ffffff'],['#e0a52c','#fff6c8']][b.h-1];el(c,x,y,q,q*1.5,C[0]);el(c,x,y,q*.5,q*.8,C[1])}
  c.strokeStyle=wp[1];
  if(wi>6){let nr=0;for(const b of g.bl){if(b.h)continue;nr++;
    const x=X(b.x,b.z),k=s(b.z),y=Y(b.z)-hw*.1*k,l=wi===11?5:3.4,x2=X(b.x,b.z+l),y2=Y(b.z+l)-hw*.1*s(b.z+l),d=Math.max(1.6,6*k),f=wi===12?`hsl(${(nr*47+now*160)%360},95%,66%)`:wp[1];
    c.strokeStyle=wi===9?'#1c0f3a':f;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
    c.strokeStyle=wi===9?'#b394ff':wi===10?'#fff3b0':wi===11?'#ffe08a':'#ffffff';c.lineWidth=d*.4;c.beginPath();c.moveTo((x+x2)/2,(y+y2)/2);c.lineTo(x2,y2);c.stroke();
    if(wi===7&&nr%2)poly(c,[[x2-d*.8,y2],[x2,y2-d*1.7],[x2+d*.8,y2],[x2,y2+d*.8]],'#e8fdff');
    if(wi===8&&nr%3===0){c.globalAlpha=.6;c.lineWidth=d*.3;c.beginPath();c.moveTo(x+d*1.6,y+d*2);c.quadraticCurveTo(x+d*3,(y+y2)/2,x2+d,y2);c.stroke();c.globalAlpha=1}
    if((wi===10||wi===12)&&nr%3===0)stern(x2,y2,d*1.3,'#fff6c8');
  }}else for(const b of g.bl){if(b.h)continue;const x=X(b.x,b.z),k=s(b.z);c.lineWidth=Math.max(1.3,Math.min(5.5,3.4+g.w*.3)*k);c.beginPath();c.moveTo(x,Y(b.z)-hw*.1*k);c.lineTo(X(b.x,b.z+3),Y(b.z+3)-hw*.1*s(b.z+3));c.stroke()}
  /* Warnungen: Einschlagringe und Glutfeld */
  if(g.zone){const q=g.zone,u=.35+.3*Math.abs(Math.sin(now*10));c.globalAlpha=u;for(const x of q.x2!=null?[q.x,q.x2]:[q.x])poly(c,[[X(x-.33,FZ-2),Y(FZ-2)],[X(x+.33,FZ-2),Y(FZ-2)],[X(x+.33,-6),Y(-6)],[X(x-.33,-6),Y(-6)]],'#e0332b');c.globalAlpha=1}
  if(g.tut&&g.tut.x!=null){c.globalAlpha=.35+.25*Math.sin(now*5);poly(c,[[X(g.tut.x-.3,FZ-3),Y(FZ-3)],[X(g.tut.x+.3,FZ-3),Y(FZ-3)],[X(g.tut.x+.3,-6),Y(-6)],[X(g.tut.x-.3,-6),Y(-6)]],'#ffc23d');c.globalAlpha=1}
  if(g.rg.wind&&g.n>0&&!g.ban){const v=g.wind,n=Math.ceil(Math.abs(v)*6),d=v<0?-1:1;txt('Wind',W/2,H*.555-28,19);for(let i=0;i<n;i++){const x=W/2+d*(i*19-(n-1)*9.5),y=H*.555;poly(c,[[x-d*9,y-13],[x+d*11,y],[x-d*9,y+13]],'#3a1626');poly(c,[[x-d*6,y-8],[x+d*6.5,y],[x-d*6,y+8]],'#fff')}}
  for(const w of g.sh){const u=w.t/w.T,x=X(w.x1,0),y=Y(0);c.strokeStyle='#d8443c';c.lineWidth=4;c.beginPath();c.ellipse(x,y,hw*.19*(1.5-.5*u),hw*.07*(1.5-.5*u),0,0,7);c.stroke()}
  const m=Math.min(g.n,75),P=[],im=guard[g.w>=17?5:g.w>=12?4:g.w>=8?3:g.w>=5?2:g.w>=2?1:0];
  for(let i=0;i<m;i++){const r=.036*Math.sqrt(i),a=i*2.4;P.push([Math.sin(a)*r,Math.cos(a)*r*13,i])}
  if(g.n>0){const z=Math.max(...P.map(p=>p[1]))+1.6,k=s(z),x=X(g.x,z),y=Y(z);if(g.hs>.6){c.globalAlpha=(g.hs-.6)*1.6;el(c,x,y-hw*.16*k,hw*.3*k,hw*.3*k,['#ff8a3c','#ffe08a','#8fd4ff','#ffc23d'][g.hero]);c.globalAlpha=1}sprite(heroS[g.hero],g.x,z,.27,g.hs*.1+Math.abs(Math.sin(now*8))*.04)}
  P.sort((a,b)=>b[1]-a[1]);for(const [x,z,i] of P)sprite(im,g.x+x,z,.155,Math.abs(Math.sin(now*10+i))*.08);
  /* Zahl der Soldaten über dem Helden, dort verdeckt sie kein Knopf */
  if(g.n>0){const z=Math.max(...P.map(p=>p[1]))+1.6,q=Math.max(24,hw*.15),b=kurz(g.n).length*q*.3;txt(kurz(g.n),clamp(X(g.x,z),b+6,W-b-6),Y(z)-hw*.33*s(z)-q*.4,q,g.storm>0?'#ffc23d':'#fff')}
  if(g.guard>0&&g.n>0){const a=hw*(.13+.036*Math.sqrt(m)),x=X(g.x,0);c.globalAlpha=.28;el(c,x,by-a*.35,a,a*.9,'#6fd0ff');c.globalAlpha=1;c.strokeStyle='#bfeaff';c.lineWidth=3;c.beginPath();c.ellipse(x,by-a*.35,a,a*.9,0,0,7);c.stroke();txt(num(g.guard),clamp(x+a*.8,24,W-24),by-a*1.05,20,'#bfeaff')}
  if(g.slow>0)txt('Eingefroren',X(g.x,0),by-hw*.55,18,'#bfeaff');
  for(const w of g.sh){const u=w.t/w.T,z=w.z0*(1-u),x=X(w.x0+(w.x1-w.x0)*u,z),k=s(z),y=Y(z)-Math.sin(u*3.14)*hw*.5-hw*.1*k,r=hw*.055*(k+.25);if(w.ice){poly(c,[[x,y-r*1.7],[x+r,y],[x,y+r*1.7],[x-r,y]],'#8fd4ff');poly(c,[[x,y-r*1.7],[x+r*.3,y],[x,y+r*1.7],[x-r,y]],'#e8f9ff')}else{el(c,x,y,r,r,w.dk?'#1c1433':'#7c1f3c');el(c,x-r*.3,y-r*.3,r*.4,r*.4,w.dk?'#6a56a8':'#f0808a')}}
  if(g.th&&!calm){c.fillStyle=WELT[g.th].n;c.globalAlpha=.75;for(let i=0;i<(g.th===2?16:38);i++){const v=(i%5+3)*(g.th===1?16:g.th===3?-14:-5),y=((i*97+now*v)%H+H)%H,x=(i*61.7%100)/100*W+Math.sin(now+i)*14,r=1.2+i%3;c.fillRect(x,y,r,r)}c.globalAlpha=1}
  for(const f of g.fx){
    const p=f.a/f.life,k=s(f.z),x=X(f.x,f.z),y=Y(f.z);c.globalAlpha=1-p;
    if(f.k==='p'){const r=hw*(f.big?.13:.07)*k*(.6+p);for(let i=0;i<4;i++)el(c,x+Math.cos(i*1.6)*r*p*1.4,y-r*.8+Math.sin(i*1.6)*r*p,r*.6*(1-p*.5),r*.6*(1-p*.5),i%2?'#fff4e0':'#a9c866')}
    else if(f.k==='w'){c.save();c.translate(x+f.vx*hw*p,y-hw*.2*Math.sin(p*3));c.rotate(p*7*f.vx);c.fillStyle='#b5692e';c.fillRect(-hw*.04,-hw*.012,hw*.08,hw*.024);c.restore()}
    else if(f.k==='f'){const r=hw*.16*k*(.5+p);el(c,x,y-r,r,r*1.2,'#ff8a3c');el(c,x,y-r*.8,r*.55,r*.8,'#ffe08a')}
    else if(f.k==='e'){const r=hw*.15*k*(.4+p);el(c,x,y-hw*.08*k,r,r*.8,'#ffb300');el(c,x,y-hw*.08*k,r*.55,r*.45,'#fff3b0')}
    else if(f.k==='g')stern(x,y-hw*(.1+.5*p)*k,hw*.035*k+3,f.c);
    else if(f.k==='m'){const u=Math.min(1,p*2.6),r=hw*.2*k;if(u<1){const q=1-u,mx=x-hw*.5*q,my=y-hw*1.3*q;poly(c,[[mx-r*.3,my],[mx-hw*.3,my-hw*.7],[mx+r*.35,my-r*.2]],'#ffd36b');el(c,mx,my,r*.42,r*.42,'#ff6a2a');el(c,mx,my,r*.22,r*.22,'#fff3b0')}else{const q=(p-.385)/.615;el(c,x,y-r*.3,r*(.7+q),r*(.5+q*.6),'#ff6a2a');el(c,x,y-r*.35,r*(.45+q*.5),r*(.3+q*.35),'#ffe08a')}}
    else if(f.k==='s')el(c,x,y-hw*.14*k,hw*.04*k,hw*.04*k,'#fff4c4');
    else{c.globalAlpha=1-p*p;const px=Math.max(19,hw*.17*k);c.font=px+'px "Lilita One",Nunito';const w=c.measureText(f.txt).width/2+6;txt(f.txt,clamp(x,w,W-w),y-hw*(.25+.3*p)*k-8,px,'#fff',f.c);if(f.zus)txt(f.zus,clamp(x,w,W-w),y-hw*(.25+.3*p)*k-8+px*1.05,px*.8,'#fff','#a86a10')}
  }
  c.globalAlpha=1;
  /* Aktueller Bogen mit Zahl der Verbesserungen */
  const wx=Math.max(56,W/2-250),wy=H-66-UNTEN,wr=1+(g.neu>0&&!calm?Math.sin(Math.min(1,g.neu/1.6)*Math.PI)*.35:0);el(c,wx,wy,36*wr,36*wr,'#3a1626');bow(wx,wy,21*wr,wp[1],wi,now);txt(g.w,wx+27,wy+20,26,'#ffc23d');txt(wp[0],Math.max(wx,wp[0].length*4.4+12),H-15-UNTEN,15);
  /* Nach dem Götterbogen gibt es alle drei Stufen einen Stern */
  const sn=Math.min(5,Math.floor((g.w-20)/3));for(let i=0;i<sn;i++){const a=-Math.PI/2+(i-(sn-1)/2)*.42;stern(wx+Math.cos(a)*42,wy+Math.sin(a)*42,8,'#3a1626');stern(wx+Math.cos(a)*42,wy+Math.sin(a)*42,5.6,'#ffc23d')}
  const o=g.boss.find(o=>o.fin&&o.z>74);if(o)txt(DER[g.th]+' '+CHEF[g.th]+' kommt!',W/2,H*.5,Math.min(34,W*.085),'#ffc23d');
  else if(g.ban){txt(g.ban.a,W/2,H*.49,Math.min(32,W*.08),'#ffc23d');txt(g.ban.b,W/2,H*.49+32,18)}
  if(g.mode==='level'&&g.L===1&&g.t<9&&!g.tut){txt('Waffen',W*.2,H*.63,20,'#ffc23d');txt('Soldaten',W*.8,H*.63,20,'#ffc23d');txt('Ziehen zum Bewegen',W/2,H*.69,20)}
  c.restore();
}

/* ---------- Burgszene ---------- */
var goldZahl=(x,y,n)=>hell(`<g transform="translate(${x} ${y})"><circle r="11" fill="#ffc23d" stroke="#3a1626" stroke-width="2"/><text y="5" text-anchor="middle" font-family="'Lilita One',Nunito,sans-serif" font-size="14" fill="#3a1626">${Math.min(n,9)}</text></g>`),
  /* Solange der Turm des Tages nicht geschafft ist, steht am Heldenturm eine goldene 1 */
  turmOffen=()=>S.L>5&&(KF.gast||CL.ready)&&S.td!==wienHeute();
/* Tafel für Ankündigungen zwischen Kaserne und Schießstand */
function tafelBild(){
  const x=78,y=389,n=aushangNeu().length,voll=AUSHANG.length;
  return`<g role="button" tabindex="0" data-t="tafel" aria-label="Ankündigungen${n?', '+n+' neu':''}"><rect x="${x-36}" y="${y-58}" width="80" height="62" fill="#0000"/><ellipse cx="${x}" cy="${y+1}" rx="27" ry="4.500" fill="#3a162633"/>`+P(`M${x-20} ${y}v-40h5v40ZM${x+15} ${y}v-40h5v40Z`,'#5a3426')+P(`M${x-27} ${y-41}h54v28h-54Z`,'#8a5426')+P(`M${x-23} ${y-37}h46v20h-46Z`,'#b98047')
    +P(`M${x-31} ${y-41}L${x} ${y-52}L${x+31} ${y-41}v4h-62Z`,'#a32a4c')+P(`M${x} ${y-52}L${x+31} ${y-41}v4h-31Z`,'#7c1f3c')
    +(voll?`<g transform="rotate(-4 ${x-11} ${y-27})"><rect x="${x-20}" y="${y-35}" width="17" height="16" fill="#fff4e0"/><path d="M${x-17} ${y-30}h11M${x-17} ${y-26.5}h11M${x-17} ${y-23}h7" stroke="#8a7a70" stroke-width="1.300"/></g>`:'')
    +`<g transform="rotate(5 ${x+11} ${y-27})"><rect x="${x+3}" y="${y-34}" width="16" height="14" fill="#ffe08a"/><path d="M${x+6} ${y-30}h10M${x+6} ${y-26.5}h10M${x+6} ${y-23}h6" stroke="#9a6a20" stroke-width="1.300"/></g>`+(voll?`<circle cx="${x-11.5}" cy="${y-35}" r="1.800" fill="#a32a4c"/>`:'')+`<circle cx="${x+11}" cy="${y-34}" r="1.800" fill="#a32a4c"/>`+(n?goldZahl(x+31,y-45,n):'')+'</g>';
}
/* ---------- Ankündigungen ---------- S.ak merkt sich die gelesenen */
var AUSHANG=[],AUSZEIT=0,aushangNeu=()=>KF.gast||CL.ready?AUSHANG.filter(a=>!S.ak.includes(a.id)):[];
async function aushangHolen(){
  if(Date.now()-AUSZEIT<6e5)return;AUSZEIT=Date.now();const d=await still(()=>KF.aushang());if(!Array.isArray(d)){AUSZEIT=Date.now()-54e4;return}
  const alt=JSON.stringify(AUSHANG);AUSHANG=d;if(alt!==JSON.stringify(d)&&mode==='hub')scene();if(aushangNeu().some(a=>a.wichtig))nachladen();
}
function aushangZeigen(a,zurueck){if(!S.ak.includes(a.id)){S.ak=S.ak.filter(i=>AUSHANG.some(x=>x.id===i)).concat(a.id).slice(-20);save();if(mode==='hub')scene()}card(a.titel,a.text,[[zurueck?'Zurück':'Alles klar',zurueck?tafel:shut,M]])}
function tafel(){
  if(!AUSHANG.length)return card('Ankündigungen','Hier hängt gerade nichts. Der Bote ist unterwegs, hat aber den Drachen nach dem Weg gefragt.',[['Schließen',shut,M]]);
  if(AUSHANG.length===1)return aushangZeigen(AUSHANG[0]);const neu=aushangNeu();
  card('Ankündigungen','Was es in der Kronfeste Neues gibt:',AUSHANG.map(a=>[a.titel,()=>aushangZeigen(a,true),{main:neu.includes(a),sub:(neu.includes(a)?'Neu, ':'')+'vom '+a.am}]).concat([['Schließen',shut]]));
}
function aushangWichtig(){const a=aushangNeu().find(a=>a.wichtig);if(!a)return false;aushangZeigen(a);return true}
/* Arena am Ende des Weges, eine goldene Zahl zeigt Neues */
function arenaBild(schild,neu){
  const tor=(x,y,w,h,f)=>P(`M${x-w/2} ${y}v${w/2-h}a${w/2} ${w/2} 0 0 1 ${w} 0V${y}Z`,f),el=(x,y,a,b,f)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
  return `<g role="button" tabindex="0" data-t="arena" aria-label="Arena${neu?', '+neu+' neu':''}"><rect x="138" y="428" width="124" height="86" fill="#0000"/><g transform="translate(200 497) scale(.84) translate(-200 -526)">`
    +el(200,522,74,12,'#3a162633')+el(200,478,66,20,'#b89a8c')+el(200,480,55,14.5,'#f0d49a')+el(200,483,46,10,'#e3bf7c')
    +P('M134 478a66 20 0 0 0 132 0v30a66 18 0 0 1 -132 0Z','#e5d8cf')+P('M222 497.500q44 -6 44 -19.500v30q0 10 -44 16.500Z','#bfa9aa')+P('M134 478a66 20 0 0 0 132 0v6a66 20 0 0 1 -132 0Z','#a32a4c')
    +[[148,508,9],[164,515,11],[236,515,11],[252,508,9]].map(([x,y,w])=>tor(x,y,w,17,'#3a1626')).join('')+tor(200,526,26,29,'#5a3426')+tor(200,526,20,25,'#3a1626')+P('M194 526v-20M200 526v-24M206 526v-20','none','stroke="#7a4a30" stroke-width="2.500"')
    +[142,258].map(x=>P(`M${x-1.5} 468v-26h3v26Z`,'#3a1626')+P(`M${x+1.5} 442l17 6l-17 6Z`,'#ffc23d')).join('')
    +'<g transform="translate(200 474)">'+P('M-15 6L11 -9M15 6L-11 -9','none','stroke="#f4f6fb" stroke-width="3.500" stroke-linecap="round"')+P('M-13 1l5 7M13 1l-5 7','none','stroke="#5a3426" stroke-width="3" stroke-linecap="round"')+'</g></g>'
    +schild(200,510,'Arena')+(neu?goldZahl(236,502,neu):'')+'</g>';
}
var P=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
function box(x,y,w,h,a,b){return P(`M${x} ${y}h${w}v${h}h${-w}Z`,a)+P(`M${x+w*.62} ${y}h${w*.38}v${h}h${-w*.38}Z`,b)}
function roof(x,y,w,h,a='#a32a4c',b='#7c1f3c'){return P(`M${x} ${y}L${x+w/2} ${y-h}L${x+w} ${y}Z`,a)+P(`M${x+w*.62} ${y}L${x+w/2} ${y-h}L${x+w} ${y}Z`,b)}
function turm(x,y,w,h,g){return box(x-w/2,y-h,w,h,'#e6d8cf','#bda7ab')+P(`M${x-w*.62} ${y-h}h${w*1.24}v7h${-w*1.24}Z`,'#a48e98')+roof(x-w*.62,y-h,w*1.24,w*1.25,g?'#ffc23d':'#a32a4c',g?'#d9921f':'#7c1f3c')+P(`M${x-3} ${y-h*.62}q3 -8 6 0v9h-6Z`,'#3a1626')}
function flag(x,y){return P(`M${x-1} ${y}h2.4v-24h-2.4Z`,'#3a1626')+P(`M${x+1} ${y-24}l18 6l-18 6Z`,'#ffc23d','class="fahne"')}
var ART={
  burg(l){let s='';if(l>3)s+=turm(-92,2,26,66,l>7)+turm(92,2,26,66,l>7);if(l>1)s+=turm(-62,0,28,86,l>6)+turm(62,0,28,86,l>6);
    s+=turm(0,-6,46,116+Math.min(l,8)*4,l>4)+flag(0,-6-(116+Math.min(l,8)*4)-54);
    s+=box(-74,-44,148,48,'#d9c8c4','#b39ca3');for(let i=0;i<7;i++)s+=box(-74+i*22.6,-54,12,12,'#d9c8c4','#b39ca3');
    return s+P('M-15 4v-24q15 -20 30 0v24Z','#5a3426')+P('M-9 4v-22M0 4v-29M9 4v-22','none','stroke="#3a1626" stroke-width="2"')},
  kas(l){return box(-40,-34,80,38,'#f0dcc0','#cdae92')+P('M-48 -32L-30 -62H30L48 -32Z','#a32a4c')+P('M12 -32L6 -62H30L48 -32Z','#7c1f3c')+P('M-9 4v-22h18v22Z','#5a3426')+[-26,26].map(x=>P(`M${x-7} -24h14v8q-2 9 -7 11q-5 -2 -7 -11Z`,'#ffc23d')+P(`M${x-1} -23h2v16h-2Z`,'#7c1f3c')).join('')+(l>3?flag(28,-60):'')},
  schm(l){return box(18,-78,16,44,'#8d7788','#6b5266')+[0,1.5,3].map(v=>`<circle class="rauch" style="animation-delay:-${v}s" cx="27" cy="-86" r="9" fill="#fff6"/>`).join('')+box(-34,-34,68,38,'#c9b3ae','#a08891')+roof(-42,-32,84,32,'#5b4a5e','#443548')+P('M-24 4v-24q12 -10 24 0v24Z','#3a1626')+P('M-20 4q8 -26 16 0Z','#ff8a3c')+P('M-16 4q4 -14 8 0Z','#ffe08a')+P('M8 -6h22l-5 6v4h-12v-4Z','#3a1626')},
  sch(l){let s=P('M-46 2h92v4h-92Z','#8a5426');[-30,2,32].slice(0,l>4?3:l>1?2:1).forEach(x=>{s+=P(`M${x-10} 4l8 -26M${x+10} 4l-8 -26`,'none','stroke="#5a3426" stroke-width="4"');[[17,'#fff4e0'],[12,'#a32a4c'],[7,'#fff4e0'],[3,'#ffc23d']].forEach(([r,c])=>s+=`<circle cx="${x}" cy="-28" r="${r}" fill="${c}"/>`)});return s},
  mine(l){return P('M-50 4Q-46 -40 -18 -52Q6 -66 24 -44Q50 -30 50 4Z','#a48e98')+P('M10 -56Q26 -50 24 -44Q50 -30 50 4H18Q30 -28 10 -56Z','#7d6779')+P('M-22 4v-26h34v26Z','#3a1626')+P('M-26 4v-30h42v30h-6v-24h-30v24Z','#8a5426')+'<g transform="translate(0 -8)">'+P('M20 -8h28l-5 14h-18Z','#5a3426')+[[26,-10],[34,-13],[41,-10],[34,-8]].slice(0,1+Math.min(3,l)).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#ffc23d"/>`).join('')+`<circle cx="26" cy="10" r="4" fill="#3a1626"/><circle cx="42" cy="10" r="4" fill="#3a1626"/></g>`},
  held(l){return P('M-40 4h80v-8h-80Z','#bda7ab')+box(-32,-40,64,36,'#f3e6da','#d1bdbb')+[-28,-12,6,22].map(x=>P(`M${x} -40h7v36h-7Z`,'#fff8ee')).join('')+P('M-36 -40Q0 -86 36 -40Z',l>4?'#ffc23d':'#5b3a9e')+P('M10 -61Q28 -56 36 -40H12Q18 -50 10 -61Z',l>4?'#d9921f':'#432878')+P('M-6 -4v-20h12v20Z','#3a1626')+P('M0 -82l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1Z','#ffc23d')}
};
var SPOT={burg:[200,205,1.12],kas:[82,295,1],schm:[320,295,1],held:[200,345,1],sch:[82,445,1],mine:[315,445,1]};
var HIMZ=0;
function scene(){
  const H=himmel(),n0=H.nacht,hub_=$('hub');hub_.classList.toggle('silvester',fest());hub_.classList.toggle('nacht',H.h<-3);for(const [k,v] of [['--o',H.o],['--u',H.u],['--g1',H.g1],['--g2',H.g2]])hub_.style.setProperty(k,v);HIMZ=Math.floor(Date.now()/12e4);leisteBald();
  const vorn=gestirne(H)+wolken(H)+voegel(H);let o=P('M-900 250L-300 90L-120 190L20 70L130 170L260 60L400 190L560 80L760 180L1300 90V300H-900Z','@1')+P('M-900 260Q-300 150 0 205T420 190T1300 230V340H-900Z','@2')+P('M-900 1500V300Q-200 200 80 218Q200 190 330 218Q700 220 1300 300V1500Z','#94a34a')+P('M-900 1500V420Q0 330 200 395T1300 400V1500Z','#7d9040');
  const T=[[8,240],[392,244],[-40,300],[440,310],[12,380],[388,372],[-90,250],[490,250],[-60,430],[460,430],[-160,330],[560,330]],C=[['#e08a3a','#c26a28'],['#d4572f','#ad3f27'],['#efb04a','#d08a30']];
  T.forEach(([x,y],i)=>{const [a,b]=C[i%3];o+=P(`M${x-3} ${y}h6v-16h-6Z`,'#5a3426')+`<ellipse cx="${x}" cy="${y-28}" rx="15" ry="19" fill="${a}"/><ellipse cx="${x+5}" cy="${y-26}" rx="9" ry="14" fill="${b}"/>`});
  o+=P('M200 212V545M200 262Q150 262 100 300M200 262Q250 262 305 300M200 405Q150 405 95 448M200 405Q250 405 300 448','none','stroke="#e8c98f" stroke-width="16" stroke-linecap="round"');
  for(const k in SPOT){
    const [x,y,z]=SPOT[k],l=S.b[k],ok=S.gold>=cost(k)&&!capped(k),f=z*(k==='burg'?1:1+Math.min(l-1,9)*.025),n=`${BLD[k].n} ${l}`,w=n.length*7.4+18,yy=y+(k==='burg'?20:24);if(k==='sch')o+=tafelBild();
    o+=`<g role="button" tabindex="0" data-k="${k}" aria-label="${n}, Stufe ${l}"><ellipse cx="${x}" cy="${y+4}" rx="${k==='burg'?112:50}" ry="12" fill="#3a162633"/><g transform="translate(${x} ${y}) scale(${f})">${ART[k](l)}${licht(k,l,n0)}</g>\u0001<rect x="${x-w/2}" y="${yy-12}" width="${w}" height="23" rx="11" fill="#3a1626"/><text x="${x}" y="${yy+4.5}" text-anchor="middle" font-family="'Lilita One',Nunito,sans-serif" font-size="14" fill="#fff4e0">${n}</text>${ok?`<g transform="translate(${k==='sch'?x-w/2-4:x+w/2+4} ${yy-8})"><circle r="11" fill="#ffc23d"/><path d="M0 -6L6 1H2.500V6H-2.500V1H-6Z" fill="#3a1626"/></g>`:''}\u0002</g>`;
  }
  o+='@3';
  /* Heldenturm ab fünf eroberten Gebieten, Arena von Anfang an */
  const auf=S.L>5,schild=(x,y,t)=>{const w=t.length*7.4+16;return'\u0001'+`<rect x="${x-w/2}" y="${y-12}" width="${w}" height="23" rx="11" fill="#3a1626"/><text x="${x}" y="${y+4.5}" text-anchor="middle" font-family="'Lilita One',Nunito,sans-serif" font-size="14" fill="#fff4e0">${t}</text>`+'\u0002'};
  o+=`<g role="button" tabindex="0" data-t="turm" aria-label="Heldenturm${turmOffen()?', Turm des Tages offen':''}" transform="translate(-2 -9)"><rect x="8" y="118" width="76" height="118" fill="#0000"/><ellipse cx="46" cy="212" rx="30" ry="8" fill="#3a162633"/>`+box(28,136,36,76,'#cfc3dd','#9b8bb5')+P('M24 132h44v9h-44Z','#7f6f9c')+P('M23 133L46 98L69 133Z',auf?'#5b3a9e':'#6b6278')+P('M52 133L46 98L69 133Z',auf?'#432878':'#544c60')+[154,172].map(y=>P(`M42 ${y+8}v-7q4 -7 8 0v7Z`,'#3a1626')).join('')+P('M39 212v-13q7 -10 14 0v13Z','#3a1626')+(auf&&n0>.3?hell([154,172].map(y=>`<path d="M42 ${y+8}v-7q4 -7 8 0v7Z" fill="#ffd76a"/><ellipse cx="46" cy="${y+4}" rx="10" ry="9" fill="#ffc23d33"/>`).join('')):'')+schild(46,226,auf?'Turm '+S.tu:'Turm')+(turmOffen()?goldZahl(80,206,1):'')+'</g>';
  o+=arenaBild(schild,arenaNeu());
  const rn=ready();$('tn').hidden=!rn;$('tn').textContent=rn;
  $('pbild').src=portrait(stufe());
  $('scene').innerHTML=vorn+toenen(o,H.ton).replace('@1',H.b1).replace('@2',H.b2).replace('@3',leben(H));$('gold').textContent=S.gold<1e6?num(S.gold):(Math.floor(S.gold/1e4)/100).toLocaleString('de-DE')+' Mio.';$('rank').textContent=rank()+', '+(S.L-1)+(S.L===2?' Gebiet':' Gebiete')+' erobert';
  $('fight').innerHTML='Angriff<small></small>';$('fight').lastChild.textContent=S.L+'. '+area(S.L);
  $('siege').innerHTML='Belagerung<small></small>';$('siege').lastChild.textContent=S.best?'Rekord '+S.best+' s':'Endlos';
}

/* ---------- Ablauf ---------- */
var mode='hub',prev=0,acc=0,endT=0,hudT='';
function card(t,x,acts,pic){
  document.querySelectorAll('body>.schweb').forEach(e=>e.remove());$('pic').hidden=!pic;$('pic').dataset.ziel='';if(pic)$('pic').src=pic;
  $('ti').textContent=t;$('tx').textContent=x;$('acts').textContent='';
  acts.forEach(([l,f,o={}],i)=>{if(o.kopf){const h=document.createElement('h3');h.textContent=l;$('acts').append(h);return}if(o.wahl){const d=document.createElement('div'),h=document.createElement('b'),m=document.createElement('small'),w=document.createElement('div');d.className='wahl';d.setAttribute('role','group');d.setAttribute('aria-label',l);h.textContent=l;m.textContent=o.sub;for(const [n,v] of o.wahl){const k=document.createElement('button');k.textContent=n;k.setAttribute('aria-pressed',v===o.wert);k.onclick=()=>o.los(v);w.append(k)}d.append(h,m,w);$('acts').append(d);return}const b=document.createElement('button');b.id='act'+i;if(o.img){const m=new Image();m.src=o.img;m.alt='';b.append(m);const s=document.createElement('span');s.textContent=l;b.append(s)}else b.textContent=l;if(o.sub){const m=document.createElement('small');m.textContent=o.sub;b.append(m)}if(o.fort){const m=document.createElement('em'),u=document.createElement('u'),q=document.createElement('b');m.className='fort';u.style.width=clamp(o.fort[0]*100,0,100)+'%';q.textContent=o.fort[1];m.append(u,q);b.append(m)}if(o.main)b.className='main';if(o.on)b.className='on';if(o.half)b.classList.add('half');if(o.an!=null){b.className='schalter';b.setAttribute('role','switch');b.setAttribute('aria-checked',o.an);b.append(document.createElement('i'))}if(o.img)b.classList.add('img');if(o.bar!=null)b.style.background=`linear-gradient(90deg,#e9b860 ${o.bar*100}%,#f3d9b1 0)`,b.style.opacity=1;b.disabled=!!o.off;if(/^[★☆]/.test(l))b.className='star';b.onclick=f;$('acts').append(b)});
  $('veil').hidden=false;$('card').scrollTop=0;
}
var shut=()=>{$('veil').hidden=true},M={main:1};
/* ---------- Hinweise für neue Spieler ---------- jeder erscheint einmal, S.tip merkt sich welche.
   RUND ist die wiederholte Einführung: Sie zeigt alle Hinweise nacheinander und lässt S.tip in Ruhe */
var STILL=false,HINW=0,WDH=false,RUND=null,ZEIG=null,HOL=false;
function heim(){STILL=true;hub();STILL=false;shut()}
var TIPP=[
  [2,2,()=>'Auf der Landkarte holst du dir fehlende Sterne nach. Jeder Stern bringt dir jede Stunde Gold und dazu Ruhm für deinen Rang.',()=>$('tomap')],
  [4,3,()=>'In der Belagerung kommen endlos Gegner. Halte so lange durch, wie du kannst. Deine beste Zeit kommt in den Highscore'+(KF.nick?'.':', sobald du ein Konto hast.'),()=>$('siege')],
  [32,4,()=>'In der Arena kämpfen alle mit derselben Burg, hier zählt nur dein Können. Eine goldene Zahl zeigt dir, wenn es Neues gibt.',()=>$('scene').querySelector('[data-t=arena]')],
  [8,5,()=>'Der Heldenturm ist offen, ein Rätsel zum Knobeln. Jeden Tag wartet dort auch ein Turm, der für alle gleich ist.',()=>$('scene').querySelector('[data-t=turm]')],
  [16,10,()=>'Jedes Gebiet hat jetzt eine Sonderregel. Im nächsten ist es '+regel(S.L).n+'. '+regel(S.L).d+'.',()=>$('fight')]];
var gesehen=b=>(RUND===null?S.tip:RUND)&b,merkTipp=b=>{if(RUND!==null)RUND|=b;else if(!(S.tip&b)){S.tip|=b;save()}};
var tippOffen=()=>(!gesehen(1)&&S.L>1)||TIPP.some(t=>!gesehen(t[0])&&S.L>t[1]);
function tippZeigen(){
  const t=TIPP.find(t=>!gesehen(t[0])&&S.L>t[1]);if(!t){RUND=null;return false}merkTipp(t[0]);
  zeigAuf(t[3],t[2](),RUND===null?'Später':'Weiter',()=>{zeigAus();if(RUND!==null)tippZeigen()},{tipp:1});return true;
}
/* Ziel hell mit goldenem Rahmen und Pfeil, alles andere abgedunkelt. Durch das Loch lässt sich das Ziel antippen */
function zeigAuf(ziel,text,knopf,weiter,o={}){ZEIG={ziel,weiter,...o};$('hintt').textContent=text;$('hintx').textContent=knopf;zeigRuck()}
function zeigAus(){ZEIG=null;for(const i of ['schein','rahmen','zeiger','hint'])$(i).hidden=true}
var EBENEN=['map','board','skarte','turm','duelle','erfolgseite','verlauf','recht','profil','meld','teil','login','codebox'],
  freiHub=()=>mode==='hub'&&!$('hub').hidden&&$('veil').hidden&&EBENEN.every(i=>$(i).hidden);
/* Was vom Server kommt, wartet, bis kein Fenster mehr offen ist */
function nachladen(){if(freiHub()&&!ZEIG)return hub();HOL=true;if(mode==='hub')scene()}
function zeigRuck(){
  if(HOL&&freiHub()&&!ZEIG){HOL=false;hub()}
  if(!ZEIG)return;const z=ZEIG,e=z.ziel(),an=e&&(z.kampf?mode==='zeig':freiHub());
  if(!an){const r=z.tipp&&RUND!==null;if(z.tipp){zeigAus();if(r)HOL=true}else for(const i of ['schein','rahmen','zeiger','hint'])$(i).hidden=true;return}
  for(const i of ['schein','rahmen','zeiger','hint'])$(i).hidden=false;
  const q=e.getBoundingClientRect(),m=5,B=innerWidth,H=innerHeight,x=Math.max(4,q.left-m),y=Math.max(4,q.top-m),w=Math.min(B-4,q.right+m)-x,h=Math.min(H-4,q.bottom+m)-y,r=Math.min(18,w/2,h/2),c=`M0 0H${B}V${H}H0ZM${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${2*r-w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2*r-h}a${r} ${r} 0 0 1 ${r} ${-r}Z`,k=c+innerHeight;
  if(z.k===k)return;z.k=k;$('schein').style.clipPath=`path(evenodd,"${c}")`;
  Object.assign($('rahmen').style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',borderRadius:r+'px'});
  const t=$('hint').offsetHeight,oben=y>t+58;$('zeiger').className=oben?'':'hoch';Object.assign($('zeiger').style,{left:clamp(x+w/2-15,6,B-36)+'px',top:(oben?y-40:y+h+8)+'px'});$('hint').style.top=clamp(oben?y-46-t:y+h+46,8,Math.max(8,H-t-8))+'px';
}
/* Alles auf einmal beenden, auch die Hinweise, die erst später kämen */
function einfEnde(){RUND=null;S.tip=63;S.tut=1;save();HINW=0;zeigAus();if(G&&G.tut){lehrAus();if(mode==='zeig')mode='play'}}
function hinweis(n){
  HINW=n;$('fight').classList.toggle('ruf2',n===2);if(!n)return zeigAus();
  if(n===1)zeigAuf(()=>$('scene').querySelector('[data-k=kas]'),'Mit deinem Gold baust du die Burg aus. Tipp auf die Kaserne, dann startest du mit mehr Soldaten.','Überspringen',()=>{merkTipp(1);hinweis(0);if(RUND!==null)tippZeigen()});
  else zeigAuf(()=>$('fight'),'Sehr gut! Ein gelber Pfeil zeigt, was du dir leisten kannst. Ohne Ausbau wird es bald zu schwer. Mit „Angriff“ geht es weiter.','Alles klar',()=>{hinweis(0);if(RUND!==null)tippZeigen()});
}
function ausbauHinweis(){if(gesehen(1)||S.L<2)return false;if(S.gold<cost('kas')||capped('kas')){merkTipp(1);return false}hinweis(1);return true}
/* Nach einer Niederlage: welches Gebäude bringt je Gold am meisten? */
function helfer(){
  const w=k=>{const l=S.b[k];return(k==='kas'?.5/(l+1):k==='schm'?.1/(1+.1*(l-1)):.06/(1+.06*(l-1)))/cost(k)},A=['kas','schm','sch'];
  const k=A.filter(k=>!capped(k)&&S.gold>=cost(k)).sort((a,b)=>w(b)-w(a))[0];if(k)return k;
  return A.every(capped)&&S.gold>=cost('burg')?'burg':null;
}
function nochmalLernen(){RUND=0;WDH=true;shut();start('level',1)}
function hub(){
  mode='hub';$('battle').hidden=true;$('map').hidden=true;$('hub').hidden=false;shut();if(G)tally(G);
  const m=clamp((Date.now()-S.ts)/6e4,0,480),e=KF.nick||KF.gast?Math.floor(m*income()):0;G=null;if(e>0){S.gold+=e;S.ts=Date.now()}save();scene();KF.pruefen();
  HOL=false;hinweis(0);duellNeues();erfolgeSehen();aushangHolen();
  if(KF.nick&&KF.nachricht)card('Nachricht der Spielleitung',KF.nachricht,[['Verstanden',()=>{KF.gelesen();shut()},M]]);
  else if((KF.gast||KF.nick)&&duellCode(false)&&(KF.gast||CL.ready)&&duellHub());
  else if((KF.gast||KF.nick)&&neuigkeit()){if(aushangNeu().some(a=>a.wichtig))HOL=true}
  else if(!STILL&&ERFMELD.length&&erfolgMelden());
  else if((KF.gast||KF.nick&&CL.ready)&&!STILL&&(aushangWichtig()||neujahr()||ausbauHinweis()||tippZeigen()));
  else if(m>=10&&e>=20)card('Willkommen zurück','Goldmine und Gebiete haben '+num(e)+' Gold gebracht.',[['Einsammeln',shut,M]]);
  else if(!S.seen&&(KF.gast||KF.nick&&CL.ready)){S.seen=1;save();card('Willkommen in der Kronfeste','Erobere Gebiete, hol Gold und bau deine Burg aus. Alles baut sofort, es gibt keine Wartezeiten und nichts zu kaufen.',[['Los geht’s',shut,M]])}
}
function build(k){
  const b=BLD[k],l=S.b[k],c=cost(k),cap=capped(k),A=[];
  const fehlt=c-S.gold,mine=Math.ceil(fehlt/income()),leer=k==='held'&&heldVoll(S.hero);
  A.push([cap?'Zuerst die Burg ausbauen':S.gold<c?'Noch '+num(c-S.gold)+' Gold nötig':'Ausbauen für '+num(c)+' Gold',()=>{if(cap)return build('burg');if(buy(k)){audio();snd('build');if(!gesehen(1)||HINW===1){merkTipp(1);hinweis(2)}scene();build(k)}},{main:!leer,off:!cap&&S.gold<c,sub:cap?'Mehr erlaubt deine Burg noch nicht':S.gold<c?'Mine und Sterne: etwa '+(mine<60?mine+(mine===1?' Minute':' Minuten'):dauer(mine*60)):''}]);
  if(k==='held')HERO.forEach((h,i)=>{const lock=S.b.burg<h.b;const x=S.hx[i]||0,v=hlv(i),lo=20*v*(v-1);A.push([h.n+' Stufe '+v+(S.hero===i?' (aktiv)':''),()=>{S.hero=i;save();build(k)},{on:S.hero===i,off:lock,img:FACE(i),sub:lock?'Ab Burg Stufe '+h.b:heldText(i),fort:lock?null:[(x-lo)/(40*v),num(x-lo)+' von '+num(40*v)+' bis Stufe '+(v+1)]}])});
  A.push(['Schließen',shut]);
  card(b.n+' Stufe '+l,b.d(l,cap?0:l+1)+'.'+(leer?' '+HERO[S.hero].n+' bringt das nichts mehr, '+(S.hero===1?'sein Pfeilsturm':'ihr Frosthauch')+' dauert schon so lange wie möglich.':''),A,k==='sch'?zielBild(l):null);if(k==='sch')$('pic').dataset.ziel='1';
}
var FC=[],FACE=i=>FC[i]=FC[i]||face(i);
function tasks(){
  const T=daily();
  card('Tagesaufgaben','Jede Aufgabe bringt '+num(prize())+' Gold. Morgen gibt es drei neue.',T.map(([k,t,n])=>{
    const v=Math.min(n,S.day.p[k]||0),c=S.day.c.includes(k),ok=v>=n&&!c;
    return[(c?'✓ ':'')+t.replace('{n}',num(n)),()=>{S.gold+=prize();S.day.c.push(k);audio();save();snd('coin');scene();tasks()},{main:ok,off:!ok,bar:ok||c?null:v/n,sub:c?'Erledigt und abgeholt':ok?'Geschafft! Tippen zum Abholen':num(v)+' von '+num(n)}];
  }).concat([['Schließen',shut,{main:!ready()}]]));
}
/* ---------- Landkarte ---------- */
function starRow(x,y,m,z=1){return [1,2,4].map((b,i)=>`<path transform="translate(${x+(i-1)*19*z} ${y}) scale(${z})" d="M0 -9l2.700 5.600 6.100.800 -4.500 4.200 1.100 6.100L0 3.800l-5.400 2.900 1.100 -6.100L-8.800 -2.600l6.100 -.800Z" fill="${m&b?'#ffc23d':'#00000040'}" stroke="#3a1626" stroke-width="1.200"/>`).join('')}
function map(){
  const N=Math.ceil((S.L+1)/10)*10,D=112,HH=N*D+60,py=l=>HH-60-(l-1)*D,px=l=>200+Math.sin(l*1.15)*100,GR=['#b9a257','#e3eef4','#64804f','#7b3d33','#e2bd78','#3d466f','#503886','#4fb3bf'];
  let o='';
  for(let l=N;l>=1;l--){
    const t=theme(l),y=py(l),a=l%2?14:-14;o+=P(`M-900 ${y-D/2-(l===N?200:0)}H0Q100 ${y-D/2+a} 200 ${y-D/2}T400 ${y-D/2}H1300V${y+D/2+(l===1?400:20)}H-900Z`,GR[t]);
  }
  /* Schmuck nur dort, wo er weder Schilder noch anderen Schmuck berührt */
  const BOX=[],frei=b=>!BOX.some(c=>b[0]<c[2]&&b[2]>c[0]&&b[1]<c[3]&&b[3]>c[1]);for(let l=1;l<=N;l++){const w=area(l).length*3.8+13,y=py(l);BOX.push([px(l)-w,y+30,px(l)+w,y+68])}
  for(let l=N;l>=1;l--){const t=theme(l),y=py(l),x0=px(l);
    for(let j=0,da=0;j<16&&da<6;j++){const x=24+((l*83+j*67)%88)*4,yy=y-16+((l*29+j*37)%60);if(Math.abs(x-x0)<74||Math.abs(x-(px(l+1)+x0)/2)<34&&yy<y||Math.abs(x-(px(l-1)+x0)/2)<34&&yy>=y)continue;const [a,b]=WELT[t].t[j%4],k=.8+(j%3)*.15,bx=[x-20*k,yy-38*k,x+22*k,yy+4];if(!frei(bx))continue;BOX.push(bx);da++;
      o+=`<g transform="translate(${x} ${yy}) scale(${k})">`+(t===1?P('M-3 0h6v-6h-6Z','#5a4636')+P('M-13 -5L0 -36L13 -5Z',a)+P('M3 -5L0 -36L13 -5Z',b)+P('M-4.500 -25L0 -36L4.500 -25Z','#fff'):t===3?P('M-14 0L-5 -26L2 -31L14 0Z',a)+P('M2 0V-31L14 0Z',b)+(j%2?P('M-5 -20l5 7 -5 8','none','stroke="#ff7a1f" stroke-width="2.500"'):''):t===4&&j%2===0?P('M0 0v-28M0 -10h9v-9M0 -14h-8v-8','none',`stroke="${a}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`):t===4?P('M-14 0L-6 -13L4 -15L14 0Z',a)+P('M2 0L4 -15L14 0Z',b):t===6?P('M-11 0L-9 -13L-5 -18L-1 -13V0ZM1 0L2 -22L7 -31L12 -22L13 0Z',a)+P('M-5 0V-18L-1 -13V0ZM7 0V-31L12 -22L13 0Z',b):t===7?(j%2?P('M-14 0L-8 -12L2 -17L14 0Z',a)+P('M2 0V-17L14 0Z',b)+P('M-18 2q9 -5 18 0t18 0','none','stroke="#ffffff90" stroke-width="2"'):P('M0 0Q2 -14 6 -24','none','stroke="#8a5a34" stroke-width="3.500"')+P('M6 -24Q-4 -34 -10 -22Q-2 -28 6 -24Q12 -38 22 -28Q14 -30 6 -24Q18 -24 18 -12Q14 -20 6 -24Q0 -20 -3 -10Q-1 -20 6 -24Z',a)):t===5?P('M0 0v-22M0 -12l-9 -13M0 -17l9 -14M0 -22l-2 -12','none',`stroke="${a}" stroke-width="4" stroke-linecap="round"`)+(j%3?'':'<circle cx="12" cy="-7" r="3" fill="#a8ffe6"/>'):P('M-2.500 0h5v-12h-5Z','#5a3426')+`<ellipse cy="-21" rx="12" ry="14" fill="${a}"/><ellipse cx="4" cy="-19" rx="7" ry="10" fill="${b}"/>`)+'</g>'}
  }
  const way=(a,b)=>{let d=`M${px(a)} ${py(a)}`;for(let l=a;l<b;l++)d+=`C${px(l)} ${py(l)-D*.5} ${px(l+1)} ${py(l+1)+D*.5} ${px(l+1)} ${py(l+1)}`;return d};
  o+=P(way(1,N),'none','stroke="#3a162640" stroke-width="13" stroke-linecap="round"')+P(way(1,N),'none','stroke="#fff4e090" stroke-width="7" stroke-dasharray="1 15" stroke-linecap="round"');
  if(S.L>1)o+=P(way(1,S.L),'none','stroke="#fff4e0" stroke-width="8" stroke-linecap="round"');
  for(let l=1;l<=N;l++){
    const x=px(l),y=py(l),won=l<S.L,cur=l===S.L,n=area(l),w=n.length*7.600+18;
    o+=`<g ${won||cur?`role="button" tabindex="0" data-l="${l}"`:''} aria-label="${n}">`+(cur?`<circle cx="${x}" cy="${y}" r="33" fill="#ffc23d"/>`:'')+`<circle cx="${x}" cy="${y}" r="26" fill="#3a1626"/><circle cx="${x}" cy="${y}" r="21" fill="${won?'#a32a4c':cur?'#fff4e0':'#8d7788'}"/>`+
      (won||cur?`<text x="${x}" y="${y+7}" text-anchor="middle" font-family="'Lilita One',Nunito,sans-serif" font-size="20" fill="${cur?'#3a1626':'#fff4e0'}">${l}</text>`:P(`M${x-8} ${y-2}h16v12h-16Z`,'#3a1626')+P(`M${x-5} ${y-2}v-4a5 5 0 0 1 10 0v4`,'none','stroke="#3a1626" stroke-width="3"'))+
      (won?`<g transform="translate(${x+15} ${y-16})">${flag(0,0)}</g>`+starRow(x,y+33,starsAt(l)):'')+
      `<rect x="${x-w/2}" y="${y+(won?43:36)}" width="${w}" height="21" rx="10" fill="#3a1626"/><text x="${x}" y="${y+(won?58.500:51.500)}" text-anchor="middle" font-family="'Lilita One',Nunito,sans-serif" font-size="13.500" fill="#fff4e0">${n}</text></g>`;
  }
  const v=$('land');v.setAttribute('viewBox',`0 0 400 ${HH}`);v.innerHTML=o;const n=allStars();
  $('mi').textContent=n+' von '+(S.L-1)*3+' Sternen, '+num(Math.round(income()*60))+'\u00a0Gold/Stunde';
  $('hub').hidden=true;$('map').hidden=false;const u=v.getBoundingClientRect().width/400;$('map').scrollTop=py(S.L)*u-innerHeight*.45;
}
function place(l){
  const t=theme(l),m=starsAt(l),won=l<S.L;
  card(l+'. '+area(l),'Endgegner: '+CHEF[t]+'. '+(regel(l)?(regel(l).z>1?'Sonderregeln sind ':'Sonderregel ist ')+regel(l).n+'. '+regel(l).d+'. ':'')+(won&&m===7?'Alle Sterne geholt. Die Beute ist beim Wiederholen kleiner.':won?'Jeder neue Stern bringt '+num(20+5*l)+' Gold sofort und 6 Gold pro Stunde. Die übrige Beute ist beim Wiederholen kleiner.':'Dieses Gebiet ist als Nächstes dran.'),
    STAR.map(([b,n])=>[(m&b?'★ ':'☆ ')+n,()=>{},{off:1}]).concat([[won?'Nochmal spielen':'Angreifen',()=>start('level',l),M],['Schließen',shut]]),art(t).b[0].toDataURL());
}
function start(m,L,tag){
  if(KF.muss){card('Bitte aktualisieren','Es gibt eine neue Version von Kronfeste. Lade sie, damit deine Schlachten zählen. Dein Spielstand bleibt erhalten.',[['Jetzt aktualisieren',KF.laden,M]]);return}
  audio();frisch();if(G)tally(G);G=newRun(m,m==='level'?L||S.L:tag?10:Math.max(1,Math.min(S.L,10)),tag);mode='play';endT=acc=0;shut();hinweis(0);if(m==='level'&&G.L===1&&(S.L===1&&!S.tut||WDH))lehre(0);else lehrAus();WDH=false;for(const i of ['hub','map','board','skarte','turm','duelle','erfolgseite','verlauf','recht','profil'])$(i).hidden=true;$('battle').hidden=false;$('skill').hidden=false;COOLT=-1;$('skill').classList.remove('bereit');$('auto').hidden=!autoDarf(G);autoZeigen();KF.schlacht(G);if(m==='endlos')KF.begin(G);$('skn').textContent=HERO[G.hero].s.replace('-','-\n');TH=G.th;size();
}
function choose(){
  mode='wahl';drag=null;snd('weapon');
  card('Zwischenboss besiegt','Wähl ein Extra für diese Schlacht.',offer(G).map(e=>[e.n,()=>{take(G,e.k);if(e.k==='troop')say(G,G.x,3,'Verstärkung','#1d6fb8');mode='play';shut()},{sub:e.d}]));
  const b=[...$('acts').children];b.forEach(x=>x.disabled=true);setTimeout(()=>b.forEach(x=>x.disabled=false),400);
}
function pause(){if(mode!=='play'||G.over)return;mode='pause';const x=EXTRA.filter(e=>G.ex[e.k]).map(e=>e.n+(G.ex[e.k]>1?' ×'+G.ex[e.k]:'')).join(', ');card('Pause',num(G.n)+' Soldaten, '+num(G.kills)+' Gegner besiegt.'+(x?' Extras: '+x+'.':''),[['Weiterspielen',()=>{mode='play';shut()},M],...(G.tag?[]:[['Neu starten',()=>start(G.mode,G.L)]]),['Zur Burg',hub]].concat(schalter(()=>{mode='play';pause()}),[['Feedback senden',KF.melden]]))}
/* Oben in der Schlacht steht nur die Beute, den Rest erklärt dieser Satz */
function beuteText(g,c){const b=c-Math.round(g.loot*.7+g.t*.6);return'Beute: '+num(c)+' Gold'+(b>0?', davon '+num(b)+' Bonus deiner Goldmine':'')+'.'}
var unter=(d,w)=>', nur '+(d===1?'1 Sekunde':d+' Sekunden')+' unter '+w;
function reward(g){
  const m=1+.1*(S.b.mine-1);
  if(g.mode==='level')return Math.round((g.L<S.L?.4:1)*((g.over>0?60+18*g.L:(15+6*g.L)*Math.min(1,g.t/50))+g.loot)*m);
  return Math.round((g.loot*.7+g.t*.6)*m);
}
/* ---------- Einstellungen, Einführung, Teilen ---------- */
function schalter(f,k){const K=t=>k?[[t,null,{kopf:1}]]:[];return K('Ton').concat([['Musik',()=>{S.mus=!S.mus;audio();save();icons();f()},{an:S.mus}],['Geräusche',()=>{S.snd=!S.snd;audio();save();icons();f()},{an:S.snd,sub:'Schüsse, Treffer, Gebäude'+(festzeit()?', Knallen':'')}]],K('Bild').concat([['Tag und Nacht',null,{wahl:[['Automatisch',true],['Tag',false],['Nacht','n']],wert:S.tn,sub:S.tn===true?'Himmel wie gerade bei dir':S.tn?'Immer Nacht, mit Mond und Fackeln':'Immer Tag, mit Sonne',los:v=>{S.tn=v;save();size();if(!G)scene();f();leisteBald()}}]],festzeit()?[['Feuerwerk',()=>{S.fw=!S.fw;save();size();if(!G)scene();f()},{an:S.fw,sub:'Sobald es dunkel ist'}]]:[]))}
/* Impressum und Datenschutz ohne Seitenwechsel, damit es auch ohne Netz klappt */
function rechtZeigen(e){if(e&&e.preventDefault)e.preventDefault();$('recht').hidden=false;$('recht').scrollTop=0}
function optionen(){card('Einstellungen',$('ver').textContent,schalter(optionen,1).concat([['Mehr',null,{kopf:1}],['Was ist neu?',()=>{shut();verlaufZeigen()}],['Einführung wiederholen',nochmalLernen],['Feedback senden',KF.melden],['Impressum und Datenschutz',rechtZeigen],['Schließen',shut,M]]))}
var LEHRE=[
  {x:.76,t:'Zieh deinen Trupp nach rechts. Jedes Fass dort bringt dir neue Soldaten.',ok:g=>g.cr[1]>=2},
  {x:-.76,t:'Jetzt nach links. Fässer mit Bogen machen deine Pfeile stärker.',ok:g=>g.w>=1},
  {x:0,t:'Gegner kommen über die Mitte. Stell dich vor sie, bevor sie deinen Trupp erreichen.',ok:g=>g.kills>=4},
  {t:'Gegen viele Gegner und Bosse hilft dein Held. Tipp auf den runden Knopf rechts unten.',ok:g=>g.sk>0&&(g.tut.z=g.tut.z||g.t)+1.2<g.t},
  {auto:1,t:'Auf „Auto“ setzt dein Held seine Kraft beim Angriff selbst ein. In Belagerung und Arena entscheidest immer du.',ok:()=>false},
  {t:'Gut gemacht! Besiege drei Bosse, dann gehört das Gebiet dir.',ok:g=>g.t>g.tut.t+4.5}];
function lehrAus(){if(G)G.tut=null;$('tut').hidden=true;$('skill').classList.remove('ruf')}
function lehre(i){
  if(i>=LEHRE.length){S.tut=1;save();return lehrAus()}
  const q=LEHRE[i];G.tut={i,x:q.x,halt:i<4,t:G.t,auto:q.auto};if(i===3)G.cool=0;$('tutt').textContent=q.t;$('tut').hidden=!!q.auto;$('skill').classList.toggle('ruf',i===3);
  /* Beim Auto-Knopf hält die Schlacht kurz an */
  if(q.auto){hud();mode='zeig';zeigAuf(()=>$('auto'),q.t,'Weiter',()=>{zeigAus();mode='play';lehre(i+1)},{kampf:1})}
}
function lehrer(){const u=G.tut,q=LEHRE[u.i];if(u.halt&&(q.x!=null?Math.abs(G.x-q.x)<.24:G.sk>0))u.halt=false;if(q.ok(G))lehre(u.i+1)}
var ADR='kronfeste.vui.cool';
/* Ergebnis als Bild. Die Burg darauf ist die eigene, der Link steht im Bild und im Text */
async function bild(t,k,neu){
  frisch();
  const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 360 360"><defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#e9785f"/><stop offset="1" stop-color="#ffdc9e"/></linearGradient></defs><rect width="360" height="360" fill="url(#h)"/><circle cx="296" cy="150" r="27" fill="#fff1c2"/>`+P('M0 250L70 165L130 225L200 150L280 220L360 160V300H0Z','#cf7a7a')+P('M0 262Q90 222 180 250T360 240V320H0Z','#b8653f')+P('M0 360V285Q90 252 180 272T360 268V360Z','#8a9c45')+[[22,292],[58,282],[306,280],[342,294]].map(([x,y],n)=>P(`M${x-3} ${y}h6v-16h-6Z`,'#5a3426')+`<ellipse cx="${x}" cy="${y-28}" rx="15" ry="19" fill="${n%2?'#d4572f':'#e08a3a'}"/><ellipse cx="${x+5}" cy="${y-26}" rx="9" ry="14" fill="${n%2?'#ad3f27':'#c26a28'}"/>`).join('')+`<g transform="translate(180 283) scale(.74)">${ART.burg(S.b.burg)}</g></svg>`);
  await im.decode();await document.fonts.load('60px "Lilita One"');
  return mk(1080,1080,q=>{
    const alt=c;q.drawImage(im,0,0,1080,1080);c=q;
    try{
      txt('Kronfeste',540,70,60,'#fff4e0');txt(num(t)+' Sekunden',540,192,148,'#ffc23d');txt(neu?'Neuer Rekord in der Belagerung!':'Belagerung gehalten',540,305,54);
      for(const [x,y,z] of [[250,905,1],[340,925,1],[740,925,1],[830,905,1],[430,940,1],[650,940,1]])q.drawImage(guard[z],x-55,y-100,110,120);q.drawImage(heroS[S.hero],540-85,775,170,193);
      q.fillStyle='#3a1626';q.fillRect(0,950,1080,130);txt((KF.nick?KF.nick+', ':'')+num(k)+' Gegner besiegt',540,988,38);txt('Schaffst du mehr?  '+ADR,540,1042,46,'#ffc23d');
    }finally{c=alt}
  });
}
async function teilen(t,k,neu){
  const text='Ich habe in Kronfeste eine Belagerung '+t+' Sekunden lang gehalten'+(neu?', mein neuer Rekord':'')+'. Schaffst du mehr?\n'+'https://'+ADR+'/',a=$('tpic'),b=$('ttext');
  $('tmsg').textContent='';$('tbild').removeAttribute('src');a.disabled=true;a.textContent='Bild wird erstellt …';b.textContent=navigator.share?'Nur Text mit Link teilen':'Text mit Link kopieren';$('teil').hidden=false;
  const los=async d=>{try{await navigator.share(d)}catch(e){if(e.name!=='AbortError')$('tmsg').textContent='Das Teilen hat hier nicht geklappt.'}};
  b.onclick=async()=>{if(navigator.share)return los({text});try{await navigator.clipboard.writeText(text);$('tmsg').textContent='Kopiert, du kannst es jetzt einfügen.'}catch(e){$('tmsg').textContent=text}};
  try{
    const cv2=await bild(t,k,neu),blob=await new Promise(r=>cv2.toBlob(r,'image/png')),f=new File([blob],'kronfeste-'+t+'-sekunden.png',{type:'image/png'}),kann=navigator.canShare&&navigator.canShare({files:[f],text});
    const url=cv2.toDataURL('image/jpeg',.9);$('tbild').src=url;a.disabled=false;a.textContent=kann?'Bild mit Text teilen':'Bild speichern';
    a.onclick=()=>{if(kann)return los({files:[f],text});const l=document.createElement('a');l.href=cv2.toDataURL('image/png');l.download=f.name;l.click()};
  }catch(e){a.textContent='Bild hier nicht möglich'}
}
function finish(){
  mode='end';lehrAus();$('skill').hidden=$('auto').hidden=true;const g=G,c=reward(g),old0=S.L;KF.vorbei(g);S.gold+=c;tally(g);S.day.p.gold=(S.day.p.gold||0)+c;
  const h0=hlv(g.hero);S.hx[g.hero]=(S.hx[g.hero]||0)+Math.round((g.mode==='level'?(g.over>0?12+2*g.L:4+g.L):g.t/8)*(g.mode==='level'&&g.L<S.L?.5:1));
  const up=hlv(g.hero)>h0?' '+HERO[g.hero].n+' erreicht Stufe '+hlv(g.hero)+'!':'';
  const again=()=>start(g.mode,g.L);
  if(g.over>0){
    const old=rank(),a=area(g.L),re=g.L<S.L,m0=re?starsAt(g.L):0,mk1=1|(g.t<=STERNZEIT?2:0)|(g.hits<=STERNTREFFER?4:0),m1=m0|mk1,ns=bits(m1)-bits(m0),bonus=ns*(20+5*g.L);
    S.st[g.L]=m1;S.gold+=bonus;S.day.p.stars=(S.day.p.stars||0)+ns;S.L=Math.max(S.L,g.L+1);S.fail=0;save();
    uhr();const bo=c-g.loot-60-18*g.L;
    card(re?a+' verteidigt':a+' erobert','Du bekommst '+num(c+bonus)+' Gold'+(re?'. Beim Wiederholen ist die Beute kleiner':', davon '+num(g.loot)+' Beute, '+num(60+18*g.L)+' für die Eroberung, '+num(bonus)+(ns===1?' für den Stern':' für '+ns+' Sterne')+(bo>0?' und '+num(bo)+' Bonus der Goldmine':''))+'. Größter Trupp: '+num(g.peak)+'.'+(rank()!==old?' Du bist jetzt '+rank()+'!':'')+up,
      STAR.map(([b,n])=>[(mk1&b?'★ ':'☆ ')+n+(b===4&&!(mk1&4)?' ('+g.hits+')':b===2&&!(mk1&2)?' ('+zehntel(g.t,true)+')':''),()=>{},{off:1}]).concat([['Zur Burg',hub,M],re?['Zur Landkarte',()=>{heim();map()}]:['Weiter nach '+area(S.L),()=>start('level')]]),rank()!==old?portrait(stufe()):null);sternKlang(bits(mk1),rank()!==old);
  }else if(g.mode==='level'){
    S.fail++;save();const o=g.boss.find(o=>o.fin),h=helfer();
    card('Zurückgeschlagen',(o?DER[g.th]+' '+CHEF[g.th]+' hatte noch '+Math.ceil(o.hp/o.max*100)+' % Leben. ':'')+'Du nimmst trotzdem '+num(c)+' Gold mit. '+(g.L===S.L?'Beim nächsten Versuch kämpft dein Trupp stärker.':'')+(h?' Am meisten hilft dir jetzt '+{kas:'die Kaserne',schm:'die Schmiede',sch:'der Schießstand',burg:'eine größere Burg'}[h]+'.':S.L>1?' Mehr Gold bekommst du auch, wenn du ein erobertes Gebiet wiederholst.':'')+up,h?[[BLD[h].n+' ausbauen',()=>{heim();build(h)},M],['Nochmal angreifen',again],['Zur Burg',hub]]:[['Zur Burg',hub,M],['Nochmal angreifen',again]]);
  }else{
    const t=Math.floor(g.t),r=!g.tag&&t>S.best;if(r)S.best=t;save();
    if(g.tag&&g.tag.duell)return duellEnde(g,t,c,up);
    card(g.tag?(g.tag.woche?'Wochenprüfung vorbei':'Tagesschlacht vorbei'):r?'Neuer Rekord':'Belagerung vorbei',t+' Sekunden gehalten'+(g.tag?(g.tag.best||0)<t||g.tag.best-t>Math.min(30,g.tag.best*.2)?'':g.tag.best===t?', genau deine Bestzeit':unter(g.tag.best-t,'deiner Bestzeit'):r||S.best-t>Math.min(30,S.best*.2)?'':S.best===t?', genau dein Rekord':unter(S.best-t,'deinem Rekord'))+'. '+num(g.kills)+' Gegner besiegt. '+beuteText(g,c)+up,(g.tag&&g.tag.woche?[['Nochmal versuchen',()=>{heim();pruefungLos(g.tag)},M],['Zur Rangliste',()=>{heim();KF.board('pruefung')}],['Zur Burg',hub]]:g.tag?[['Zur Burg',hub,M],['Zur Arena',()=>{heim();arena()}]]:[['Zur Burg',hub,M],['Nochmal',again],['Freund herausfordern',()=>{heim();duellNeu()}],['Ergebnis teilen',()=>teilen(t,g.kills,r)]]).concat(KF.gast?[['Konto anlegen',()=>{heim();KF.konto()}]]:[]));
    if(g.tag)g.tag.best=Math.max(g.tag.best||0,t);
    const tx=$('tx').textContent;KF.end(g,t).then(s=>{if($('tx').textContent===tx)$('tx').textContent=tx+' '+s});
  }
}
var STERNZEIT=64,STERNTREFFER=5,zehntel=(t,auf)=>((auf?Math.ceil:Math.floor)(t*10-(auf?1e-6:-1e-6))/10).toLocaleString('de-DE',{minimumFractionDigits:1});
function uhr(){
  const u=$('uhr'),lv=G.mode==='level';$('ziele').hidden=!lv;if(!lv)return;
  const zu=G.t>STERNZEIT;u.className=zu?'zu':G.over>0?'gold':G.t>STERNZEIT-10?'knapp':'';$('uhrt').textContent=(zu?'☆ ':'★ ')+zehntel(G.t,zu);$('uhrz').textContent=' / '+STERNZEIT+' s';
  const weg=G.hits>STERNTREFFER;$('tref').className=weg?'zu':G.over>0?'gold':G.hits===STERNTREFFER?'knapp':'';$('treft').textContent=(weg?'☆ ':'★ ')+G.hits;$('trefz').textContent=' / '+STERNTREFFER+' Treffer';
}
/* Auto löst die Heldenkraft beim Angriff aus, sobald es sich lohnt. In Belagerung und Arena zählt der eigene Einsatz */
var autoDarf=g=>g.mode==='level'&&(!g.tut||!!g.tut.auto),autoBereit=g=>S.auto&&!g.tut&&autoDarf(g)&&g.cool<=0&&!g.over&&!g.pick&&(g.boss.some(o=>o.hp>0&&o.z<70)||g.en.some(e=>e.z<26)||g.en.reduce((n,e)=>n+(e.z<60),0)>=6),COOLT=-1;
function autoZeigen(){$('auto').textContent=S.auto?'Auto an':'Auto aus';$('auto').className=S.auto?'an':'';$('auto').setAttribute('aria-pressed',S.auto)}
function hud(){
  const cs=Math.max(0,Math.ceil(G.cool-.001));if(cs!==COOLT){const vor=COOLT;COOLT=cs;$('skz').textContent=cs||'';$('skill').classList.toggle('laedt',cs>0);$('skill').classList.toggle('bereit',!cs&&vor===1);if(!cs&&vor===1&&!(S.auto&&autoDarf(G)))klang('bereit')}
  if($('auto').hidden===autoDarf(G))$('auto').hidden=!autoDarf(G);
  uhr();
  const a=G.mode==='level'?area(G.L):(G.tag?G.tag.duell?'Duell ':G.tag.woche?'Wochenprüfung ':'Tagesschlacht ':'Belagerung ')+Math.floor(G.t)+' s',b='+'+num(G.loot)+' Gold',f=G.boss.find(o=>o.fin);
  const r=G.tag||(G.mode==='level'?regel(G.L):null);const lv=G.mode==='level',rt=(r?(r.z>1?'':'Sonderregel ')+r.n:'')+(lv?'':(r?', ':'Nächster ')+'Boss in '+Math.ceil(18-G.t%18)+' s');$('regel').hidden=!rt;$('battle').classList.toggle('mitregel',!!rt);if($('regel').textContent!==rt)$('regel').textContent=rt;
  if(a+b!==hudT){hudT=a+b;$('lv').textContent=a;$('st').textContent=b}
  $('fill').style.width=(G.mode==='level'?(f?clamp(f.hp/f.max,0,1):clamp(G.t/BOSS[2],0,1)):(G.t%18)/18)*100+'%';
  $('cool').style.transform='scaleY('+clamp(G.cool/G.cdm,0,1)+')';
}
function frame(ms){
  const now=ms/1000,dt=Math.min(.1,now-prev||0);prev=now;
  if(VERL&&!document.hidden&&now-VERLT>1){VERLT=now;frisch();if(G)size()}
  if(G&&mode!=='sim'){
    if(mode==='play'){
      const k=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);if(k)G.tx=clamp(G.tx+k*2.4*dt,-.8,.8);
      if(G.tut)lehrer();acc+=dt;while(acc>=1/60){step(G,1/60);acc-=1/60}if(autoBereit(G))skill(G);
      if(G.mode==='endlos')KF.tick(G);hud();if(G.over){endT+=dt;if(endT>1.2)finish()}else if(G.pick)choose();
    }
    if(mode!=='pause'&&mode!=='wahl'&&mode!=='zeig'){for(const f of G.fx)f.a+=dt;G.fx=G.fx.filter(f=>f.a<f.life)}
    if(G)draw(G,mode==='pause'||mode==='wahl'||mode==='zeig'?0:now);
  }
  if(!G&&($('hub').classList.contains('silvester')!==fest()||HIMZ!==Math.floor(Date.now()/12e4)&&$('veil').hidden))scene();
  if(!G&&!calm)hubFeuer(now);
  requestAnimationFrame(frame);
}
var keys={},drag=null;
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=1;
  if(k==='Escape'||k==='p'){if(mode==='play')pause();else if(mode==='pause')$('act0').click();else if(mode==='hub')shut()}
  if(k===' '&&mode==='play'){e.preventDefault();skill(G)}
  const g=e.target.closest?.('[data-k],[data-l],[data-t]');if(g&&(k==='Enter'||k===' ')){e.preventDefault();g.dataset.t?extra(g.dataset.t):g.dataset.k?build(g.dataset.k):place(+g.dataset.l)}
  if(k.startsWith('Arrow')&&mode==='play')e.preventDefault()});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=0});
addEventListener('blur',()=>{keys={}});
cv.addEventListener('pointerdown',e=>{if(!G)return;drag={x:e.clientX,t:G.tx,id:e.pointerId};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId&&mode==='play'){const v=drag.t+(e.clientX-drag.x)/hw*1.3;G.tx=clamp(v,-.8,.8);if(v!==G.tx){drag.x=e.clientX;drag.t=G.tx}}});
for(const t of ['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(drag&&drag.id===e.pointerId)drag=null});
cv.addEventListener('contextrestored',()=>{VERL=true});addEventListener('pageshow',e=>{if(e.persisted)VERL=true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){VERL=true;KF.pruefen()}if(AC)document.hidden?AC.suspend():AC.resume();if(document.hidden)pause();else if(CL.ready&&!CL.dirty&&!CL.busy&&mode==='hub'&&!$('hub').hidden&&$('veil').hidden&&$('map').hidden)pull()});
$('scene').addEventListener('click',e=>{const g=e.target.closest('[data-k],[data-t]');if(g)klang(g.dataset.k||g.dataset.t);if(g)g.dataset.t?extra(g.dataset.t):build(g.dataset.k)});
function extra(t){if(t==='tafel')return tafel();if(t==='arena')return arena();if(S.L<6)return card('Heldenturm','Das öffnet sich, sobald du 5 Gebiete erobert hast.',[['Schließen',shut,M]]);turmMenue()}
$('tuzu').onclick=()=>{tagMerken();T=null;$('turm').hidden=true;shut();hub()};$('tzur').onclick=()=>{if(T&&!T.fertig&&!T.lauf){T.weg.pop();tagMerken();turmZeichnen()}};$('tneu').onclick=()=>{if(T&&!T.fertig&&!T.lauf){T.weg=[];tagMerken();turmZeichnen()}};$('rlink').onclick=rechtZeigen;$('rzu').onclick=()=>{$('recht').hidden=true};$('vzu').onclick=()=>{$('verlauf').hidden=true};
$('veil').addEventListener('click',e=>{if(e.target===$('veil')&&mode==='hub')shut()});
/* Farbe der Statusleiste am Handy: was ganz oben am Bildschirm liegt, samt halbdurchsichtiger Ebenen */
var LEI='',LEIQ=0;
function leiste(){
  LEIQ=0;let r=[242,143,107];
  for(const e of document.elementsFromPoint(innerWidth/2,1).reverse()){
    if(e===document.body||e===document.documentElement||e.id==='leiste')continue;
    const s=getComputedStyle(e),f=e.tagName==='CANVAS'?weltFarben().s[0]:(s.backgroundImage.startsWith('linear')&&s.backgroundImage.match(/rgba?\([^)]*\)|#\w{6}/)||[s.backgroundColor])[0];
    const m=f[0]==='#'?[1,3,5].map(i=>parseInt(f.slice(i,i+2),16)):f.match(/[\d.]+/g).map(Number),a=m.length>3?m[3]:1;if(a)r=r.map((v,i)=>Math.round(v+(m[i]-v)*a));
  }
  const t='#'+r.map(v=>v.toString(16).padStart(2,'0')).join('');if(t===LEI)return;LEI=t;document.documentElement.style.background=document.body.style.background=t;$('farbe').content=t;
  /* iOS nimmt die Farbe des obersten fixierten Elements und prüft sie nur, wenn sich dort etwas ändert. Darum jedes Mal ein neuer Streifen */
  const a=$('leiste'),n=document.createElement('div');n.id='leiste';n.setAttribute('aria-hidden',true);n.style.backgroundColor=t;if(a)a.remove();document.body.append(n);
}
var leisteBald=()=>{if(!LEIQ)LEIQ=requestAnimationFrame(leiste)};
new MutationObserver(leisteBald).observe(document.body,{attributes:true,attributeFilter:['hidden','class'],subtree:true});addEventListener('resize',leisteBald);addEventListener('scroll',leisteBald,{capture:true,passive:true});leisteBald();
function icons(){const a=S.snd||S.mus;$('wave').style.display=a?'':'none';$('snd').setAttribute('aria-label',a?'Ton aus':'Ton an')}
$('pause').onclick=pause;$('snd').onclick=()=>{S.snd=S.mus=!(S.snd||S.mus);audio();save();icons()};$('opt').onclick=optionen;$('hintx').onclick=()=>{if(ZEIG)ZEIG.weiter()};$('hinte').onclick=$('tutende').onclick=einfEnde;$('tzu').onclick=()=>{$('teil').hidden=true};$('tutx').onclick=()=>lehre(9);
for(const t of ['pointerup','click'])addEventListener(t,()=>{if(!AC||AC.state!=='running')audio()},true);
$('auto').onclick=()=>{S.auto=!S.auto;save();autoZeigen();snd('gate');if(mode==='zeig'&&ZEIG)ZEIG.weiter()};$('skill').onpointerdown=e=>{e.preventDefault();if(mode==='play')skill(G)};
$('fight').onclick=()=>start('level');$('tomap').onclick=map;$('home').onclick=hub;$('tasks').onclick=tasks;$('land').addEventListener('click',e=>{const g=e.target.closest('[data-l]');if(g)place(+g.dataset.l)});$('siege').onclick=()=>start('endlos');geheimStart();
addEventListener('resize',()=>{if(G)size();zeigRuck()});setInterval(()=>{zeigRuck();if(freiHub())aushangHolen()},200);duelleStart();erfolgeStart();size();icons();hub();if(!KF.gast)status('load');cloud();requestAnimationFrame(frame);
