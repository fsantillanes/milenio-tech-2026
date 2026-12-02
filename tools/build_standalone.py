#!/usr/bin/env python3
"""Genera Milenio_Tech_2026_Interactivo_v<VER>.html: UN solo archivo 100% autocontenido
(CSS, fuentes woff2, fotos webp y JS embebidos en base64 / inline).
Funciona offline abriéndolo directo en el navegador. Uso: python3 tools/build_standalone.py"""
import base64, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
VER = "4"
OUT = ROOT / f"Milenio_Tech_2026_Interactivo_v{VER}.html"
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

fonts = (ROOT / "css/fonts.css").read_text()
fonts = re.sub(r'url\("\.\./fonts/([^"]+\.woff2)"\)',
               lambda m: f'url("data:font/woff2;base64,{b64(ROOT/"fonts"/m.group(1))}")', fonts)
css = (ROOT / "css/app.css").read_text()

data = (ROOT / "js/data.js").read_text()
used = sorted(set(re.findall(r'"(assets/[\w\-\.]+\.webp)"', data)))
for rel in used:
    data = data.replace(f'"{rel}"', f'"data:image/webp;base64,{b64(ROOT/rel)}"')
app = (ROOT / "js/app.js").read_text()

html = (ROOT / "index.html").read_text()
html = html.replace(f'<link rel="stylesheet" href="css/fonts.css?v={VER}">', f"<style>\n{fonts}\n</style>")
html = html.replace(f'<link rel="stylesheet" href="css/app.css?v={VER}">', f"<style>\n{css}\n</style>")
html = html.replace(f'<script src="js/data.js?v={VER}"></script>', f"<script>\n{data}\n</script>")
html = html.replace(f'<script src="js/app.js?v={VER}"></script>', f"<script>\n{app}\n</script>")
OUT.write_text(html)
left = re.findall(r'(?:href|src)\s*=\s*"(?!data:|#)([^"]+)"', html)
print(f"{OUT.name}: {OUT.stat().st_size:,} bytes ({OUT.stat().st_size/1048576:.2f} MB), {len(used)} imágenes, refs relativas restantes: {left}")
