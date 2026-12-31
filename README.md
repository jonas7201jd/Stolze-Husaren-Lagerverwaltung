# Stolze-Husaren-Lagerverwaltung

## Sprint 7 – Datensicherung und Excel-Export

Sie können den gesamten Bestand als JSON-Datei sichern und wiederherstellen.
Für Excel steht ein separater CSV-Export bereit. Nur fiktive Testdaten verwenden.

### Wechsel von Sprint 6

Schließen Sie alle geöffneten Fenster der Anwendung. Entpacken Sie die neue
Version und ersetzen Sie die Programmdateien im bisherigen Testordner.
Verwenden Sie denselben Pfad zur index.html und dasselbe Browserprofil.
Sprint 7 nutzt dieselbe lokale Datenbankversion 4 wie Sprint 6.
Das Dashboard liest die vorhandenen Daten und ändert keine Inventarpositionen.
Nutzen Sie für einen unabhängigen Test ein separates Browserprofil.
Eine Kopie des Programmordners sichert keine Browserdaten.

### Start auf Windows (T01)

1. Falls als ZIP erhalten, mit Rechtsklick „Alle extrahieren“ wählen.
   Den ganzen entpackten Ordner zusammenlassen.
2. Internet zum Test trennen. Per Doppelklick auf **index.html** starten.
   Falls nötig über Rechtsklick „Öffnen mit“ Edge oder Chrome wählen.
   Ein normales Fenster verwenden, kein privates Fenster.
3. Alle fünf Menüpunkte anklicken. Überschrift und Markierung müssen wechseln.
   Die Bedienung mit Tab und Eingabetaste ist ebenfalls möglich.

Es sind keine Installation, Anmeldung oder Serververbindung erforderlich.
Die Darstellung liegt in css/styles.css, die Navigation in js/app.js.

### Speicherung auf diesem PC prüfen (T02)

1. „Technischen Speichertest öffnen“ anklicken. Die separate Seite
   tests/speichertest.html mit tests/speichertest.js liest beim Öffnen nur.
   Beim ersten Mal ist ein fehlender Prüfwert normal.
2. „Test starten“ einmal drücken. Die angezeigte geänderte Nummer notieren.
3. F5 drücken und die Nummer vergleichen. Den Test nicht neu starten.
4. Den Browser über sein Menü vollständig beenden. Am selben Ort index.html
   im selben Browser und Profil öffnen und wieder zum Speichertest gehen.
   Die Nummer muss erneut übereinstimmen.
5. Bitte Browsername, beide Vergleiche und eventuelle Fehlermeldungen melden.
   Bei fehlender oder anderer Nummer ist die Speicherung unzuverlässig.
   Dann vor weiteren Schritten die Speicherlösung abstimmen.

Lokale Dateien können je nach Browser unterschiedliche Speicherrechte haben.
Browserdaten können gelöscht werden. Ohne vorherige Sicherung weder Dateien
verschieben oder umbenennen noch das Profil wechseln. Der Test ist keine
Garantie für dauerhafte Speicherung. Die Stammdaten liegen getrennt vom Speichertest in der lokalen IndexedDB.

### Sicherung und Wiederherstellung in Edge prüfen (Sprint 7, T17–T20)

Schließen Sie andere Fenster der Anwendung. Verwenden Sie für die Wiederherstellung
nur entbehrliche Testdaten, am besten in einem separaten normalen Edge-Profil.
Die Sicherung ist unverschlüsselt. Bewahren Sie sie außerhalb des Programmordners
an einem geschützten Ort auf. Keine Sicherungen ins GitHub-Repository hochladen.

1. Wählen Sie „Datensicherung“ und „JSON-Sicherung herunterladen“. Prüfen Sie
   mit Strg+J in Edge, ob die datierte Datei vollständig heruntergeladen wurde.
   Bewahren Sie diese erste Sicherung unverändert auf.
2. Notieren Sie die Inventarnummern, Lagerorte, Stammdaten, Sortierung und
   Spaltenbreiten. Legen Sie eine zusätzliche Testposition und einen Teststandort
   an. Ändern Sie eine Spaltenbreite.
3. Wählen Sie unter „JSON-Datei auswählen“ die erste Sicherung. Prüfen Sie die
   Gegenüberstellung. Klicken Sie auf „Abbrechen“. Alle Änderungen müssen bleiben.
4. Wählen Sie die Datei erneut und klicken Sie auf „Aktuellen Stand als JSON
   sichern“. Prüfen Sie den zweiten Download. Erst „Bestand ersetzen“ tauscht
   alle Daten und die Tabellenansicht aus. Es findet keine Zusammenführung statt.
   Das gilt auch für eine leere Sicherung.
