"""Le musée avec Pli, pour le développement et les tests.
Pli est dans index.html depuis le 4 décembre : ce serveur ajoute seulement ?v=<date> à ses scripts (pas de vieux
pli.js en cache) ; il les injecte avant </body> s'ils n'y sont pas.
Le musée seul : ajouter ?pli=0 à l'adresse.
Usage : python pli/serve.py [port]   (8766 par défaut)"""
import http.server, pathlib, re, sys, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCRIPTS = ('pli/pli.js', 'pli/musee/contexte.js', 'pli/musee/regles.js', 'pli/musee/hote.js')


def tags():   # ?v=<date du fichier> : le navigateur recharge un script dès qu'il a changé (pas de vieux pli.js en cache)
    return ''.join(f'<script defer src="{s}?v={int((ROOT / s).stat().st_mtime)}"></script>' for s in SCRIPTS)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        url = urllib.parse.urlsplit(self.path)
        if url.path in ('/', '/index.html'):
            page = (ROOT / 'index.html').read_text(encoding='utf-8')
            if 'pli=0' in url.query.split('&'):   # le musée seul : on retire Pli de la page
                for sc in SCRIPTS:
                    page = re.sub(r'<script defer src="' + re.escape(sc) + r'"></script>\r?\n?', '', page)
                body = page.encode('utf-8')
            elif 'src="pli/pli.js"' in page:   # Pli est déjà dans index.html : on ajoute seulement ?v=<date> (pas de vieux pli.js en cache)
                for sc in SCRIPTS:
                    page = page.replace(f'src="{sc}"', f'src="{sc}?v={int((ROOT / sc).stat().st_mtime)}"')
                body = page.encode('utf-8')
            else:
                body = page.replace('</body>', tags() + '\n</body>', 1).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128   # comme tools/serve.py : la page demande une trentaine de fichiers d'un coup
    daemon_threads = True


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
with Server(('127.0.0.1', port), Handler) as s:
    print(f'http://127.0.0.1:{port}/   (musée seul : http://127.0.0.1:{port}/?pli=0)', flush=True)
    s.serve_forever()
