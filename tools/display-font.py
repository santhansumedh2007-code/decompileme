"""Rebuild the original title lettering with fontTools and woff2_compress.
The resulting webfont is checked in and does not need Python at deploy time.
"""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# Each digits-only column pair is a single row of our pixel grid in hex.
# A positive offset moves the baseline up for letters with a descender.
rows = {
    'A': '1c 3e 77 63 63 7f 7f 63 63 63',
    'C': '3e 7f 63 60 60 60 60 63 7f 3e',
    'D': '7c 7e 67 63 63 63 63 67 7e 7c',
    'F': '7f 7f 60 60 7e 7e 60 60 60 60',
    'I': '3f 3f 0c 0c 0c 0c 0c 0c 3f 3f',
    'M': '183 1c7 1ef 1ff 1bb 193 183 183 183 183',
    'R': '7e 7f 63 63 7f 7e 6c 66 63 63',
    'Y': 'c3 c3 66 66 3c 3c 18 18 18 18',
    'a': '3e 3f 03 3f 63 7f 3b',
    'c': '1f 3f 30 30 30 3f 1f',
    'd': '03 03 03 3b 7f 63 63 63 7f 3f',
    'e': '3e 7f 63 7f 60 7f 3f',
    'g': '3f 7f 63 63 63 7f 3b 03 3f 3e',
    'h': '60 60 60 6e 7f 73 63 63 63 63',
    'i': '03 03 00 03 03 03 03 03 03 03',
    'l': '06 06 06 06 06 06 06 06 07 03',
    'm': '1b6 1ff 1db 1b3 1b3 1b3 1b3',
    'n': '6e 7f 73 63 63 63 63',
    'o': '3e 7f 63 63 63 7f 3e',
    'p': '7e 7f 63 63 63 7f 7e 60 60 60',
    'q': '3f 7f 63 63 63 7f 3b 03 03 03',
    'r': '37 3f 38 30 30 30 30',
    's': '1f 3f 30 1e 03 3f 3e',
    't': '18 18 3f 3f 18 18 18 1f 0f',
    'u': '63 63 63 63 67 7f 3b',
    'w': '1b3 1b3 1b3 1b3 1b3 1ff 0ee',
    'x': '63 77 3e 1c 3e 77 63',
    'y': '63 63 63 63 67 7f 3b 03 3f 3e',
    '?': '3e 7f 63 07 0e 1c 18 00 18 18',
    '.': '03 03', ' ': '00'
}

def draw(values, offset):
    # Merge adjacent cells into contours for crisp edges at fractional sizes.
    edges = set()
    for j, mask in enumerate(reversed(values)):
        for i in range(mask.bit_length()):
            if not mask & (1 << i):
                continue
            x, y = max(values).bit_length() - 1 - i, j - offset
            box = [(x,y), (x,y+1), (x+1,y+1), (x+1,y)]
            for start, end in zip(box, box[1:] + box[:1]):
                if (end, start) in edges:
                    edges.remove((end, start))
                else:
                    edges.add((start, end))
    pen = TTGlyphPen(None)
    while edges:
        start, here = min(edges)
        edges.remove((start, here))
        pen.moveTo(tuple(80 * k for k in start))
        while here != start:
            pen.lineTo(tuple(80 * k for k in here))
            nxt = min(b for a, b in edges if a == here)
            edges.remove((here, nxt))
            here = nxt
        pen.closePath()
    return pen.glyph()

font = FontBuilder(1120, isTTF=True)
names = {ord(c): 'uni%04X' % ord(c) for c in rows}
glyphs = {'.notdef': draw([63]+[33]*8+[63], 0)}
metrics = {'.notdef': (560, 0)}
for char, bits in rows.items():
    masks = [int(row, 16) for row in bits.split()]
    key = names[ord(char)]
    glyphs[key] = draw(masks, 3 if char in 'gpqy' else 0)
    metrics[key] = ((max(masks).bit_length() + 1) * 80 if char != ' ' else 320, 0)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(names)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=880, descent=-240)
font.setupNameTable({'familyName': 'DeComplieMe Pixel', 'styleName': 'Bold',
                     'fullName': 'DeComplieMe Pixel Bold', 'psName': 'DeComplieMePixel-Bold'})
font.setupOS2(sTypoAscender=880, sTypoDescender=-240, usWinAscent=880,
              usWinDescent=240, usWeightClass=700, sxHeight=560, sCapHeight=800)
font.setupPost()
font.font.recalcTimestamp = False
font.font['head'].created = font.font['head'].modified = 3869942400
with TemporaryDirectory() as folder:
    base = Path(folder, 'pixel.ttf')
    font.save(base)
    run(['woff2_compress', str(base)], check=True)
    target = Path(__file__).resolve().parents[1] / 'public/brand/pixel.woff2'
    target.write_bytes(base.with_suffix('.woff2').read_bytes())
