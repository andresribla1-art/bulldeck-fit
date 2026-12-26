import base64, io, json
from PIL import Image

SRC = "/home/hatch/workspace/goals/bulldeck-como-empresa/files/bulldeck-icono-v81.png"

def icon_bytes(size):
    im = Image.open(SRC).convert("RGB")
    if im.size != (size, size):
        im = im.resize((size, size), Image.LANCZOS)
    o = io.BytesIO(); im.save(o, "PNG")
    return o.getvalue()

# Iconos PWA en la raíz del repo, desde el logo original (pitbull blanco sobre negro)
for size, name in ((192, "icon-192.png"), (512, "icon-512.png")):
    open(name, "wb").write(icon_bytes(size))

manifest = {
    "name": "BullDeck Fit",
    "short_name": "BullDeck Fit",
    "display": "standalone",
    "background_color": "#0A0A0B",
    "theme_color": "#0A0A0B",
    "start_url": "./",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
    ],
}
open("manifest.webmanifest", "w").write(json.dumps(manifest, indent=2) + "\n")

html = open("head.html").read() + open("app.js").read() + "</script>\n</body>\n</html>\n"
open("index.html", "w").write(html.replace("__ICON__", base64.b64encode(icon_bytes(180)).decode()))
