# VereinsInventar – Projektspezifikation und Entwicklungsanweisungen
Stand: 30.12.2026 | Zielrelease: 1.0 | Fachliches Datenmodell: 1.6

## 1. Auftrag und Rahmen
Entwickle eine kleine, deutschsprachige Inventar- und Lagerverwaltung für einen Schützenverein zum Verwalten von Vereinsgegenständen wie Uniformen, Fahnen, Textilien, Dekoration und Zelten. Anwender ist ein IT-Einsteiger; klare Bedienung und nachvollziehbare Entwicklung haben Vorrang. Ziel: Windows-PC mit Edge/Chrome, lokal per Doppelklick auf index.html startbar, offline nutzbar, keine Benutzerinstallation, kein lokaler Server, kein Konto für die Nutzung, keine Cloud-Datenbank. GitHub und Codex dienen ausschließlich der Entwicklung und Versionsverwaltung, nicht der Speicherung echter Vereinsdaten. Keine echten Vereinsdaten in Code, Tests, Logs, Repository oder externe Dienste übertragen. Testdaten nur fiktiv und getrennt von Echtdaten.

Arbeite iterativ und ausschließlich im Umfang des jeweils aktuellen Auftrags. Lies diese Datei bei jeder Aufgabe. Keine fachlichen Änderungen oder zusätzlichen Funktionen ohne Zustimmung des Product Owners. Benenne Annahmen und Grenzen, erläutere Änderungen in verständlichem Deutsch und liste durchgeführte/nicht durchgeführte Tests. Keine Zugangsdaten anfordern oder speichern. Bestehende Dateien/Änderungen respektieren. Bei Konflikten zwischen Vorgaben nachfragen.

## 2. Umfang V1.0
- Dashboard, Inventar, Lagerorte, Stammdaten, Datensicherung als Hauptnavigation.
- Inventar anlegen, anzeigen, bearbeiten, endgültig löschen; kombinierte Mengen- und Einzelverwaltung.
- Pflegbare Kataloge für Kategorien und Einheiten; hierarchische Lagerorte bis drei Ebenen.
- Inventarsuche, Filter, Sortierung, konfigurierbare Spalten, seitliche Detailansicht; separate modale Formulare für Anlage/Bearbeitung.
- Dauerhafte lokale Speicherung, JSON-Sicherung/Wiederherstellung und CSV-Export.
- Kein Ausleihsystem, keine Archivierung, keine Historie, keine Fotos, QR-Codes, Mehrbenutzerverwaltung oder Online-Veröffentlichung in V1.0.

## 3. Fachliches Datenmodell
Inventarposition (ein Datensatz je Bestandsposition):

| Feld | Technischer Schlüssel (Vorschlag) | Typ/Regel | Pflicht | Nach Anlage änderbar |
|---|---|---|---|---|
| Verwaltungsart | managementType | Enum QUANTITY/SINGLE; Mengenverwaltung/Einzelverwaltung, Auswahl | ja | nein |
| Inventarnummer | inventoryNumber | String SH-0001 fortlaufend | ja, automatisch | nein |
| Bezeichnung | name | Freitext, max. 64 Zeichen | ja | ja |
| Kategorie | categoryId | Referenz auf pflegbaren Katalog | ja | ja |
| Beschreibung | description | Freitext, max. 1024 Zeichen | nein | ja |
| Menge | quantity | Ganzzahl, Dropdown 1–999; initial 1 | ja | nur bei Menge |
| Einheit | unitId | Referenz auf pflegbaren Katalog | ja | ja |
| Lagerort | locationId | Referenz auf gewählte Hierarchieebene | ja | ja |
| Größe | size | Freitext, max. 64 Zeichen | nein | ja |
| Zustand | availability | Enum AVAILABLE/UNAVAILABLE; Verfügbar/Nicht verfügbar; initial AVAILABLE | ja | ja |

Pflichtfelder dürfen nicht leer oder bei Text lediglich Leerzeichen sein. Zeichenlimits auch in der Datenlogik prüfen; Dropdowns und deaktivierte Felder allein reichen nicht. Optionale Texte dürfen leer sein. Acht Pflichtfelder, zwei optionale Felder.

