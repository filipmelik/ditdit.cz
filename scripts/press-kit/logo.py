"""Draws the ditdit.cz logo and icon as SVG with the text turned into outlines,
so the files look the same everywhere, with no font installed.

Needs fontTools (pip install fonttools). Run from the project root:
    python3 scripts/press-kit/logo.py
Writes public/press-kit/logo/*.svg and public/press-kit/icon/*.svg.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'node_modules/@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff'
OUT = ROOT / 'public/press-kit'

# Brand colours, the same as src/styles/tokens.css.
LIGHT = {'text': '#1d1a16', 'accent': '#a87a1e', 'bg': '#f7f2e7'}
DARK = {'text': '#efe6d2', 'accent': '#d9a845', 'bg': '#1b1813'}

font = TTFont(FONT)
upm = font['head'].unitsPerEm
cmap = font.getBestCmap()
glyphs = font.getGlyphSet()
hmtx = font['hmtx']
x_height = font['OS/2'].sxHeight / upm
cap = font['OS/2'].sCapHeight / upm
ascent = font['hhea'].ascent / upm


def text_path(text, size, x0, baseline):
    """Outline of `text` at font size `size`, starting at x0 on the given baseline."""
    pen = SVGPathPen(glyphs)
    scale = size / upm
    x = x0
    for ch in text:
        name = cmap[ord(ch)]
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, baseline)))
        x += hmtx[name][0] * scale
    return pen.getCommands(), x


def num(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')


# Proportions taken from the site's cover image (og.png): font size F = 100.
F = 100
R = 0.34 * F            # dot radius
STEP = 0.84 * F         # distance between dot centres
GAP = 0.22 * F          # space between the second dot and the text
PAD = 0.12 * F          # breathing room around the drawing
top = PAD
baseline = top + ascent * F
dot_y = baseline - x_height * F / 2
d1 = PAD + R
d2 = d1 + STEP
word, x_end = text_path('ditdit', F, d2 + R + GAP, baseline)
tld, x_end = text_path('.cz', F, x_end, baseline)
width = x_end + PAD
height = baseline + 0.06 * F + PAD


def logo(colours, name, mono=None):
    text = mono or colours['text']
    accent = mono or colours['accent']
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {num(width)} {num(height)}" width="{num(width * 4)}" height="{num(height * 4)}">
  <title>ditdit.cz</title>
  <circle cx="{num(d1)}" cy="{num(dot_y)}" r="{num(R)}" fill="{accent}"/>
  <circle cx="{num(d2)}" cy="{num(dot_y)}" r="{num(R)}" fill="{accent}"/>
  <path fill="{text}" d="{word}"/>
  <path fill="{accent}" d="{tld}"/>
</svg>
'''
    (OUT / 'logo' / name).write_text(svg)


def icon(colours, name, rounded=True, background=True):
    """The two dots from the favicon, on a square."""
    size = 512
    r = size * 5 / 32
    radius = size * 7 / 32 if rounded else 0
    bg = f'<rect width="{size}" height="{size}" rx="{num(radius)}" fill="{colours["bg"]}"/>\n  ' if background else ''
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">
  <title>ditdit.cz</title>
  {bg}<circle cx="{num(size * 10 / 32)}" cy="{size / 2:g}" r="{num(r)}" fill="{colours["accent"]}"/>
  <circle cx="{num(size * 22 / 32)}" cy="{size / 2:g}" r="{num(r)}" fill="{colours["accent"]}"/>
</svg>
'''
    (OUT / 'icon' / name).write_text(svg)


(OUT / 'logo').mkdir(parents=True, exist_ok=True)
(OUT / 'icon').mkdir(parents=True, exist_ok=True)
logo(LIGHT, 'ditdit-logo-light.svg')
logo(DARK, 'ditdit-logo-dark.svg')
logo(LIGHT, 'ditdit-logo-black.svg', mono='#000000')
logo(LIGHT, 'ditdit-logo-white.svg', mono='#ffffff')
icon(LIGHT, 'ditdit-icon-light.svg')
icon(DARK, 'ditdit-icon-dark.svg')
icon(LIGHT, 'ditdit-avatar-light.svg', rounded=False)
icon(DARK, 'ditdit-avatar-dark.svg', rounded=False)
icon(LIGHT, 'ditdit-dots-light.svg', background=False)
icon(DARK, 'ditdit-dots-dark.svg', background=False)
print(f'logo {width:.0f} x {height:.0f}, written to {OUT.relative_to(ROOT)}')
