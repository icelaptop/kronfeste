/* ---------- Tag und Nacht ---------- nach dem echten Sonnenstand über Wien, für alle Spieler gleich */
var RAD=Math.PI/180,SONNE={m:-1,h:0,a:0};
function sonne(ms=Date.now()){
  const d=ms/864e5-10957.5,g=(357.529+.98560028*d)*RAD,l=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD,dek=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l));
  let w=((18.697374558+24.06570982441908*d)*15+16.37)*RAD-ra;w=Math.atan2(Math.sin(w),Math.cos(w));
  return{h:Math.asin(Math.sin(48.21*RAD)*Math.sin(dek)+Math.cos(48.21*RAD)*Math.cos(dek)*Math.cos(w))/RAD,w:w/RAD,tag:Math.acos(clamp(-Math.tan(48.21*RAD)*Math.tan(dek),-1,1))/RAD};
}
/* Höhe der Sonne, Himmel oben, Himmel unten, Wiese oben, Wiese unten, Berge hinten, Berge vorne, Farbton der Gebäude */
var PHASE=[[-14,'#0b1030','#3b427f','#34432f','#222f22','#3d3a66','#372c48',[.47,.49,.74]],[-6,'#2b2b63','#b5657f','#56603c','#36442a','#6d4a72','#5f3e4b',[.68,.62,.8]],[0,'#f28f6b','#ffd79a','#8a9a45','#5d7434','#cf7a7a','#b8653f',[1,.94,.9]],[6,'#8fc0dc','#ffe6b8','#90a448','#627b37','#a99ab8','#b27b4e',[1,1,.98]],[11,'#63b1e5','#d6effa','#93ab4a','#647f39','#96a8cb','#a9835a',[1,1,1]]];
var misch=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function himmel(){
  const s=sonne(),h=fest()?-14:S.tn?s.h:0;let i=0;while(i<PHASE.length-2&&h>PHASE[i+1][0])i++;
  const A=PHASE[i],B=PHASE[i+1],t=clamp((h-A[0])/(B[0]-A[0]),0,1),F=A.slice(1,7).map((f,j)=>misch(f,B[j+1],t));
  return{h,w:S.tn?s.w:45,tag:s.tag,o:F[0],u:F[1],g1:F[2],g2:F[3],b1:F[4],b2:F[5],ton:A[7].map((v,j)=>v+(B[7][j]-v)*t),nacht:clamp(-h/8,0,1)};
}
/* Färbt alle sechsstelligen Farben um. Was zwischen den Marken steht, bleibt hell: Schilder, Lichter, Flammen */
var hell=s=>'\u0001'+s+'\u0002';
function toenen(s,[r,g,b]){return s.split('\u0001').map((x,i)=>{const [a,c]=i?x.split('\u0002'):['',x];return a+c.replace(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})(?![0-9a-f])/gi,(_,p,q,u)=>'#'+[[p,r],[q,g],[u,b]].map(([v,k])=>Math.min(255,Math.round(parseInt(v,16)*k)).toString(16).padStart(2,'0')).join(''))}).join('')}
function gestirne(H){
  let o='';const n=H.nacht;
  if(n>.35){o+=`<g opacity="${((n-.35)/.65).toFixed(2)}">`;for(let i=0;i<46;i++){const a=(i*97)%101/101,b=(i*53)%47/47,r=.7+i%3*.45;o+=`<circle${i%4?'':' class="funkel" style="animation-delay:'+(i*.37%3).toFixed(1)+'s"'} cx="${(a*520-60).toFixed(0)}" cy="${(b*235-110).toFixed(0)}" r="${r}" fill="#fffbe6"/>`}o+='</g>'}
  const s=H.w/Math.max(H.tag,1);
  if(H.h>-5&&!fest()){const x=200+s*165,y=150-Math.max(-.35,Math.cos(s*Math.PI/2))*115;o+=`<g data-e="sonne"><circle cx="${x}" cy="${y}" r="52" fill="#fff6d022"/><circle cx="${x}" cy="${y}" r="42" fill="#fff6d033"/><circle cx="${x}" cy="${y}" r="30" fill="${H.h>6?'#ffe98a':'#fff1c2'}"/></g>`}
  if(n>.5){const q=((H.w+360)%360-H.tag)/(360-2*H.tag),p=clamp(fest()?.28:q,.06,.94),x=40+p*300,y=92-Math.sin(p*Math.PI)*72;
    o+=`<g data-e="mond" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="40" fill="#fff6d012"/><circle r="30" fill="#0000"/><path d="M8 -24A25 25 0 1 0 22 14A20 20 0 1 1 8 -24Z" fill="#fff3c4"/><path class="auge" d="M-16 -3q3 3 6 0" fill="none" stroke="#8a6a2a" stroke-width="1.800" stroke-linecap="round"/><path class="auge" d="M-10 9q4 2 6 -2" fill="none" stroke="#8a6a2a" stroke-width="1.800" stroke-linecap="round"/></g>`}
  return o;
}
function wolken(H){
  const a=(.85-.62*H.nacht).toFixed(2),f=misch('#ffffff',H.u,.25),w=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-34 8a11 11 0 0 1 4 -21a17 17 0 0 1 31 -5a14 14 0 0 1 24 8a9.500 9.500 0 0 1 3 18Z" fill="${f}"/></g>`;
  return`<g opacity="${a}" pointer-events="none"><g class="zieh">${w(-60,44,.9)}${w(240,30,.7)}</g><g class="zieh z2">${w(-160,88,.55)}${w(120,62,.5)}</g></g>`;
}
function voegel(H){return H.h>2?`<g class="vogel" pointer-events="none"><path d="M0 0q5 -6 9 0q4 -6 9 0M22 9q4 -5 7 0q3 -5 7 0M-16 12q4 -5 7 0q3 -5 7 0" fill="none" stroke="#3a1626" stroke-width="1.800" stroke-linecap="round"/></g>`:''}
/* Fensterlicht in denselben Maßen wie die Gebäude */
function licht(k,l,n){
  if(n<.3)return'';const c='#ffd76a',f=(x,y,w,h)=>`<ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w*1.5}" ry="${h}" fill="#ffc23d33"/><path d="M${x} ${y+h}v${-h*.7}q${w/2} ${-h*.5} ${w} 0v${h*.7}Z" fill="${c}"/>`,t=(x,y,h)=>f(x-3,y-h*.62-5,6,14);let s='';
  if(k==='burg'){s+=t(0,-6,116+Math.min(l,8)*4);if(l>1)s+=t(-62,0,86)+t(62,0,86);if(l>3)s+=t(-92,2,66)+t(92,2,66);s+=fackel(-27,-16)+fackel(27,-16)}
  if(k==='kas')s+=f(-5,-15,10,14);if(k==='held')s+=f(-3.5,-18,7,13)+fackel(-22,-14)+fackel(20,-14);if(k==='mine')s+=fackel(-31,-22);if(k==='sch')s+=fackel(-50,-14);if(k==='schm')s+='<ellipse cx="-12" cy="-6" rx="26" ry="18" fill="#ff8a3c33"/><path d="M-20 4q8 -26 16 0Z" fill="#ff8a3c"/><path d="M-16 4q4 -14 8 0Z" fill="#ffe08a"/>';
  return hell(`<g opacity="${clamp((n-.3)*2.5,0,1).toFixed(2)}">${s}</g>`);
}
function fackel(x,y){return`<g transform="translate(${x} ${y})"><path d="M-1.500 0h3v13h-3Z" fill="#5a3426"/><circle r="13" cy="-4" fill="#ffb03d2e"/><g class="flamme" style="animation-delay:${((x*7+y*3)%10/10).toFixed(1)}s"><path d="M-4 1q-2 -6 4 -12q6 6 4 12Z" fill="#ff8a3c"/><path d="M-2 1q-1 -3 2 -7q3 4 2 7Z" fill="#ffe08a"/></g></g>`}
/* Ritter auf Streife, Katze auf der Mauer, Glühwürmchen */
function leben(H){
  const r=['',' s2'].map(z=>`<g class="streife${z}"><g class="hopp"><ellipse cx="0" cy="1" rx="7" ry="2" fill="#3a162633"/><path d="M-4 0v-6h3v6ZM1 0v-6h3v6Z" fill="#5a3426"/><path d="M-6 -5v-9q6 -5 12 0v9Z" fill="#a32a4c"/><circle cx="0" cy="-17" r="5.500" fill="#f2c9a5"/><path d="M-6 -17q0 -8 6 -8t6 8Z" fill="#9aa4b5"/><path d="M8 2v-28h1.800v28Z" fill="#5a3426"/><path d="M6.500 -26l2.400 -6l2.400 6Z" fill="#dfe4ec"/></g></g>`).join('');
  const t=new Date().getHours()%3,x=[150,246,128][t],y=[146,146,206][t];
  const k=`<g data-e="katze" transform="translate(${x} ${y})"><rect x="-16" y="-24" width="34" height="30" fill="#0000"/><path class="schwanz" d="M7 -2q9 1 8 -9" fill="none" stroke="#2c2230" stroke-width="2.600" stroke-linecap="round"/><path d="M-6 0q-1 -11 6 -11q8 0 8 11Z" fill="#2c2230"/><path d="M-9 -9l0 -9l4 3h4l4 -3v9q-6 5 -12 0Z" fill="#2c2230"/>${hell('<circle cx="-5.500" cy="-11.500" r="1.200" fill="#ffe94d"/><circle cx="-.800" cy="-11.500" r="1.200" fill="#ffe94d"/>')}</g>`;
  let g='';if(H.nacht>.7)for(let i=0;i<9;i++)g+=`<circle class="gluh" style="animation-delay:${(i*.7).toFixed(1)}s" cx="${20+i*97%360}" cy="${330+i*53%170}" r="1.900" fill="#e8ff8a"/>`;
  return toenen(r+k,H.ton)+g;
}
/* ---------- Kleine Geheimnisse ---------- jedes bringt einmal am Tag etwas Gold */
var EIZ={};
function geheim(k,n,x,y,text){
  const z=EIZ[k]=EIZ[k]&&Date.now()-EIZ[k][1]<2500?[EIZ[k][0]+1,Date.now()]:[1,Date.now()];if(z[0]<n){snd('pop');return schweb(x,y,'')}
  EIZ[k]=null;const h=wienHeute();if(S.ei.d!==h)S.ei={d:h,k:[]};if(S.ei.k.includes(k))return schweb(x,y,'Morgen wieder');
  const g=30+6*S.L;S.ei.k.push(k);S.gold+=g;save();snd('win');schweb(x,y,text+' +'+num(g)+' Gold');$('gold').textContent=S.gold<1e6?num(S.gold):(Math.floor(S.gold/1e4)/100).toLocaleString('de-DE')+' Mio.';
}
function schweb(x,y,t){
  const e=document.createElement('div');e.className=t?'schweb':'schweb klein';e.textContent=t||'✦';e.style.left=clamp(x,t?110:20,innerWidth-(t?110:20))+'px';e.style.top=y+'px';$('hub').append(e);setTimeout(()=>e.remove(),t?2200:600);
  if(t.includes('+'))for(let i=0;i<14;i++){const m=document.createElement('i');m.className='muenze';m.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(R(-90,90))}px;--y:${Math.round(R(90,230))}px;animation-delay:${(i*.03).toFixed(2)}s`;$('hub').append(m);setTimeout(()=>m.remove(),1600)}
}
var amDrachen=e=>DRACHE&&Math.hypot(e.clientX-DRACHE[0],e.clientY-DRACHE[1])<46;
function geheimStart(){
  $('hub').addEventListener('mousedown',e=>{if(amDrachen(e)||e.target.closest&&e.target.closest('[data-e]'))e.preventDefault()},true);
  $('hub').addEventListener('click',e=>{
    if(amDrachen(e)){e.stopPropagation();return geheim('drache',5,e.clientX,e.clientY+64,'Der Drache niest!')}
    const g=e.target.closest&&e.target.closest('[data-e]');if(!g)return;e.stopPropagation();
    const k=g.dataset.e;if(k==='mond')geheim(k,3,e.clientX,e.clientY+30,'Der Mond zwinkert!');if(k==='sonne')geheim(k,3,e.clientX,e.clientY+30,'Die Sonne kichert!');if(k==='katze')geheim(k,3,e.clientX,e.clientY-20,'Schnurr!');
  },true);
}
