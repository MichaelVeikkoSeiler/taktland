import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'

/** Rangieren: im Bau, nur auf den eigenen Geräten (Michael, 2026-12-06: «Alles was du baust darf nur ich sehen. Du hast 8h Zeit die 5 aufzubauen») */
export function Rangieren() {
  return (
    <div className="px-4 pb-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Rangieren" />
      <p className="mt-3">Wird gebaut.</p>
    </div>
  )
}
