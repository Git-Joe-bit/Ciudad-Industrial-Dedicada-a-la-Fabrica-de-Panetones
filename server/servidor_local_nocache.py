"""Local no-cache HTTP static server for Ciudad Panetonera Alpina."""

import argparse
import functools
import http.server
import os
import sys
import time
import webbrowser


class NoCacheHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Serve project files with strict no-cache headers so edits always appear immediately."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
        ".m4a": "audio/mp4",
        ".mp3": "audio/mpeg",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class DualStackThreadingHTTPServer(http.server.ThreadingHTTPServer):
    """Bind cleanly on IPv6 dual-stack (or IPv4 fallback) with immediate port reuse."""

    allow_reuse_address = True

    def __init__(self, server_address, RequestHandlerClass):
        try:
            import socket
            self.address_family = socket.AF_INET6
            super().__init__(server_address, RequestHandlerClass, bind_and_activate=False)
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
            self.server_bind()
            self.server_activate()
        except OSError:
            import socket
            self.address_family = socket.AF_INET
            super().__init__(("0.0.0.0", server_address[1]), RequestHandlerClass)


def main():
    parser = argparse.ArgumentParser(description="Servidor local sin caché para Ciudad Panetonera Alpina")
    parser.add_argument("--port", type=int, default=8055, help="Puerto TCP (por defecto 8055)")
    parser.add_argument("--open", action="store_true", help="Abrir el navegador automáticamente cuando el servidor esté listo")
    args = parser.parse_args()

    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root_dir)

    handler = functools.partial(NoCacheHTTPRequestHandler, directory=root_dir)
    try:
        server = DualStackThreadingHTTPServer(("::", args.port), handler)
    except OSError as exc:
        print(f"ERROR: No se pudo iniciar en el puerto {args.port}: {exc}", file=sys.stderr)
        sys.exit(1)

    url = f"http://localhost:{args.port}/index.html?v={int(time.time())}"
    print(f"Servidor activo sin cache en: http://localhost:{args.port}/")
    print(f"Carpeta servida: {root_dir}")
    sys.stdout.flush()

    if args.open:
        print(f"Abriendo navegador en: {url}")
        sys.stdout.flush()
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
