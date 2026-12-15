"""Build a single-file preview: inline every img/... reference as a data URI.
Usage: python make_standalone.py site/mila-auto-service.html out.html"""
import base64, io, re, sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1]); out = Path(sys.argv[2]); root = src.parent
html = src.read_text(encoding="utf-8")
cache = {}
def data_uri(rel):
    if rel in cache: return cache[rel]
    im = Image.open(root / rel)
    # hero layers keep full size; catalogue photos are shrunk for the preview
    if not rel.startswith("img/hero-"): im.thumbnail((700, 700))
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=80)
    cache[rel] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    return cache[rel]
html = re.sub(r'img/[\w\-/]+\.webp', lambda m: data_uri(m.group(0)), html)
html = html.replace('<link rel="preload" as="image" href="' , '<link rel="x-preload" href="')  # preload of a data URI is pointless
out.write_text(html, encoding="utf-8")
print(out, round(out.stat().st_size/1024), "KB,", len(cache), "images inlined")
