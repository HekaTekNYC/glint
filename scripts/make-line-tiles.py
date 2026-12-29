"""Draws public/lines/*.svg: the Soft bevel Glint icon, one per subway line.
Only the letter and the color change. Letters are outlines from Liberation Sans Bold, so no font ships.
Colors are the MTA's own codes from "MTA Colors": https://data.ny.gov/d/3uhz-sej2
Run: python3 scripts/make-line-tiles.py path/to/LiberationSans-Bold.ttf   (needs: pip install fonttools)
"""
import json, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
LINES = re.findall(r"id: '(\w+)', color: '(#\w{6})'", (ROOT / 'src/data/content.js').read_text())
font = TTFont(sys.argv[1]); glyphs = font.getGlyphSet(); cmap = font.getBestCmap()

def mix(hex_, to, t):
    return '#' + ''.join(f'{round(int(hex_[i:i+2], 16) + (to - int(hex_[i:i+2], 16)) * t):02X}' for i in (1, 3, 5))
light = lambda h, t: mix(h, 255, t)
dark = lambda h, t: mix(h, 0, t)

def outline(text):
    pen, box, x = SVGPathPen(glyphs, ntos=lambda v: f'{v:g}'), BoundsPen(glyphs), 0
    for ch in text:
        for p in (pen, box): glyphs[cmap[ord(ch)]].draw(TransformPen(p, (1, 0, 0, 1, x, 0)))
        x += glyphs[cmap[ord(ch)]].width
    return pen.getCommands(), box.bounds

out = ROOT / 'public/lines'; out.mkdir(parents=True, exist_ok=True)
for name, c in LINES:
    d, (x0, _, x1, _) = outline(name)
    k = 0.374819 if len(name) == 1 else 700 / (x1 - x0)          # the icon's own letter size; SIR is fitted
    x = 512 - (x0 + x1) / 2 * k
    y = 502.9 + 704.5 * k                                        # same height on the tile as the icon's G
    ink = '#000000' if name in 'NQRW' else '#FFFFFF'             # the MTA's yellow lines have black letters
    at = lambda dy: f'transform="translate({x:.2f} {y + dy:.2f}) scale({k:.6f} {-k:.6f})"'
    (out / f'{name}.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><linearGradient id="face" x1="0" y1="0" x2=".83" y2="1"><stop stop-color="{light(c, .1)}"/><stop offset=".48" stop-color="{c}"/><stop offset="1" stop-color="{dark(c, .16)}"/></linearGradient><linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{light(c, .49)}"/><stop offset=".45" stop-color="{c}"/><stop offset="1" stop-color="{dark(c, .5)}"/></linearGradient></defs><rect width="1024" height="1024" rx="218" fill="{dark(c, .32)}"/><rect x="9" y="9" width="1006" height="1006" rx="211" fill="url(#rim)"/><rect x="24" y="23" width="976" height="964" rx="199" fill="url(#face)"/><rect x="35" y="34" width="954" height="944" rx="188" fill="none" stroke="{light(c, .56)}" stroke-opacity=".22" stroke-width="2"/><path d="{d}" fill="{dark(c, .43)}" opacity=".24" {at(11)}/><path d="{d}" fill="{ink}" {at(0)}/></svg>
''')
