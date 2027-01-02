/* ---------- Klänge ---------- Gebäude, Sterne, Easter Eggs, Helden, Rang. auf dem Gerät erzeugt. KL.name(c,o,t): AudioContext, Ausgang, Startzeit. Jeder gibt seine Länge in Sekunden zurück */
var RAU=null;
function kTon(c,o,t,{a='sine',f,z,l=.3,v=.2,an=.006,lp,det=0}){const s=c.createOscillator(),g=c.createGain();s.type=a;s.detune.value=det;s.frequency.setValueAtTime(f,t);if(z)s.frequency.exponentialRampToValueAtTime(z,t+l);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+an);g.gain.exponentialRampToValueAtTime(.0001,t+l);let n=s;if(lp){const b=c.createBiquadFilter();b.type='lowpass';b.frequency.value=lp;s.connect(b);n=b}n.connect(g).connect(o);s.start(t);s.stop(t+l+.02)}
function kRau(c,o,t,{b='bandpass',f=1000,z,q=1,l=.1,v=.2,an=.004}){if(!RAU||RAU.sampleRate!==c.sampleRate){RAU=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=RAU.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource(),p=c.createBiquadFilter(),g=c.createGain();s.buffer=RAU;s.loop=true;p.type=b;p.Q.value=q;p.frequency.setValueAtTime(f,t);if(z)p.frequency.exponentialRampToValueAtTime(z,t+l);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+an);g.gain.exponentialRampToValueAtTime(.0001,t+l);s.connect(p).connect(g).connect(o);s.start(t,Math.random());s.stop(t+l+.02)}
/* Glocke, Amboss, Gong: mehrere Teiltöne mit eigener Dauer */
function kMetall(c,o,t,f,teile,l,v){teile.forEach(([m,k,d])=>kTon(c,o,t,{f:f*m,l:l*d,v:v*k,an:.002}))}
function kBlech(c,o,t,f,l,v){for(const d of[-6,7])kTon(c,o,t,{a:'sawtooth',f,l,v:v*.5,an:.025,lp:1500,det:d});kTon(c,o,t,{a:'triangle',f,l,v:v*.6,an:.02})}
var GL=[[1,1,1],[2,.5,.7],[3.01,.28,.45],[4.2,.14,.3]],AM=[[1,.7,.8],[1.51,.6,1],[2.76,.7,.7],[4.07,.35,.4],[5.43,.3,.25]],GO=[[1,.8,1],[1.48,.7,1],[2.03,.6,.9],[2.74,.5,.8],[3.61,.35,.6],[4.9,.25,.45]];
var KL={
  burg(c,o,t){kBlech(c,o,t,196,.16,.2);kBlech(c,o,t+.14,262,.34,.2);kBlech(c,o,t+.14,392,.34,.12);return .5},
  kas(c,o,t){[0,.19].forEach((w,i)=>{kTon(c,o,t+w,{f:i?240:210,z:80,l:.2,v:.42});kRau(c,o,t+w,{f:1700,q:.7,l:.11,v:.2});kRau(c,o,t+w,{b:'lowpass',f:500,l:.1,v:.3})});return .42},
  schm(c,o,t){[[0,1,.17],[.2,1.03,.11]].forEach(([w,m,v])=>{kMetall(c,o,t+w,760*m,AM,.3,v);kRau(c,o,t+w,{b:'highpass',f:3800,l:.03,v:v*1.3})});return .5},
  held(c,o,t){[262,523,659,784].forEach((f,i)=>{kTon(c,o,t+i*.035,{a:'triangle',f,l:.46-i*.035,v:.12,an:.04});kTon(c,o,t+i*.035,{f:f*2,l:.3,v:.025,an:.05})});return .5},
  sch(c,o,t){kTon(c,o,t,{a:'sawtooth',f:330,z:210,l:.1,v:.16,lp:1800});kRau(c,o,t+.03,{f:1100,z:3200,q:1.4,l:.15,v:.16,an:.05});kTon(c,o,t+.2,{f:260,z:95,l:.13,v:.42});kRau(c,o,t+.2,{b:'lowpass',f:1400,l:.06,v:.42});kTon(c,o,t+.21,{a:'triangle',f:190,z:170,l:.2,v:.1});return .42},
  mine(c,o,t){kRau(c,o,t,{f:2600,q:2,l:.05,v:.4});kMetall(c,o,t,1250,AM,.1,.11);kTon(c,o,t,{f:260,z:120,l:.08,v:.25});[[.16,2093],[.23,2637],[.31,3136]].forEach(([w,f])=>{kMetall(c,o,t+w,f,[[1,1,1],[1.51,.5,.6]],.17,.075)});return .5},
  turm(c,o,t){[[0,659],[.1,932],[.2,1245]].forEach(([w,f])=>{kMetall(c,o,t+w,f,GL,.3,.09);kTon(c,o,t+w,{f:f*1.006,l:.3,v:.05})});return .5},
  arena(c,o,t){kMetall(c,o,t,172,GO,.55,.19);kMetall(c,o,t+.004,174.5,GO,.5,.09);kRau(c,o,t,{b:'lowpass',f:900,l:.05,v:.3});return .55},
  stern1(c,o,t){kMetall(c,o,t,784,GL,.4,.13);return .4},
  stern2(c,o,t){kMetall(c,o,t,988,GL,.4,.13);return .4},
  stern3(c,o,t){kMetall(c,o,t,1175,GL,.45,.13);[1175,1568,1976,2349].forEach((f,i)=>kMetall(c,o,t+.12+i*.075,f,GL,.5,.085));[587,784,988].forEach(f=>kBlech(c,o,t+.35,f,.55,.055));kRau(c,o,t+.35,{b:'highpass',f:6000,l:.5,v:.05,an:.05});return .95},
  katze(c,o,t){for(let i=0;i<30;i++){const ein=i<15,k=(i%15)/15,h=Math.sin(Math.PI*(k*.9+.08));kRau(c,o,t+i*.037+(ein?0:.07),{f:ein?420:330,q:.9,l:.034,v:.34*h})}return 1.25},
  drache(c,o,t){kRau(c,o,t,{f:500,z:1100,q:1.5,l:.17,v:.13,an:.11});kRau(c,o,t+.22,{f:650,z:1500,q:1.5,l:.2,v:.19,an:.14});const s=t+.5;kTon(c,o,s,{a:'sawtooth',f:520,z:130,l:.24,v:.2,lp:1700});kRau(c,o,s,{b:'highpass',f:2600,l:.3,v:.3});kRau(c,o,s+.02,{f:900,z:300,q:.7,l:.42,v:.34});for(let i=0;i<6;i++)kRau(c,o,s+.3+i*.055,{f:1800+i%3*700,q:3,l:.02,v:.14});return 1.15},
  sonne(c,o,t){[[0,880],[.11,990],[.22,1100],[.33,1045],[.44,1240]].forEach(([w,f])=>{kTon(c,o,t+w,{a:'triangle',f:f*.86,z:f*1.08,l:.09,v:.15,an:.015});kTon(c,o,t+w,{f:f*2,l:.07,v:.035,an:.015})});return .55},
  mond(c,o,t){[2637,2093,1568,1319].forEach((f,i)=>{kTon(c,o,t+i*.16,{f,l:.6,v:.06,an:.01});kTon(c,o,t+i*.16,{f:f*1.004,l:.55,v:.035,an:.02})});return 1.1},
  bull(c,o,t){kRau(c,o,t,{f:1000,z:3600,q:1.5,l:.14,v:.16,an:.07});const s=t+.15;kTon(c,o,s,{f:300,z:80,l:.18,v:.5});kRau(c,o,s,{b:'lowpass',f:1600,l:.07,v:.5});for(let i=0;i<7;i++)kTon(c,o,s+.05+i*.035,{a:'triangle',f:205,l:.03,v:.16*(1-i/8)});kMetall(c,o,s+.16,1318,GL,.35,.1);kMetall(c,o,s+.26,1760,GL,.5,.11);return .95},
  runa(c,o,t){kRau(c,o,t,{f:300,z:1500,q:.7,l:.55,v:.42,an:.2});kTon(c,o,t+.1,{a:'sawtooth',f:170,z:70,l:.6,v:.14,lp:700});for(let i=0;i<13;i++)kRau(c,o,t+.22+i*.05,{f:1400+(i*700)%2600,q:3,l:.025,v:.2});return .9},
  falk(c,o,t){for(let i=0;i<7;i++){const w=i*.062;kTon(c,o,t+w,{a:'sawtooth',f:360+i*26,z:230+i*18,l:.06,v:.09,lp:2200});kRau(c,o,t+w+.015,{f:1500+i*130,z:4000,q:1.7,l:.13,v:.14,an:.03})}return .6},
  isa(c,o,t){kRau(c,o,t,{f:5200,z:1900,q:1.2,l:.55,v:.13,an:.14});[2093,2489,3136,3729,2794,4186].forEach((f,i)=>kMetall(c,o,t+.05+i*.065,f,[[1,1,1],[1.34,.5,.7],[2.1,.25,.4]],.32,.05));kRau(c,o,t+.45,{b:'highpass',f:4500,l:.07,v:.16});return .85},
  orik(c,o,t){kRau(c,o,t,{b:'highpass',f:2200,l:.07,v:.42});kRau(c,o,t+.01,{b:'lowpass',f:2400,z:220,l:.75,v:.6});kTon(c,o,t,{f:210,z:55,l:.5,v:.42});[.2,.34,.52].forEach((w,i)=>kRau(c,o,t+w,{b:'lowpass',f:650-i*120,l:.3,v:.3-i*.07,an:.04}));return .9},
  bereit(c,o,t){kRau(c,o,t,{f:900,z:3600,q:1.6,l:.16,v:.1,an:.12});[[.1,880],[.2,1319]].forEach(([w,f])=>{kMetall(c,o,t+w,f,GL,.3,.12);kTon(c,o,t+w,{a:'triangle',f,l:.2,v:.08,an:.01})});return .5},
  tafel(c,o,t){[0,.07,.16,.24].forEach((w,i)=>kRau(c,o,t+w,{b:'highpass',f:2600+i*700,l:.07+i%2*.05,v:.16,an:.015}));kRau(c,o,t+.33,{f:1800,q:1.5,l:.05,v:.25});return .45},
  rang(c,o,t){[[0,392,.13],[.14,392,.13],[.28,392,.13],[.42,523,.3]].forEach(([w,f,l])=>{kBlech(c,o,t+w,f,l,.16);kBlech(c,o,t+w,f/2,l,.09)});[523,659,784,1047].forEach(f=>kBlech(c,o,t+.76,f,.95,.085));[0,.42,.76].forEach(w=>{kTon(c,o,t+w,{f:180,z:75,l:.3,v:.3});kRau(c,o,t+w,{b:'lowpass',f:600,l:.1,v:.2})});[1568,2093,2637,3136].forEach((f,i)=>kMetall(c,o,t+.85+i*.09,f,GL,.5,.04));return 1.75}
};

