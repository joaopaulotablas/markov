"""Abre a apresentação no Chrome headless, tira uma captura de cada slide e lista erros de console.

Uso (na pasta apresentacao):  python capturar_slides.py        -> capturas/NN-id.jpg
Requer: pip install playwright && playwright install chromium
"""
import functools, http.server, pathlib, socketserver, threading, time
from playwright.sync_api import sync_playwright

AQUI = pathlib.Path(__file__).resolve().parent
PORTA = 8770


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def servir():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", PORTA), functools.partial(Silencioso, directory=str(AQUI))) as s:
        s.serve_forever()


threading.Thread(target=servir, daemon=True).start()
time.sleep(0.4)
(AQUI / "capturas").mkdir(exist_ok=True)
with sync_playwright() as p:
    nav = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = nav.new_page(viewport={"width": 1600, "height": 900})
    erros = []
    pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
    pg.goto(f"http://127.0.0.1:{PORTA}/index.html")
    pg.wait_for_timeout(2000)
    ids = pg.evaluate("DECK.deck.slides.map(s => s.id)")
    for k, sid in enumerate(ids, 1):
        pg.evaluate(f"DECK.goId('{sid}')")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=str(AQUI / "capturas" / f"{k:02d}-{sid}.jpg"), type="jpeg", quality=80)
    nav.close()
print(f"{len(ids)} slides capturados em capturas/;", "sem erros de console" if not erros else f"erros: {erros}")
