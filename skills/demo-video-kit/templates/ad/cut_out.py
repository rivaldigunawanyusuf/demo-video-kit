#!/usr/bin/env python3
"""Turns pictures on a flat magenta or green ground into transparent PNGs in art/cut/.

    python cut_out.py scooter
    python cut_out.py things --grid map camera cup backpack umbrella bell postcard hat plant     a 3 by 3 sheet, row by row
    python cut_out.py girl --row standing kneeling     one row, left to right: two poses in one picture keep the same face and clothes
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ART = Path(__file__).resolve().parent / "art"
parser = argparse.ArgumentParser()
parser.add_argument("name")
parser.add_argument("--grid", nargs=9, metavar="NAME")
parser.add_argument("--row", nargs="+", metavar="NAME")
args = parser.parse_args()

img = np.asarray(Image.open(ART / f"{args.name}.png").convert("RGB")).astype(np.float32)
ground = np.median(np.concatenate([img[:12].reshape(-1, 3), img[-12:].reshape(-1, 3)]), 0)
magenta, green = min(ground[0], ground[2]) - ground[1] > 90, ground[1] - max(ground[0], ground[2]) > 90
if not (magenta or green):
    raise SystemExit(f"The ground is {ground.astype(int).tolist()}, not magenta or green. Generate the picture again.")
alpha = np.clip((np.linalg.norm(img - ground, axis=2) - 60) / 90, 0, 1)
colour = np.where(alpha[..., None] > 0.02, (img - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.02), 0).clip(0, 255)
# Take what is left of the ground colour out of the edge pixels only.
edge = nd.binary_dilation(alpha < 0.98, iterations=3)
stain = np.minimum(colour[..., 0], colour[..., 2]) - colour[..., 1] if magenta else colour[..., 1] - np.maximum(colour[..., 0], colour[..., 2])
colour[..., [0, 2] if magenta else [1]] -= np.where(edge & (stain > 0), stain * 0.9, 0)[..., None]
out = np.dstack([colour.clip(0, 255), alpha * 255]).astype(np.uint8)
# Drop specks.
label, n = nd.label(out[..., 3] > 40)
big = 1 + np.flatnonzero(nd.sum(out[..., 3] > 40, label, range(1, n + 1)) > 250)
out[..., 3] = np.where(nd.binary_dilation(np.isin(label, big), iterations=2), out[..., 3], 0)


def save(rgba, name):
    ys, xs = np.where(rgba[..., 3] > 40)
    if not len(ys):
        raise SystemExit(f"Nothing left for {name}. Look at the picture first.")
    (ART / "cut").mkdir(exist_ok=True)
    cut = rgba[max(0, ys.min() - 6) : ys.max() + 6, max(0, xs.min() - 6) : xs.max() + 6]
    Image.fromarray(cut).save(ART / "cut" / f"{name}.png")
    print(f"art/cut/{name}.png  {cut.shape[1]}x{cut.shape[0]}")


names, rows = (args.grid, 3) if args.grid else (args.row, 1)
if not names:
    save(out, args.name)
    raise SystemExit
h, w = out.shape[:2]
cols = len(names) // rows
label, _ = nd.label(nd.binary_dilation(out[..., 3] > 40, iterations=9))
cells = {}
for i, box in enumerate(nd.find_objects(label), 1):
    if (label[box] == i).sum() > 3000:
        cy, cx = (box[0].start + box[0].stop) / 2, (box[1].start + box[1].stop) / 2
        cells.setdefault(int(cy * rows / h) * cols + int(cx * cols / w), []).append(i)
for i, name in enumerate(names):
    piece = out.copy()
    piece[..., 3] = np.where(np.isin(label, cells.get(i, [])), piece[..., 3], 0)
    save(piece, name)
