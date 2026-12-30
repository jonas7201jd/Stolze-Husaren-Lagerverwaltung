# Stolze-Husaren-Lagerverwaltung

## Sprint 2 – Stammdaten

Unter Stammdaten können Sie Kategorien und Einheiten verwalten. Inventarverwaltung und
Datensicherung sind noch nicht verfügbar. Keine echten Vereinsdaten verwenden.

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
Die App verwendet keine externen Dienste. Eine Datensicherung ist noch nicht verfügbar.

### Automatischer Entwicklungstest

Optional mit Python, Playwright und Chromium über `python tests/sprint2.py`.
Der Test verwendet ein temporäres Browserprofil und beantwortet die Anfragen
für offline.test direkt aus dem Projektordner. Er ersetzt den Windows-Dateistart nicht.
