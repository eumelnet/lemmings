from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.split('?')[0] == '/data/lemmings.zip':
            return str(ROOT / 'data/lemmings.zip')
        return super().translate_path(path)


if __name__ == '__main__':
    port = int(os.getenv('PORT', 8085))
    with ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=ROOT / 'dist')) as server:
        print(f'Lemmings: http://127.0.0.1:{port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
