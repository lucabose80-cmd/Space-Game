# STARLIGHTER · First playable shop art

Revised Full-HD station shop background and source-form, direction-aware sealed
astronaut rig kit. Art language is crisp, block-built pixel art with a cool
station palette and warm repurposed shop surfaces.

## Environment plate variants

- **v3 — current art direction:** `station-shop-background-v3.png`, verified
  PNG at **1920 × 1080 (16:9)**. It adds a visibly patched resale counter,
  stepped relic display, tools and repair parts, an amber hanging charm, a
  small stitched cloth/star keepsake, mug, and damaged perimeter panels. The
  center lane stays open. `build-background-v3.py` recreates v3 from v2.
- **v2 — clean room base:** `station-shop-background-v2.png`, verified PNG at
  **1920 × 1080 (16:9)**. Crisp original room grid and props, but intentionally
  sparser and more storage-room-like. Its pixels, camera, floor grid, and
  proportions form the unchanged base of v3.
- `build-background-v2.py` recreates the v2 source plate.
- `station-shop-background.png` remains the original v1; neither v2 nor v3
  overwrites it.
- `station-shop-background-v2-source.png` is a separate generated concept
  exploration, not the current renderer background.

The visible floor grid originates at logical tile coordinate `(22,78)` on the
480 × 270 source grid; repeating cells are 31 × 25 logical pixels, then scaled
4× to Full HD. The current renderer default is v3. Counter, wall fixtures,
edge damage, and loose tools stay at the perimeter so collision can be authored
against the open central route without treating merchandise as floor clutter.

## Directional astronaut rig

Every SVG uses a transparent 256 × 256 viewBox, stepped pixel contours, a
shared steel/cream/copper palette, and explicit pivot metadata:

- Down/front: `astronaut-helmet.svg` (neck pivot 128,216; opaque dark visor),
  `astronaut-torso.svg` (hip pivot 128,224).
- Up/back: `astronaut-helmet-back.svg` (rear shell, **no visor**),
  `astronaut-torso-back.svg` (distinct rear harness), plus
  `astronaut-backpack.svg` as a prominent separate behind-torso layer.
- Right/side: `astronaut-helmet-side.svg` (opaque profile visor),
  `astronaut-torso-side.svg` (narrow profile and forward chest plane).
- Left/side: mirror the right-facing profile horizontally; there is no body
  rotation shortcut. Mirroring preserves the opaque visor and sealed surfaces.
- Shared articulated limbs: `astronaut-upper-arm.svg`,
  `astronaut-forearm.svg`, `astronaut-thigh.svg`, `astronaut-boot.svg`.
  Upper-arm shoulder/elbow pivots are `(128,52)` / `(128,196)`;
  forearm elbow pivot is `(128,52)`; thigh hip/knee pivots are
  `(128,52)` / `(128,192)`; boot knee pivot is `(128,52)`.

All views remain fully sealed: no face, skin, hair, eyes, or exposed anatomy.
SVGs are original source art and do not reuse the legacy sprite atlas.

## Renderer API

`SPACE_STATION_ART` declares the v3 background at verified 1920 × 1080
dimensions, part paths, pivots, and explicit `down` / `up` / `right` / `left`
view metadata.

Load the background and pass it to
`drawStationBackground(ctx, image, x?, y?)`. Decode the SVGs into
`DirectionalRigImages` (`front`, `back`, `side`, and shared limb images), then
call `drawAstronaut(ctx, images, pose, direction)`. Direction is one of
`'down' | 'up' | 'left' | 'right'`; `'left'` selects the side artwork and
mirrors it with a negative local X scale. Each pose value gives a part's
world-space pivot position and optional radians rotation / scale. Use arrays
for paired upper arms, forearms, thighs, and boots. The caller computes joint
world positions per animation frame. `drawRigPart` is also available for direct
limb placement and accepts an explicit `mirrorX` flag. Smoothing is disabled
for crisp pixel edges.

Background world coordinates are 1920 × 1080. Keep collision, game controls,
and UI in the integration layer; the art contains no baked-in player or text.
