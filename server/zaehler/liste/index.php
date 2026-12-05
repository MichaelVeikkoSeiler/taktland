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

/*
 * Seit 2026-12-04 übersichtlicher (Michael: «Kann man diese Tabellen schöner und übersichtlicher gestalten? ZB. oben links im Text mit Abschnitten?»):
 * oben Kennzahlen, links die Erklärung in Abschnitten, daneben je Tag und die Bereiche, je mit einem Balken; Farben wie Taktland
 */
$heute = $tage[0];
$k = ['web' => [0, 0, 0, 0], 'app' => [0, 0, 0, 0], 'neu' => [0, 0, 0, 0]]; // heute, 7 Tage, 30 Tage, Total
foreach ($zeilen as [$tag, $web, $app, $neu]) {
    $pos = array_search($tag, $tage, true);
    foreach (['web' => $web, 'app' => $app, 'neu' => $neu] as $art => $n) {
        $n = (int) $n;
        if ($pos === 0) $k[$art][0] += $n;
        if ($pos !== false && $pos < 7) $k[$art][1] += $n;
        if ($pos !== false) $k[$art][2] += $n;
        $k[$art][3] += $n;
    }
}
$hoechstTag = max(1, ...array_map(fn($t) => max((int) $t[1], (int) $t[2]), $zeilen ?: [[0, 0, 0, 0]]));
$hoechstBereich = max(1, ...array_values(array_map(fn($z) => $z['m'], $bereiche ?: [['m' => 0]])));
$wochentag = ['Mon' => 'Mo', 'Tue' => 'Di', 'Wed' => 'Mi', 'Thu' => 'Do', 'Fri' => 'Fr', 'Sat' => 'Sa', 'Sun' => 'So'];
$datum = fn($tag) => strtr(date('D', strtotime($tag)), $wochentag) . ' ' . date('d.m.Y', strtotime($tag));
?><!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Zähler Taktland</title>
<style>
  :root { color-scheme: light dark; --karmin: #a8102e; --grau: #767676; --linie: #e5e5e5; --kachel: #ebebeb; --text: #212121; --web: #5a5a5a; --grund: #fff; }
  /* Dunkelmodus nach der Einstellung des Geräts wie in der App (seit 2026-12-05, Michael: «Kann man auch einen Dunkelmodus konfigurieren?»); Farben gewählt, Karmin wie in der App */
  @media (prefers-color-scheme: dark) {
    :root { --karmin: #d63a55; --grau: #a3a3a3; --linie: #3a3a3a; --kachel: #2a2a2a; --text: #f2f2f2; --web: #b4b4b4; --grund: #141414; }
  }
  * { box-sizing: border-box; }
  body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; margin: 0; padding: 24px 16px 40px; color: var(--text); background: var(--grund); }
  .rahmen { max-width: 1240px; margin: 0 auto; }
  header { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 20px; }
  header h1 { font-size: 26px; margin: 0; }
  .marke { width: 34px; height: 34px; display: block; }
  .stand { color: var(--grau); font-size: 14px; margin-left: auto; }
  .kennzahlen { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin-bottom: 28px; }
  .kz { background: var(--kachel); border-radius: 12px; padding: 14px 16px; }
  .kz h3 { margin: 0 0 2px; font-size: 15px; display: flex; align-items: center; gap: 8px; }
  .kz h3 i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
  .kz .wie { color: var(--grau); font-size: 12px; margin: 0 0 10px; }
  .kz .zahlen { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .kz .zahlen b { display: block; font-size: 22px; font-variant-numeric: tabular-nums; }
  .kz .zahlen span { color: var(--grau); font-size: 12px; }
  .inhalt { display: grid; grid-template-columns: minmax(220px, 280px) minmax(0, 1fr) minmax(0, 1fr); gap: 32px; align-items: start; }
  @media (max-width: 1100px) { .inhalt { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .erklaerung { grid-column: 1 / -1; order: 3; } }
  @media (max-width: 720px) { .inhalt { grid-template-columns: minmax(0, 1fr); } }
  h2 { font-size: 19px; margin: 0 0 12px; }
  .erklaerung section { border-left: 3px solid var(--kachel); padding: 2px 0 2px 12px; margin-bottom: 16px; }
  .erklaerung h4 { margin: 0 0 4px; font-size: 14px; }
  .erklaerung p { margin: 0; color: var(--grau); font-size: 13.5px; line-height: 1.45; }
  @media (max-width: 1100px) { .erklaerung { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0 20px; } .erklaerung h2 { grid-column: 1 / -1; } }
  .tafel { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { padding: 7px 8px; text-align: right; border-bottom: 1px solid var(--linie); font-variant-numeric: tabular-nums; white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; }
  th { font-weight: 600; font-size: 13px; color: var(--grau); }
  tr.heute td { font-weight: 700; }
  tr.we td:first-child { color: var(--grau); }
  tfoot td { font-weight: 700; border-top: 2px solid var(--text); border-bottom: 0; }
  td.balken { width: 34%; min-width: 90px; }
  /* bei den Bereichen der Balken (30 Tage) unter dem Namen, höchstens 160 Bildpunkte */
  .b.klein { height: 4px; max-width: 160px; margin-top: 4px; }
  .b { display: block; height: 7px; border-radius: 4px; margin: 2px 0; }
  .b.web { background: var(--web); } .b.app { background: var(--karmin); }
  .legende { display: flex; gap: 14px; font-size: 12px; color: var(--grau); margin: -4px 0 8px; }
  .legende i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; margin-right: 5px; vertical-align: -1px; }
  .leer { color: var(--grau); }
  .unten { margin-top: 24px; font-size: 14px; display: flex; gap: 20px; flex-wrap: wrap; }
  a { color: var(--karmin); }
</style>
</head>
<body>
<div class="rahmen">
<header>
  <svg class="marke" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="20" fill="#a8102e"/><path d="M19 26.5H81M50 26.5V62C50 71 56 77.5 70.5 80.5" fill="none" stroke="#fff" stroke-width="8"/><g fill="#fff"><circle cx="19" cy="26.5" r="10.2"/><circle cx="50" cy="26.5" r="10.2"/><circle cx="81" cy="26.5" r="10.2"/><circle cx="50" cy="54" r="10.2"/><circle cx="70.5" cy="80.5" r="10.2"/></g><g fill="#a8102e"><circle cx="19" cy="26.5" r="4.5"/><circle cx="50" cy="26.5" r="4.5"/><circle cx="81" cy="26.5" r="4.5"/><circle cx="50" cy="54" r="4.5"/><circle cx="70.5" cy="80.5" r="4.5"/></g></svg>
  <h1>Zähler Taktland</h1>
  <span class="stand">Stand: <?= $h($datum($heute)) ?>, <?= date('H:i') ?> Uhr</span>
</header>

<div class="kennzahlen">
  <?php foreach ([['web', 'taktland.ch', 'Aufrufe der Webseite', 'var(--web)'], ['app', 'App', 'Geräte je Tag, zusammengezählt', 'var(--karmin)'], ['neu', 'Neue Geräte', 'zum ersten Mal in der App', '#d98a99']] as [$art, $titel, $wie, $farbe]): ?>
  <div class="kz">
    <h3><i style="background:<?= $farbe ?>"></i><?= $h($titel) ?></h3>
    <p class="wie"><?= $h($wie) ?></p>
    <div class="zahlen">
      <?php foreach (['heute', '7 Tage', '30 Tage', 'Total'] as $i => $wann): ?>
      <div><b><?= $zahl($k[$art][$i]) ?></b><span><?= $wann ?></span></div>
      <?php endforeach; ?>
    </div>
  </div>
  <?php endforeach; ?>
</div>

<div class="inhalt">
  <aside class="erklaerung">
    <h2>So wird gezählt</h2>
    <section><h4>taktland.ch</h4><p>Jeder Aufruf der Webseite zählt, auch wenn dieselbe Person mehrmals kommt.</p></section>
    <section><h4>App</h4><p>Wie viele Geräte die App (taktland.ch/app) an einem Tag geöffnet haben, jedes Gerät höchstens einmal am Tag. Im Total zählt ein Gerät an jedem Tag, an dem es kommt.</p></section>
    <section><h4>Neue Geräte</h4><p>Geräte, die die App zum ersten Mal öffnen. Ihr Total ist die Zahl der verschiedenen Geräte insgesamt.</p></section>
    <section><h4>Bereiche</h4><p>Wie oft ein Bereich der App geöffnet wurde. Wer im selben Bereich bleibt, zählt nicht nochmals, wer hin und her wechselt, mehrmals. «Tagesfahrt zu Ende gespielt» zählt fertige Fahrten. Seit dem 3. Dezember 2026.</p></section>
    <section><h4>Ohne Kennung</h4><p>Nur Zahlen je Tag, keine IP-Adresse, keine Kennung, keine Uhrzeit. Eigene Geräte sind ausgenommen.</p></section>
    <section><h4>Untergrenze</h4><p>Ohne Netz, mit Werbeblocker oder hinter manchem Firmenfilter zählt nichts. Die wirklichen Zahlen sind eher höher.</p></section>
  </aside>

  <section class="tafel">
    <h2>Je Tag</h2>
    <div class="legende"><span><i style="background:var(--web)"></i>taktland.ch</span><span><i style="background:var(--karmin)"></i>App</span></div>
    <?php if (!$zeilen): ?><p class="leer">Noch keine Zahlen.</p><?php else: ?>
    <table>
      <thead><tr><th>Tag</th><th>taktland.ch</th><th>App</th><th>neu</th><th></th></tr></thead>
      <tbody>
      <?php foreach ($zeilen as [$tag, $web, $app, $neu]): $we = in_array(date('N', strtotime($tag)), ['6', '7'], true); ?>
      <tr class="<?= $tag === $heute ? 'heute' : '' ?> <?= $we ? 'we' : '' ?>">
        <td><?= $h($datum($tag)) ?></td><td><?= $zahl((int) $web) ?></td><td><?= $zahl((int) $app) ?></td><td><?= $zahl((int) $neu) ?></td>
        <td class="balken"><span class="b web" style="width:<?= round(100 * (int) $web / $hoechstTag) ?>%"></span><span class="b app" style="width:<?= round(100 * (int) $app / $hoechstTag) ?>%"></span></td>
      </tr>
      <?php endforeach; ?>
      </tbody>
      <tfoot><tr><td>Total, <?= count($zeilen) ?> Tage</td><td><?= $zahl($summe[0]) ?></td><td><?= $zahl($summe[1]) ?></td><td><?= $zahl($summe[2]) ?></td><td></td></tr></tfoot>
    </table>
    <?php endif; ?>
  </section>

  <section class="tafel">
    <h2>Wohin die Leute in der App gehen</h2>
    <div class="legende"><span>sortiert nach den letzten 30 Tagen</span></div>
    <?php if (!$bereiche): ?><p class="leer">Noch keine Zahlen.</p><?php else: ?>
    <table class="bereiche">
      <thead><tr><th>Bereich</th><th>heute</th><th>gestern</th><th>7 Tage</th><th>30 Tage</th><th>Total</th></tr></thead>
      <tbody>
      <?php foreach ($bereiche as $b => $z): ?>
      <tr><td><?= $h(NAMEN[$b] ?? $b) ?><span class="b app klein" style="width:<?= round(100 * $z['m'] / $hoechstBereich) ?>%"></span></td><td><?= $zahl($z['heute']) ?></td><td><?= $zahl($z['gestern']) ?></td><td><?= $zahl($z['w']) ?></td><td><?= $zahl($z['m']) ?></td><td><?= $zahl($z['total']) ?></td></tr>
      <?php endforeach; ?>
      </tbody>
    </table>
    <?php endif; ?>
  </section>
</div>

<p class="unten"><a href="?csv">Je Tag als CSV</a><a href="?bereiche">Bereiche als CSV</a></p>
</div>
</body>
</html>