Kategorien und Einheiten: jeweils stabile ID und Bezeichnung; Katalogeinträge zur Laufzeit anlegen, umbenennen, löschen. Vorgeschlagene Anfangswerte (keine echten Bestandsdaten): Uniformen, Fahnen, Dekoration, Textilien, Zelte, Sonstiges; Stück, Paar, Set, Meter, Rolle, Karton. Start ohne fiktive Inventarpositionen oder fiktive Lagerorte. Keine Löschung referenzierter Katalogwerte; Umbenennen verändert Anzeige, nicht Verknüpfungen.

Lagerorte: stabile Lagerort-ID (Vorschlag LO-0001 fortlaufend), Bezeichnung (max. 64), optionale Beschreibung (max. 1024), parentId (null für Standort oder Referenz auf Elternknoten); Ebene wird aus Elternbeziehung berechnet, nicht redundant gespeichert. Ebenen: 1 Standort, 2 Lagerbereich, 3 Lagerplatz. Ebene 1 bei Inventarerfassung verpflichtend, 2 und 3 optional, nicht überspringbar. Inventar referenziert genau einen beliebigen gültigen Knoten; der zugehörige Standort und vollständige Pfad werden daraus abgeleitet. Pro Position nur ein Lagerort und eine Größe. Unterschiedliche Größen/Lagerorte als separate Positionen (vereinfachender Ansatz).

Weitere Daten: persistente Nummernkreis-Zähler, Spaltenkonfiguration inkl. Reihenfolge/Sichtbarkeit und Sortierung, Datenformatversion. IDs nie aus Namen ableiten. Alle Referenzen auch beim Import validieren.

## 4. Geschäftsregeln
- Gemeinsamer Inventarnummernkreis für beide Verwaltungsarten: SH-0001, SH-0002 usw.; mindestens vier Ziffern, nach SH-9999 folgt SH-10000. Nummer bei erfolgreichem Speichern automatisch vergeben; keine manuelle Änderung; keine Wiederverwendung gelöschter Nummern. Zähler und Anlage atomar persistieren; Abbruch/Fehler erzeugt keine Position.
- Verwaltungsart nach Speicherung unveränderbar; bei notwendiger Änderung neue Position erstellen (keine automatische Umwandlung oder Aufteilung).
- Einzelverwaltung: Menge 1, gesperrt. Mengenverwaltung: Ganzzahl 1–999.
- Zustand ist Pflichtfeld mit genau zwei festen Zuständen; bei Anlage Verfügbar, bei Bearbeitung bisherigen Wert erhalten. Gilt immer für die gesamte Position. Nicht verfügbare Teilmengen werden durch manuelle Reduzierung der Menge berücksichtigt und nicht gesondert nachgewiesen. Sind alle Stücke nicht verfügbar, Menge beibehalten, Zustand ändern; Menge 0 unzulässig.
- Inventar endgültig löschen nur nach Bestätigung mit Inventarnummer/Bezeichnung; keine Archivierung, Nummer bleibt verbraucht. Löschen betrifft keine anderen Positionen/Stammdaten. Rückgängigmachen nur durch Wiederherstellung eines passenden Backups.
- Lagerorte während Nutzung anlegen, umbenennen, verschieben und löschen. Maximal drei Ebenen auch nach Verschieben eines ganzen Teilbaums. Keine Zyklen, Selbstzuordnung oder Verschieben unter eigene Nachfahren. Keine verwaisten Referenzen. Löschen blockieren, falls der Ort Inventar oder Unterorte enthält. IDs bei Umbenennen/Verschieben erhalten; Pfadangaben automatisch aktualisieren. Verfügbare Dropdownwerte ergeben sich aus übergeordneter Auswahl; bei Wechsel Elternauswahl untergeordnete Felder zurücksetzen. Lagerortverwaltung zeigt Baum und zugeordnete Positionen.
- Keine automatische Bestandsaggregation über verschiedene Einheiten hinweg.

