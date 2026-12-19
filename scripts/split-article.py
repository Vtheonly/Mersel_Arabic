"""Run python3 scripts/split-article.py export.txt from the repository root."""
from pathlib import Path
import sys

source = Path(sys.argv[1]).read_bytes()
_, marker, body = source.partition(b'<!doctype html>')
body, end, _ = body.partition(b'</html>')
if not marker or not end:
    raise ValueError("Expected a complete HTML document")
original = html = marker + body + end
files = {}
links = {
    'style': ('src/app.css', b'<link rel="stylesheet" href="./src/app.css">'),
    'script': ('src/app.mjs', b'<script type="module" src="./src/app.mjs"></script>')
}
for tag, (path, link) in links.items():
    start, stop = f'<{tag}>'.encode(), f'</{tag}>'.encode()
    if html.count(start) != 1 or html.count(stop) != 1:
        raise ValueError(f"Expected one inline {tag} block")
    before, rest = html.split(start)
    files[path], after = rest.split(stop)
    html = before + link + after

# Keep the site's existing offline cache active independently of the article.
registration = b"""<script>
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(console.error)
}
</script>
"""
html = html.replace(b'</body>', registration + b'</body>')
restored = html.replace(registration, b'')
for tag, (path, link) in links.items():
    restored = restored.replace(link, f'<{tag}>'.encode() + files[path] + f'</{tag}>'.encode())
if restored != original:
    raise ValueError("Split was not reversible")
files['index.html'] = html + b'\n'
for path, content in files.items():
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)
    print(path, len(content))
