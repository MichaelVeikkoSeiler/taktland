import type { BahnhofIndex } from '../typen'

/** Zahlen über 9999 mit Apostroph, darunter ohne (wie auf der Startseite, Michael, 2026-10-05) */
function zahl(n: number) {
  return n > 9999 ? n.toLocaleString('de-CH') : String(n)
}

/**
 * «Mehr über Taktland»: bis 2026-12-06 eine Klappe auf der Startseite, seither ein Thema weit oben unter Info
 * (Michael: «Mehr über Taktland soll grundsätzlich bei Info weit oben abgelegt werden»). Die Zahlen aus dem Index.
 */
export function MehrUeberTaktland({ index }: { index: BahnhofIndex | null }) {
  const z = index?.zahlen
  const absatz = 'mt-4 text-[15px] leading-relaxed'
  const fett = 'font-bold'
  return (
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
      <div>
      {/* «In der Schweiz fahren Züge im Taktfahrplan. Davon hat Taktland seinen Namen.» seit 2026-11-26 weg (Michael: «Entfernen») */}
      <p className="mt-3 text-[15px] leading-relaxed">
        {/* seit 2026-11-26 (Michael: «Taktland ist Lernspiel und Reisebegleiter (Auchtung: nicht Reiseplaner) zugleich. Und auch ein bisschen ein
            Nachschlagewerk. Und davon das meiste zusammengetragen aus öffen...») */}
        Taktland ist Lernspiel und Reisebegleiter zugleich. Und auch ein bisschen ein Nachschlagewerk. Das meiste davon ist zusammengetragen
        aus öffentlichen Datenbanken der Bahn, des Bundes und von swisstopo: Taktland stellt{' '}
        {index ? `${zahl(index.bahnhoefe_gesamt)} ` : ''}Bahnhöfe vor
        {z ? `, dazu ${zahl(z.linien)} Strecken mit ${zahl(z.tunnel)} Tunneln und ${zahl(z.bruecken)} Brücken.` : '.'}
      </p>
      <p className={absatz}>
        <span className={fett}>Nachschlagen.</span> Jeder Bahnhof hat eine eigene Seite, mit
        Kapiteln etwa zu den Perrons und dazu, wie viele Menschen dort ein- und aussteigen, soweit
        die Daten das hergeben. Zu jeder Strecke gibt es ihre
        Tunnel, Brücken und Bahnübergänge zu erkunden.
      </p>
      <p className={absatz}>
        <span className={fett}>Lernen.</span> Zu jedem Bahnhof gibt es Fragen, mit denen du prüfen
        kannst, was hängen geblieben ist. Dazu kommen die Spiele: Im «Duell» treten zwei Bahnhöfe,
        Strecken oder Tunnel gegeneinander an, bei «Geo» setzt du den Pin auf die Karte, bei der
        «Bahnhofsuche» errätst du einen Bahnhof aus Hinweiskarten, bei «Wo fahre ich?» erkennst du eine
        Strecke aus dem Führerstand, beim «Fahrplan-Puzzle» ordnest du die Halte eines Zugs, und bei der
        «Reisedauer» schätzt du seine Fahrzeit. Manche allein, zu mehreren auf einem Gerät oder auf
        mehreren Geräten. Im «Puzzle» setzt du Bilder von Taktland oder ein eigenes Foto zusammen, im «Quartett» stechen Bahnhöfe mit ihren Zahlen, im «Linien-Domino» legst du Stein an Stein von A nach B, und im «Memory» suchen auch die Jüngsten zwei gleiche Bilder. Bald kommt der «Gleisbau» dazu: Gleise, Bahnhöfe,
        Tunnel und Brücken auf ein Brett legen und Züge fahren lassen. Und unter Standort siehst du, was in deiner Nähe liegt.
      </p>
      <p className={absatz}>
        <span className={fett}>Mitfahren.</span> Im Zug verfolgt «Mitfahren» per GPS, wo du bist, und
        meldet einige Sekunden im Voraus, was als Nächstes kommt. Jede Art hat ihren eigenen Ton.
        Dazu kommt Sehenswertes links und rechts der Strecke, etwa Gipfel, Kulturgüter und
        Seilbahnen. Ohne selber im Zug zu sitzen, kannst du deine Wunschstrecken unter Spiele bei
        «Probefahren» abfahren, in 3D und im Führerstand. Und in der «Virtuellen Schweiz» erkundest du das
        ganze Land in 3D, mit Zügen laut Fahrplan, auf Wunsch auch mit einer VR-Brille.
      </p>
      </div>
      <div>
      <p className={`${absatz} lg:mt-3`}>
        <span className={fett}>Kein Reiseplaner.</span> Taktland sucht keine Verbindungen, plant keine Reise
        und ersetzt den offiziellen Fahrplan nicht. Den Fahrplan kennt es trotzdem: In der Virtuellen Schweiz
        fahren Züge und Schiffe laut Fahrplan, bei den Zügen mit Verspätungen und Ausfällen in Echtzeit, wo sie
        gemeldet sind. Beim Start von «Mitfahren» fragt Taktland «In welchem Zug sitzt du?» und zeigt die Züge,
        die laut Fahrplan gerade vom Start zum Ziel fahren. Und in zwei Spielen geht es um Halte und Fahrzeiten. Für deine Reise gilt der offizielle
        Fahrplan – Taktland zeigt dir, was es unterwegs zu entdecken gibt.
      </p>
      <p className={absatz}>
        <span className={fett}>Ausdrucken.</span> Das Fahrtblatt ist ein Druckbogen für unterwegs:
        oben die Karte des Wegs, unten Tunnel, Brücken, Bahnhöfe, Gipfel und Seen zum Abhaken. Zum
        Beispiel zur Unterhaltung mit Kindern. Es steht in der Reisetasche.
      </p>
      <p className={absatz}>
        <span className={fett}>Festhalten.</span> Was du durchfährst, sammelt Taktland in der
        Reisetasche: im Logbuch jede Fahrt, im Sammelheft jeden Bahnhof, Tunnel, jede Brücke und jeden Bahnübergang.
      </p>
      <p className={absatz}>
        <span className={fett}>Ehrlich.</span> Wo die Daten schweigen, sagt Taktland das, statt zu
        raten. Taktland ist kostenlos, braucht kein Konto, und dein Fortschritt bleibt auf deinem
        Gerät.
      </p>
      </div>
      </div>
  )
}