/* Ausgleich, damit alles gleich laut wirkt */
var KV={burg:0.43,kas:0.45,schm:0.5,held:0.5,sch:0.52,mine:0.76,turm:0.72,arena:0.39,stern1:0.79,stern2:0.77,stern3:0.68,katze:3.94,drache:0.45,sonne:1.45,mond:1.14,bull:0.43,runa:1.01,falk:2.4,isa:1.29,orik:0.31,rang:0.65,bereit:0.6,tafel:0.8};
/* Spielt Klänge ab, jeder mit eigener Verzögerung. Ein neuer Aufruf blendet den alten aus. Hängt am Schalter „Geräusche“ */
var KALT=null;
function klang(...L){
  if(!AC||!S.snd||mode==='sim')return;
  const t=AC.currentTime+.01,m=AC.createGain();if(KALT)try{KALT.gain.setTargetAtTime(0,t-.01,.01)}catch(e){}
  m.connect(AC.destination);KALT=m;let ende=0;
  for(const x of L){const [k,w=0]=[].concat(x),g=AC.createGain();if(!KL[k])continue;g.gain.value=KV[k]||1;g.connect(m);ende=Math.max(ende,w+KL[k](AC,g,t+w))}
  setTimeout(()=>m.disconnect(),ende*1000+900);
}
/* Ein Stern nach dem anderen, danach bei neuem Rang die große Fanfare */
function sternKlang(n,rang){const L=[1,2,3].slice(0,n).map((i,j)=>['stern'+i,.15+j*.38]);if(rang)L.push(['rang',.15+n*.38+(n>2?.6:.1)]);klang(...L);
  [...document.querySelectorAll('#acts .star')].filter(e=>e.textContent[0]==='★').forEach((e,i)=>{e.style.animationDelay=(.15+i*.38)+'s';e.classList.add('plopp')})}
