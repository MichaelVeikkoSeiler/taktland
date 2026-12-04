<?php
/**
 * Die Zahlen des Zählers als Tabelle, neueste zuerst. Der Ordner «liste» ist
 * bei cyon mit einem Passwort geschützt (Sicherheit → Verzeichnisschutz).
 * ?csv lädt die Rohdaten herunter.
 */
$datei = __DIR__ . '/../daten/zaehler.csv';
$text = is_file($datei) ? file_get_contents($datei) : "tag,web,app,neu\n";

// Bereiche der App (seit 2026-12-03): je Tag und Name eine Zahl
$bDatei = __DIR__ . '/../daten/bereiche.csv';
$bText = is_file($bDatei) ? file_get_contents($bDatei) : "tag,bereich,zahl\n";
if (isset($_GET['bereiche'])) {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="taktland-bereiche.csv"');
    echo $bText;
    exit;
}
date_default_timezone_set('Europe/Zurich');
$tage = [];
for ($i = 0; $i < 30; $i++) $tage[] = date('Y-m-d', strtotime("-$i day"));
$bereiche = [];
foreach (array_slice(explode("\n", trim($bText)), 1) as $z) {
    $t = explode(',', $z);
    if (count($t) !== 3) continue;
    [$tag, $b, $n] = $t;
    $bereiche[$b] ??= ['heute' => 0, 'gestern' => 0, 'w' => 0, 'm' => 0, 'total' => 0];
    $n = (int) $n;
    $k = array_search($tag, $tage, true);
    if ($k === 0) $bereiche[$b]['heute'] += $n;
    if ($k === 1) $bereiche[$b]['gestern'] += $n;
    if ($k !== false && $k < 7) $bereiche[$b]['w'] += $n;
    if ($k !== false) $bereiche[$b]['m'] += $n;
    $bereiche[$b]['total'] += $n;
}
uasort($bereiche, fn($a, $b) => [$b['m'], $b['total']] <=> [$a['m'], $a['total']]);
/** lesbare Namen, sonst der Name aus der Adresse */
const NAMEN = [
    'start' => 'Startseite', 'schweiz3d' => 'Virtuelle Schweiz', 'tagesfahrt' => 'Tagesfahrt geöffnet', 'tagesfahrt-ziel' => 'Tagesfahrt zu Ende gespielt',
    'fahrt' => 'Mitfahren', 'modellbahn' => 'Probefahren', 'spiele' => 'Spiele (Übersicht)', 'bahnhoefe' => 'Bahnhöfe (Liste)', 'bahnhof' => 'Bahnhofseite',
    'linie' => 'Linienseite', 'linien' => 'Linien (Liste)', 'strecken' => 'Strecke', 'standort' => 'In deiner Nähe', 'logbuch' => 'Logbuch',
    'sammelheft' => 'Sammelheft', 'favoriten' => 'Favoriten', 'fahrtblatt' => 'Fahrblatt', 'anleitung' => 'Info', 'einstellungen' => 'Einstellungen',
    'duell' => 'Duell', 'schweiz11' => 'Geo', 'erraten' => 'Bahnhofsuche', 'wobinich' => 'Wo fahre ich?', 'puzzle' => 'Fahrplan-Puzzle',
    'fahrzeit' => 'Reisedauer', 'bilderpuzzle' => 'Puzzle', 'domino' => 'Linien-Domino', 'quartett' => 'Quartett', 'gleisbau' => 'Gleisbau', 'memory' => 'Memory',
    'tunnel' => 'Tunnel', 'bruecken' => 'Brücken', 'bahnuebergaenge' => 'Bahnübergänge',
];

if (isset($_GET['csv'])) {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="taktland-zaehler.csv"');
    echo $text;
    exit;
}

