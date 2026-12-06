# Medien- und Inhaltsquellen

MOVIESTAR enthält **keine heruntergeladenen Filmclips, Musikdateien oder Schauspielerfotos**. Der Prototyp bindet Medien nur zur Laufzeit ein.

## YouTube

Für die Kategorien **Filmszene** und **Soundtrack** werden YouTube-Videos über den offiziellen eingebetteten Player geladen. Die IDs stehen transparent in `data.js`. Verfügbarkeit, Werbung, Regionssperren und eingeblendete Metadaten werden von YouTube bzw. dem jeweiligen Rechteinhaber bestimmt.

Die verwendeten Video-URLs sind:

- Jaws: https://www.youtube.com/watch?v=U1fu_sA7XhE
- Back to the Future (Musik): https://www.youtube.com/watch?v=cgBvhmxun5M
- Jurassic Park: https://www.youtube.com/watch?v=QWBKEmWWL38
- Titanic: https://www.youtube.com/watch?v=kVrqfYjkTdQ
- The Lord of the Rings (Musik): https://www.youtube.com/watch?v=CL_3mlOPnGI
- The Dark Knight: https://www.youtube.com/watch?v=EXeTwQWrcwY
- Inception (Musik): https://www.youtube.com/watch?v=c56t7upa8Bk
- Interstellar (Musik): https://www.youtube.com/watch?v=JuSsvM8B4Jc
- Mad Max: Fury Road: https://www.youtube.com/watch?v=hEJnMQG9ev8
- La La Land (Musik): https://www.youtube.com/watch?v=WxCz0UNUNeQ

Vor einer öffentlichen Veröffentlichung sollten alle Links im Zielland getestet und, falls nötig, durch Videos der offiziellen Studio-/Label-Kanäle ersetzt werden.

## Wikimedia / Wikipedia

Für **Movie Star** versucht die App zur Laufzeit ein Vorschaubild über die Wikipedia Action API (`pageimages`) zu laden. Verwendete Seiten:

- https://en.wikipedia.org/wiki/Zoe_Salda%C3%B1a
- https://en.wikipedia.org/wiki/Song_Kang-ho
- https://en.wikipedia.org/wiki/Tom_Cruise
- https://en.wikipedia.org/wiki/Michelle_Yeoh
- https://en.wikipedia.org/wiki/Cillian_Murphy

Die Bildlizenzen unterscheiden sich je Datei. Die App speichert oder verteilt die Bilder nicht. Für eine produktive Version sollten Bildnachweis und konkrete Lizenz der jeweils zurückgegebenen Wikimedia-Datei angezeigt werden.

## Filmangaben und Zitate

Filmtitel, Jahre, Namen und kurze Inhaltsangaben dienen als Quiz-Metadaten. Die Zitate sind sehr kurze bekannte Sätze. Vor einer kommerziellen Veröffentlichung sind Marken-, Titel-, Zitat- und Medienrechte separat zu prüfen.

## Datenschutz

Beim Start einer Medienrunde werden Verbindungen zu YouTube/Google aufgebaut; bei Star-Runden zu Wikipedia/Wikimedia. GitHub Pages selbst kann ebenfalls technische Zugriffsdaten verarbeiten. Für eine öffentliche Veröffentlichung sollte eine passende Datenschutzerklärung ergänzt werden.
