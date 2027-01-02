/* ---------- Tag und Nacht ---------- nach dem echten Sonnenstand. Der ungefähre Ort ergibt sich aus der Zeitzone des Geräts, die nur hier gelesen wird. Ohne bekannte Zone gilt Graz */
var ZONEN='Abidjan:5,-4 Accra:6,0 Adak:52,-177 Addis_Ababa:9,39 Adelaide:-35,139 Aden:13,45 Algiers:37,3 Almaty:43,77 Amman:32,36 Amsterdam:52,5 Anadyr:65,177 Anchorage:61,-150 Andorra:42,2 Anguilla:18,-63 Antananarivo:-19,48 Antigua:17,-62 Apia:-14,-172 Aqtau:45,50 Aqtobe:50,57 Araguaina:-7,-48 Aruba:12,-70 Ashgabat:38,58 Asmara:15,39 Astrakhan:46,48 Asuncion:-25,-58 Athens:38,24 Atikokan:49,-92 Atyrau:47,52 Auckland:-37,175 Azores:38,-26 Baghdad:33,44 Bahia:-13,-39 Bahia_Banderas:21,-105 Bahrain:26,51 Baku:40,50 Bamako:13,-8 Bangkok:14,101 Bangui:4,19 Banjul:13,-17 Barbados:13,-60 Barnaul:53,84 Beirut:34,36 Belem:-1,-48 Belgrade:45,20 Belize:18,-88 Berlin:52,13 Bermuda:32,-65 Beulah:47,-102 Bishkek:43,75 Bissau:12,-16 Blanc-Sablon:51,-57 Blantyre:-16,35 Boa_Vista:3,-61 Bogota:5,-74 Boise:44,-116 Bougainville:-6,156 Bratislava:48,17 Brazzaville:-4,15 Brisbane:-27,153 Broken_Hill:-32,141 Brunei:5,115 Brussels:51,4 Bucharest:44,26 Budapest:48,19 Buenos_Aires:-35,-58 Bujumbura:-3,29 Busingen:48,9 Cairo:30,31 Calcutta:23,88 Cambridge_Bay:69,-105 Campo_Grande:-20,-55 Canary:28,-15 Cancun:21,-87 Cape_Verde:15,-24 Caracas:10,-67 Casablanca:34,-8 Casey:-66,111 Catamarca:-28,-66 Cayenne:5,-52 Cayman:19,-81 Center:47,-101 Ceuta:36,-5 Chagos:-7,72 Chatham:-44,-177 Chicago:42,-88 Chihuahua:29,-106 Chisinau:47,29 Chita:52,113 Christmas:-10,106 Chuuk:7,152 Ciudad_Juarez:32,-106 Cocos:-12,97 Colombo:7,80 Comoro:-12,43 Conakry:10,-14 Copenhagen:56,13 Cordoba:-31,-64 Costa_Rica:10,-84 Coyhaique:-46,-72 Creston:49,-117 Cuiaba:-16,-56 Curacao:12,-69 Dakar:15,-17 Damascus:34,36 Danmarkshavn:77,-19 Dar_es_Salaam:-7,39 Darwin:-12,131 Davis:-69,78 Dawson:64,-139 Dawson_Creek:56,-120 Denver:40,-105 Detroit:42,-83 Dhaka:24,90 Dili:-9,126 Djibouti:12,43 Dominica:15,-61 Douala:4,10 Dubai:25,55 Dublin:53,-6 DumontDUrville:-67,140 Dushanbe:39,69 Easter:-27,-109 Edmonton:54,-113 Efate:-18,168 Eirunepe:-7,-70 El_Aaiun:27,-13 El_Salvador:14,-89 Eucla:-32,129 Fakaofo:-9,-171 Famagusta:35,34 Faroe:62,-7 Fiji:-18,178 Fort_Nelson:59,-123 Fortaleza:-4,-38 Freetown:8,-13 Funafuti:-9,179 Gaborone:-25,26 Galapagos:-1,-90 Gambier:-23,-135 Gaza:32,34 Gibraltar:36,-5 Glace_Bay:46,-60 Godthab:64,-52 Goose_Bay:53,-60 Grand_Turk:21,-71 Grenada:12,-62 Guadalcanal:-10,160 Guadeloupe:16,-62 Guam:13,145 Guatemala:15,-91 Guayaquil:-2,-80 Guernsey:49,-3 Guyana:7,-58 Halifax:45,-64 Harare:-18,31 Havana:23,-82 Hebron:32,35 Helsinki:60,25 Hermosillo:29,-111 Ho_Chi_Minh:11,107 Hobart:-43,147 Hong_Kong:22,114 Honolulu:21,-158 Hovd:48,92 Indianapolis:40,-86 Inuvik:68,-134 Iqaluit:64,-68 Irkutsk:52,104 Isle_of_Man:54,-4 Istanbul:41,29 Jakarta:-6,107 Jamaica:18,-77 Jayapura:-3,141 Jersey:49,-2 Jerusalem:32,35 Johannesburg:-26,28 Juba:5,32 Jujuy:-24,-65 Juneau:58,-134 Kabul:35,69 Kaliningrad:55,20 Kamchatka:53,159 Kampala:0,32 Kanton:-3,-172 Karachi:25,67 Kathmandu:28,85 Katmandu:28,85 Kerguelen:-49,70 Khandyga:63,136 Khartoum:16,33 Kiev:50,31 Kigali:-2,30 Kinshasa:-4,15 Kiritimati:2,-157 Kirov:59,50 Knox:41,-87 Kolkata:23,88 Kosrae:5,163 Kralendijk:12,-68 Krasnoyarsk:56,93 Kuala_Lumpur:3,102 Kuching:2,110 Kuwait:29,48 Kwajalein:9,167 Kyiv:50,31 La_Paz:-16,-68 La_Rioja:-29,-67 Lagos:6,3 Libreville:0,9 Lima:-12,-77 Lindeman:-20,149 Lisbon:39,-9 Ljubljana:46,15 Lome:6,1 London:52,0 Longyearbyen:78,16 Lord_Howe:-32,159 Los_Angeles:34,-118 Louisville:38,-86 Lower_Princes:18,-63 Luanda:-9,13 Lubumbashi:-12,27 Lusaka:-15,28 Luxembourg:50,6 Macau:22,114 Maceio:-10,-36 Macquarie:-54,159 Madeira:33,-17 Madrid:40,-4 Magadan:60,151 Mahe:-5,55 Majuro:7,171 Makassar:-5,119 Malabo:4,9 Maldives:4,74 Malta:36,15 Managua:12,-86 Manaus:-3,-60 Manila:15,121 Maputo:-26,33 Marengo:38,-86 Mariehamn:60,20 Marigot:18,-63 Marquesas:-9,-140 Martinique:15,-61 Maseru:-29,28 Matamoros:26,-98 Mauritius:-20,58 Mawson:-68,63 Mayotte:-13,45 Mazatlan:23,-106 Mbabane:-26,31 McMurdo:-78,167 Melbourne:-38,145 Mendoza:-33,-69 Menominee:45,-88 Merida:21,-90 Metlakatla:55,-132 Mexico_City:19,-99 Midway:28,-177 Minsk:54,28 Miquelon:47,-56 Mogadishu:2,45 Monaco:44,7 Moncton:46,-65 Monrovia:6,-11 Monterrey:26,-100 Montevideo:-35,-56 Monticello:37,-85 Montserrat:17,-62 Moscow:56,38 Muscat:24,59 Nairobi:-1,37 Nassau:25,-77 Nauru:-1,167 Ndjamena:12,15 New_Salem:47,-101 New_York:41,-74 Niamey:14,2 Nicosia:35,33 Niue:-19,-170 Nome:64,-165 Norfolk:-29,168 Noronha:-4,-32 Nouakchott:18,-16 Noumea:-22,166 Novokuznetsk:54,87 Novosibirsk:55,83 Nuuk:64,-52 Ojinaga:30,-104 Omsk:55,73 Oral:51,51 Oslo:60,11 Ouagadougou:12,-2 Pago_Pago:-14,-171 Palau:7,134 Palmer:-65,-64 Panama:9,-80 Paramaribo:6,-55 Paris:49,2 Perth:-32,116 Petersburg:38,-87 Phnom_Penh:12,105 Phoenix:33,-112 Pitcairn:-25,-130 Podgorica:42,19 Pohnpei:7,158 Pontianak:0,109 Port-au-Prince:19,-72 Port_Moresby:-10,147 Port_of_Spain:11,-62 Porto-Novo:6,3 Porto_Velho:-9,-64 Prague:50,14 Puerto_Rico:18,-66 Punta_Arenas:-53,-71 Pyongyang:39,126 Qatar:25,52 Qostanay:53,64 Qyzylorda:45,65 Rangoon:17,96 Rankin_Inlet:63,-92 Rarotonga:-21,-160 Recife:-8,-35 Regina:50,-105 Resolute:75,-95 Reunion:-21,55 Reykjavik:64,-22 Riga:57,24 Rio_Branco:-10,-68 Rio_Gallegos:-52,-69 Riyadh:25,47 Rome:42,12 Rothera:-68,-68 Saigon:11,107 Saipan:15,146 Sakhalin:47,143 Salta:-25,-65 Samara:53,50 Samarkand:40,67 San_Juan:-32,-69 San_Luis:-33,-66 San_Marino:44,12 Santarem:-2,-55 Santiago:-33,-71 Santo_Domingo:18,-70 Sao_Paulo:-24,-47 Sao_Tome:0,7 Sarajevo:44,18 Saratov:52,46 Scoresbysund:70,-22 Seoul:38,127 Shanghai:31,121 Simferopol:45,34 Singapore:1,104 Sitka:57,-135 Skopje:42,21 Sofia:43,23 South_Georgia:-54,-37 Srednekolymsk:67,154 St_Barthelemy:18,-63 St_Helena:-16,-6 St_Johns:48,-53 St_Kitts:17,-63 St_Lucia:14,-61 St_Thomas:18,-65 St_Vincent:13,-61 Stanley:-52,-58 Stockholm:59,18 Swift_Current:50,-108 Sydney:-34,151 Syowa:-69,40 Tahiti:-18,-150 Taipei:25,122 Tallinn:59,25 Tarawa:1,173 Tashkent:41,69 Tbilisi:42,45 Tegucigalpa:14,-87 Tehran:36,51 Tell_City:38,-87 Thimphu:27,90 Thule:77,-69 Tijuana:33,-117 Tirane:41,20 Tokyo:36,140 Tomsk:56,85 Tongatapu:-21,-175 Toronto:44,-79 Tortola:18,-65 Tripoli:33,13 Troll:-72,3 Tucuman:-27,-65 Tunis:37,10 Ulaanbaatar:48,107 Ulyanovsk:54,48 Urumqi:44,88 Ushuaia:-55,-68 Ust-Nera:65,143 Vaduz:47,10 Vancouver:49,-123 Vatican:42,12 Vevay:39,-85 Vienna:47.07,15.44 Vientiane:18,103 Vilnius:55,25 Vincennes:39,-88 Vladivostok:43,132 Volgograd:49,44 Vostok:-78,107 Wake:19,167 Wallis:-13,-176 Warsaw:52,21 Whitehorse:61,-135 Winamac:41,-87 Windhoek:-23,17 Winnipeg:50,-97 Yakutat:60,-140 Yakutsk:62,130 Yangon:17,96 Yekaterinburg:57,61 Yerevan:40,44 Zagreb:46,16 Zurich:47,9',ORT={z:0,b:47.07,l:15.44};
function ort(){const n=Date.now();if(Math.abs(n-ORT.z)>6e4){let p=[47.07,15.44];try{const k=Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()+':',f=ZONEN.split(' ').find(x=>x.startsWith(k));if(f)p=f.slice(k.length).split(',').map(Number)}catch(e){}ORT={z:n,b:p[0],l:p[1]}}return ORT}
var RAD=Math.PI/180;
function sonne(ms=Date.now(),O=ort()){
  const d=ms/864e5-10957.5,g=(357.529+.98560028*d)*RAD,l=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,e=23.439*RAD,dek=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l));
  let w=((18.697374558+24.06570982441908*d)*15+O.l)*RAD-ra;w=Math.atan2(Math.sin(w),Math.cos(w));
  return{h:Math.asin(Math.sin(O.b*RAD)*Math.sin(dek)+Math.cos(O.b*RAD)*Math.cos(dek)*Math.cos(w))/RAD,w:w/RAD,tag:Math.acos(clamp(-Math.tan(O.b*RAD)*Math.tan(dek),-1,1))/RAD};
}
/* Höhe der Sonne, Himmel oben, Himmel unten, Wiese oben, Wiese unten, Berge hinten, Berge vorne, Farbton der Gebäude */
var PHASE=[[-14,'#0b1030','#3b427f','#34432f','#222f22','#3d3a66','#372c48',[.47,.49,.74]],[-6,'#2b2b63','#b5657f','#56603c','#36442a','#6d4a72','#5f3e4b',[.68,.62,.8]],[0,'#f28f6b','#ffd79a','#8a9a45','#5d7434','#cf7a7a','#b8653f',[1,.94,.9]],[6,'#8fc0dc','#ffe6b8','#90a448','#627b37','#a99ab8','#b27b4e',[1,1,.98]],[11,'#63b1e5','#d6effa','#93ab4a','#647f39','#96a8cb','#a9835a',[1,1,1]]];
var misch=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function himmel(){
  const s=S.tn===true?sonne():S.tn?{h:-20,w:130,tag:90}:{h:20,w:45,tag:90},h=fest()?-14:s.h;let i=0;while(i<PHASE.length-2&&h>PHASE[i+1][0])i++;
  const A=PHASE[i],B=PHASE[i+1],t=clamp((h-A[0])/(B[0]-A[0]),0,1),F=A.slice(1,7).map((f,j)=>misch(f,B[j+1],t));
  return{h,w:s.w,tag:s.tag,o:F[0],u:F[1],g1:F[2],g2:F[3],b1:F[4],b2:F[5],ton:A[7].map((v,j)=>v+(B[7][j]-v)*t),nacht:clamp(-h/8,0,1)};
}
/* Himmel, Sonne, Berge und Boden der acht Welten bei vollem Tageslicht. In der Dämmerung gelten die Farben aus WELT, nachts kommt das Dunkel dazu */
var WTAG=[
  {s:['#6fb6e4','#eaf3ec'],sun:'#fff0a8',m:['#a9a0bd','#c08a6a'],g:['#d69a4e','#8f4d36']},
  {s:['#63b0e8','#ecf7fc'],sun:'#fff6c8',m:['#b4d2e6','#92b6d2'],g:['#edf5f9','#9fc2da']},
  {s:['#86b4bd','#e2ebcb'],sun:'#fbf6c4',m:['#8fa796','#6f8a75'],g:['#83a05e','#435a40']},
  {s:['#a3949c','#f6cf9f'],sun:'#ffe08a',m:['#8d5c57','#6c4543'],g:['#ad5439','#57282b']},
  {s:['#5fb4ea','#fdf0cd'],sun:'#fff3a6',m:['#e2b378','#cd9458'],g:['#efcd86','#bd8243']},
  {s:['#8d9ad2','#e0e3f4'],sun:'#fffbe0',m:['#7f89bb','#6872a6'],g:['#7484b0','#3f4873']},
  {s:['#8ea6f4','#f6e0ff'],sun:'#fff6cf',m:['#a78edb','#8b71c6'],g:['#a088d8','#5e4799']},
  {s:['#55b4ec','#f5f8e2'],sun:'#fff3a6',m:['#62b0c6','#3d90ae'],g:['#4cbac6','#1f6585']}];
