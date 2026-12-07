"""Wortmarke von Taktland als SVG: das Bild (logo-wort-hell.webp) vergrössert und je Farbe (Karmin, Schwarz) mit potrace nachgezeichnet."""
import sys
import numpy as np
import potrace
from PIL import Image

QUELLE, ZIEL = sys.argv[1], sys.argv[2]
F = 6  # vergrössern vor dem Nachzeichnen
im = Image.open(QUELLE).convert('RGBA')
w, h = im.size
gross = im.resize((w * F, h * F), Image.LANCZOS)
a = np.asarray(gross).astype(float)
rgb, al = a[..., :3], a[..., 3] / 255
# auf Weiss legen
bild = rgb * al[..., None] + 255 * (1 - al[..., None])
r, g, b = bild[..., 0], bild[..., 1], bild[..., 2]
dunkel = (r + g + b) / 3
karmin = (r > g + 50) & (r > b + 40)
schwarz = (dunkel < 128) & ~karmin


def pfad(maske):
    bm = potrace.Bitmap(~maske)
    plist = bm.trace(turdsize=20, alphamax=1.0, opticurve=True, opttolerance=0.2)
    teile = []
    for kurve in plist:
        s = kurve.start_point
        d = [f'M{s.x / F:.2f} {s.y / F:.2f}']
        for seg in kurve.segments:
            if seg.is_corner:
                d.append(f'L{seg.c.x / F:.2f} {seg.c.y / F:.2f}L{seg.end_point.x / F:.2f} {seg.end_point.y / F:.2f}')
            else:
                d.append(f'C{seg.c1.x / F:.2f} {seg.c1.y / F:.2f} {seg.c2.x / F:.2f} {seg.c2.y / F:.2f} {seg.end_point.x / F:.2f} {seg.end_point.y / F:.2f}')
        teile.append(''.join(d) + 'Z')
    return ''.join(teile)


farbe_text = sys.argv[3] if len(sys.argv) > 3 else '#000000'
farbe_karmin = sys.argv[4] if len(sys.argv) > 4 else '#a8102e'
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>Taktland</title>'
       f'<path fill="{farbe_karmin}" fill-rule="evenodd" d="{pfad(karmin)}"/>'
       f'<path fill="{farbe_text}" fill-rule="evenodd" d="{pfad(schwarz)}"/></svg>')
open(ZIEL, 'w').write(svg)
print(ZIEL, len(svg))
