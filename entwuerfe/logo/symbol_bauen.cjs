// baut logo.svg (weisses Zeichen der Marke auf Karmin) und die PNG-Symbole der App und von taktland.ch
const { chromium } = require('playwright')
const fs = require('fs')
const Z = '/tmp/claude-0/zumain/'
const K = '#a8102e'
const zeichen = `<g fill="none" stroke="#fff" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"><path d="M119 398H547"/><path d="M273 249L330 250L340 250.5L350 253L360 255.5L370 258.5L380 263L390 268L400 275L410 282.5L420 291L430 301L440 311.5L450 322L460 333L470 342L480 350L490 356.5L547 396"/><path d="M218 552L300 550L310 548.5L320 546.5L330 544L340 541L350 537.5L360 533.5L370 529L380 523.5L390 517L400 510.5L410 502.5L420 494L430 485.5L440 476L450 466.5L460 457.5L470 449L480 442L490 436.5L547 396"/></g><g fill="${K}" stroke="#fff" stroke-width="38"><circle cx="273" cy="247" r="45"/><circle cx="119" cy="398" r="43"/><circle cx="218" cy="553" r="44"/><circle cx="547" cy="396" r="45"/></g>`
// Mitte des Zeichens (mit Strich) und Grösse; breit: Anteil der Kachel, den es in der Breite füllt
const svg = (breit, ecke) => {
  const s = (100 * breit) / 554
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>Taktland</title><rect width="100" height="100" rx="${ecke}" fill="${K}"/><g transform="translate(50 50) scale(${s.toFixed(5)}) translate(-334 -399.5)">${zeichen}</g></svg>`
}
const normal = svg(0.74, 20)
fs.writeFileSync(Z + 'app/public/logo.svg', normal)
fs.writeFileSync(Z + 'web/logo.svg', normal)
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage()
  const png = async (inhalt, px, datei) => {
    await p.setViewportSize({ width: px, height: px })
    await p.setContent(`<html><body style="margin:0;background:transparent">${inhalt.replace('<svg ', `<svg width="${px}" height="${px}" `)}</body></html>`)
    for (const d of datei) await p.screenshot({ path: d, omitBackground: true })
  }
  await png(normal, 192, [Z + 'app/public/icon-192.png', Z + 'web/icon-192.png'])
  await png(normal, 512, [Z + 'app/public/icon-512.png'])
  // maskierbar und für Apple ohne runde Ecken, das Zeichen kleiner (sichere Zone)
  await png(svg(0.56, 0), 512, [Z + 'app/public/icon-maskable-512.png'])
  await png(svg(0.66, 0), 180, [Z + 'app/public/apple-touch-icon.png', Z + 'web/apple-touch-icon.png'])
  await png(normal, 256, [__dirname + '/symbol-vorschau.png'])
  await b.close()
})()
