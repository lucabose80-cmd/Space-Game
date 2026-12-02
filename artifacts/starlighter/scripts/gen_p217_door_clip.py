"""2.1.7-B: Clip-Zeilen je Tür für den Roboter beim Durchgehen. Befund 2.1.6: beim Schließen ragten Kopf/Füße/Rucksack
über die Torflügel hinaus. Sichtbar ist der Roboter nur noch in der Kavität (exakte Maske aus extract_p215_doors) plus
der Raumseite vor der Wandflucht; was in der Wand/im Gang dahinter steckt, verdeckt die Wand.
Ausgabe: data/door_wall.json[code].clip = [[y, x0, x1], ...] (x1 exklusiv, absolute Weltkoordinaten)."""
import json
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
import p213_common as C
from extract_p215_doors import cavity_mask

p = C.ROOT / "data/door_wall.json"
d = json.loads(p.read_text())
for code in "nswe":
    m = cavity_mask(code)
    rows = []
    for y in np.nonzero(m.any(1))[0]:
        xs = np.nonzero(m[y])[0]
        rows.append([int(y), int(xs.min()), int(xs.max()) + 1])
    d[code]["clip"] = rows
p.write_text(json.dumps(d, indent=1))
print({c: len(d[c]["clip"]) for c in "nswe"})
