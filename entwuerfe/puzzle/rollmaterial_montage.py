"""Puzzlebild «Loks und Wagen»: eine freie Collage aus Michaels Seitenansichten des Rollmaterials (app/src/assets/gleisbau/zug/seite_*.webp),
schräg, übereinander, mit weichem Schatten (Michael, 2026-12-06: «Erstelle noch ein Putzlebild als Montage des Rollmaterials», dann «mehr mit den
Zügen und Wagen übereinander schräg einfach als Kreativbild …, nicht so gerade starr auf den Gleisen»). Anordnung, Winkel, Grössen und Farben gewählt,
mit festem Zufall, so entsteht bei jedem Aufruf dasselbe Bild. Aufruf: python entwuerfe/puzzle/rollmaterial_montage.py (braucht Pillow)."""
import random
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

WURZEL = Path(__file__).resolve().parents[2]
ZUG = WURZEL / 'app/src/assets/gleisbau/zug'
ZIEL = WURZEL / 'app/src/assets/bilderpuzzle/loks-und-wagen.webp'

B, H = 1536, 1024
GRUND = (58, 58, 58)               # dunkel wie ein Schatten, sichtbar nur in Ritzen (gewählt)
SPALTEN, ZEILEN = 9, 8             # Raster, in dem die Fahrzeuge gestreut liegen
MASS = 0.78                        # Grundgrösse der Seitenbilder (gewählt)

def main():
    zufall = random.Random(20261206)
    namen = sorted(p.stem.replace('seite_', '') for p in ZUG.glob('seite_*.webp') if 'tender' not in p.stem)
    flaeche = Image.new('RGBA', (B, H), GRUND + (255,))
    bedeckt = Image.new('L', (B, H), 0)
    zahl = 0

    def legen(name: str, cx: float, cy: float):
        nonlocal zahl
        im = Image.open(ZUG / f'seite_{name}.webp').convert('RGBA')
        f = MASS * zufall.uniform(0.85, 1.2)
        im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
        if zufall.random() < 0.5:
            im = ImageOps.mirror(im)
        im = im.rotate(zufall.uniform(-38, 38), resample=Image.BICUBIC, expand=True)
        # weicher Schatten nach rechts unten
        schatten = Image.new('RGBA', im.size, (0, 0, 0, 0))
        schatten.putalpha(im.getchannel('A').point(lambda a: a * 0.32))
        schatten = schatten.filter(ImageFilter.GaussianBlur(9))
        x, y = round(cx - im.width / 2), round(cy - im.height / 2)
        flaeche.alpha_composite(schatten, (max(-schatten.width + 1, min(B - 1, x + 8)), max(-schatten.height + 1, min(H - 1, y + 12))))
        flaeche.alpha_composite(im, (max(-im.width + 1, min(B - 1, x)), max(-im.height + 1, min(H - 1, y))))
        bedeckt.paste(255, (x, y), im.getchannel('A').point(lambda a: 255 if a > 100 else 0))
        zahl += 1

    # zuerst gestreut über ein Raster, die Liste der Fahrzeuge gemischt
    stellen = [(i, j) for j in range(ZEILEN) for i in range(SPALTEN)]
    liste = (namen * 4)[:len(stellen)]
    zufall.shuffle(liste)
    zufall.shuffle(stellen)
    fw, fh = B / (SPALTEN - 1), H / (ZEILEN - 1)
    for name, (i, j) in zip(liste, stellen):
        legen(name, i * fw + zufall.uniform(-0.35, 0.35) * fw, j * fh + zufall.uniform(-0.35, 0.35) * fh)
    # dann, bis kein Hintergrund mehr frei ist (Michael, 2026-12-06: «Kein Hintergrund mehr sichtbar»): ein Fahrzeug auf eine freie Stelle;
    # was zuletzt bleibt, sind schmale Ritzen, dort zeigt der dunkle Grund wie ein Schatten
    for _ in range(600):
        frei = np.argwhere(np.asarray(bedeckt.filter(ImageFilter.MaxFilter(1))) == 0)
        if len(frei) < B * H * 0.002:
            break
        y, x = frei[zufall.randrange(len(frei))]
        legen(zufall.choice(namen), float(x), float(y))
    flaeche = schachtel(flaeche)
    ZIEL.parent.mkdir(parents=True, exist_ok=True)
    flaeche.convert('RGB').save(ZIEL, quality=86)
    print(ZIEL, (B, H), zahl, 'Fahrzeuge', len(frei), 'Bildpunkte frei')


def schachtel(inhalt: Image.Image) -> Image.Image:
    """die Züge in einer Spielzeugschachtel aus Karton, von oben gesehen (Michael, 2026-12-06: «Es soll aussehen wie in einer Spielzeugschachtel, die voller
    Züge ist»): oben ein Rand aus Karton, schräge Innenwände nach innen dunkler, innen ein Schatten über den Zügen; Masse und Farben gewählt"""
    RAND, WAND = 34, 54
    bild = Image.new('RGBA', (B, H), (0, 0, 0, 255))
    innen = (RAND + WAND, RAND + WAND, B - RAND - WAND, H - RAND - WAND)
    bild.alpha_composite(inhalt.resize((innen[2] - innen[0] + 40, innen[3] - innen[1] + 40), Image.LANCZOS), (innen[0] - 20, innen[1] - 20))
    d = ImageDraw.Draw(bild)
    karton = (198, 160, 110)
    # vier Innenwände als Trapeze, je eigene Helligkeit wie im Licht von oben links
    o, u = (RAND, RAND, B - RAND, H - RAND), innen
    for punkte, f in [([(o[0], o[1]), (o[2], o[1]), (u[2], u[1]), (u[0], u[1])], 0.78),
                      ([(o[0], o[3]), (o[2], o[3]), (u[2], u[3]), (u[0], u[3])], 1.0),
                      ([(o[0], o[1]), (o[0], o[3]), (u[0], u[3]), (u[0], u[1])], 0.9),
                      ([(o[2], o[1]), (o[2], o[3]), (u[2], u[3]), (u[2], u[1])], 0.66)]:
        d.polygon(punkte, fill=tuple(round(c * f) for c in karton) + (255,))
    # Schatten der Wände auf den Zügen
    schatten = Image.new('L', (B, H), 0)
    ds = ImageDraw.Draw(schatten)
    ds.rectangle([0, 0, B, H], fill=150)
    ds.rectangle([u[0] + 26, u[1] + 30, u[2] - 14, u[3] - 10], fill=0)
    schatten = schatten.filter(ImageFilter.GaussianBlur(22))
    maske = Image.new('L', (B, H), 0)
    ImageDraw.Draw(maske).rectangle(list(u), fill=255)
    dunkel = Image.new('RGBA', (B, H), (20, 14, 6, 255))
    dunkel.putalpha(Image.fromarray(np.minimum(np.asarray(schatten), np.asarray(maske)).astype('uint8')))
    bild.alpha_composite(dunkel)
    # der obere Rand aus Karton mit Kante, aussen ein Tisch aus Holz
    d.rectangle([0, 0, B, H], outline=(122, 84, 52, 255), width=RAND)
    d.rectangle([RAND - 6, RAND - 6, B - RAND + 6, H - RAND + 6], outline=(214, 178, 128, 255), width=10)
    d.rectangle([RAND + 3, RAND + 3, B - RAND - 3, H - RAND - 3], outline=(150, 115, 72, 255), width=2)
    return bild


if __name__ == '__main__':
    main()
