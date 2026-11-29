#!/usr/bin/env python3
"""Stellt die Daten fuer die App bereit: app/public/data/

- index.json  : alle SBB-Bahnhoefe, mit Angabe ob ein Profil vorliegt
- profile/    : die fertigen Profile
- linien.json : die Linien mit Seite, und welcher Bahnhof auf welcher liegt
- linien/     : die fertigen Linienprofile
- tunnel.json, bruecken.json, bahnuebergaenge.json : alle erfassten Tunnel, Brücken
  und Bahnübergänge mit ihrer Linie
- strecken.json : das Netz für die Seite «Strecke»
- standort.json : die Lage der Tunnel, Brücken und Bahnübergänge für die Seite «Standort»
- fahrplan/   : der Fahrplan für «Welcher Zug?», wenn er gebaut ist (nicht im Repository)

Der Index fuehrt auch Bahnhoefe ohne Profil auf. Die App soll zeigen, was es
noch nicht gibt, statt so zu tun, als gaebe es nur die vier fertigen.
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTS = ROOT / "data" / "facts"
PROFILES = ROOT / "data" / "profiles"
LINIEN = ROOT / "data" / "linien"
LINIENPROFILE = ROOT / "data" / "linienprofile"
ZIEL = ROOT / "app" / "public" / "data"


def ziele_ohne_bahnhof(netz):
    if not netz.exists():
        return []
    n = json.loads(netz.read_text(encoding="utf-8"))
    return [{"uic": int(u), "name": n["punkte"][abk], "lat": n["lagen"][abk][0], "lon": n["lagen"][abk][1]}
            for u, abk in n["bahnhoefe"].items() if int(u) < 0]


def main():
    (ZIEL / "profile").mkdir(parents=True, exist_ok=True)
    for alt in (ZIEL / "profile").glob("*.json"):
        alt.unlink()

    # die Vergleichsdaten unveraendert mitnehmen, die App baut daraus Fragen
    quelle = ROOT / "data" / "vergleich.json"
    if quelle.exists():
        shutil.copy(quelle, ZIEL / "vergleich.json")

    mit_profil = {}
    for p in PROFILES.glob("*.json"):
        d = json.loads(p.read_text(encoding="utf-8"))
        mit_profil.setdefault(str(d["uic"]), []).append(d["lang"])
        shutil.copy(p, ZIEL / "profile" / p.name)

    # Bahnhöfe, von denen die Seite «Strecke» einen Weg kennt
    netz = ROOT / "data" / "strecken.json"
    im_netz = set(json.loads(netz.read_text(encoding="utf-8"))["bahnhoefe"]) if netz.exists() else set()
    eintraege = []
    for f in sorted(FACTS.glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        sb = d["steckbrief"]
        eintraege.append({
            "uic": d["uic"],
            "name": d["name"],
            "kanton": d["kanton"],
            # zweiter Kanton, wo die Quellen sich widersprechen (Moutier)
            **({"kanton_auch": d["kanton_auch"]} if d.get("kanton_auch") else {}),
            "tier": d["tier"],
            "dwv": sb.get("dwv"),
            "lat": sb.get("lat"),
            "lon": sb.get("lon"),
            "sprachen": sorted(mit_profil.get(str(d["uic"]), [])),
            # die Bahn, die die Infrastruktur betreibt, wenn es nicht die SBB ist:
            # die App kennzeichnet diese Bahnhöfe
            **({"isb": sb["isb"]} if sb.get("isb") and sb["isb"] != "SBB" else {}),
            "im_netz": str(d["uic"]) in im_netz,
            # der längste Perron mit Daten: So weit vor dem Betriebspunkt gilt ein
            # Bahnhof beim Fahren als erreicht (Michael, 2026-09-29: Bern)
            **({"perron_laengste_m": d["perrons"]["laengste_m"]}
               if (d.get("perrons") or {}).get("laengste_m") else {}),
            # Haltestellen ohne Frequenzdaten (BTI): keine Grösse, keine Fahrgastzahl
            **({"frequenz_erfasst": False} if sb.get("frequenz_erfasst") is False else {}),
            # alle Linien, auf denen der Bahnhof erfasst ist, mit oder ohne eigene
            # Seite; fehlt das Feld, führen die Daten zu den Linien ihn nicht
            **({"linien": [it["nummer"] for it in d["linien"]["items"]]}
               if d.get("linien") and d["linien"].get("items") else {}),
        })
    eintraege.sort(key=lambda e: (e["dwv"] or 0), reverse=True)

    # gezählt hier, nicht im Text der Startseite
    uebersicht = uebersicht_daten()
    index = {
        "stand": max(json.loads(f.read_text(encoding="utf-8"))["datenstand"]
                     for f in FACTS.glob("*.json")),
        "bahnhoefe_gesamt": len(eintraege),
        "zahlen": {"linien": len(list(LINIENPROFILE.glob("*.json"))),
                   "tunnel": len(uebersicht["tunnel"]["eintraege"]),
                   "bruecken": len(uebersicht["bruecken"]["eintraege"])},
        "mit_profil": sum(1 for e in eintraege if e["sprachen"]),
        "quelle": "data.sbb.ch",
        "bahnhoefe": eintraege,
        # Ziele im Netz ohne Bahnhofsnummer und ohne Faktendatei (build_strecken.GRENZPUNKTE):
        # nur für die Wahl von Start und Ziel beim Fahren, keine Bahnhofseite
        "ziele_ohne_bahnhof": ziele_ohne_bahnhof(netz),
    }
    (ZIEL / "index.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
    groesse = (ZIEL / "index.json").stat().st_size
    print(f"index.json: {len(eintraege)} Bahnhöfe, davon {index['mit_profil']} mit Profil "
          f"({groesse/1024:.0f} KB)")
    print(f"profile/: {len(list((ZIEL / 'profile').glob('*.json')))} Dateien")
    linien()
    uebersichten()
    # das Streckennetz unverändert, geprüft mit generator/strecken.py
    for name in ("strecken.json", "strecken_geometrie.json", "karte.json", "standort.json", "seen.json",
                 "sehenswert.json", "wetterstationen.json", "sterne.json", "flaechen.json", "kartengrund.json", "bodenbedeckung.json", "strassenbruecken.json", "bahnbruecken.json", "gleise3d.json", "perrons3d.json", "decken.json", "brueckenart.json", "kirchen.json", "kartenlinien.json",
                 # der Pool für das Spiel «Geo» (pipeline/build_schweiz11.py)
                 "schweiz11.json",
                 # der Pool für «Bahnhofsuche» (pipeline/build_erraten.py)
                 "erraten.json",
                 # der Vorrat für «Tagesfahrt» (pipeline/build_tagesfahrt.py)
                 "tagesfahrt.json", "quartett.json"):
        quelle = ROOT / "data" / name
        if quelle.exists():
            shutil.copy(quelle, ZIEL / name)
            print(f"{name}: {(ZIEL / name).stat().st_size/1024:.0f} KB")
    # die 3D-Reliefs (pipeline/build_relief.py), erst auf ihrer Seite geladen
    relief = ROOT / "data" / "relief"
    if relief.exists():
        if (ZIEL / "relief").exists():
            shutil.rmtree(ZIEL / "relief")
        shutil.copytree(relief, ZIEL / "relief")
        print(f"relief/: {sum(p.stat().st_size for p in (ZIEL / 'relief').iterdir())/1024:.0f} KB")
    # Übersicht der Schweiz für «3D Schweiz» (pipeline/build_schweiz3d.py)
    uebersicht = ROOT / "data" / "schweiz3d"
    if uebersicht.exists():
        if (ZIEL / "schweiz3d").exists():
            shutil.rmtree(ZIEL / "schweiz3d")
        shutil.copytree(uebersicht, ZIEL / "schweiz3d")
    # Wanderwege für «3D Schweiz» (pipeline/build_wanderwege.py)
    wander = ROOT / "data" / "wanderwege"
    if wander.exists():
        if (ZIEL / "wanderwege").exists():
            shutil.rmtree(ZIEL / "wanderwege")
        shutil.copytree(wander, ZIEL / "wanderwege")
    # Strassen- und Bahnhofslicht für «3D Schweiz» (pipeline/build_strassenlicht.py)
    licht = ROOT / "data" / "strassenlicht"
    if licht.exists():
        if (ZIEL / "strassenlicht").exists():
            shutil.rmtree(ZIEL / "strassenlicht")
        shutil.copytree(licht, ZIEL / "strassenlicht")
    # Masten der Fahrleitung für «3D Schweiz» und den Führerstand (pipeline/build_fahrleitung.py)
    masten = ROOT / "data" / "fahrleitung"
    if masten.exists():
        if (ZIEL / "fahrleitung").exists():
            shutil.rmtree(ZIEL / "fahrleitung")
        shutil.copytree(masten, ZIEL / "fahrleitung")
    # Autos auf Autobahnen und Autostrassen für «3D Schweiz» (pipeline/build_autos.py)
    autos = ROOT / "data" / "autos"
    if autos.exists():
        if (ZIEL / "autos").exists():
            shutil.rmtree(ZIEL / "autos")
        shutil.copytree(autos, ZIEL / "autos")
    # Brücken für «3D Schweiz» (pipeline/build_bruecken3d.py)
    bruecken = ROOT / "data" / "bruecken3d"
    if bruecken.exists():
        if (ZIEL / "bruecken3d").exists():
            shutil.rmtree(ZIEL / "bruecken3d")
        shutil.copytree(bruecken, ZIEL / "bruecken3d")
    # Felsoberfläche für die Wände von «3D Schweiz» (pipeline/build_fels.py)
    fels = ROOT / "data" / "fels"
    if fels.exists():
        if (ZIEL / "fels").exists():
            shutil.rmtree(ZIEL / "fels")
        shutil.copytree(fels, ZIEL / "fels")
    # Seegrund für «3D Schweiz» (pipeline/build_seegrund.py)
    seegrund = ROOT / "data" / "seegrund"
    if seegrund.exists():
        if (ZIEL / "seegrund").exists():
            shutil.rmtree(ZIEL / "seegrund")
        shutil.copytree(seegrund, ZIEL / "seegrund")
    # Gebäude und Bäume in zwei Probeausschnitten für «3D Schweiz» (pipeline/build_schweiz3d_probe.py)
    probe = ROOT / "data" / "schweiz3d_probe"
    if probe.exists():
        if (ZIEL / "schweiz3d_probe").exists():
            shutil.rmtree(ZIEL / "schweiz3d_probe")
        shutil.copytree(probe, ZIEL / "schweiz3d_probe")
    # Luftbild für das Gelände in 3D (pipeline/build_luftbild.py), vorerst für einzelne Bergstrecken
    luftbild = ROOT / "data" / "luftbild"
    if luftbild.exists():
        if (ZIEL / "luftbild").exists():
            shutil.rmtree(ZIEL / "luftbild")
        shutil.copytree(luftbild, ZIEL / "luftbild")
        print(f"luftbild/: {sum(p.stat().st_size for p in (ZIEL / 'luftbild').iterdir())/1e6:.1f} MB")
    # gröbere Fassungen davon für die grossen Ausschnitte der Virtuellen Schweiz (pipeline/build_luftbild_grob.py)
    grob = ROOT / "data" / "luftbild_grob"
    if grob.exists():
        if (ZIEL / "luftbild_grob").exists():
            shutil.rmtree(ZIEL / "luftbild_grob")
        shutil.copytree(grob, ZIEL / "luftbild_grob")
    # Waldmischungsgrad LFI (BAFU) für Laub- und Nadelbäume (pipeline/build_waldmischung.py)
    wm = ROOT / "data" / "waldmischung"
    if wm.exists():
        if (ZIEL / "waldmischung").exists():
            shutil.rmtree(ZIEL / "waldmischung")
        shutil.copytree(wm, ZIEL / "waldmischung")
    # Nahbild: dasselbe Luftbild auf 2,5 m entlang der Bahnlinien (pipeline/build_luftbild_nah.py)
    nah = ROOT / "data" / "luftbild_nah"
    if nah.exists():
        if (ZIEL / "luftbild_nah").exists():
            shutil.rmtree(ZIEL / "luftbild_nah")
        shutil.copytree(nah, ZIEL / "luftbild_nah")
        print(f"luftbild_nah/: {sum(p.stat().st_size for p in (ZIEL / 'luftbild_nah').iterdir())/1e6:.1f} MB")
    # feines Gelände für den Führerstand: swissALTI3D auf 10 m entlang der Bahnlinien (pipeline/build_gelaende_nah.py)
    fein = ROOT / "data" / "gelaende_nah"
    if (fein / "index.json").exists():
        if (ZIEL / "gelaende_nah").exists():
            shutil.rmtree(ZIEL / "gelaende_nah")
        shutil.copytree(fein, ZIEL / "gelaende_nah")
        print(f"gelaende_nah/: {sum(p.stat().st_size for p in (ZIEL / 'gelaende_nah').iterdir())/1e6:.1f} MB")
    # scharfe Umgebung, ein Versuch auf einer kurzen Strecke (pipeline/build_scharf.py)
    scharf = ROOT / "data" / "scharf"
    if scharf.exists():
        if (ZIEL / "scharf").exists():
            shutil.rmtree(ZIEL / "scharf")
        shutil.copytree(scharf, ZIEL / "scharf")
        print(f"scharf/: {sum(p.stat().st_size for p in (ZIEL / 'scharf').iterdir())/1e6:.1f} MB")
    # Gebäude, ein Versuch auf Gümmenen–Bern (pipeline/build_gebaeude.py)
    gebaeude = ROOT / "data" / "gebaeude"
    if (gebaeude / "index.json").exists():
        if (ZIEL / "gebaeude").exists():
            shutil.rmtree(ZIEL / "gebaeude")
        shutil.copytree(gebaeude, ZIEL / "gebaeude")
        print(f"gebaeude/: {sum(p.stat().st_size for p in (ZIEL / 'gebaeude').iterdir())/1e6:.1f} MB")
    # Bäume und Wald, ein Versuch auf den Strecken der Gebäude (pipeline/build_baeume.py)
    baeume = ROOT / "data" / "baeume"
    if (baeume / "index.json").exists():
        if (ZIEL / "baeume").exists():
            shutil.rmtree(ZIEL / "baeume")
        shutil.copytree(baeume, ZIEL / "baeume")
        print(f"baeume/: {sum(p.stat().st_size for p in (ZIEL / 'baeume').iterdir())/1e6:.1f} MB")
    # Gelände der ganzen Schweiz in Kacheln (pipeline/build_gelaende.py), für «3D» auf jeder Fahrt
    gelaende = ROOT / "data" / "gelaende"
    if gelaende.exists():
        if (ZIEL / "gelaende").exists():
            shutil.rmtree(ZIEL / "gelaende")
        shutil.copytree(gelaende, ZIEL / "gelaende")
        print(f"gelaende/: {sum(p.stat().st_size for p in (ZIEL / 'gelaende').iterdir())/1e6:.1f} MB")
    # Höhe der Gleise aus swissTLM3D (pipeline/build_gleishoehe.py), für die Linie in 3D
    gleis = ROOT / "data" / "gleishoehe"
    if gleis.exists():
        if (ZIEL / "gleishoehe").exists():
            shutil.rmtree(ZIEL / "gleishoehe")
        shutil.copytree(gleis, ZIEL / "gleishoehe")
        print(f"gleishoehe/: {sum(p.stat().st_size for p in (ZIEL / 'gleishoehe').iterdir())/1e6:.1f} MB")
    # der Fahrplan (pipeline/build_fahrplan.py) entsteht erst beim Veröffentlichen
    # und ist nicht im Repository; fehlt er, fragt der Fahrtmodus nicht nach dem Zug
    fahrplan = ROOT / "data" / "fahrplan"
    if (ZIEL / "fahrplan").exists():
        shutil.rmtree(ZIEL / "fahrplan")
    if (fahrplan / "info.json").exists():
        shutil.copytree(fahrplan, ZIEL / "fahrplan")
        print(f"fahrplan/: {sum(1 for _ in (ZIEL / 'fahrplan').rglob('*.json'))} Dateien")
    else:
        print("fahrplan/: fehlt (pipeline/fetch_fahrplan.py, pipeline/build_fahrplan.py)")


def linien():
    """Das Verzeichnis der Linienseiten. nach_bahnhof führt von der
    Bahnhofsseite zu den Linien, auf denen der Bahnhof erfasst ist."""
    (ZIEL / "linien").mkdir(parents=True, exist_ok=True)
    for alt in (ZIEL / "linien").glob("*.json"):
        alt.unlink()
    eintraege, nach_bahnhof, staende = [], {}, []
    for p in sorted(LINIENPROFILE.glob("*.json"), key=lambda x: int(x.name.split(".")[0])):
        d = json.loads(p.read_text(encoding="utf-8"))
        f = json.loads((LINIEN / f"{d['linie']}.json").read_text(encoding="utf-8"))
        shutil.copy(p, ZIEL / "linien" / p.name)
        staende.append(f["datenstand"])
        eintraege.append({
            "linie": d["linie"],
            "name": d["name"],
            "bahnhoefe": f["bahnhoefe"]["anzahl_in_taktland"],
            "tunnel": (f.get("tunnel") or {}).get("anzahl_erfasst", 0),
            "bruecken": (f.get("bruecken") or {}).get("anzahl_erfasst", 0),
            "bahnuebergaenge": (f.get("bahnuebergaenge") or {}).get("anzahl_erfasst", 0),
            # die Bahn laut Schienennetz des BAV, wenn nicht die SBB; «schienennetz»:
            # die Linie fehlt in den Daten der SBB
            **({"bahn": f["netz"]["bahn"]}
               if f.get("netz") and f["netz"]["bahn"] != "SBB CFF FFS" else {}),
            # die Infrastrukturbetreiberinnen der Abschnitte laut Schienennetz des BAV, wie die
            # Quelle sie abkürzt; ohne Netzdaten keine Angabe (Michael, 2026-10-04)
            **({"isb": [x["wert"] for x in f["netz"]["nach_isb"] if x.get("wert")]}
               if f.get("netz") and f["netz"].get("nach_isb") else {}),
            **({"quelle": "schienennetz"} if f.get("quelle") == "schienennetz" else {}),
            # Bahnhöfe, die nur das Schienennetz des BAV auf dieser Linie führt
            **({"weitere_bahnhoefe": f["weitere_bahnhoefe"]["anzahl"]}
               if f.get("weitere_bahnhoefe") else {}),
        })
        for teil in ("bahnhoefe", "weitere_bahnhoefe"):
            for it in (f.get(teil) or {}).get("items", []):
                if d["linie"] not in nach_bahnhof.setdefault(str(it["uic"]), []):
                    nach_bahnhof[str(it["uic"])].append(d["linie"])
    verzeichnis = {"stand": max(staende) if staende else None, "linien": eintraege,
                   "nach_bahnhof": nach_bahnhof}
    uebersicht = ROOT / "data" / "linien_uebersicht.json"
    if uebersicht.exists():
        u = json.loads(uebersicht.read_text(encoding="utf-8"))
        verzeichnis["nicht_aufgefuehrt"] = {
            "bruecken": u["bruecken_ohne_seite"],
            "bahnuebergaenge": u["bahnuebergaenge_ohne_seite"],
            "linien": u["linien_ohne_seite_mit_bruecken_oder_bahnuebergaengen"],
        }
        # der Name jeder Linie aus «linie», auch ohne eigene Seite
        verzeichnis["namen"] = u["linien_namen"]
    (ZIEL / "linien.json").write_text(json.dumps(verzeichnis, ensure_ascii=False), encoding="utf-8")
    print(f"linien.json: {len(eintraege)} Linien, {len(nach_bahnhof)} Bahnhöfe verknüpft")


def uebersicht_daten():
    """Die Übersichten «Tunnel», «Brücken» und «Bahnübergänge»: jeder Eintrag
    unverändert aus den Fakten seiner Linie, dazu die Nummer der Linie. Die
    Brücken und Bahnübergänge auf Linien ohne eigene Seite kommen aus
    data/linien_uebersicht.json, damit sie nicht verloren gehen. generator/tests/test_uebersichten.py prüft beides."""
    linien = {}
    tunnel, bruecken, uebergaenge = [], [], []
    for p in sorted(LINIEN.glob("*.json"), key=lambda x: int(x.stem)):
        f = json.loads(p.read_text(encoding="utf-8"))
        nr = f["linie"]
        linien[str(nr)] = {"name": f["name"], "seite": (LINIENPROFILE / f"{nr}.de.json").exists()}
        tunnel += [{"linie": nr, **it} for it in (f.get("tunnel") or {}).get("items", [])]
        bruecken += [{"linie": nr, **it} for it in (f.get("bruecken") or {}).get("items", [])]
        uebergaenge += [{"linie": nr, **it} for it in (f.get("bahnuebergaenge") or {}).get("items", [])]
    u = json.loads((ROOT / "data" / "linien_uebersicht.json").read_text(encoding="utf-8"))
    for x in u["bruecken_ohne_seite_liste"]:
        linien[str(x["linie"])] = {"name": x["name"], "seite": False}
        bruecken += [{"linie": x["linie"], **it} for it in x["items"]]
    for x in u["bahnuebergaenge_ohne_seite_liste"]:
        linien[str(x["linie"])] = {"name": x["name"], "seite": False}
        uebergaenge += [{"linie": x["linie"], **it} for it in x["items"]]
    # der Tag, an dem die eigene Quelle geladen wurde, nicht der neueste aller
    # Quellen der Linien (sonst rückte ein Neuladen von «linie» den Stand vor)
    stand = u["abgerufen"]
    mit_bruecken = {str(b["linie"]) for b in bruecken}
    mit_tunnel = {str(t["linie"]) for t in tunnel}
    mit_uebergaengen = {str(b["linie"]) for b in uebergaenge}
    return {
        "tunnel": {"stand": stand["tunnel"], "quelle": "tunnel", "eintraege": tunnel,
                   "linien": {k: v for k, v in linien.items() if k in mit_tunnel}},
        "bruecken": {"stand": stand["brucken"], "quelle": "brucken", "eintraege": bruecken,
                     "ohne_seite": u["bruecken_ohne_seite"],
                     "linien": {k: v for k, v in linien.items() if k in mit_bruecken}},
        "bahnuebergaenge": {"stand": stand["bahnubergang"], "quelle": "bahnubergang", "eintraege": uebergaenge,
                            "ohne_seite": u["bahnuebergaenge_ohne_seite"],
                            "linien": {k: v for k, v in linien.items() if k in mit_uebergaengen}},
    }


def uebersichten():
    for art, d in uebersicht_daten().items():
        ziel = ZIEL / f"{art}.json"
        ziel.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        print(f"{art}.json: {len(d['eintraege'])} Einträge auf {len(d['linien'])} Linien "
              f"({ziel.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    main()
