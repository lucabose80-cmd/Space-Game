#!/usr/bin/env python3
"""Bereitet die 4K-Testbilder des HD-Vergleichslabors (?hdlab) auf: Hintergründe → WebP 3840×2160,
Figuren → freigestellt (Hintergrund-Flood-Fill + 1 px Saum weg), auf Figurgröße zugeschnitten, PNG.
Aufruf: python3 scripts/hdlab-prep.py <ordner-mit-hero_4k.png,enemy_4k.png,shop_4k.png,dungeon_4k.png>"""
import sys, pathlib
from collections import deque
from PIL import Image
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parent.parent / 'public/art/hdtest'; out.mkdir(parents=True, exist_ok=True)

def cutout(path, name, height=1024, holes=True):
    im = Image.open(path).convert('RGB'); s = 1536 / max(im.size); im = im.resize((round(im.size[0]*s), round(im.size[1]*s)), Image.LANCZOS)
    w, h = im.size; px = im.load()
    near = lambda p: min(p) >= 238
    seen = bytearray(w*h); q = deque()
    for x in range(w):
        for y in (0, h-1): q.append((x, y))
    for y in range(h):
        for x in (0, w-1): q.append((x, y))
    bg = bytearray(w*h)
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y*w+x]: continue
        seen[y*w+x] = 1
        if not near(px[x, y]): continue
        bg[y*w+x] = 1
        q.extend(((x+1, y), (x-1, y), (x, y+1), (x, y-1)))
    # Löcher (große helle Flächen, die der Rand nicht erreicht) ebenfalls entfernen
    for y in range(h):
        for x in range(w):
            i = y*w+x
            if bg[i] or seen[i] or not near(px[x, y]): continue
            comp = []; q = deque([(x, y)]); seen[i] = 1
            while q:
                cx, cy = q.popleft(); comp.append((cx, cy))
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny*w+nx] and near(px[nx, ny]):
                        seen[ny*w+nx] = 1; q.append((nx, ny))
            if holes and len(comp) > 400:
                for cx, cy in comp: bg[cy*w+cx] = 1
    # 1 px Saum entfernen (Hellrand)
    fg = [[not bg[y*w+x] for x in range(w)] for y in range(h)]
    a = Image.new('L', (w, h), 0); ap = a.load()
    for y in range(h):
        for x in range(w):
            if fg[y][x] and all(0 <= x+dx < w and 0 <= y+dy < h and fg[y+dy][x+dx] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))): ap[x, y] = 255
    rgba = im.convert('RGBA'); rgba.putalpha(a)
    rgba = rgba.crop(rgba.getbbox()); r = height / rgba.size[1]
    rgba.resize((round(rgba.size[0]*r), height), Image.LANCZOS).save(out/f'{name}.png', optimize=True)

def bg(path, name):
    Image.open(path).convert('RGB').resize((3840, 2160), Image.LANCZOS).save(out/f'{name}.webp', quality=92, method=6)

cutout(src/'hero_4k.png', 'hero_4k'); cutout(src/'enemy_4k.png', 'enemy_4k', holes=False)
bg(src/'shop_4k.png', 'shop_4k'); bg(src/'dungeon_4k.png', 'dungeon_4k')
for f in sorted(out.iterdir()): print(f.name, f.stat().st_size // 1024, 'KB', Image.open(f).size)
