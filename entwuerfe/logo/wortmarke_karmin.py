import numpy as np
from PIL import Image
S = '/tmp/claude-0/-home-user-taktland/87d1da6b-84fa-5ff0-8978-b0449d0e03a9/scratchpad/'
Z = '/tmp/claude-0/zumain/'
# das Rot der Marke im Karmin der App: hell #a8102e, dunkel #d63a55 (index.css)
for name, farbe in [('logo-wort-hell', (0xa8, 0x10, 0x2e)), ('logo-wort-dunkel', (0xd6, 0x3a, 0x55))]:
    a = np.array(Image.open(S + name + '.webp').convert('RGBA')).astype(float)
    rot = (a[..., 0] - a[..., 1]) > 70
    for k in range(3):
        a[..., k] = np.where(rot, farbe[k], a[..., k])
    im = Image.fromarray(a.astype('uint8'))
    for ziel in [Z + 'app/src/assets/', Z + 'web/bilder/']:
        im.save(ziel + name + '.webp', quality=92)
    print(name, int(rot.sum()))
a = Image.open(Z + 'app/src/assets/logo-wort-hell.webp'); b = Image.open(Z + 'app/src/assets/logo-wort-dunkel.webp')
c = Image.new('RGB', (max(a.width, b.width) + 20, a.height * 2 + 30), (255, 255, 255)); c.paste(a, (10, 10), a)
d = Image.new('RGB', (b.width + 20, b.height + 10), (21, 21, 21)); d.paste(b, (10, 5), b); c.paste(d, (0, a.height + 20))
c.save(S + 'logovorschau.png')
