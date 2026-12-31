"""Pictures for the page at /roadmap. Takes them out of docs/pictures (or any file) and writes two sizes: `<name>.webp` to look at, `<name>-small.webp` for the wall.

    python3 tools/assets/road_pictures.py <picture.jpg> <name>

Then add a line to "pictures" in game/src/roadmap/roadmap.json. The strip at the top with the frame rate is cut off. Look at every picture first: no room code, no name of a real person, no story."""
import sys
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'game/public/assets/roadmap'

def make(src: str, name: str, cut: float = 0.036) -> None:
    im = Image.open(src).convert('RGB'); w, h = im.size; top = round(h * cut); side = round(top * w / h / 2)
    im = im.crop((side, top, w - side, h)); OUT.mkdir(parents=True, exist_ok=True)
    for ending, wide, quality in (('', 1600, 78), ('-small', 720, 74)):
        a = im if im.width <= wide else im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS); f = OUT / f'{name}{ending}.webp'; a.save(f, quality=quality, method=6); print(f.name, a.size, f.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    make(sys.argv[1], sys.argv[2])
