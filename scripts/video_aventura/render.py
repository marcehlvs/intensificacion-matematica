"""Render del video «Modo aventura».
Uso (desde la raíz del repo):
  python3 scripts/video_aventura/render.py control            -> cuadros de control en salida_video/
  python3 scripts/video_aventura/render.py video 0 600        -> tramo de cuadros [0, 600)
"""
import base64, pathlib, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
OUT = RAIZ / 'salida_video'
URL = 'http://localhost:5199/scripts/video_aventura/index.html'

def main():
    OUT.mkdir(exist_ok=True)
    srv = subprocess.Popen(['npx', 'vite', '--base', '/', '--port', '5199', '--strictPort'], cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(80):
            try:
                urllib.request.urlopen(URL); break
            except Exception:
                time.sleep(0.25)
        with sync_playwright() as p:
            nav = p.chromium.launch()
            pag = nav.new_page(viewport={'width': 1920, 'height': 1080})
            errores = []
            pag.on('pageerror', lambda e: errores.append(str(e)))
            pag.goto(URL)
            try:
                pag.wait_for_function('window.listo === true', timeout=90000)
            except Exception:
                raise SystemExit('No cargó: ' + '; '.join(errores))
            if sys.argv[1] == 'control':
                for s in [float(x) for x in sys.argv[2:]] or [0, 8, 14, 20, 27, 35, 43, 50, 58]:
                    b = pag.evaluate('n => window.cuadro(n)', round(s * 30))
                    (OUT / f'control_{s:05.1f}.jpg').write_bytes(base64.b64decode(b))
            else:
                a, z = int(sys.argv[2]), int(sys.argv[3])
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
