# MOVIESTAR – Prototyp mit 20 Filmen

**Watch it. Hear it. Guess it. Place it.**

MOVIESTAR ist ein mobiles, digitales Film-Partyspiel für **ein gemeinsames Smartphone**. Das Gerät kann optional auf einen Fernseher gespiegelt werden. Die Gruppe antwortet mündlich; die Spielleitung tippt lediglich die Entscheidung oder Punkte an.

## Enthalten

- 20 Filme aus den Jahren 1975–2023
- Vier Challenge-Arten:
  - 🎞️ Filmszene
  - 🎵 Soundtrack
  - 💬 Filmzitat
  - ⭐ Schauspieler erkennen
- Zwei Modi:
  - **Timeline:** Filme chronologisch zwischen bereits gewonnene Karten legen
  - **Party:** bis zu drei mündlich erspielte Punkte pro Runde eintragen
- 1–4 Teams
- 5, 10 oder 20 Runden (abhängig von den ausgewählten Kategorien)
- Kein Login, kein Server, keine Datenbank
- Installierbare Progressive Web App
- Lokales Speichern einer laufenden Partie
- Responsive Oberfläche für Smartphone und TV-Spiegelung

## Sofort lokal starten

Einfachste Variante mit Python:

```bash
cd MOVIESTAR_Prototype_20
python3 -m http.server 8080
```

Dann öffnen:

```text
http://127.0.0.1:8080
```

> `index.html` sollte nicht direkt per `file://` geöffnet werden, weil Service Worker und manche Medienfunktionen einen Webserver benötigen.

## Auf GitHub Pages veröffentlichen

1. Neues GitHub-Repository anlegen.
2. Den **Inhalt dieses Ordners** in den Standard-Branch hochladen.
3. In GitHub **Settings → Pages** öffnen.
4. Unter **Build and deployment** `Deploy from a branch` auswählen.
5. Branch `main`, Ordner `/(root)` wählen und speichern.
6. Die von GitHub angezeigte HTTPS-Adresse öffnen.

Alle Pfade sind relativ; die App funktioniert daher auch unter einer Projektadresse wie:

```text
https://BENUTZERNAME.github.io/moviestar/
```

## Spielablauf

### Timeline

1. Challenge abspielen/ansehen.
2. Film und Jahr mündlich beraten.
3. „Film erkannt“ oder „Noch nicht sicher“ wählen.
4. Die vermutete Position in der Team-Timeline antippen.
5. Richtige Platzierung gewinnt die Karte.
6. Nach der letzten Runde gewinnt das Team mit den meisten Karten.

### Party

1. Challenge gemeinsam lösen.
2. Antwort aufdecken.
3. Bis zu drei zutreffende Leistungen markieren, z. B. Film, Jahr (±2) und Star/Regie/Komponist.
4. Punkte eintragen; nächstes Team spielt.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | App-Einstieg |
| `styles.css` | vollständiges responsives Design |
| `data.js` | 20 Filme und Challenge-Daten |
| `app.js` | Spielzustand, Timeline, Punkte, Mediensteuerung |
| `manifest.webmanifest` | PWA-Metadaten |
| `sw.js` | Cache der lokalen App-Dateien |
| `icon.svg` | App-Symbol |
| `CONTENT_SOURCES.md` | Medienquellen, Rechte- und Datenschutzhinweise |
| `LICENSE` | MIT-Lizenz für den Quellcode |

## Eigene Filme ergänzen

In `data.js` einen vorhandenen Eintrag kopieren und anpassen. Jeder Film braucht mindestens:

```js
{
  id: "eindeutige-id",
  title: "Originaltitel",
  germanTitle: "Deutscher Titel",
  year: 1999,
  category: "quote", // scene | soundtrack | quote | star
  director: "Regie",
  star: "Hauptdarsteller",
  composer: "Filmmusik",
  prompt: "Die Frage der Runde",
  fact: "Kurze spoilerarme Auflösung",
  bonusLabel: "Bonusleistung"
}
```

Zusätzlich je Kategorie:

- `scene` / `soundtrack`: `youtubeId`, `start`, `duration`
- `quote`: `quote`, `quoteTranslation`
- `star`: `wikiPage`, `clues`

## Wichtige Grenzen des Prototyps

- YouTube kann Werbung, Titel, Regionssperren oder andere Hinweise einblenden. Der Prototyp maskiert den oberen Titelbereich, kann den externen Player aber nicht vollständig kontrollieren.
- Videos können gelöscht, privat oder in einzelnen Ländern blockiert werden. Links vor einer Veranstaltung testen.
- Schauspielerbilder werden zur Laufzeit über Wikipedia/Wikimedia geladen. Fällt das Bild aus, bleiben drei Texttipps spielbar.
- Die App verteilt keine Filmclips, Musik oder Fotos. Eine öffentliche oder kommerzielle Veröffentlichung erfordert trotzdem eine eigene Prüfung von Medien-, Marken-, Titel-, Zitat- und Datenschutzrechten.
- Die PWA speichert nur lokale App-Dateien offline. Externe Medien benötigen Internet.

Weitere Details stehen in [`CONTENT_SOURCES.md`](CONTENT_SOURCES.md).

## Technische Anforderungen

- Moderner Browser auf iOS, Android oder Desktop
- JavaScript aktiviert
- Internet für YouTube- und Wikipedia-Inhalte
- HTTPS in der öffentlichen Version (GitHub Pages liefert HTTPS)

## Lizenz

Der selbst entwickelte Quellcode steht unter der MIT-Lizenz. Eingebettete Inhalte und Filmdaten fallen **nicht automatisch** unter diese Lizenz.
