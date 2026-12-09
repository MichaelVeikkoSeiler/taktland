// baut die PNG-Symbole der App und von taktland.ch aus Michaels Symbol (entwuerfe/logo/svg/taktland-symbol.svg, 2026-12-09)
const { chromium } = require('playwright')
const Z = '/tmp/claude-0/zumain/'
const K = '#a8102e'
const zeichen = `<g fill="none" stroke="#fff" stroke-width="4.18" stroke-miterlimit="10" opacity=".95"><circle cx="43.39" cy="28.25" r="6.47"/><circle cx="21.55" cy="49.72" r="6.47"/><circle cx="82.6" cy="49.72" r="6.47"/><circle cx="35.61" cy="71.2" r="6.47"/><path d="M28.02 49.72H76.13"/><path d="M49.99,28.15s9.36-.61,16.04,7.41c5.88,7.06,11.69,9.2,11.69,9.2"/><path d="M77.99,54.59s-7.33,4.79-12.73,9.57c-7.63,6.75-14.56,7.89-23.31,7.59"/></g>`
// k: Grösse des Zeichens gegenüber Michaels Symbol, ecke: Rundung des Quadrats
const svg = (k, ecke) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${ecke}" fill="${K}"/><g transform="translate(50 50) scale(${k}) translate(-52.07 -49.72)">${zeichen}</g></svg>`
const normal = svg(1, 20)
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
  await png(svg(0.76, 0), 512, [Z + 'app/public/icon-maskable-512.png'])
  await png(svg(0.89, 0), 180, [Z + 'app/public/apple-touch-icon.png', Z + 'web/apple-touch-icon.png'])
  await png(normal, 256, [__dirname + '/symbol-vorschau.png'])
  await b.close()
})()
