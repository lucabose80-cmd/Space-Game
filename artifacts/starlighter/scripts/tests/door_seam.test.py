"""2.1.5-D Naht-Test: Offen-Frame komplett transparent (= Deckpixel), jedes Frame nur innerhalb der Frame-0-Öffnung, Frame 0 ohne Löcher."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
meta = json.loads((ROOT / "data/door_wall.json").read_text())
fail = 0
for code, m in meta.items():
    sh = np.array(Image.open(ROOT / f"assets/prod/props/door_wall_{code}.png").convert("RGBA"))
    K, w = m["frames"], m["w"]
    assert sh.shape[1] == K * w and sh.shape[0] == m["h"], (code, sh.shape)
    fr = [sh[:, i * w:(i + 1) * w, 3] > 0 for i in range(K)]
    ok = not fr[-1].any()
    sub = all(not (f & ~fr[0]).any() for f in fr)
    holes = int((ndi.binary_fill_holes(fr[0]) & ~fr[0]).sum())
    mono = all(fr[i + 1].sum() <= fr[i].sum() for i in range(K - 1))
    print(("OK  " if ok and sub and holes == 0 and mono else "FAIL"), code, f"open-transparent={ok} within-opening={sub} holes={holes} monotonic={mono}")
    fail += 0 if (ok and sub and holes == 0 and mono) else 1
raise SystemExit(fail)
