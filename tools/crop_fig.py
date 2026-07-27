#!/usr/bin/env python3
"""Crop a region of a PDF page to PNG.

Usage: python crop_fig.py <pdf> <page_1based> <x0> <y0> <x1> <y1> <out.png>
Coordinates are FRACTIONS of the page (0.0-1.0), origin at top-left,
matching what you see in the rendered page PNGs (pages/page-N.png).
Renders at 220 dpi for crisp figures.
"""
import sys
import pymupdf

pdf, page_no, x0, y0, x1, y1, out = sys.argv[1:8]
doc = pymupdf.open(pdf)
page = doc[int(page_no) - 1]
r = page.rect
clip = pymupdf.Rect(
    r.x0 + float(x0) * r.width,
    r.y0 + float(y0) * r.height,
    r.x0 + float(x1) * r.width,
    r.y0 + float(y1) * r.height,
)
pix = page.get_pixmap(dpi=220, clip=clip)
pix.save(out)
print(f"saved {out} ({pix.width}x{pix.height})")
