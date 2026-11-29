# Shop Full HD render notes

> **Archivnotiz:** Die hier beschriebenen Licht-/Vignetteneffekte und die
> erhöhte Renderauflösung sind im normalen Spiel zurückgenommen. Sie bleiben
> dokumentierte Studien; das Hauptspiel verwendet wieder seine ursprüngliche
> feste Renderauflösung. Der isolierte Shop-Vergleich ist nicht erreichbar.

Visual-only additions in `src/scenes/ShopScene.ts` (no gameplay, collision, y-sort or state changes):

- `renderAmbientDepth`: faint window light pool (warm by day, cool at night) and a contact-occlusion band where the back wall meets the floor (aligned to `FLOOR_*` bounds). Drawn before entities, so characters stay on top.
- `renderEdgeVignette`: soft warm-dark radial vignette framing the room, stronger at night. Drawn after particles, before text/prompts so UI stays crisp.

Gradients are resolution independent, so they render smoothly at any buffer scale (1080p/4K). Baked `shop_bg*.png` art is unchanged; it remains 960x540 and is the real limit for sharpness. The `hdtest` 4K backgrounds were not used because they alter layout.

## Review the Full-HD study

Open `/?shoppreview`. This runs the actual `ShopScene` against a fresh, save-locked in-memory state. It does not construct the main game, load saved progress, initialize sign-in or run cloud synchronization. Movement works; transactions and exits are deliberately inert.

The image-only `/?hdlab` now opens on **Dungeon + Kampf** with the new
studies visible. **Laden + Spieler** compares the original shop/actor
against the Full-HD shop and sealed-visor astronaut. Historical 4K
experiments are no longer listed. See [pc-redesign.md](pc-redesign.md).

- **Original-Hintergrund:** original source and original 960×540 backing buffer.
- **Neue Detailstudie:** the same new 1920×1080 WebP source, reviewed in the image-only lab and rendered with real game actors in `?shoppreview`; the latter uses a viewport/DPR-aware backing buffer capped at 3840×2160.
- Day/evening lighting is switchable.

The new study was generated with Google AI Studio using the original room as its reference. It is intentionally **not** installed as a production background: small furniture/architectural differences still need alignment with collision boundaries. Original backgrounds, tier upgrades, and all save formats remain intact. This is a first visual review, not a claim of finished Moonlighter-level art or validated 4K performance.

The normal game now increases backing resolution only while the shop is visible. Other scenes keep their original 960×540 buffer. Rendering resolution never changes world/input coordinates.

## Verification

`pnpm --filter @workspace/starlighter test` covers Full HD, 4K, high-DPR, mobile minimums and non-integer viewport scales. The artifact build uses Vite; the existing TypeScript errors in the untouched Leviathan arena are outside this graphics change.

Vercel remains the intended hosting. GitHub pushes have been requested;
a successful Vercel deployment has not been independently verified. Do not
assume the historical `.migration-backup/vercel.json` is the active root
deployment configuration. The Gemini key is only used by offline tooling,
not shipped in browser assets.
