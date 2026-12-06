/**
 * Das Zeichen der Marke allein, ohne Quadrat (seit 2026-12-06): vier Ringe, drei Linien zum Knoten, wie in logo.svg (entwuerfe/logo/symbol_bauen.cjs);
 * grund füllt die Ringe innen, damit die Linien darin verschwinden, er muss dem Grund darunter entsprechen
 */
export function Zeichen({ grund, farbe = '#fff', klasse }: { grund: string; farbe?: string; klasse?: string }) {
  return (
    <svg viewBox="42 168 584 464" className={klasse} aria-hidden="true">
      <g fill="none" stroke={farbe} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round">
        <path d="M119 398H547" />
        <path d="M273 249L330 250L340 250.5L350 253L360 255.5L370 258.5L380 263L390 268L400 275L410 282.5L420 291L430 301L440 311.5L450 322L460 333L470 342L480 350L490 356.5L547 396" />
        <path d="M218 552L300 550L310 548.5L320 546.5L330 544L340 541L350 537.5L360 533.5L370 529L380 523.5L390 517L400 510.5L410 502.5L420 494L430 485.5L440 476L450 466.5L460 457.5L470 449L480 442L490 436.5L547 396" />
      </g>
      <g fill={grund} stroke={farbe} strokeWidth={38}>
        <circle cx={273} cy={247} r={45} /><circle cx={119} cy={398} r={43} /><circle cx={218} cy={553} r={44} /><circle cx={547} cy={396} r={45} />
      </g>
    </svg>
  )
}
