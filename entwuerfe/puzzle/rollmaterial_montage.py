"""Puzzlebild «Loks und Wagen»: Montage aus Michaels Seitenansichten des Rollmaterials (app/src/assets/gleisbau/zug/seite_*.webp)
auf dem Wiesengrund des Gleisbaus, sechs Gleise, über den elektrischen Zügen die Fahrleitung (Michael, 2026-12-06: «Erstelle noch ein Putzlebild als
Montage des Rollmaterials»). Anordnung, Massstab und Farben gewählt. Aufruf: python entwuerfe/puzzle/rollmaterial_montage.py (braucht Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

WURZEL = Path(__file__).resolve().parents[2]
ZUG = WURZEL / 'app/src/assets/gleisbau/zug'
GRUND = WURZEL / 'app/src/assets/gleisbau/gb_grund_wiese_01.webp'
ZIEL = WURZEL / 'app/src/assets/bilderpuzzle/loks-und-wagen.webp'

K = 2                      # doppelt gross zeichnen, dann verkleinern
B, H = 1536 * K, 1024 * K
S = 0.7 * K                # Massstab der Seitenbilder (gewählt)
LUECKE = 5 * K
SCHOTTER, SCHWELLE, SCHIENE = (194, 187, 176), (139, 128, 116), (74, 74, 74)
DRAHT = (40, 40, 40)

# je Gleis: Fahrzeuge von links nach rechts, «<» gespiegelt (schaut nach links), Abstand vom linken Rand, Fahrleitung
GLEISE = [
    ([('lok_libelle', '<'), ('wagen_person', ''), ('wagen_person', ''), ('wagen_steuer', '')], 120, True),
    ([('wagen_blitz_steuer', ''), ('wagen_blitz', ''), ('wagen_blitz', ''), ('lok_blitz', '')], 360, True),
    ([('wagen_gedeckt', ''), ('wagen_auto_beladen', ''), ('wagen_container_beladen', ''), ('lok_adler', '')], 60, True),
    ([('wagen_kessel', ''), ('wagen_schuett_beladen', ''), ('wagen_rungen_beladen', ''), ('lok_steinbock', '')], 30, True),
    ([('lok_murmeli', ''), ('wagen_milch', ''), ('wagen_gedeckt', ''), ('lok_tender', ''), ('lok_dampf', '')], 40, False),
    ([('wagen_container_leer', ''), ('wagen_auto_leer', ''), ('wagen_rungen_leer', ''), ('lok_baer', '')], 150, False),
]


def bild(name: str, richtung: str) -> Image.Image:
    im = Image.open(ZUG / f'seite_{name}.webp').convert('RGBA')
    im = im.resize((round(im.width * S), round(im.height * S)), Image.LANCZOS)
    return ImageOps.mirror(im) if richtung == '<' else im


def main():
    grund = Image.open(GRUND).convert('RGBA')
    flaeche = Image.new('RGBA', (B, H))
    g = grund.resize((grund.width * K // 2, grund.height * K // 2))
    for x in range(0, B, g.width):
        for y in range(0, H, g.height):
            flaeche.paste(g, (x, y))
    d = ImageDraw.Draw(flaeche)
    abstand = H / len(GLEISE)
    hoch = round(186 * S)                     # die höchste Lok bis zum Stromabnehmer
    for i, (fahrzeuge, x0, strom) in enumerate(GLEISE):
        oben, unten = 30 * K + hoch, H - 22 * K
        schiene = round(oben + (unten - oben) * i / (len(GLEISE) - 1))
        # Schotter, Schwellen, Schiene
        d.rectangle([0, schiene - 2 * K, B, schiene + 12 * K], fill=SCHOTTER)
        for x in range(0, B, 22 * K):
            d.rectangle([x, schiene + 1 * K, x + 12 * K, schiene + 9 * K], fill=SCHWELLE)
        d.rectangle([0, schiene - 3 * K, B, schiene + 1 * K], fill=SCHIENE)
        if strom:
            draht = schiene - hoch + 2 * K
            for mx in range(70 * K, B, 380 * K):
                d.line([mx, schiene + 4 * K, mx, draht - 30 * K], fill=DRAHT, width=5 * K)
                d.line([mx, draht - 18 * K, mx + 28 * K, draht - 18 * K], fill=DRAHT, width=3 * K)
            d.line([0, draht - 18 * K, B, draht - 18 * K], fill=DRAHT, width=round(1.5 * K))
            for hx in range(30 * K, B, 60 * K):
                d.line([hx, draht - 18 * K, hx, draht], fill=DRAHT, width=K)
            d.line([0, draht, B, draht], fill=DRAHT, width=2 * K)
        x = x0 * K
        for name, richtung in fahrzeuge:
            im = bild(name, richtung)
            flaeche.alpha_composite(im, (x, schiene - im.height + 1 * K))
            x += im.width + LUECKE
    flaeche = flaeche.convert('RGB').resize((B // K, H // K), Image.LANCZOS)
    ZIEL.parent.mkdir(parents=True, exist_ok=True)
    flaeche.save(ZIEL, quality=86)
    print(ZIEL, flaeche.size)


if __name__ == '__main__':
    main()
