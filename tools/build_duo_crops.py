"""Recorta las dos pantallas del iPhone Duo abierto (para la diapositiva 'unfold').
Fuente: assets/src/iphone-duo-landscape.jpg (2880x1520). Salida: assets/iphone-duo-open-{l,r}.webp"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
im = Image.open(ROOT / "assets/src/iphone-duo-landscape.jpg").convert("RGB")
y0, y1 = 300, 1225
for name, x0 in (("l", 1250), ("r", 1942)):
    im.crop((x0, y0, x0 + 655, y1)).save(ROOT / f"assets/iphone-duo-open-{name}.webp", "WEBP", quality=90, method=6)
    print(name, (ROOT / f"assets/iphone-duo-open-{name}.webp").stat().st_size // 1024, "KB")
