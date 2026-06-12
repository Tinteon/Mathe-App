# Mathe-App 🧮

Ein Kopfrechen-Trainer für den Browser – ohne Installation, ohne Abhängigkeiten.

## Funktionen

- **Vier Rechenarten:** Addition, Subtraktion, Multiplikation, Division – oder gemischt
- **Drei Schwierigkeitsstufen:** Leicht (bis 10), Mittel (bis 50), Schwer (bis 100)
- **10 Aufgaben pro Runde** mit Punktesystem: 10 Punkte beim ersten Versuch, 5 Punkte beim zweiten
- **Highscores** werden pro Rechenart und Schwierigkeit lokal im Browser gespeichert
- Kindgerechte Aufgaben: Subtraktion ohne negative Ergebnisse, Division immer ohne Rest

## Starten

Einfach `index.html` im Browser öffnen – mehr ist nicht nötig.

Alternativ mit einem lokalen Server:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Technik

Reines HTML, CSS und JavaScript (Vanilla JS) – kein Build-Schritt, keine Frameworks.
Highscores werden über `localStorage` gespeichert.
