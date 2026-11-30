---
name: KI-Spritefolgen und Richtungsreferenzen
description: Grenzen der KI-Bildgenerierung bei zusammenhängenden Richtungsanimationen und ehrlicher Herkunftsangabe.
---

Textliche Blickrichtungen reichen bei stark richtungsgebundenen Sprite-
Bildreferenzen oft nicht aus. Richtungen und Kostümkonstanz müssen visuell
pro Folge geprüft werden, nicht nur über Framezahl oder Dateinamen.

**Why:** Mehrere Linksbögen wurden trotz expliziter Profilanweisung und
gespiegelter Orientierungsreferenz überwiegend rechtsgerichtet erzeugt.
Die Wiederholung derselben Anfrage ist keine verlässliche Reparatur.

**How to apply:** Eindeutige Einzelpose pro Blickrichtung als Referenz verwenden.
Nach wenigen wirklich unterschiedlichen Ansätzen keine unbegrenzten Anfragen
auslösen. Falls symmetrische Ausrüstung das Spiegeln zulässt, die abgeleiteten
Linksansichten ausdrücklich als gespiegelt dokumentieren; nicht als separat
KI-gezeichnete Originalposen zählen. Neue asymmetrische Anzugdetails erfordern
eine erneute Prüfung, ob Spiegeln überhaupt noch korrekt ist.