## 5. Bedienoberfläche (Deutsch, Desktop zuerst)
Linke Navigation: Dashboard | Inventar | Lagerorte | Stammdaten | Datensicherung. Kompaktes sachliches Layout; Vereinsgrün als bisheriger Designvorschlag, zugängliche Kontraste, sichtbare Fokusmarkierung, Text zusätzlich zu Farbe. Keine externen Fonts/CDNs.

Inventar: zentrale Werkzeugleiste Anlegen/Bearbeiten/Löschen, Suche, Filter, Spaltenkonfiguration. Bearbeiten/Löschen nur bei Auswahl. Volltextsuche über Inventardaten inkl. vollständigem Lagerpfad; kombinierbare Filter Kategorie, Lagerort, Zustand, Verwaltungsart; Standortfilter schließt Unterorte ein. Sortierung durch Spaltenkopf auf-/absteigend; Zahlen numerisch, Texte deutschsprachig. Standardspalten exakt:
1. Verwaltungsart (nur Icon, z. B. mehrere Boxen vs. einzelne Box; Tooltip und zugänglicher Name)
2. Inventarnummer
3. Kategorie
4. Menge (rechtsbündig)
5. Einheit
6. Bezeichnung
7. Größe
8. Lagerort (ausschließlich Standort, Ebene 1)
9. Zustand (Verfügbar/Nicht verfügbar, verständliche farbliche Kennzeichnung)
Beschreibung standardmäßig ausgeblendet, als optionale Spalte verfügbar. Alle Datenspalten ein-/ausblendbar und umsortierbar (Drag-and-drop, zusätzlich Pfeilbedienung); Änderungen lokal speichern; Standard wiederherstellen. Horizontales Scrollen bei Bedarf. Leere Listen/Suchergebnisse verständlich anzeigen.

Master-Detail: Klick auf Zeile markiert sie und öffnet ausschließlich lesende rechte Detailansicht mit ALLEN zehn Attributen inkl. Beschreibung, Klartext der Verwaltungsart, Lagerortebenen und vollständigem Pfad. Leere optionale Werte kennzeichnen. Wechsel der Auswahl aktualisiert Details; Schließen blendet Bereich aus und gibt Platz an Tabelle zurück. Nach Änderungen Daten aktualisieren; gelöschte Position nicht weiter anzeigen.

Anlegen/Bearbeiten als separate modale Dialoge (kein Bearbeiten im Seitenbereich). Gemeinsames Formular, Pflichtstern, unmittelbare Feldvalidierung, angezeigte Fehlermeldungen, Speichern/Abbrechen. Anlage mit leerer Bezeichnung/Kategorie und Standort, Zustand Verfügbar, Menge 1; Verwaltungsart auswählen. Inventarnummer automatisch/readonly; bei Bearbeitung zusätzlich Verwaltungsart gesperrt. Lagerortfelder Standort*, Bereich optional, Platz optional; abhängige Dropdowns. Bei ungespeicherten Änderungen Schließ-/Abbruchwarnung; kein versehentliches Speichern. Bestätigungsdialog beim Löschen. Fokus sinnvoll führen und nach Dialog zurückgeben.

Dashboard: Anzahl Inventarpositionen, Anzahl Lagerstandorte (Ebene 1), Anzahl verfügbarer und nicht verfügbarer Positionen; Diagramm Positionen nach Kategorie, Verfügbarkeitsdiagramm mit Anzahl und Prozent. Werte sind Positionen, keine aufsummierten Mengen. Für leere Bestände sinnvolle Null-/Leeranzeige ohne Division durch Null.

