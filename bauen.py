#!/usr/bin/env python3
"""Baut aus quelle/ die fertige Seite in public/.
Alle Skripte landen in index.html. So ist jede ausgelieferte Seite in sich vollständig,
auch wenn gerade eine neue Version veröffentlicht wird."""
import base64, hashlib, html, pathlib, re
Q, P = pathlib.Path(__file__).parent / 'quelle', pathlib.Path(__file__).parent / 'public'
seite, hashes = (Q / 'index.html').read_text('utf-8'), []

def einbetten(m):
    js = '\n'.join((Q / n).read_text('utf-8').rstrip() for n in re.findall(r'src="([^"]+)"', m.group(0))) + '\n'
    assert '</script' not in js.lower() and '<!--' not in js, 'Skript kann nicht eingebettet werden'
    hashes.append("'sha256-" + base64.b64encode(hashlib.sha256(js.encode()).digest()).decode() + "'")
    return '<script>' + js + '</script>'

seite = re.sub(r'(?:<script src="[^"]+"></script>)+', einbetten, seite)
assert 'src="' not in ''.join(re.findall(r'<script[^>]*>', seite)) and len(hashes) == 2
vw = re.sub(r'(?:<script src="[^"]+"></script>)+', einbetten, (Q / 'verwaltung.html').read_text('utf-8'))
(P / 'verwaltung.html').write_text(vw, 'utf-8')
konfig = (Q / 'config.js').read_text('utf-8')
feld = lambda k: re.search(k + r": '([^']*)'", konfig).group(1)
(P / 'index.html').write_text(seite, 'utf-8')
(P / 'version.js').write_text((Q / 'version.js').read_text('utf-8'), 'utf-8')
(P / 'recht.html').write_text((Q / 'recht.html').read_text('utf-8').replace('{{BETREIBER}}', html.escape(feld('betreiber') + '\n' + feld('mail'))), 'utf-8')
(P / '_headers').write_text((Q / '_headers').read_text('utf-8').replace('{{SKRIPT}}', ' '.join(hashes)), 'utf-8')
(P / '404.html').write_text('<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Nicht gefunden</title><p>Diese Seite gibt es nicht. <a href="/">Zur Kronfeste</a></p></html>\n', 'utf-8')
print('Version', re.search(r"KF_VERSION = '([\d.]+)'", (Q / 'version.js').read_text('utf-8')).group(1), 'gebaut')
