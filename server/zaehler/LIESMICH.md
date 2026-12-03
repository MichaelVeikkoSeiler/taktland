# Zähler für taktland.ch

Läuft auf `zaehler.taktland.ch` (Webhosting bei cyon, Ordner `public_html/zaehler.taktland.ch`),
nicht bei GitHub. Von Hand hochladen, wenn sich hier etwas ändert.

- `zaehlen.php` zählt `web`, `app` und `neu`, nur mit Herkunft taktland.ch; seit 2026-12-03 dazu `w=b&b=NAME`: je Bereich der App
  (Teil der Adresse nach `#/`, ohne Nummern) und `tagesfahrt-ziel`, je Tag in `daten/bereiche.csv`, höchstens 120 Namen je Tag
- `daten/zaehler.csv` entsteht beim ersten Zählen; `daten/.htaccess` sperrt den Ordner
- `liste/` zeigt die Tabelle; den Ordner bei cyon unter Sicherheit mit Passwort schützen
