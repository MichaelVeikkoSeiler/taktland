/**
 * «Mitfahren zum Hören» (Michael, 2026-11-28: «Könnte man in Taktland eine Hilfe für Blinde oder Gehörlose machen? Ohne dabei eine Bahnunternehmung der
 * Schweiz in irgendeiner Form zu konkurrenzieren?», dann «Ja, bitte so bauen»): die Meldungen beim Fahren mit der Sprachausgabe des Geräts vorgelesen
 * (Web Speech API, auf dem Gerät, nichts wird gesendet), dazu «Wo bin ich?»; solange vorgelesen wird, bleibt der Bildschirm an, wo der Browser es
 * erlaubt (Screen Wake Lock), denn mit gesperrtem Bildschirm stoppen GPS und Stimme
 */

export const vorlesenMoeglich = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** eine Stimme auf Deutsch, Schweiz zuerst */
function stimme(): SpeechSynthesisVoice | null {
  const alle = speechSynthesis.getVoices()
  return alle.find((v) => v.lang === 'de-CH') ?? alle.find((v) => v.lang === 'de-DE') ?? alle.find((v) => v.lang.startsWith('de')) ?? null
}

/** einen Satz sprechen; unterbrechen bricht ab, was gerade gesprochen wird */
export function sprechen(text: string, unterbrechen = false) {
  if (!vorlesenMoeglich() || !text.trim()) return
  if (unterbrechen) speechSynthesis.cancel()
  // «6'286» ohne Apostroph, sonst liest manche Stimme ihn mit
  const u = new SpeechSynthesisUtterance(text.replace(/(\d)['’](\d)/g, '$1$2'))
  const s = stimme()
  if (s) u.voice = s
  u.lang = s?.lang ?? 'de-CH'
  u.rate = 1
  speechSynthesis.speak(u)
}

export function verstummen() { if (vorlesenMoeglich()) speechSynthesis.cancel() }

/** der Hinweis beim Einschalten: was Taktland erzählt und was nicht */
export const VORLESEN_HINWEIS = 'Taktland erzählt die Strecke: Tunnel, Brücken, Bahnhöfe und was du gewählt hast. '
  + 'Für Gleis, Anschlüsse und das Aussteigen nutze die Ansagen im Zug oder die App deiner Bahn. Lass den Bildschirm eingeschaltet, sonst verstummt Taktland.'

type Sperre = { release: () => Promise<void> }
let sperre: Sperre | null = null
/** den Bildschirm wach halten, solange vorgelesen wird; ohne Unterstützung des Browsers geschieht nichts */
export async function wachHalten(an: boolean) {
  const nav = navigator as Navigator & { wakeLock?: { request: (art: 'screen') => Promise<Sperre> } }
  if (!an) { await sperre?.release().catch(() => {}); sperre = null; return }
  if (sperre || !nav.wakeLock) return
  try { sperre = await nav.wakeLock.request('screen') } catch { sperre = null }
}