## 6. Architektur und Datensicherung
- Native HTML/CSS/JavaScript, kein Framework und kein Build-Schritt für Anwender. Einfacher Dateistart ohne Internet. Klassische lokale Skripte oder andere nachweislich file://-kompatible Bündelung; nicht auf ES-Modulimporte oder fetch lokaler Dateien verlassen.
- Trennung von UI, Fachlogik, Validierung und Speicheradapter. Vorschlag: index.html, css/styles.css, js/app.js, database.js, inventory.js, locations.js, masterdata.js, dashboard.js, backup.js, settings.js, validation.js, assets/ und docs/.
- IndexedDB ist bevorzugt, aber file://-Unterstützung/Datenspeicherbindung nicht garantiert. Sprint 1 MUSS durch einen kleinen separaten Speichertest prüfen: Schreiben/Lesen/Ändern, Reload, Browser komplett schließen/neu öffnen, gleiche lokale Datei im Zielbrowser; danach vom Nutzer auf Windows verifizieren lassen. Keine Behauptung über erfolgreichen Windows-Test ohne Nutzerfeedback. Datei nicht verschieben/umbenennen und Browserprofil nicht wechseln ohne vorherige Sicherung. Browserdaten können gelöscht werden. Wenn Speicherung unzuverlässig/nicht verfügbar, deutlich anzeigen, nicht stillschweigend Erfolg vortäuschen; alternative installationsfreie Speicherung (z. B. bewusstes Laden/Speichern JSON) mit Nutzer abstimmen. Keine automatische Speicherung versprechen, solange sie nicht getestet ist.
- Bei jeder Datenänderung persistieren; Erfolg erst nach erfolgreichem Abschluss melden. Speicherfehler verständlich anzeigen, keine Daten still verlieren. Bei parallelen Tabs atomare Nummernvergabe sicherstellen oder Bearbeitung in zweitem Tab verhindern.
- JSON-Vollsicherung: Formatversion, Inventar, Kataloge, Lagerorte, Nummernkreise, Einstellungen. Lokal exportieren, datierter Dateiname. Sicherung außerhalb des Programmordners empfehlen. Import vor Veränderung vollständig auf Schema, Pflichtfelder, Referenzen, Hierarchietiefe/Zyklen, doppelte IDs/Nummern, Mengen, Zustände und gültige Zähler prüfen. Wiederherstellung ersetzt Bestand nur nach ausdrücklicher Bestätigung und vorausgehender Sicherungsmöglichkeit; atomar, bei Fehler unveränderter Altbestand. Beim Restore in derselben Installation den höchsten bekannten Nummernkreisstand erhalten, um seit Sicherung vergebene Nummern nicht wiederzuverwenden.
- CSV-Export (V1.0): deutschsprachige Spalten, für Excel geeignet (UTF-8 BOM, Semikolon, korrekte Maskierung), Formel-Injektion aus Freitext verhindern. Vorgeschlagene Standardlogik: exportiere alle Positionen und Attribute einschließlich vollständigem Lagerortpfad unabhängig von sichtbaren Spalten; bei späterem Bedarf Filterexport. CSV ist keine Vollsicherung.
- Keine Telemetrie, keine externen Requests im Betrieb. Keine realen Backups im Git-Repository. HTML-Ausgabe von Anwendertext sicher escapen bzw. textContent verwenden.

## 7. Iterationen (nur nach jeweils separatem Auftrag)
1. Struktur/Navigationsgerüst plus unabhängiger lokaler Speichertest; Windows-Bestätigung einholen.
2. Stammdaten Kategorien/Einheiten.
3. Lagerortbaum und Verwaltung.
4. CRUD Inventar, Dialoge, Validierung, Nummernkreis.
5. Tabelle, Filter/Suche, Sortierung, Spaltenkonfiguration, Detailansicht.
6. Dashboard.
7. Datensicherung und CSV.
8. Gesamttest, Fehlerkorrektur, Anleitung für Doppelklick-Start und Release V1.0.
Keine weiteren Sprints unaufgefordert implementieren. Pro Sprint verständliche Zusammenfassung, Dateiliste, Testresultate, manuelle Anleitung; Review vor Integration. Keine Veröffentlichung der Anwendung. Keine Tests mit Vereins-Echtdaten.

