/* Was ist neu? Neueste Fassung zuerst, nur was Spieler bemerken. Danach das Datum (Wiener Zeit), 1 am Ende: kein Hinweisfenster */
var VERLAUF=[
  ['1.20.10','Großer Burgputz',['Die Einstellungen haben jetzt richtige Schalter. „Effekte“ heißt „Geräusche“, denn das Feuerwerk hat sich beschwert, es sei auch einer.','Aus „Fehler melden“ wird „Feedback senden“. Lob, Ideen und Fehler sind gleich willkommen, Lob wird gerahmt.','Die Landkarte zeigt dein ganzes Gold pro Stunde samt Goldmine und ist aufgeräumt. Palmen, Felsen und Kristalle stehen sich nicht mehr auf den Füßen.','Im Profil öffnet sich jedes Formular direkt bei seinem Knopf, und „Konto löschen“ steht ganz unten.','„Willkommen zurück“ begrüßt dich erst nach 10 Minuten. Wer nur kurz Tee holt, findet sein Gold einfach im Beutel.'],'1.1.2027'],
  ['1.20.9','Kleingedrucktes, groß geputzt',['Der Datenschutztext sagt jetzt noch genauer, was bei einer Fehlermeldung mitgeschickt wird. Der Burgschreiber hat dafür extra seine Brille aufgesetzt.','Im Maschinenraum wurde aufgeräumt. Gefunden haben wir zwei Schrauben, einen Zahnbürstenkopf und das gute Besteck.'],'1.1.2027',1],
  ['1.20.8','Die Burg ist wieder da',['Der Hofschreiber hat beim Eintragen der Daten versehentlich die ganze Burg ausradiert. Sie steht wieder, und er schreibt jetzt mit Bleistift.'],'1.1.2027',1],
  ['1.20.7','Der Hofschreiber hat einen Kalender',['Ab sofort steht rechts oben, wann etwas neu dazugekommen ist. Vorher hieß es im Archiv nur „neulich“.','Im Maschinenraum der Burg haben wir eine Tür beschriftet, vor der selbst der König ratlos stand.'],'1.1.2027',1],
  ['1.20.6','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'1.1.2027'],
  ['1.20.5','Ausbauhinweis beim Schießstand',['Der gelbe Pfeil beim Schießstand ist wieder ganz zu sehen. Vorher hat ihn die Arena halb verdeckt.'],'1.1.2027'],
  ['1.20.4','Mehr Kontrolle über dein Konto',['Im Profil kannst du deinen Nickname ändern, einmal in 30 Tagen. Spielstand, Rekorde und Erfolge bleiben dir.','Mit „Meine Daten herunterladen“ bekommst du alles, was zu deinem Konto gespeichert ist, als Datei.','Der Datenschutztext ist ergänzt.'],'31.12.2026'],
  ['1.20.3','Restzeit und Auto für die Heldenkraft',['Der Knopf der Heldenkraft zählt jetzt herunter und leuchtet auf, sobald sie wieder bereit ist.','Bei Angriffen auf Gebiete kannst du „Auto“ einschalten, dann löst dein Held sie selbst aus. In Belagerung und Arena entscheidest weiterhin du.','Die Zahl deiner Soldaten steht jetzt über dem Trupp und wird nicht mehr verdeckt.'],'31.12.2026'],
  ['1.20.2','Erfolge besser erkennbar',['Ganz oben siehst du jetzt, welche drei Abzeichen auf deiner Spielerkarte stehen. In der Liste sind sie golden hinterlegt.','Bei geschafften Erfolgen steht, wann du sie geholt hast.'],'31.12.2026'],
  ['1.20.1','Technische Verbesserungen',['Verbesserungen im Hintergrund.','Die Spielerkarte lässt sich auch auf kleinen Handys wieder ohne Scrollen schließen.'],'31.12.2026'],
  ['1.20.0','Erfolge und Statistik',['Sammle 24 Erfolge und bekomm für jeden einmalig Gold. Was du schon geschafft hast, zählt sofort mit.','In deinem Profil siehst du jetzt auch deine Statistik, zum Beispiel besiegte Gegner und deine Siegquote. Gezählt wird ab diesem Update.','Wähl bis zu drei Abzeichen für deine Spielerkarte. Dort stehen jetzt auch deine Tagessiege.'],'31.12.2026'],
  ['1.19.0','Die Arena',['Vor deiner Burg steht jetzt eine Arena. Dort findest du Wochenprüfung, Tagesschlacht und Duelle an einem Ort, das Schild „Heute“ gibt es nicht mehr.','Eine goldene Zahl an der Arena zeigt dir, wenn eine neue Wochenprüfung läuft oder ein Freund dein Duell gespielt hat.','Den Turm des Tages findest du jetzt im Heldenturm.'],'31.12.2026'],
  ['1.18.0','Freunde herausfordern',['Leg eine Zeit vor und schick deinem Freund den Link. Ihr kämpft mit derselben Burg, demselben Helden und derselben Regel.','Dein Freund kann sofort antreten, auch ohne Konto. In der Burg erfährst du, wie es ausgegangen ist.','Du findest die Duelle am Schild „Heute“ bei deiner Burg. Gewonnene Duelle stehen auf der Spielerkarte.'],'31.12.2026'],
  ['1.17.1','Wochenprüfung aus dem Highscore',['Startest du die Wochenprüfung im Highscore, siehst du jetzt gleich das Spiel. Vorher blieb der Highscore davor liegen.'],'31.12.2026'],
  ['1.17.0','Wochenprüfung',['Alle kämpfen mit derselben Burg und demselben Helden, jede Woche unter einer anderen Regel. Deine Ausbauten zählen nicht, nur dein Können.','Du hast bis Sonntag um Mitternacht beliebig viele Versuche. Wer gewinnt, trägt in der nächsten Woche eine Krone im Highscore.','Du findest sie im Highscore und am Schild „Heute“ bei deiner Burg.'],'31.12.2026'],
  ['1.16.2','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'31.12.2026'],
  ['1.16.1','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'31.12.2026'],
  ['1.16.0','Sechs neue Bögen',['Ab Stufe 8 warten neue Bögen mit eigenen Kräften: Frost, Sturm, Schatten, Sonne, Kometen und zuletzt der Götterbogen.','Nach dem Götterbogen sammelst du Sterne für deinen Bogen.','Als App am Homescreen wird der Name des Bogens nicht mehr von der Bildschirmecke abgeschnitten.'],'31.12.2026'],
  ['1.15.0','Spielerkarten und neue Ränge',['Tippe im Highscore auf einen Namen und vergleiche dich mit anderen Spielern. Der bessere Wert ist golden.','Vier neue Ränge mit eigenem Porträt: Sagenheld, Drachenfürst, Sternenkönig und Ewiger Kaiser.','Im Highscore siehst du den Rang jedes Spielers als kleines Porträt.','Am Computer kannst du bei der Anmeldung sofort lostippen.'],'31.12.2026'],
  ['1.14.4','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'31.12.2026'],
  ['1.14.3','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'31.12.2026'],
  ['1.14.2','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.'],'31.12.2026'],
  ['1.14.1','Faires Gold',['Der Server prüft jetzt auch dein Gold. Beim normalen Spielen merkst du davon nichts.'],'31.12.2026'],
  ['1.14.0','Neue Adresse',['Kronfeste ist jetzt unter kronfeste.vui.cool zu Hause. Die alte Adresse leitet dich automatisch weiter, dein Spielstand kommt mit.'],'31.12.2026'],
  ['1.13.1','Neujahrsdrache',['Bis zum 2. Jänner zieht ein Drache über der Burg seine Runden, mit einem Gruß im Schlepptau.'],'31.12.2026'],
  ['1.12.1','Unsichtbare Figuren behoben',['Nach einer längeren Pause konnten Fässer, Soldaten und Gegner unsichtbar sein. Das ist behoben, danke für die Meldung!'],'31.12.2026'],
  ['1.12.0','Silvester auf der Kronfeste',['Vom 31. Dezember bis zum 2. Jänner steigt über Burg und Schlachtfeld ein Feuerwerk auf. In den Einstellungen und in der Pause kannst du es an diesen Tagen abschalten.'],'30.12.2026'],
  ['1.11.0','Heldenturm leichter zu verstehen',['Im Heldenturm zeigen Türen, wohin du gehen kannst, und dein Held läuft sichtbar zum nächsten Raum.','Konto löschen fragt jetzt zweimal nach, damit nichts aus Versehen verloren geht.'],'30.12.2026'],
  ['1.10.0','Besserer Einstieg',['Nach einer Niederlage siehst du, welches Gebäude dir gerade am meisten hilft.','Neue Spieler werden nach dem ersten Sieg durch den Burgausbau geführt und bekommen kurze Hinweise, sobald etwas Neues wichtig wird.','Die Einführung lässt sich in den Einstellungen wiederholen.'],'30.12.2026'],
  ['1.9.0','Heldenturm und Tagesaufgaben',['Neues Minispiel Heldenturm: Räume in kluger Reihenfolge erobern, bis dein Held stärker ist als der Boss. Es gibt endlos viele Türme.','Turm des Tages und Tagesschlacht: Alle spielen unter denselben Bedingungen, mit eigenen Ranglisten.','Dieser Versionsverlauf. Du findest ihn jederzeit in den Einstellungen.'],'30.12.2026'],
  ['1.8.0','Neue Gebiete 21 bis 40',['20 Gebiete mit Kristallhöhle und Meeresküste, dazu Kristalldrache und Riesenkrake.','Ab Gebiet 21 wird es schwieriger, und es gelten zwei Sonderregeln zugleich.','Neuer Held Orik ab Burg Stufe 8.','Drei neue Ränge: Drachenreiter, Sturmkaiser und Unsterblicher.'],'30.12.2026'],
  ['1.7.0','Porträts und Ränge',['Dein Profilbild wächst mit deinem Ruhm, vom Bauern bis zur Legende.','Jedes Gebiet und jeder Stern bringt 1 Ruhm.'],'30.12.2026'],
  ['1.6.2','Sonderregeln besser erklärt',['Die Sonderregel steht während der ganzen Schlacht oben, der Wind ist beschriftet.'],'30.12.2026'],
  ['1.6.1','Profil und Teilen',['Eigenes Profil neben den Einstellungen.','Belagerungsergebnisse lassen sich als Bild mit Text teilen.'],'30.12.2026'],
  ['1.6.0','Mehr Abwechslung',['Gebiete 11 bis 20 mit Wüste, Geisterwald, zwei neuen Bossen und Sonderregeln.','Geführte erste Schlacht für neue Spieler.','Musik für Burg und Kampf, getrennt abschaltbar.','Fehler direkt im Spiel melden.'],'30.12.2026'],
  ['1.5.0','Sterne im Highscore',['Der Highscore zeigt die Summe deiner Sterne.','Trefferzähler im Angriff.'],'30.12.2026'],
  ['1.4.1','Stoppuhr',['Im Angriff siehst du, wie nah du an den 64 Sekunden bist.'],'30.12.2026'],
  ['1.4.0','Als Gast spielen',['Sofort losspielen ohne Konto. Beim Registrieren wird der Spielstand übernommen.'],'30.12.2026'],
  ['1.3.0','Wochenwertung',['Eigene Rangliste für jede Woche.','Wiederherstellungscode für ein vergessenes Passwort.','Hinweis, sobald es eine neue Version gibt.'],'30.12.2026'],
  ['1.0.0','Kronfeste geht online',['Burg ausbauen, Gebiete erobern, Belagerung überstehen.','Konto mit Nickname, Spielstand auf allen Geräten und Highscore.','Drei Helden, Landkarte mit Sternen und Tagesaufgaben.'],'30.12.2026']
];
var VK='kronfeste_version',alt3=(a,b)=>{a=a.split('.').map(Number);b=b.split('.').map(Number);for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]<b[i];return false};
function verlaufZeigen(){
  const L=document.getElementById('vliste');L.textContent='';
  for(const [v,t,p,am] of VERLAUF){const s=document.createElement('section'),h=document.createElement('h3'),k=document.createElement('small'),u=document.createElement('ul');const d=document.createElement('time');d.textContent=am;k.append('Version '+v,d);h.textContent=t;for(const x of p){const l=document.createElement('li');l.textContent=x;u.append(l)}s.append(k,h,u);L.append(s)}
  document.getElementById('verlauf').hidden=false;document.getElementById('verlauf').scrollTop=0;
}
/* Einmal nach dem Laden einer neuen Fassung zeigen, was dazugekommen ist. Neue Spieler sehen das nicht. */
function neuigkeit(){
  let v=null;try{v=localStorage.getItem(VK);localStorage.setItem(VK,KF_VERSION)}catch(e){return false}
  if(v===KF_VERSION||(!v&&S.L<2))return false;
  const n=VERLAUF.filter(x=>alt3(v||'1.8.0',x[0])&&!x[4]&&x[1]!=='Technische Verbesserungen');if(!n.length)return false;
  card('Neu in Version '+KF_VERSION,n[0][2][0]+(n.length>1?' Außerdem neu: '+n.slice(1,4).map(x=>x[1]).join(', ')+'.':''),[['Alles klar',shut,M],['Alle Änderungen ansehen',()=>{shut();verlaufZeigen()}]]);return true;
}
