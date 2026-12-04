"""Empaqueta INSPECTOR para publicar.

Uso:  python herramientas/empaquetar.py
Crea en dist/:
  - inspector-web-<versión>.zip  -> para itch.io (juego HTML) y CrazyGames
  - escritorio/app/              -> copia que usa el envoltorio de escritorio (Electron, para Steam)
Solo copia lo que el juego necesita (sin archivo/, historial ni herramientas).
"""
import os, re, shutil, zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = "0.9.0"
INCLUIR = ["index.html", "LICENCIAS.txt", "src", "config", "vendor"]


def copiar(destino):
    if os.path.isdir(destino):
        shutil.rmtree(destino)
    os.makedirs(destino)
    for x in INCLUIR:
        o = os.path.join(RAIZ, x)
        (shutil.copytree if os.path.isdir(o) else shutil.copy2)(o, os.path.join(destino, x))
    # versión fija en vez de la marca de caché de desarrollo (?v=...)
    p = os.path.join(destino, "index.html")
    t = open(p, encoding="utf-8").read()
    t = re.sub(r"\?v=[0-9a-z]+", "?v=" + VERSION, t)
    open(p, "w", encoding="utf-8", newline="").write(t)


def main():
    dist = os.path.join(RAIZ, "dist")
    web = os.path.join(dist, "web")
    copiar(web)
    zp = os.path.join(dist, f"inspector-web-{VERSION}.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for base, _, archivos in os.walk(web):
            for a in archivos:
                ruta = os.path.join(base, a)
                z.write(ruta, os.path.relpath(ruta, web))
    copiar(os.path.join(RAIZ, "escritorio", "app"))
    mb = os.path.getsize(zp) / 1e6
    print(f"Listo: {zp} ({mb:.1f} MB) y escritorio/app/")


if __name__ == "__main__":
    main()