## 8. Abnahmetest-Katalog
| ID | Test | Erwartung |
|---|---|---|
| T01 | Start lokal direkt, danach offline | Navigation und Oberfläche ohne Installation/Server/Netz |
| T02 | Speichertest, Reload und Browser-Neustart | Testdaten bleiben im gleichen Browserprofil/Pfad erhalten oder klarer Fehler; Windows manuell prüfen |
| T03 | Erster und zweiter gültiger Datensatz, gemischte Arten | SH-0001, SH-0002; gemeinsam fortlaufend |
| T04 | Datensatz löschen, neuen anlegen | Gelöschte Nummer wird nicht wiederverwendet |
| T05 | Pflichtfeld fehlt/leer; Texte 64/65 und 1024/1025 | Gültige Grenze akzeptiert, ungültige Eingabe blockiert |
| T06 | Mengen 1/999 sowie 0/1000/1,5 | Nur Ganzzahlen 1–999 akzeptiert |
| T07 | Einzelverwaltung anlegen/bearbeiten | Menge immer 1, gesperrt; Verwaltungsart/Nummer nach Anlage nicht änderbar |
| T08 | Neuanlage; Zustand ändern, speichern, erneut bearbeiten | Standard verfügbar; späterer Zustand bleibt erhalten |
| T09 | Menge 24 auf 20 ändern; gesamte Position nicht verfügbar | Menge aktualisiert, Nummer gleich; kein Teilmengenattribut |
| T10 | Lagerorte 1, 2, 3 Ebenen; vierte Ebene, Zyklus, Elternwechsel | Gültige Zuordnungen; ungültige blockiert, untergeordnete Wahl zurückgesetzt |
| T11 | Benutzte Katalogwerte/Lagerorte löschen; Ort umbenennen/verschieben | Löschen blockiert, vorhandene Beziehungen und neue Pfade korrekt |
| T12 | Standardtabelle und Auswahl | Exakte 9 Standardspalten, nur Ebene 1; Details alle Felder/Pfad |
| T13 | Spalten umordnen/verbergen, Neustart, Standard zurücksetzen | Einstellungen persistieren, Rücksetzung korrekt |
| T14 | Sortierung, kombinierte Filter, Volltext, kein Treffer | Korrekte Ergebnisse inkl. untergeordneter Lagerorte; keine Fehler |
| T15 | Dialog speichern/abbrechen/ungespeichert schließen | Validierung, Bestätigung, keine unbeabsichtigte Änderung |
| T16 | Dashboard leer und mit gemischten Einheiten/Status | Positionsbasierte korrekte Zahlen, Nullfall ohne Fehler |
| T17 | JSON export/import in sicheren Testdaten | Vollständige Wiederherstellung inkl. Einstellungen und Zähler |
| T18 | Ungültiges JSON, doppelte IDs, falsche Referenzen, Zyklus, ungültige Menge | Fehler vor Änderung, alter Bestand bleibt vollständig erhalten |
| T19 | CSV mit Umlauten, Semikolon, Zeilenumbruch und Formeltext | Excel-kompatible Maskierung, keine aktive Formel |
| T20 | Speicherausfall/Transaktionsabbruch | Kein falscher Erfolg; Altbestand/Nummernkreis bleiben konsistent |
| T21 | Echte Inventardaten und Backups | Nicht im Repository oder Netzwerk; offline funktionsfähig |

## 9. Annahmen und noch zu verifizierende technische Empfehlungen
Die vorgeschlagenen technischen Schlüssel/IDs, anfänglichen Katalogwerte, Farben, Startwerte der Menge, CSV-Exportumfang, genaue Ordnerstruktur und Schutzregeln sind vereinfachende Umsetzungsvorschläge. Keine echten Bestandsdaten vorbefüllen. Der Nutzer hat die technische Auswahl delegiert, aber der file://-Speichertest ist ein zwingender Entscheidungspunkt. Die konkrete Codex-Umgebung, Verfügbarkeit von Testwerkzeugen und Browser-Version auf Windows sind noch nicht verifiziert. Sicherheitsabfragen, persistente Einstellungen, Referenzintegrität und verständliche Fehler sind vorgesehen.