5. Kontrollieren Sie nach F5 und einem Neustart, ob der Stand aus Schritt 1
   wieder vorhanden ist. Die zwischenzeitlich vergebenen SH- und LO-Nummern
   dürfen bei der nächsten Anlage im selben Profil nicht erneut vergeben werden.
   Auf einem anderen Gerät sind nur die Zählerstände der Sicherung bekannt.
6. Erstellen Sie im Editor eine Datei mit dem Inhalt { und speichern Sie sie
   als fehler.json. Diese Datei muss ohne Änderung des Bestands abgewiesen werden.

Die Sicherung enthält Inventar, Kategorien, Einheiten, Lagerorte, Zählerstände
und die Tabellenkonfiguration. Temporäre Suchbegriffe, Filter und die getrennte
Testdatenbank gehören nicht zur Sicherung.

### CSV in Excel prüfen (Sprint 7, T19)

1. Geben Sie bei einer Testposition eine Beschreibung mit Umlaut, Semikolon,
   Anführungszeichen und Zeilenumbruch ein. Verwenden Sie als Testbezeichnung
   =1+2. Blenden Sie die Beschreibung aus und filtern Sie die Tabelle.
2. Wählen Sie „Datensicherung“ und „CSV herunterladen“. Öffnen Sie die Datei
   in Excel. Falls alles in einer Spalte erscheint, wählen Sie „Daten“,
   „Aus Text/CSV“, UTF-8 und Semikolon.
3. Prüfen Sie, ob alle Positionen, auch ausgefilterte, mit allen Merkmalen und
   dem vollständigen Lagerpfad enthalten sind. =1+2 muss Text bleiben. Ein
   vorangestelltes Apostroph ist als Schutz vorgesehen. Vergleichen Sie die
   Sonderzeichen und Zeilenumbrüche. CSV dient ausschließlich der Auswertung.

### Dashboard in Edge unter Windows prüfen (Sprint 6, T16)

1. Öffnen Sie index.html ohne Internet. Vergleichen Sie die Zahl der
   Inventarpositionen mit der ungefilterten Tabelle. Jede Inventarnummer
   zählt genau einmal. Mengen und Einheiten beeinflussen die Zählung nicht.
2. Vergleichen Sie die Lagerstandorte mit der obersten Ebene im Lagerbaum.
   Auch leere Standorte zählen. Bereiche und Plätze zählen nicht zusätzlich.
3. Vergleichen Sie die Kategorien mit dem jeweiligen Filter im Inventar.
   Der längste Balken entspricht der größten Kategorie. Die Zahlen an den
   Balken ergeben zusammen die Gesamtzahl. Leere Kategorien zeigen 0.
4. Filtern Sie das Inventar nach Zustand. Prüfen Sie beim Wechsel zurück,
   dass das Dashboard weiterhin den Gesamtbestand abbildet. Ändern Sie den
   Zustand einer Testposition und prüfen Sie die aktualisierten Anteile.
5. Prüfen Sie nach F5 und einem Neustart von Edge, ob dieselben Werte erscheinen.
   Kontrollieren Sie auch die gespeicherten Spaltenbreiten und die Lagerorte.

Beispiel für ein separates, leeres Testprofil in Edge. Ohne Positionen zeigt
das Dashboard 0 und einen neutralen Ring. Legen Sie drei fiktive Positionen
mit verschiedenen Mengen und Einheiten an. Sind zwei verfügbar, müssen
66,7 % verfügbar und 33,3 % nicht verfügbar erscheinen. Löschen Sie für
diesen Test keine vorhandenen Browserdaten.

### Inventartabelle in Edge unter Windows prüfen (Sprint 5, T12–T15)

1. Öffnen Sie index.html offline mit Edge. Kontrollieren Sie Ihre bisherigen
   Testpositionen, Stammdaten und Lagerorte. Verwenden Sie nur erfundene Daten.
   Zum Vergleichen eignen sich drei Positionen mit Mengen 1, 2 und 10.
2. Unter „Inventar“ werden neun Spalten angezeigt. Die Symbole ganz links
   zeigen die Verwaltungsart. Halten Sie den Mauszeiger darüber, um den
   Klartext zu lesen. „Lagerort“ zeigt nur den Standort.
3. Klicken Sie eine Zeile an. Prüfen Sie in den Details die Beschreibung,
   alle Lagerortebenen und den vollständigen Pfad. Wechseln Sie zur nächsten
   Zeile. Schließen Sie die Details mit ×. Die Tabelle erhält wieder mehr Platz.
   Bei Bedarf lässt sie sich seitlich verschieben. In schmalen Fenstern
   erscheinen die Details unter der Tabelle.
4. Suchen Sie nach einem Lagerplatz oder einem Wort aus der Beschreibung.
   Kombinieren Sie die Suche mit Kategorie, Lagerort, Zustand und Verwaltungsart.
   Ein Standort umfasst auch seine Bereiche und Plätze. Mit „Zurücksetzen“
   löschen Sie alle Such- und Filtereingaben. Testen Sie auch eine Suche ohne Treffer.
5. Klicken Sie zweimal auf „Menge“. Prüfen Sie die Reihenfolgen 1, 2, 10 und
   10, 2, 1. Prüfen Sie ebenso die alphabetische Sortierung der Bezeichnungen.
6. Ziehen Sie den Strich rechts neben einer Spaltenüberschrift nach links
   oder rechts. Alternativ mit Tab den Trenner auswählen und mit den Pfeiltasten
   links und rechts in Schritten von 10 Pixeln anpassen. Die Breiten werden
   automatisch gespeichert und bleiben auch beim Verschieben erhalten.
   Prüfen Sie die Breiten nach F5 und einem Neustart. Über „Spalten“,
   „Standard“ und „Übernehmen“ wird auch die automatische Breite wiederhergestellt.
7. Öffnen Sie „Spalten“. Blenden Sie die Beschreibung ein und die Größe aus.
   Verschieben Sie Einträge mit der Maus sowie mit den Pfeilen und wählen Sie
   „Übernehmen“. Prüfen Sie nach F5 und einem Neustart von Edge, ob die
   Reihenfolge, Sichtbarkeit und Sortierung erhalten bleiben. „Standard“ und
   „Übernehmen“ stellen die Ausgangsansicht wieder her.
8. Bearbeiten Sie eine Testposition und prüfen Sie die aktualisierten Details.
   Löschen Sie eine entbehrliche Testposition. Ihre Details müssen verschwinden.
   Wenn eine Position durch einen Filter ausgeblendet ist, setzt die Anwendung
   ihre Auswahl zurück. Suche und Filter werden beim Neuladen zurückgesetzt.

### Inventar in Edge unter Windows prüfen (Sprint 4)

1. Starten Sie offline und prüfen Sie vorhandene Testkategorien, Einheiten und
   Lagerorte. Sie brauchen mindestens eine Kategorie, eine Einheit und einen
   Standort. Legen Sie für die Prüfung auch einen zweiten Standort und einen
   Lagerbereich mit Lagerplatz an.
2. Unter „Inventar“ auf „Anlegen“ klicken. Ohne Eingaben speichern, dann
   Leerzeichen als Bezeichnung versuchen. Die Eingabe muss gesperrt bleiben,
   bis alle Pflichtfelder gültig sind. Einen Entwurf abbrechen und verwerfen.
3. „Mengenverwaltung“ wählen, „Probe A“ mit Menge 24 erfassen, Kategorie,
   Einheit und Standort wählen. Lagerbereich und Lagerplatz wählen. Den
   Standort wechseln. Untergeordnete Felder müssen sich leeren. Wählen Sie
   wieder den vollständigen Pfad. Ergänzen Sie Größe und Beschreibung.
4. Speichern. Bei leerem Nummernkreis erscheint SH-0001. „Probe B“ als
   Einzelposition nur am Standort speichern. Menge 1 muss gesperrt sein.
   Die Nummer ist SH-0002. Der Zustand ist zunächst „Verfügbar“.
5. „Probe A“ auswählen, „Bearbeiten“ öffnen. Nummer und Verwaltungsart sind
   gesperrt. Menge auf 20 reduzieren und den Zustand auf „Nicht verfügbar“
   setzen. Der Zustand gilt für alle 20. Änderungen speichern und prüfen.
6. Bei Bezeichnung und Größe 64 und 65 Zeichen ausprobieren, bei Beschreibung
   1024 und 1025. Nur die kürzere Eingabe darf jeweils gespeichert werden.
7. Bei „Lagerorte“ den belegten Platz auswählen. Prüfen Sie die Zuordnung
   und die Löschsperre. Versuchen Sie auch die verwendete Kategorie und
   Einheit zu löschen. Die Anwendung muss beides verhindern.
8. „Probe B“ löschen. Prüfen Sie Nummer und Bezeichnung in der Rückfrage.
   Erst abbrechen, dann bestätigen. Eine neue Position bekommt SH-0003.
   Bereits verwendete Nummern bleiben verbraucht.
9. F5 drücken, Edge vollständig schließen und über dieselbe Datei starten.
   Prüfen Sie Menge, Zustand, Pfad, Nummern und die gelöschte Position.

### Lagerorte unter Windows prüfen (Sprint 3, T10 und T11)

1. Öffnen Sie index.html offline mit Edge. Kontrollieren Sie Ihre bisherigen
   Testkategorien und Einheiten. Gelöschte Werte dürfen nicht wieder erscheinen.
2. Unter „Lagerorte“ ist der Baum zunächst leer. Legen Sie den Standort „Nord“
   an. Wählen Sie ihn aus und legen Sie darunter den Lagerbereich „Zone“ an.
   Wählen Sie „Zone“ und erstellen Sie den Lagerplatz „Fach“. Auf dieser Ebene
   darf keine Schaltfläche für weitere Unterorte erscheinen.
3. Notieren Sie die angezeigten LO-Nummern. Erstellen Sie den Standort „Süd“.
   Wählen Sie „Zone“ und dann „Bearbeiten / Verschieben“. Ändern Sie den Namen
   in „Bereich“ und wählen Sie „Süd“ als übergeordneten Ort. Speichern Sie.
   Bei der Überschrift „Fach“
   muss „Übergeordnet: Süd › Bereich“ stehen. Alle IDs bleiben gleich.
   Klappen Sie die Zweige mit den Pfeilen neben Bereich und Standort ein und
   aus. Beim Einklappen wechselt eine verdeckte Auswahl zum übergeordneten Ort.
   Beim Standort selbst entfällt die Zeile „Übergeordnet“.
4. Bearbeiten Sie „Süd“. Weder „Süd“ selbst noch seine Unterorte noch „Nord“
   dürfen als Ziel erscheinen. Unter „Nord“ entstünde eine vierte Ebene.
   „Keiner – eigener Standort“ verschiebt einen Ort auf die oberste Ebene.
5. „Bereich“ darf sich mit Unterort nicht löschen lassen. Brechen Sie das
   Löschen von „Fach“ einmal ab, bestätigen Sie dann. Legen Sie einen neuen
   Platz an. Er muss eine neue Nummer erhalten.
6. Prüfen Sie beim Bearbeiten leere Namen, 64 und 65 Zeichen sowie
   Beschreibungen mit 1024 und 1025 Zeichen. Die jeweils längere Eingabe und
   leere Namen müssen abgelehnt werden. Prüfen Sie auch „Verwerfen“.
7. Drücken Sie F5, schließen Sie danach Edge vollständig und starten Sie erneut.
   Baum, Beschreibungen und Nummern müssen erhalten bleiben. Prüfen Sie auch
   den separaten Speichertest. Bitte melden Sie Abweichungen und Fehlermeldungen.

Die Detailansicht zeigt direkt zugeordnete Inventarpositionen. Gleiche Ortsnamen
sind möglich. Orientieren Sie sich an Pfad und LO-Nummer.

### Stammdaten unter Windows prüfen (Sprint 2)

Verwenden Sie Edge oder Chrome im normalen Fenster, für Tests möglichst
ein separates Browserprofil. Bleiben Sie während der gesamten Prüfung im
gleichen Profil und Ordner. Verwenden Sie nur erfundene Werte.

1. Offline index.html öffnen und „Stammdaten“ wählen. Beim ersten Start
   erscheinen Uniformen, Fahnen, Textilien, Dekoration, Zelte und Sonstiges
   sowie Stück, Paar, Set, Meter, Rolle und Karton.
2. „Kategorie anlegen“ wählen. Leerzeichen, „ UNIFORMEN “ und 65 Zeichen
   müssen eine Fehlermeldung auslösen. 64 Zeichen müssen funktionieren.
   Tipp für die Grenze – „12345678“ achtmal einfügen, danach ein Zeichen ergänzen.
3. Den neuen Eintrag bearbeiten. „fahnen“ muss abgelehnt werden.
   „Testkategorie“ speichern. Auch eine Einheit „Testeinheit“ anlegen und
   umbenennen. „STÜCK“ muss dort als Duplikat abgelehnt werden.
4. Bei „Zelte“ auf „Löschen“ klicken und abbrechen. Zelte bleibt sichtbar.
   Dann erneut löschen und bestätigen. Ebenso „Karton“ löschen.
5. F5 drücken, danach den Browser vollständig beenden und dieselbe Datei
   erneut öffnen. Die neuen Namen müssen erhalten bleiben, Zelte und Karton
   müssen weiterhin fehlen. Auch ein leerer Katalog wird nicht neu befüllt.
6. Den separaten Speichertest erneut ausführen. Die Kataloge bleiben unverändert.
   Bitte melden Sie Browser, Abweichungen und Fehlermeldungen.

Die Standardwerte werden einmal beim Erstellen der Datenbank angelegt.
Bezeichnungen sind pro Katalog eindeutig. Leerzeichen am Rand werden entfernt.
Die App verwendet keine externen Dienste.

### Automatischer Entwicklungstest

Optional mit Python, Playwright und Chromium über `python tests/sprint2.py`, `python tests/sprint3.py`, `python tests/sprint4.py` sowie `python tests/sprint5.py`, `python tests/sprint6.py` und `python tests/sprint7.py`.
Der Test verwendet ein temporäres Browserprofil und beantwortet die Anfragen
für offline.test direkt aus dem Projektordner. Er ersetzt den Windows-Dateistart nicht.
