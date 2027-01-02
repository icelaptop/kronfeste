/* ---------- Silvesterfeuerwerk ---------- läuft jedes Jahr am 31. Dezember und 1. Jänner, nach der Uhr des Geräts */
var festzeit=()=>{const d=new Date(),m=d.getMonth(),t=d.getDate();return m===11&&t===31||m===0&&t===1},fest=()=>S.fw&&festzeit()&&(S.tn===true?sonne().h<-4:!!S.tn);
var FF=['#ff5a6e','#ffc23d','#6ff5d2','#7db8ff','#d58bff','#ff9a3c','#ffffff'],fz=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
/* Alles ergibt sich aus der Zeit t, es muss nichts gespeichert werden. n Raketen gleichzeitig, r0 Größe */
function feuerwerk(q,t,w,h,n,r0,kraft,y0=.16){
  q.save();q.globalCompositeOperation='lighter';q.lineCap='round';
  for(let i=0;i<n;i++){
    const per=3+i*.63,z=t+i*1.71+20,k=Math.floor(z/per),u=z-k*per,a=fz(k,i),b=fz(k,i+9),d=fz(k,i+31),x=w*(.05+.9*a),y=h*(y0+.5*b),f1=FF[Math.floor(d*7)],f2=FF[Math.floor(fz(k,i+50)*7)],art=Math.floor(fz(k,i+70)*4),T=.75;
    if(u<T){const p=u/T,e=1-(1-p)*(1-p),yy=h*1.15+(y-h*1.15)*e,xx=x+(a-.5)*r0*(1-e);q.globalAlpha=.75*kraft;q.strokeStyle='#ffdf9a';q.lineWidth=2;q.beginPath();q.moveTo(xx,yy);q.lineTo(xx+(a-.5)*6,yy+r0*.28*(1-p)+4);q.stroke();continue}
    const v=u-T,L=art===2?2.1:1.6;if(v>L)continue;const R=r0*(.75+.5*d),m=art===1?30:art===2?34:46;
    if(v<.7){const g=q.createRadialGradient(x,y,0,x,y,R*1.3);g.addColorStop(0,f1);g.addColorStop(1,'#0000');q.globalAlpha=(1-v/.7)*.3*kraft;q.fillStyle=g;q.fillRect(x-R*1.3,y-R*1.3,R*2.6,R*2.6)}
    for(let j=0;j<m;j++){
      const w1=j/m*6.283+a*3,s=art===1?1:art===2?.55+.45*fz(j,k):.35+.65*Math.sqrt(fz(j,k)),o=e=>{const g=1-Math.exp(-3*e);return[x+Math.cos(w1)*R*s*g,y+Math.sin(w1)*R*s*g*(art===1?.62:1)+R*(art===2?.42:.17)*e*e]},[x1,y1]=o(v),[x0,y0]=o(Math.max(0,v-(art===2?.3:.17)));
      q.globalAlpha=Math.max(0,Math.pow(1-v/L,1.1)*(v>L*.55&&(j+Math.floor(t*14))%3===0?.35:1))*kraft;q.strokeStyle=art===2?'#ffcf6a':art===3&&j%2?f2:f1;q.lineWidth=(r0*.03+1.3)*(1-.45*v/L);q.beginPath();q.moveTo(x0,y0);q.lineTo(x1,y1);q.stroke();
    }
  }
  q.restore();
}
/* Leises Knallen in der Burg, hängt am Schalter für die Effekte */
var FWK=0,FWZ=[];
function knall(now){
  for(let i=0;i<7;i++){const z=now+i*1.71+20,k=Math.floor(z/(3+i*.63)),u=z-k*(3+i*.63);if(u<.75||FWZ[i]===k)continue;const neu=FWZ[i]===k-1;FWZ[i]=k;
    if(!neu||!S.snd||!AC||AC.state!=='running'||now-FWK<.3)continue;FWK=now;
    const t=AC.currentTime+.12,o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(150+50*fz(k,i),t);o.frequency.exponentialRampToValueAtTime(42,t+.3);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.38);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.4)}
}
/* Neujahrsgruß, einmal je Jahr am 1. Jänner */
function neujahr(){
  const d=new Date(),j=d.getFullYear();if(d.getMonth()!==0||d.getDate()>1||S.nj===j||!S.seen)return false;S.nj=j;save();
  card('Prosit Neujahr '+j+'!','Ein gutes neues Jahr, viel Glück und starke Mauern. Schön, dass du die Kronfeste verteidigst.',[['Danke, gleichfalls',shut,M]]);return true;
}
/* Drache mit Schleppbanner. Er fliegt vor der Burg vorbei, damit der ganze Text lesbar ist */
var BANNER=null,FLUG0=0,DRACHE=null;
if(document.fonts)document.fonts.load('38px "Lilita One"').then(()=>{BANNER=null},()=>{});
function bannerBild(){return BANNER=BANNER||mk(480,76,q=>{
  pa(q,'M6 8H474L452 38L474 68H6Z','#fff4e0');pa(q,'M6 8H474L467 17H6ZM6 59H467L474 68H6Z','#a32a4c');
  q.font='38px "Lilita One",Nunito,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#3a1626';q.fillText('Frohes Neues Jahr!',230,40);
})}
function drache(now){
  const e=$('flug'),d=Math.min(devicePixelRatio||1,2),w=innerWidth,h=96,F=fest(),B=F?240:0,L=B+34+62;
  if(e.width!==Math.round(w*d)||e.height!==h*d){e.width=Math.round(w*d);e.height=h*d}
  const q=e.getContext('2d');q.setTransform(d,0,0,d,0,0);q.clearRect(0,0,w,h);
  if(!FLUG0||now-FLUG0<0)FLUG0=now-1;const dauer=(w+L)/62,t=(now-FLUG0)%(dauer+(F?9:24));DRACHE=null;if(t>dauer)return;
  const x=t*62,wo=(p)=>48+Math.sin(now*1.3)*4+Math.sin(p*.035-now*4.2)*3.2,y=wo(0),b=F&&bannerBild(),x0=x-62-26-B;
  {const k=e.getBoundingClientRect();DRACHE=[x-26,k.top+y-6]}
  for(let i=0;i<B;i+=3)q.drawImage(b,i*2,0,6,76,B+x0-B+i,wo(B-i+40)-19,3.4,38);
  if(F){q.strokeStyle='#fff4e0';q.lineWidth=1.3;q.beginPath();q.moveTo(x0+B-11,wo(50)-1);q.lineTo(x-46,y+10);q.stroke()}
  drachenForm(q,x-30,y-3,Math.sin(now*5.2),t,now);
}
/* Der Drache schaut nach rechts, Ursprung ist die Körpermitte */
function drachenForm(q,x,y,f,t,now){
  const fl=(px,a,b)=>{const t=-4-27*f,m=-7-21*(f*.75+.25);pa(q,`M${px} -5L${px-5} ${m}L${px-31} ${t}Q${px-25} ${t*.55} ${px-25} ${t*.4+1}Q${px-17} ${t*.35} ${px-15} ${t*.18+3}Q${px-9} ${t*.12+1} ${px-7} 3Z`,a);pa(q,`M${px} -5L${px-5} ${m}L${px-31} ${t}M${px-5} ${m}L${px-25} ${t*.4+1}M${px-5} ${m}L${px-15} ${t*.18+3}`,null,b,1.8)};
  q.save();q.translate(x,y-f*2);q.rotate(-.04+f*.03);q.lineJoin=q.lineCap='round';
  fl(9,'#8a4f1e','#5a3010');
  pa(q,'M-20 1Q-34 8 -42 2Q-46 -2 -50 0',null,'#2f8f5a',5);pa(q,'M-49 -6L-59 1L-48 5Q-51 0 -49 -6Z','#ffc23d');
  pa(q,'M-24 0Q-16 -11 2 -10Q14 -9 20 -16Q24 -21 30 -20L33 -12Q27 -10 24 -3Q18 9 2 10Q-16 11 -24 0Z','#46b374');pa(q,'M-22 3Q-4 6 10 1Q20 -3 25 -10L28 -10Q26 -6 24 -3Q18 9 2 10Q-14 11 -22 3Z','#f0dc9a');
  for(const [u,v] of [[-14,-8],[-5,-10.5],[4,-10],[13,-13],[20,-18]])pa(q,`M${u-3} ${v+1}L${u-2} ${v-6}L${u+3} ${v}Z`,'#ffc23d');
  pa(q,'M-10 8Q-12 14 -17 14M4 9Q3 15 -2 15',null,'#2f8f5a',4);
  pa(q,'M27 -21L20 -31L31 -25ZM31 -22L28 -33L36 -24Z','#fff4e0');
  pa(q,'M24 -17Q25 -26 34 -25Q41 -24 48 -18Q51 -14 47 -11Q38 -8 29 -10Q24 -12 24 -17Z','#46b374');pa(q,'M29 -10Q38 -8 47 -11L50 -14Q40 -13 30 -14Z','#2f8f5a');
  el(q,35,-19.500,3,3,'#fff');el(q,36,-19.300,1.500,2,'#1d2a12');el(q,46.500,-17,1,.9,'#1d5a38');
  if(t%4>2.6&&t%4<3.4){const k=3+2*Math.sin(now*23);pa(q,`M50 -14Q60 ${-20-k} ${68+k} -13Q60 ${-7+k*.4} 50 -12Z`,'#ff8a1f');pa(q,`M50 -14Q57 -17 ${60+k*.5} -13Q57 -10 50 -12Z`,'#ffe08a')}
  fl(2,'#d9822f','#7a4316');q.restore();
}
var FWC=null;
function hubFeuer(now){
  const e=$('fwk');if($('hub').hidden||document.hidden||!$('board').hidden||!$('turm').hidden||!$('duelle').hidden)return;
  const w=innerWidth,h=innerHeight;if(!FWC||e.width!==w||e.height!==h){e.width=w;e.height=h;FWC=e.getContext('2d')}
  if(fest()){FWC.clearRect(0,0,w,h);feuerwerk(FWC,now,w,h*.42,7,Math.min(w,h)*.21,1);knall(now)}drache(now);
}
/* Wer weniger Bewegung möchte, findet ihn ruhig auf dem Heldenturm */
var SITZT='';
function drachenSitz(){SITZT=SITZT||mk(420,180,q=>{q.scale(3,3);drachenForm(q,62,42,.55,0,0)}).toDataURL();return`<g data-e="drache"><rect x="0" y="48" width="92" height="46" fill="#0000"/><image href="${SITZT}" x="5" y="57" width="86.800" height="37.200"/></g>`}
