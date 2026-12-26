#!/usr/bin/env python3
"""Build a contact sheet from rendered template thumbnails/originals.
usage: contact-sheet.py <thumb_dir> <out.jpg> <cols> <cell> id1 id2 ...
If thumb_dir doesn't have <id>.png/.webp, accepts explicit file paths after ids via @path syntax.
"""
import sys, os
from PIL import Image
thumb_dir, out, cols, cell = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ids = sys.argv[5:]
rows = (len(ids) + cols - 1) // cols
sheet = Image.new('RGB', (cols*cell, rows*cell), '#E9E7EF')
for i, tid in enumerate(ids):
    path = None
    for ext in ('.webp', '.png', '.jpg'):
        p = os.path.join(thumb_dir, tid + ext)
        if os.path.exists(p): path = p; break
    if not path:
        print('missing', tid); continue
    im = Image.open(path).convert('RGB')
    im.thumbnail((cell-16, cell-16))
    x = (i % cols) * cell + (cell - im.width)//2
    y = (i // cols) * cell + (cell - im.height)//2
    sheet.paste(im, (x, y))
sheet.save(out, quality=88)
print('sheet', out, len(ids))
