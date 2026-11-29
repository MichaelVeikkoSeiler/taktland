#!/usr/bin/env python3
"""Der Vorrat für das Tagesspiel «Tagesfahrt» (Michael, 2026-11-29): data/tagesfahrt.json.

Jeden Tag spielen alle dieselbe Fahrt über vier Halte; was gefragt wird, wählt die App
aus diesem Vorrat nach dem Datum (app/src/tagesfahrt.ts). Nichts wird hier geschrieben
oder ergänzt, alles stammt aus vorhandenen Dateien:

bahnhoefe  je Bahnhof aus data/facts/{uic}.json
  id       uic
  name     name
  kt       kanton (Kürzel)
  kanton   stammdaten.kanton (Name laut Quelle)
  hoehe    stammdaten.hoehe_m_ue_m
  r        Rang bei steckbrief.dwv, nur die ersten OBEN_RANG (100): Wortzug und Höhe aus den ersten 100 (Michael,
           2026-11-29: «Die 100 grössten nehmen»), der Halt «Karte» aus den ersten 50 («… die zu den Top 50 gehören»)
  s        Stufe nach Rang bei steckbrief.dwv wie in build_erraten.py: die obersten 20 %
           1, bis 50 % 2, der Rest 3; «weniger als 50» (dwv_unter) zählt als kleinster
           Wert; ohne Fahrgastzahl fehlt s
  Aufgenommen wird ein Bahnhof mit Name, Kanton und Höhe.

linien     je Linie aus data/linien/{nr}.json, nur mit eigener Linienseite
           (data/linienprofile/{nr}.de.json), mit Verlauf in data/karte.json, mit
           mindestens drei Tunneln und Brücken zusammen (mit Kilometer) und mindestens
           drei Bahnhöfen mit Kilometer
  nr, name strecke wie in der Quelle
  km       [km_anfang, km_ende] der Kilometrierung
  t        Tunnel je [km von, km bis] aus data/karte.json (tunnel «nr:i», in der Reihenfolge
           der Tunnel der Linie), sonst [km, km]
  b        Brücken je km
  h        Bahnhöfe je [uic, km]

    .venv/bin/python pipeline/build_tagesfahrt.py
"""
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTS = ROOT / "data" / "facts"
LINIEN = ROOT / "data" / "linien"
PROFILE = ROOT / "data" / "linienprofile"
KARTE = ROOT / "data" / "karte.json"
ZIEL = ROOT / "data" / "tagesfahrt.json"
APP = ROOT / "app" / "public" / "data" / "tagesfahrt.json"
LEICHT, MITTEL = 0.20, 0.50
OBEN_RANG = 100
MERKMALE_AB = 3
BAHNHOEFE_AB = 3


def zahl(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def bahnhoefe():
    pool, mit_zahl = [], []
    for pfad in sorted(FACTS.glob("*.json")):
        f = json.loads(pfad.read_text(encoding="utf-8"))
        sd, sb = f.get("stammdaten") or {}, f.get("steckbrief") or {}
        uic, name = f.get("uic"), (f.get("name") or "").strip()
        e = {"id": uic, "name": name, "kt": f.get("kanton"), "kanton": sd.get("kanton"), "hoehe": sd.get("hoehe_m_ue_m")}
        if not isinstance(uic, int) or not name or not e["kt"] or not e["kanton"] or not zahl(e["hoehe"]):
            continue
        pool.append(e)
        if zahl(sb.get("dwv")) or zahl(sb.get("dwv_unter")):
            mit_zahl.append((-(sb.get("dwv") or 0), name, e))
            e["_dwv"] = sb.get("dwv")
    mit_zahl.sort(key=lambda x: (x[0], x[1]))
    n = len(mit_zahl)
    for i, (_, _, e) in enumerate(mit_zahl):
        e["s"] = 1 if i < n * LEICHT else 2 if i < n * MITTEL else 3
        if i < OBEN_RANG and sb_dwv(e):
            e["r"] = i + 1
    for e in pool:
        e.pop("_dwv", None)
    pool.sort(key=lambda e: e["id"])
    return pool


def sb_dwv(e):
    """nur mit gezählten Ein- und Aussteigenden, nicht mit «weniger als 50»"""
    return zahl(e.get("_dwv"))


def linien():
    karte = json.loads(KARTE.read_text(encoding="utf-8"))
    raus = []
    for pfad in sorted(LINIEN.glob("*.json"), key=lambda p: int(p.stem) if p.stem.isdigit() else 0):
        d = json.loads(pfad.read_text(encoding="utf-8"))
        nr = d.get("linie")
        if not isinstance(nr, int) or not (PROFILE / f"{nr}.de.json").exists() or str(nr) not in karte["linien"]:
            continue
        st = d.get("strecke") or {}
        if not zahl(st.get("km_anfang")) or not zahl(st.get("km_ende")):
            continue
        tunnel = []
        for i, t in enumerate((d.get("tunnel") or {}).get("items") or []):
            if not zahl(t.get("km")):
                continue
            bereich = karte["tunnel"].get(f"{nr}:{i}")
            tunnel.append([round(bereich[0], 3), round(bereich[1], 3)] if bereich else [t["km"], t["km"]])
        bruecken = [b["km"] for b in (d.get("bruecken") or {}).get("items") or [] if zahl(b.get("km"))]
        halte = [[h["uic"], h["km"]] for h in (d.get("bahnhoefe") or {}).get("items") or []
                 if isinstance(h.get("uic"), int) and zahl(h.get("km"))]
        if len(tunnel) + len(bruecken) < MERKMALE_AB or len(halte) < BAHNHOEFE_AB:
            continue
        # Namen mit Abzweigung, Spurwechsel oder Klammer sagen Spielern nichts (gewählt, 2026-11-29)
        if re.search(r"Abzw|Spw|\(", d.get("name") or ""):
            continue
        raus.append({"nr": nr, "name": d.get("name"), "km": [st["km_anfang"], st["km_ende"]],
                     "t": tunnel, "b": bruecken, "h": halte})
    return raus


def main():
    b, l = bahnhoefe(), linien()
    daten = {
        "hinweis": "Vorrat für «Tagesfahrt», gebaut mit pipeline/build_tagesfahrt.py aus data/facts, data/linien und data/karte.json; "
                   "die Felder sind dort beschrieben.",
        "gebaut": date.today().isoformat(),
        "bahnhoefe": b,
        "linien": l,
    }
    text = json.dumps(daten, ensure_ascii=False, separators=(",", ":"))
    ZIEL.write_text(text, encoding="utf-8")
    APP.parent.mkdir(parents=True, exist_ok=True)
    APP.write_text(text, encoding="utf-8")
    print(f"tagesfahrt.json: {len(b)} Bahnhöfe, {sum('s' in e for e in b)} mit Stufe, {len(l)} Linien, {len(text)/1024:.0f} KB")


if __name__ == "__main__":
    main()