function weltFarben(){
  const V=WELT[TH],H=himmel(),N=fest()?1:H.nacht,D=clamp(H.h/6,0,1),A=WTAG[TH],z=(a,b)=>misch(a,b,D);
  return{N,s:[misch(z(V.s[0],A.s[0]),'#0b1030',N*.96),misch(z(V.s[1],A.s[1]),'#3b427f',N*.9)],sun:z(V.sun,A.sun),m:V.m.map((x,i)=>z(x,A.m[i])),g:V.g.map((x,i)=>z(x,A.g[i]))};
}
/* Färbt alle sechsstelligen Farben um. Was zwischen den Marken steht, bleibt hell: Schilder, Lichter, Flammen */
var hell=s=>'\u0001'+s+'\u0002';
function toenen(s,[r,g,b]){return s.split('\u0001').map((x,i)=>{const [a,c]=i?x.split('\u0002'):['',x];return a+c.replace(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})(?![0-9a-f])/gi,(_,p,q,u)=>'#'+[[p,r],[q,g],[u,b]].map(([v,k])=>Math.min(255,Math.round(parseInt(v,16)*k)).toString(16).padStart(2,'0')).join(''))}).join('')}
function gestirne(H){
  let o='';const n=H.nacht;
  if(n>.35){o+=`<g opacity="${((n-.35)/.65).toFixed(2)}">`;for(let i=0;i<46;i++){const a=(i*97)%101/101,b=(i*53)%47/47,r=.7+i%3*.45;o+=`<circle${i%4?'':' class="funkel" style="animation-delay:'+(i*.37%3).toFixed(1)+'s"'} cx="${(a*520-60).toFixed(0)}" cy="${(b*235-110).toFixed(0)}" r="${r}" fill="#fffbe6"/>`}o+='</g>'}
  const s=clamp(H.w/Math.max(H.tag,1),-1.05,1.05);
  if(H.h>-5&&!fest()){const x=200+s*165,y=150-Math.max(-.35,Math.cos(s*Math.PI/2))*115;o+=`<g data-e="sonne"><circle cx="${x}" cy="${y}" r="52" fill="#fff6d022"/><circle cx="${x}" cy="${y}" r="42" fill="#fff6d033"/><circle cx="${x}" cy="${y}" r="30" fill="${H.h>6?'#ffe98a':'#fff1c2'}"/></g>`}
  if(n>.5){const q=((H.w+360)%360-H.tag)/Math.max(360-2*H.tag,1),p=clamp(fest()?.28:q,.06,.94),x=40+p*300,y=92-Math.sin(p*Math.PI)*72;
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
  const t=new Date().getHours()%3,x=[150,246,314][t],y=[146,146,445-KATH()][t];
  const k=`<g data-e="katze" transform="translate(${x} ${y})"><rect x="-16" y="-24" width="34" height="30" fill="#0000"/><path class="schwanz" d="M7 -2q9 1 8 -9" fill="none" stroke="#2c2230" stroke-width="2.600" stroke-linecap="round"/><path d="M-6 0q-1 -11 6 -11q8 0 8 11Z" fill="#2c2230"/><path d="M-9 -9l0 -9l4 3h4l4 -3v9q-6 5 -12 0Z" fill="#2c2230"/>${hell('<circle cx="-5.500" cy="-11.500" r="1.200" fill="#ffe94d"/><circle cx="-.800" cy="-11.500" r="1.200" fill="#ffe94d"/>')}</g>`;
  let g='';if(H.nacht>.7)for(let i=0;i<9;i++)g+=`<circle class="gluh" style="animation-delay:${(i*.7).toFixed(1)}s" cx="${20+i*97%360}" cy="${330+i*53%170}" r="1.900" fill="#e8ff8a"/>`;
  return toenen(r+k,H.ton)+(calm?drachenSitz():'')+g;
}
/* ---------- Kleine Geheimnisse ---------- jedes bringt einmal am Tag etwas Gold */
var EIZ={};
function geheim(k,n,x,y,text){
  const z=EIZ[k]=EIZ[k]&&Date.now()-EIZ[k][1]<2500?[EIZ[k][0]+1,Date.now()]:[1,Date.now()];if(z[0]<n){snd('pop');return schweb(x,y,'')}
  EIZ[k]=null;klang(k);const h=wienHeute();if(S.ei.d!==h)S.ei={d:h,k:[]};if(S.ei.k.includes(k))return schweb(x,y,'Morgen wieder');
  const g=30+6*S.L;S.ei.k.push(k);S.gold+=g;save();schweb(x,y,text+' +'+num(g)+' Gold');neuesEi(k,x,y+34);$('gold').textContent=S.gold<1e6?num(S.gold):(Math.floor(S.gold/1e4)/100).toLocaleString('de-DE')+' Mio.';
}
/* Nur der erste Fund zählt für den Zähler im Profil */
function neuesEi(k,x,y,vorn){if(S.eg.includes(k))return;S.eg.push(k);save();setTimeout(()=>schweb(x,y,'Neues Easter Egg entdeckt!',vorn),900)}
function schweb(x,y,t,vorn){
  const e=document.createElement('div');e.className=t?'schweb':'schweb klein';e.textContent=t||'✦';e.style.top=Math.max(y,70)+'px';if(vorn){e.style.position='fixed';e.style.zIndex=99}(vorn?document.body:$('hub')).append(e);const b=e.offsetWidth/2+8;e.style.left=clamp(x,b,Math.max(b,innerWidth-b))+'px';setTimeout(()=>e.remove(),t?2200:600);
  if(t.includes('+'))for(let i=0;i<14;i++){const m=document.createElement('i');m.className='muenze';m.style.cssText=`left:${x}px;top:${y}px;--x:${Math.round(R(-90,90))}px;--y:${Math.round(R(90,230))}px;animation-delay:${(i*.03).toFixed(2)}s`;$('hub').append(m);setTimeout(()=>m.remove(),1600)}
}
/* Zielscheibe im Ausbaufenster des Schießstands: dreimal tippen, ohne Gold */
var ZIEL=[0,0];
function zielBild(l,pfeil){const x=l>1?2:-30;return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -50 120 60" width="240" height="120">${ART.sch(l)}`+(pfeil?`<g transform="translate(${x} -28)"><g>${calm?'':'<animateTransform attributeName="transform" type="translate" from="-90 34" to="0 0" dur=".15s" fill="freeze"/>'}<path d="M0 0L-25 9.500" stroke="#5a3426" stroke-width="2.600" stroke-linecap="round"/><path d="M-19 7.200l-9 -1.500 -5 5.500 8.500 1.300ZM-19 7.200l-4 8 -7.500 1 2.500 -6Z" fill="#a8ffe6" stroke="#3a1626" stroke-width=".8"/></g></g>`:'')+'</svg>')}
function zielTippen(e){
  if($('pic').dataset.ziel!=='1')return;const n=Date.now(),l=S.b.sch;ZIEL=n-ZIEL[1]<2500?[ZIEL[0]+1,n]:[1,n];
  if(ZIEL[0]<3){snd('pop');return schweb(e.clientX,e.clientY,'',1)}
  ZIEL=[0,0];klang('bull');$('pic').src=zielBild(l,1);const r=$('pic').getBoundingClientRect();schweb(r.left+r.width/2,r.top-4,'Bullseye!',1);neuesEi('bull',r.left+r.width/2,r.top+30,1);
}
var KATH=()=>58*(1+Math.min(S.b.mine-1,9)*.025);
var amDrachen=e=>DRACHE&&Math.hypot(e.clientX-DRACHE[0],e.clientY-DRACHE[1])<46;
function geheimStart(){
  $('pic').addEventListener('click',zielTippen);
  $('hub').addEventListener('mousedown',e=>{if(amDrachen(e)||e.target.closest&&e.target.closest('[data-e]'))e.preventDefault()},true);
  $('hub').addEventListener('click',e=>{
    if(amDrachen(e)){e.stopPropagation();return geheim('drache',5,e.clientX,e.clientY+64,'Der Drache niest!')}
    const g=e.target.closest&&e.target.closest('[data-e]');if(!g)return;e.stopPropagation();
    const k=g.dataset.e;if(k==='drache')geheim(k,5,e.clientX,e.clientY+50,'Der Drache niest!');if(k==='mond')geheim(k,3,e.clientX,e.clientY+30,'Der Mond zwinkert!');if(k==='sonne')geheim(k,3,e.clientX,e.clientY+30,'Die Sonne kichert!');if(k==='katze')geheim(k,3,e.clientX,e.clientY-20,'Schnurr!');
  },true);
}
