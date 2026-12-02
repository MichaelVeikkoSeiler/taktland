# entfernt den farbigen Saum (rot, gelb) um den Winterbaum: halb durchsichtige und stark farbige Bildpunkte am Rand
import sys, numpy as np
from PIL import Image
p = sys.argv[1]
a = np.array(Image.open(p).convert('RGBA')).astype(int)
r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
bunt = ((r - b > 90) & (r > 170) & ((r - g > 70) | (g - b > 90)))
weg = bunt | (al < 200)
a[..., 3] = np.where(weg, 0, al)
Image.fromarray(a.astype('uint8')).save(p)
print('entfernt', int(weg.sum() - (al == 0).sum()))
