"""Captura quadros do film.html no Chrome headless (Playwright).
uso: python capturar.py stills t1 t2 ...  -> stills/t.jpg   ·   python capturar.py chunk t0 t1 saida.mp4
"""
import sys, base64, subprocess, time, os, threading, http.server, functools, socketserver
from playwright.sync_api import sync_playwright

import pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent)
PORT = 8765

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), h) as httpd:
        httpd.serve_forever()

threading.Thread(target=serve, daemon=True).start()
time.sleep(0.5)

mode = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(args=[
        "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-vsync"])
    pg = b.new_page(viewport={"width": 1920, "height": 1080})
    logs = []
    pg.on("console", lambda m: logs.append(m.text))
    pg.on("pageerror", lambda e: logs.append("ERR " + str(e)))
    pg.goto(f"http://127.0.0.1:{PORT}/film.html")
    pg.wait_for_function("window.READY === true", timeout=180000)
    if os.environ.get("NOCAP"): pg.evaluate("window.NOCAP = true")
    if mode == "stills":
        os.makedirs(f"{ROOT}/stills", exist_ok=True)
        for ts in sys.argv[2:]:
            t0 = time.time()
            d = pg.evaluate(f"renderFrame({float(ts)})")
            open(f"{ROOT}/stills/{ts}.jpg", "wb").write(base64.b64decode(d.split(",")[1]))
            print(ts, round(time.time() - t0, 2), "s", flush=True)
    else:
        t0, t1, outp = float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
        tmp = outp.replace(".mp4", ".part.mp4")
        ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "-",
                               "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
        f0, f1 = round(t0 * 30), round(t1 * 30)
        st = time.time()
        for f in range(f0, f1):
            d = pg.evaluate(f"renderFrame({f / 30:.5f})")
            ff.stdin.write(base64.b64decode(d.split(",")[1]))
            if (f - f0) % 60 == 0:
                print(f"{outp} frame {f}/{f1} {time.time() - st:.0f}s", flush=True)
        ff.stdin.close()
        if ff.wait() == 0:
            os.replace(tmp, outp)
            print("done", outp, round(time.time() - st), "s", flush=True)
    for l in logs[:20]:
        print("LOG", l)
    b.close()
