"""Check that HD-lab scenes are reachable from ?hdlab and their image assets exist."""
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
LAB = ROOT / "src/dev/hdLab.ts"
MAIN = ROOT / "src/main.ts"
INVENTORY_FILE = ROOT / "src/dev/hdAssetInventory.json"
ART_LOADER = ROOT / "src/assets/artLoader.ts"

REQUIRED_SCENES = (
    "shop-player",
    "dungeon-map",
    "hero",
    "drone",
    "dungeon-encounter",
    "hero-directions",
    "shop-4k",
    "dungeon-4k",
    "dungeon-encounter-4k",
    "dungeon-s2",
    "dungeon-s3",
    "dungeon-s4",
    "dungeon-spiral",
    "port-solaris",
    "market-terrace",
    "spaceport",
    "port-closed-buildings",
    "port-shop-tiers",
    "spaceport-ships",
    "object-studies",
    "main-shop-tier2",
    "main-shop-tier3",
    "captains-quarters-tier2",
    "captains-quarters-tier3",
    "loading-screen",
)


def fail(message: str) -> None:
    raise SystemExit(message)


def main() -> None:
    lab = LAB.read_text(encoding="utf-8")
    entry = MAIN.read_text(encoding="utf-8")
    inventory = json.loads(INVENTORY_FILE.read_text(encoding="utf-8"))
    assets = inventory["assets"]
    deferred = inventory["deferred"]
    art_loader = ART_LOADER.read_text(encoding="utf-8")
    required_statuses = {"study", "procedural", "missing", "deferred"}
    if not required_statuses.issubset(set(inventory["sourceStandards"]["statusValues"])):
        fail("Inventory source standards omit a status used by the generated catalog.")

    def is_deferred_asset(relative: str) -> bool:
        value = relative.lower()
        name = Path(value).name
        return (
            value.startswith("rigs/")
            or re.search(r"(^|/)(enemy|boss)[-_]", value) is not None
            or name.startswith("enemy_")
            or name.startswith("boss_")
            or name == "boss.png"
            or name in {"slime.png", "drone.png", "turret_0.png", "turret_1.png"}
            or (
                value.startswith("sprites/arena_leviathan_")
                and not re.search(r"(?:_bg|_wall|_vault)\.png$", value)
            )
        )

    production_art = {
        path.relative_to(PUBLIC / "art").as_posix()
        for path in (PUBLIC / "art").rglob("*")
        if path.is_file()
        and path.suffix.lower() in {".png", ".webp", ".jpg", ".jpeg"}
        and not path.relative_to(PUBLIC / "art").as_posix().startswith(("studies/", "hdtest/"))
    }
    in_scope_sources = {
        item["source"].removeprefix("/art/")
        for item in assets
        if item["source"].startswith("/art/")
    }
    deferred_sources = {item["source"].removeprefix("/art/") for item in deferred}
    if in_scope_sources & deferred_sources:
        fail("Enemy/boss art must not appear in the in-scope asset lab.")
    if in_scope_sources | deferred_sources != production_art:
        missing = sorted(production_art - in_scope_sources - deferred_sources)
        extra = sorted((in_scope_sources | deferred_sources) - production_art)
        fail(f"Asset inventory does not match production art; missing={missing[:8]}, extra={extra[:8]}")
    if len(in_scope_sources) != len([item for item in assets if item["source"].startswith("/art/")]):
        fail("The asset inventory contains duplicate production sources.")

    for item in assets:
        if not item.get("sourceSize") or not item.get("runtimeUsage") or not item.get("labEntry"):
            fail(f"Inventory entry lacks source size, runtime usage, or lab entry: {item['id']}")
        if "Runtime-Zuordnung offen" in item["runtimeUsage"]:
            fail(f"Inventory entry has no runtime-use classification: {item['source']}")
        if item["source"].startswith("/art/") and item["status"] != "study":
            fail(f"Production art source lacks a remaster for HD-lab review: {item['source']}")
        if item["status"] == "study":
            if not item.get("remaster") or not item.get("remasterSize"):
                fail(f"Remastered source has no file or resolution: {item['id']}")
            if not (PUBLIC / item["remaster"].removeprefix("/")).is_file():
                fail(f"Remastered source is missing: {item['remaster']}")
            if item["sourceSize"] == "960×540" and item["remasterSize"] != "1920×1080":
                fail(f"Full-scene background is not a real 1920×1080 source: {item['source']}")
        elif item.get("remaster") is not None:
            fail(f"Unreviewed entry must not claim a remaster source: {item['id']}")
        if item["status"] == "procedural" and not item["source"].startswith("src/"):
            fail(f"Procedural preview is missing its runtime source reference: {item['id']}")
    for item in deferred:
        if item.get("status") != "deferred":
            fail(f"Enemy/boss item is not explicitly deferred: {item['id']}")
    if not inventory.get("deferredCategories") or len(deferred) == 0:
        fail("Enemy and boss deferrals must be explicitly recorded.")
    if sum(item["count"] for item in inventory["deferredCategories"]) != len(deferred):
        fail("Enemy and boss deferral categories do not account for every deferred source.")
    if not all("zurückgestellt" in item["category"].lower() for item in inventory["deferredCategories"]):
        fail("Enemy and boss deferral categories must be clearly labeled.")
    if len([item for item in assets if item["source"].startswith("src/")]) < 10:
        fail("Procedural scenes, effects, and UI visuals are not fully inventoried.")
    for item in assets:
        if item["status"] == "procedural" and item["id"] not in lab + entry:
            fail(f"Procedural source has no test control in ?hdlab: {item['id']}")
    if "data-proc-preview" not in lab:
        fail("Procedural visual entries need a test control in the single ?hdlab view.")
    if "studies/generated/" in art_loader:
        fail("New remaster sources must stay in the acceptance lab until user approval.")

    for item in assets:
        if item["source"].startswith("/art/") and not (PUBLIC / item["source"].removeprefix("/")).is_file():
            fail(f"Original production source is missing: {item['source']}")

    references = sorted(
        set(re.findall(r"(?:oldUrl|newUrl|movementBackground):\s*'(/art/[^']+)'", lab))
    )
    missing = [url for url in references if not (PUBLIC / url.lstrip("/")).is_file()]
    if missing:
        fail("HD-lab image files missing:\n" + "\n".join(missing))

    for scene_id in REQUIRED_SCENES:
        if f"id: '{scene_id}'" not in lab:
            fail(f"Required HD-lab scene is missing: {scene_id}")

    for sector in range(1, 5):
        for room in ("spring", "cell", "cell_open"):
            for url in (
                f"/art/rooms/{room}_s{sector}.png",
                f"/art/studies/special-room-{room}-s{sector}-fullhd.webp",
            ):
                if not (PUBLIC / url.lstrip("/")).is_file():
                    fail(f"Special-room asset missing: {url}")
        for room in ("secret", "rift"):
            for version in ("original", "study"):
                url = f"/art/studies/dungeon-state-{room}-s{sector}-{version}.webp"
                if not (PUBLIC / url.lstrip("/")).is_file():
                    fail(f"Special-room comparison asset missing: {url}")

    for expected in (
        "const ALL_SCENES = [...SCENES, ...DUNGEON_DOOR_SCENES, ...SPECIAL_SCENES, ...INVENTORY_SCENES, ...HUB_CONTEXT_SCENES, ...OBJECT_CONTEXT_SCENES];",
        "import inventoryData from './hdAssetInventory.json';",
        "data-inventory-id",
        "data-inventory-search",
        "NOCH OHNE HD-STUDIE",
        "data-event-story",
        "CUTSCENE_CATALOG.map",
        "state.saveLocked = true",
        "replayCutscene: (id) => this.replayCutscene(id)",
        "urlKeys.includes('hdlab')",
        "const openMenus = new Set<string>(movementEnabled ? ['movement'] : []);",
        "flex-direction:row;flex-wrap:wrap",
        "#hdlab .hl-menu[open]{flex:1 0 100%}",
        "window.requestAnimationFrame(layout)",
        "Einpassen",
        "query.get('zoom')",
        "requestedZoom === 'native'",
        'data-zoom="native"',
        "image.naturalWidth",
        "setNativeImageSize",
        "[1, 2, 4]",
        "<details class=\"hl-menu\" data-menu=\"views\"",
        "<details class=\"hl-menu\" data-menu=\"rooms\"",
        "<details class=\"hl-menu\" data-menu=\"tools\"",
        "<details class=\"hl-menu\" data-menu=\"movement\"",
    ):
        if expected not in lab and expected not in entry:
            fail(f"HD-lab routing, fitting, or collapsible-menu behavior is missing: {expected}")

    if re.search(r"(?:window\.)?location\.href\s*=|history\.pushState\s*\(", lab):
        fail("HD-lab scene selection must stay on the existing ?hdlab route.")

    print(
        f"PASS: {len(in_scope_sources)} production sources, {len(deferred_sources)} explicit enemy/boss deferrals, "
        f"{len(assets)} inventory entries, all static art remastered, {len(references)} static image references, cutscene controls, "
        "save lock, collapsed menus, fit-to-space, and one ?hdlab route."
    )


if __name__ == "__main__":
    main()
