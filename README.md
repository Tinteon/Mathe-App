# Mathe-App 🧮

Ein Kopfrechen-Trainer für den Browser – ohne Installation, ohne Abhängigkeiten.

## Funktionen

### Aufgabentypen
- **Grundrechenarten** (Eingabe): Addition, Subtraktion, Multiplikation, Division, gemischt
- **Brüche** (Multiple-Choice): Bruchaddition und -subtraktion, vier Antwortmöglichkeiten
- **Formeln** (Multiple-Choice): einfache Gleichungen (a·x + b = c) und Geometrie
  (Fläche/Umfang von Rechteck, Quadrat, Dreieck), vier Antwortmöglichkeiten

### Lernfortschritt
- **🔥 Streak:** zählt, an wie vielen Tagen in Folge geübt wurde. Wird am selben Tag
  nicht doppelt gezählt, steigt bei Übung am Folgetag und beginnt nach einer Pause neu.
- **🏆 Highscores:** pro Aufgabentyp und Schwierigkeitsstufe gespeichert.
- **Punktesystem:** 10 Punkte beim ersten Versuch, 5 beim zweiten (nur Eingabe-Aufgaben).

### Anmeldung / Profile
- Lokale Profile mit Name + Passwort – jedes Profil hat eigene Highscores und Streak.
- Alternativ als **Gast** ohne Anmeldung spielen.
- Hinweis: Profile werden **lokal im Browser** (`localStorage`) gespeichert. Eine
  geräteübergreifende Anmeldung würde ein Backend erfordern (noch nicht vorhanden).

### Schwierigkeitsstufen
Leicht, Mittel, Schwer – passen den Zahlenbereich aller Aufgabentypen an.

## Starten

Einfach `index.html` im Browser öffnen – mehr ist nicht nötig.

Alternativ mit einem lokalen Server:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Technik

Reines HTML, CSS und JavaScript (Vanilla JS) – kein Build-Schritt, keine Frameworks.
Profile, Highscores und Streak werden über `localStorage` gespeichert.

## Hinweis zur Sicherheit

Die Anmeldung ist eine lokale Komfortfunktion, um mehrere Profile auf einem Gerät
zu trennen. Passwörter werden nur lokal und ohne kryptografisch sichere Hashung
gespeichert – die App eignet sich nicht für sensible Daten.
