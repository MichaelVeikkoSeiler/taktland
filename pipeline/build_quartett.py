#!/usr/bin/env python3
"""Die Karten für das Spiel «Quartett» (Michael, 2026-11-29: «Quartett bitte bauen»): data/quartett.json.

Ein Supertrumpf mit Bahnhöfen: Wer dran ist, wählt eine Eigenschaft, die höhere Zahl gewinnt. Nichts wird
hier geschrieben oder ergänzt, jede Zahl stammt aus data/facts/{uic}.json:

karten   je Bahnhof, der alle vier Zahlen hat (keine davon 0 oder nur «weniger als 50»)
  id     uic
  name   name
  kt     kanton (Kürzel)
  w      [dwv, hoehe, zuege, perron], gerundet auf ganze Zahlen, so wie die App sie zeigt und vergleicht:
         dwv     steckbrief.dwv, Ein- und Aussteigende an einem Werktag (ohne dwv_unter)
         hoehe   stammdaten.hoehe_m_ue_m, m ü. M.
         zuege   zuege.staerkster_abschnitt.zuege_pro_tag, Züge am Tag auf dem stärksten Abschnitt beim Bahnhof,
                 beide Richtungen zusammen (nicht die Züge, die halten)
         perron  perrons.laengste_m, Länge des längsten Perrons in m
jahre    die Jahre der Quellen, wie sie in den Fakten stehen (die häufigsten)

    .venv/bin/python pipeline/build_quartett.py
"""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTS = ROOT / "data" / "facts"
ZIEL = ROOT / "data" / "quartett.json"
APP = ROOT / "app" / "public" / "data" / "quartett.json"


def zahl(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and x > 0


def main():
    karten = []
    jahr_dwv, jahr_zuege = Counter(), Counter()
    for pfad in sorted(FACTS.glob("*.json")):
        f = json.loads(pfad.read_text(encoding="utf-8"))
        sb, sd = f.get("steckbrief") or {}, f.get("stammdaten") or {}
        z = (f.get("zuege") or {}).get("staerkster_abschnitt") or {}
        p = f.get("perrons") or {}
        name, kt = (f.get("name") or "").strip(), f.get("kanton")
        werte = [sb.get("dwv"), sd.get("hoehe_m_ue_m"), z.get("zuege_pro_tag"), p.get("laengste_m")]
        if not name or not kt or not all(zahl(w) for w in werte):
            continue
        w = [round(x) for x in werte]
        if not all(w):
            continue
        karten.append({"id": f["uic"], "name": name, "kt": kt, "w": w})
        if sb.get("jahr"):
            jahr_dwv[sb["jahr"]] += 1
        if (f.get("zuege") or {}).get("jahr"):
            jahr_zuege[f["zuege"]["jahr"]] += 1
    karten.sort(key=lambda k: k["id"])
    aus = {
        "quelle": "data.sbb.ch: Stammdaten, Ein- und Aussteigende, Zugzahlen, Perronkanten",
        "jahre": {"dwv": jahr_dwv.most_common(1)[0][0] if jahr_dwv else None,
                  "zuege": jahr_zuege.most_common(1)[0][0] if jahr_zuege else None},
        "karten": karten,
    }
    text = json.dumps(aus, ensure_ascii=False, separators=(",", ":"))
    ZIEL.write_text(text, encoding="utf-8")
    APP.write_text(text, encoding="utf-8")
    print(f"quartett.json: {len(karten)} Karten, {len(text) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
