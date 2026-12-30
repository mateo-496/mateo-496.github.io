"""Build the 1200x630 cards that LinkedIn, Slack and the rest show when a page is shared.

Run after changing the text in site.yml or a project thumbnail:

    python3 src/make_share_cards.py

It writes assets/img/share/default.png (name and the lines from site.yml) and one
card per slug in `share_cards:`, each its thumbnail centered on the card. Pages
without a card of their own fall back to default.png, so only add a slug here when
the project is worth its own preview.
"""
import shutil
import subprocess
import sys
from pathlib import Path

import yaml
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/img/share"

# --- layout, all in pixels on the 1200x630 card -----------------------------
W, H = 1200, 630
BG = "#ffffff"          # same white as the site in light mode
INK = "#222222"         # --fg
MUTED = "#555555"       # --muted
RULE = "#1772d0"        # --link, the short bar above the name
MARGIN = 80             # left margin, and the smallest gap around a thumbnail
RULE_FAINT = "#e5e5e5"  # --border, the divider between the two columns
NAME_SIZE = 72
HEAD_SIZE, SUB_SIZE = 34, 28   # first line of a column, then the rest
NAME_TOP = 190          # top of the name
RULE_BOX = (80, 160, 140, 166)
COL_TOP = 330           # top of both columns
COL_GAP = 42            # between lines inside a column
COL_X = (80, 650)       # left edge of the left and right columns
DIVIDER_X = 580         # the vertical rule between them
DIVIDER_Y = (320, 320 + 3 * COL_GAP)

# first font found wins, so the site's own font is used when it is installed
FONTS = {
    "regular": ["Lato-Regular.ttf", "DejaVuSans.ttf"],
    "bold": ["Lato-Bold.ttf", "DejaVuSans-Bold.ttf"],
}
FONT_DIRS = ["/usr/share/fonts", "/usr/local/share/fonts", str(Path.home() / ".fonts"),
             "/Library/Fonts", "C:/Windows/Fonts"]


def font(kind, size):
    for name in FONTS[kind]:
        for d in FONT_DIRS:
            hit = next(Path(d).rglob(name), None) if Path(d).is_dir() else None
            if hit:
                return ImageFont.truetype(str(hit), size)
    print(f"  no font found for {kind}, falling back to the default bitmap font")
    return ImageFont.load_default()


def default_card(site):
    """The name, then the `left:` and `right:` columns from site.yml side by side."""
    card = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(card)
    draw.rectangle(RULE_BOX, fill=RULE)
    draw.text((MARGIN, NAME_TOP), site["name"], font=font("bold", NAME_SIZE), fill=INK)

    spec = site.get("share_card", {})
    head, sub = font("regular", HEAD_SIZE), font("regular", SUB_SIZE)
    draw.line([(DIVIDER_X, DIVIDER_Y[0]), (DIVIDER_X, DIVIDER_Y[1])], fill=RULE_FAINT, width=2)
    for x, lines in zip(COL_X, (spec.get("left", []), spec.get("right", []))):
        for i, line in enumerate(lines):
            draw.text((x, COL_TOP + i * COL_GAP), line,
                      font=head if i == 0 else sub, fill=INK if i == 0 else MUTED)
    return card


def project_card(thumb):
    """A project thumbnail, whole and centered, on the same white card."""
    if thumb.suffix == ".svg":
        if not shutil.which("rsvg-convert"):
            print(f"  skipped {thumb.name}: rsvg-convert is needed for SVG thumbnails")
            return None
        png = OUT / "_tmp.png"
        subprocess.run(["rsvg-convert", "-h", str(H - 2 * MARGIN), str(thumb), "-o", str(png)], check=True)
        img = Image.open(png).convert("RGBA")
        png.unlink()
    else:
        img = Image.open(thumb).convert("RGBA")
    img.thumbnail((W - 2 * MARGIN, H - 2 * MARGIN), Image.LANCZOS)
    flat = Image.new("RGBA", img.size, (255, 255, 255, 255))
    flat.alpha_composite(img)          # thumbnails with transparency go on white
    card = Image.new("RGB", (W, H), BG)
    card.paste(flat.convert("RGB"), ((W - img.width) // 2, (H - img.height) // 2))
    return card


def save(card, name):
    OUT.mkdir(parents=True, exist_ok=True)
    for stale in OUT.glob(f"{name}.*"):   # an older .jpg would still be picked up
        stale.unlink()
    path = OUT / f"{name}.png"
    card.save(path, "PNG", optimize=True)
    print(f"  {path.relative_to(ROOT)}  {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    site = yaml.safe_load((ROOT / "src/site.yml").read_text())
    print("share cards:")
    save(default_card(site), "default")
    for slug in site.get("share_cards", []):
        thumb = site["thumbs"].get(slug)
        if not thumb:
            sys.exit(f"  {slug} has no thumbnail in site.yml")
        card = project_card(ROOT / "assets/img/projects" / thumb)
        if card:
            save(card, slug)
