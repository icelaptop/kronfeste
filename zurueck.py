"""Notfall-Rollback: alten Spielcode unter neuer Versionsnummer bereitstellen.
Aufruf: python3 zurueck.py 1.14.2 1.15.1   danach prüfen, einchecken und hochladen."""
import re, subprocess, sys
marke, neu = sys.argv[1].lstrip('v'), sys.argv[2]
z = lambda v: tuple(int(x) for x in v.lstrip('v').split('.'))
jetzt = re.search(r"KF_VERSION = '([\d.]+)'", open('quelle/version.js').read()).group(1)
if z(marke) < (1, 14, 2): sys.exit('Älter als 1.14.2 geht nicht: diese Fassungen können zurückgesetzte Spielstände nicht speichern.')
if z(neu) <= z(jetzt): sys.exit(f'Die neue Nummer muss höher sein als {jetzt}, sonst erfahren offene Spiele nichts davon.')
if subprocess.run(['git', 'status', '--porcelain'], capture_output=True, text=True).stdout.strip(): sys.exit('Es gibt nicht eingecheckte Änderungen.')
# Den Stand der Version über den Text des Commits finden
log = subprocess.run(['git', 'log', '--format=%H %s'], capture_output=True, text=True, check=True).stdout.splitlines()
stand = next((z.split()[0] for z in log if f' Version {marke}:' in z), None)
if not stand: sys.exit(f'Version {marke} nicht gefunden.')
subprocess.run(['git', 'checkout', stand, '--', 'quelle', 'bauen.py'], check=True)
open('quelle/version.js', 'w').write("/* Bei jeder Veröffentlichung hochzählen. KF_MIN ist die älteste Fassung, mit der noch gespielt werden darf. */\n" f"window.KF_VERSION = '{neu}'; window.KF_MIN = '{neu}';\n")
v = open('quelle/verlauf.js').read()
open('quelle/verlauf.js', 'w').write(v.replace('var VERLAUF=[\n', f"var VERLAUF=[\n  ['{neu}','Technische Verbesserungen',['Verbesserungen im Hintergrund. Am Spiel selbst ändert sich nichts.']],\n", 1))
subprocess.run([sys.executable, 'bauen.py'], check=True)
print(f'Code von {marke} liegt als Version {neu} bereit.')
