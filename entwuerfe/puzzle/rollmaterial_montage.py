"""Puzzlebild «Loks und Wagen»: eine freie Collage aus Michaels Seitenansichten des Rollmaterials (app/src/assets/gleisbau/zug/seite_*.webp),
schräg, übereinander, mit weichem Schatten (Michael, 2026-12-06: «Erstelle noch ein Putzlebild als Montage des Rollmaterials», dann «mehr mit den
Zügen und Wagen übereinander schräg einfach als Kreativbild …, nicht so gerade starr auf den Gleisen»). Anordnung, Winkel, Grössen und Farben gewählt,
mit festem Zufall, so entsteht bei jedem Aufruf dasselbe Bild. Aufruf: python entwuerfe/puzzle/rollmaterial_montage.py (braucht Pillow)."""
import random
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

WURZEL = Path(__file__).resolve().parents[2]
ZUG = WURZEL / 'app/src/assets/gleisbau/zug'
ZIEL = WURZEL / 'app/src/assets/bilderpuzzle/loks-und-wagen.webp'

B, H = 1536, 1024
GRUND = (246, 241, 230)            # warmes Papierweiss (gewählt)
SPALTEN, ZEILEN = 9, 8             # Raster, in dem die Fahrzeuge gestreut liegen
MASS = 0.78                        # Grundgrösse der Seitenbilder (gewählt)

def main():
    zufall = random.Random(20261206)
    namen = sorted(p.stem.replace('seite_', '') for p in ZUG.glob('seite_*.webp') if 'tender' not in p.stem)
    flaeche = Image.new('RGBA', (B, H), GRUND + (255,))
    # ein Feld des Rasters je Fahrzeug, die Liste so oft wiederholt, bis alle Felder belegt sind, dann gemischt
    stellen = [(i, j) for j in range(ZEILEN) for i in range(SPALTEN)]
    liste = (namen * 4)[:len(stellen)]
    zufall.shuffle(liste)
    zufall.shuffle(stellen)
    fw, fh = B / (SPALTEN - 1), H / (ZEILEN - 1)
    for name, (i, j) in zip(liste, stellen):
        im = Image.open(ZUG / f'seite_{name}.webp').convert('RGBA')
        f = MASS * zufall.uniform(0.85, 1.2)
        im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
        if zufall.random() < 0.5:
            im = ImageOps.mirror(im)
        winkel = zufall.uniform(-38, 38)
        im = im.rotate(winkel, resample=Image.BICUBIC, expand=True)
        # weicher Schatten nach rechts unten
        schatten = Image.new('RGBA', im.size, (0, 0, 0, 0))
        schatten.putalpha(im.getchannel('A').point(lambda a: a * 0.32))
        schatten = schatten.filter(ImageFilter.GaussianBlur(9))
        x = round(i * fw + zufall.uniform(-0.35, 0.35) * fw - im.width / 2)
        y = round(j * fh + zufall.uniform(-0.35, 0.35) * fh - im.height / 2)
        flaeche.alpha_composite(schatten, (max(-schatten.width + 1, min(B - 1, x + 8)), max(-schatten.height + 1, min(H - 1, y + 12))))
        flaeche.alpha_composite(im, (max(-im.width + 1, min(B - 1, x)), max(-im.height + 1, min(H - 1, y))))
    ZIEL.parent.mkdir(parents=True, exist_ok=True)
    flaeche.convert('RGB').save(ZIEL, quality=86)
    print(ZIEL, (B, H), len(liste), 'Fahrzeuge')


if __name__ == '__main__':
    main()