$zeilen = [];
foreach (array_slice(explode("\n", trim($text)), 1) as $z) {
    $t = explode(',', $z);
    if (count($t) === 4) $zeilen[] = $t;
}
$zeilen = array_reverse($zeilen);
// Total über alle Tage (Michael, 2026-10-12). «app» summiert Geräte je Tag: ein Gerät, das an
// zehn Tagen öffnet, zählt zehnmal. Verschiedene Geräte insgesamt ergibt erst die Summe von «neu».
$summe = [0, 0, 0];
foreach ($zeilen as $t) for ($i = 0; $i < 3; $i++) $summe[$i] += (int) $t[$i + 1];
$zahl = fn($n) => number_format($n, 0, '.', "'");
$h = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
?><!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Zähler Taktland</title>
<style>
  body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; margin: 24px 16px; color: #212121; }
  h1 { font-size: 24px; margin: 0 0 8px; }
  p { color: #767676; margin: 0 0 16px; max-width: 40em; }
  table { border-collapse: collapse; }
  th, td { padding: 6px 14px; text-align: right; border-bottom: 1px solid #e5e5e5; font-variant-numeric: tabular-nums; }
  th:first-child, td:first-child { text-align: left; }
  th { font-weight: 600; }
  tfoot td { font-weight: 700; border-top: 2px solid #212121; border-bottom: 0; }
  /* die beiden Teile nebeneinander, auf schmalen Bildschirmen untereinander (Michael, 2026-12-04: «neben den bisherigen anordnen statt unterhalb») */
  .spalten { display: flex; flex-wrap: wrap; gap: 32px 56px; align-items: flex-start; }
  .spalten > section { flex: 1 1 420px; min-width: 0; max-width: 100%; overflow-x: auto; }
  .spalten p { max-width: none; }
  h2 { font-size: 20px; margin: 0 0 8px; }
  th small { display: block; font-weight: 400; color: #767676; }
</style>
</head>
<body>
<h1>Zähler Taktland</h1>
<div class="spalten">
<section>
<h2>taktland.ch und App</h2>
<p>taktland.ch: wie oft die Webseite aufgerufen wurde (jeder Aufruf zählt). App: wie viele Geräte die App (taktland.ch/app) an diesem
   Tag geöffnet haben, davon neu: zum ersten Mal. Ohne Netz, mit Werbeblocker oder hinter manchem Firmenfilter
   zählt nichts; die Zahlen sind eine Untergrenze.</p>
<?php if (!$zeilen): ?>
<p>Noch keine Zahlen.</p>
<?php else: ?>
<table>
  <tr><th>Tag</th><th>taktland.ch<small>Aufrufe</small></th><th>App<small>Geräte</small></th><th>davon neu<small>Geräte</small></th></tr>
  <?php foreach ($zeilen as [$tag, $web, $app, $neu]): ?>
  <tr><td><?= $h($tag) ?></td><td><?= $h($web) ?></td><td><?= $h($app) ?></td><td><?= $h($neu) ?></td></tr>
  <?php endforeach; ?>
  <tfoot>
  <tr><td>Total, <?= count($zeilen) ?> Tage</td><td><?= $zahl($summe[0]) ?></td><td><?= $zahl($summe[1]) ?></td><td><?= $zahl($summe[2]) ?></td></tr>
  </tfoot>
</table>
<p style="margin-top:12px">Total: die Summe aller Tage. Bei «App» zählt ein Gerät an jedem Tag, an dem es
   Taktland öffnet, also mehrmals; wie viele verschiedene Geräte es insgesamt waren, zeigt das Total von «davon neu».</p>
<?php endif; ?>
<p style="margin-top:16px"><a href="?csv">Als CSV herunterladen</a></p>
</section>

<section>
<h2>Wohin die Leute in der App gehen</h2>
<p>Wie oft ein Bereich der App geöffnet wurde, ohne Kennung: wer im selben Bereich bleibt, zählt nicht nochmals, wer hin und her wechselt,
   mehrmals. «Tagesfahrt zu Ende gespielt» zählt fertige Fahrten. Gezählt seit dem 3. Dezember 2026, eigene Geräte ausgenommen.</p>
<?php if (!$bereiche): ?>
<p>Noch keine Zahlen.</p>
<?php else: ?>
<table>
  <tr><th>Bereich</th><th>heute</th><th>gestern</th><th>7 Tage</th><th>30 Tage</th><th>Total</th></tr>
  <?php foreach ($bereiche as $b => $z): ?>
  <tr><td><?= $h(NAMEN[$b] ?? $b) ?></td><td><?= $zahl($z['heute']) ?></td><td><?= $zahl($z['gestern']) ?></td><td><?= $zahl($z['w']) ?></td><td><?= $zahl($z['m']) ?></td><td><?= $zahl($z['total']) ?></td></tr>
  <?php endforeach; ?>
</table>
<?php endif; ?>
<p style="margin-top:16px"><a href="?bereiche">Bereiche als CSV herunterladen</a></p>
</section>
</div>
</body>
</html>
