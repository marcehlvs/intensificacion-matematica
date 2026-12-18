"""Render de los videos de temas.
Uso (desde la raíz del repo; CHROMIUM=/ruta/al/chromium es opcional, por defecto usa el de Playwright):
  python3 scripts/video_temas/render.py <id> control [segundos...]   -> cuadros de control en salida_video/<id>/
  python3 scripts/video_temas/render.py <id> video <desde> <hasta>   -> tramo de cuadros [desde, hasta)
"""
import base64, os, pathlib, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ID = sys.argv[1]
OUT = RAIZ / 'salida_video' / ID
URL = f'http://localhost:5199/scripts/video_temas/index.html?video={ID}'

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    srv = subprocess.Popen(['npx', 'vite', '--base', '/', '--port', '5199', '--strictPort'], cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(120):
            try:
                urllib.request.urlopen(URL); break
            except Exception:
                time.sleep(0.25)
        with sync_playwright() as p:
            exe = os.environ.get('CHROMIUM')
            nav = p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--disable-gpu', '--single-process']) if exe else p.chromium.launch()
            pag = nav.new_page(viewport={'width': 1920, 'height': 1080})
            errores = []
            pag.on('pageerror', lambda e: errores.append(str(e)))
            pag.goto(URL)
            try:
                pag.wait_for_function('window.listo === true', timeout=120000, polling=500)
            except Exception:
                raise SystemExit('No cargó: ' + '; '.join(errores))
            if sys.argv[2] == 'control':
                dur = pag.evaluate('window.info.cuadros / window.info.fps')
                for s in sorted(float(x) for x in sys.argv[3:]):
                    b = pag.evaluate('n => window.cuadro(n)', min(round(s * 30), round(dur * 30) - 1))
                    (OUT / f'control_{s:05.1f}.jpg').write_bytes(base64.b64decode(b))
            else:
                a, z = int(sys.argv[3]), int(sys.argv[4])
                ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-i', '-',
                                       '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', str(OUT / f'tramo_{a:05d}.mp4')], stdin=subprocess.PIPE)
                for n in range(a, z):
                    ff.stdin.write(base64.b64decode(pag.evaluate('n => window.cuadro(n)', n)))
                ff.stdin.close(); ff.wait()
            if errores:
                print('ERRORES', errores[:3])
            nav.close()
    finally:
        srv.terminate()

main()
