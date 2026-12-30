"""Things made by script, because no free scan is good enough, or too heavy as it is: their shapes (.npz) and their pictures (.png), for `props.py pack`.

python made.py <Poly Haven models> <sign fonts> <work folder> [only these things and pictures, with commas]

`making/kit.py` has what they share. Every other file there has a family of things: `THINGS` (name: a function that gives its shape) and `PICTURES` (name: a function that draws its tile)."""
import os, sys
from making import tires

FAMILIES = [tires]
MADE = {n: f for m in FAMILIES for n, f in m.THINGS.items()}

if __name__ == '__main__':
    models, fonts, work = sys.argv[1:4]; only = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None; os.makedirs(f'{work}/pictures', exist_ok=True)
    for m in FAMILIES:
        for n, draw in m.PICTURES.items():
            if not only or n in only: draw(models, fonts, f'{work}/pictures/{n}'); print('DRAWN', n, flush=True)
    for n, build in MADE.items():
        if not only or n in only: build().save(f'{work}/{n}.npz')
