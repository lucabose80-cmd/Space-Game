"""Validate the loading-screen study, HD-lab entry, and real preload integration."""
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
IMAGE = ROOT / "public/art/studies/loading-screen-fullhd.webp"
LAB = ROOT / "src/dev/hdLab.ts"
MAIN = ROOT / "src/main.ts"
HTML = ROOT / "index.html"
CSS = ROOT / "src/style.css"


def main() -> None:
    if not IMAGE.is_file():
        raise SystemExit("Missing Full-HD loading-screen study.")
    with Image.open(IMAGE) as image:
        if image.size != (1920, 1080):
            raise SystemExit("Loading-screen study must be 1920×1080.")

    lab_source = LAB.read_text(encoding="utf-8")
    if "id: 'loading-screen'" not in lab_source:
        raise SystemExit("Loading-screen study is missing from ?hdlab.")
    if "/art/sprites/title_bg.png" not in lab_source or "/art/studies/loading-screen-fullhd.webp" not in lab_source:
        raise SystemExit("HD-lab comparison must use the current title art as its original.")
    if "loadingPreview = scene.id === 'loading-screen'" not in lab_source:
        raise SystemExit("The complete title, status, and progress composition is missing from ?hdlab.")

    main_source = MAIN.read_text(encoding="utf-8")
    if "preloadHDArt()" not in main_source or ".loadingScreen.begin()" not in main_source:
        raise SystemExit("The overlay is not tied to the real startup art preload.")
    if ".loadingScreen.complete()" not in main_source or ".loadingScreen.fail()" not in main_source:
        raise SystemExit("The real preload needs success and readable failure handling.")
    if "setTimeout" in main_source[main_source.find("preloadHDArt()") - 250:main_source.find("preloadHDArt()") + 700]:
        raise SystemExit("Do not delay or simulate the actual asset preload.")

    html = HTML.read_text(encoding="utf-8")
    css = CSS.read_text(encoding="utf-8")
    if 'id="loading-screen"' not in html or "/art/studies/loading-screen-fullhd.webp" not in css:
        raise SystemExit("The startup overlay or its CSS fallback background is missing.")
    print("PASS: 1920×1080 study, ?hdlab comparison, and real preload lifecycle.")


if __name__ == "__main__":
    main()
