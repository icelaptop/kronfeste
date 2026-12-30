/* ---------- Silvesterfeuerwerk ---------- läuft jedes Jahr vom 31. Dezember bis zum 2. Jänner, nach der Uhr des Geräts */
var festzeit=()=>{const d=new Date(),m=d.getMonth(),t=d.getDate();return m===11&&t===31||m===0&&t<=2},fest=()=>S.fw&&festzeit();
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
/* Neujahrsgruß, einmal je Jahr am 1. oder 2. Jänner */
function neujahr(){
  const d=new Date(),j=d.getFullYear();if(d.getMonth()!==0||d.getDate()>2||S.nj===j||!S.seen)return false;S.nj=j;save();
  card('Prosit Neujahr '+j+'!','Ein gutes neues Jahr, viel Glück und starke Mauern. Schön, dass du die Kronfeste verteidigst.',[['Danke, gleichfalls',shut,M]]);return true;
}
var FWC=null;
function hubFeuer(now){
  const e=$('fwk');if($('hub').hidden||document.hidden||!$('board').hidden||!$('turm').hidden)return;
  const w=innerWidth,h=innerHeight;if(!FWC||e.width!==w||e.height!==h){e.width=w;e.height=h;FWC=e.getContext('2d')}
  FWC.clearRect(0,0,w,h);feuerwerk(FWC,now,w,h*.42,7,Math.min(w,h)*.21,1);knall(now);
}
