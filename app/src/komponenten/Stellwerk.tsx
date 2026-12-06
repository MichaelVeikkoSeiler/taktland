import { Zurueck } from './Zurueck'
import { SpielTitel } from './SpielTitel'

/** Stellwerk: im Bau, nur auf den eigenen Geräten (Michael, 2026-12-06: «Alles was du baust darf nur ich sehen. Du hast 8h Zeit die 5 aufzubauen») */
export function Stellwerk() {
  return (
    <div className="px-4 pb-6">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Stellwerk" />
      <p className="mt-3">Wird gebaut.</p>
    </div>
  )
}
