#!/usr/bin/env python3
"""Turns pictures on a flat magenta ground into transparent PNGs in art/cut/.

    python cut_out.py scooter
    python cut_out.py things --grid map camera cup backpack umbrella bell postcard hat plant     a 3 by 3 sheet, row by row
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
args = parser.parse_args()

img = np.asarray(Image.open(ART / f"{args.name}.png").convert("RGB")).astype(np.float32)
ground = np.median(np.concatenate([img[:12].reshape(-1, 3), img[-12:].reshape(-1, 3)]), 0)
if not (ground[0] > 170 and ground[2] > 170 and ground[1] < 110):
    raise SystemExit(f"The ground is {ground.astype(int).tolist()}, not magenta. Generate the picture again.")
alpha = np.clip((np.linalg.norm(img - ground, axis=2) - 60) / 90, 0, 1)
colour = np.where(alpha[..., None] > 0.02, (img - (1 - alpha[..., None]) * ground) / np.maximum(alpha[..., None], 0.02), 0).clip(0, 255)
# Take the leftover pink out of the edge pixels only.
edge = nd.binary_dilation(alpha < 0.98, iterations=3)
pink = np.minimum(colour[..., 0], colour[..., 2]) - colour[..., 1]
spill = np.where(edge & (pink > 0), pink * 0.9, 0)
colour[..., 0] -= spill
colour[..., 2] -= spill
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


if not args.grid:
    save(out, args.name)
    raise SystemExit
h, w = out.shape[:2]
label, _ = nd.label(nd.binary_dilation(out[..., 3] > 40, iterations=9))
cells = {}
for i, box in enumerate(nd.find_objects(label), 1):
    if (label[box] == i).sum() > 3000:
        cy, cx = (box[0].start + box[0].stop) / 2, (box[1].start + box[1].stop) / 2
        cells.setdefault(int(cy * 3 / h) * 3 + int(cx * 3 / w), []).append(i)
for i, name in enumerate(args.grid):
    piece = out.copy()
    piece[..., 3] = np.where(np.isin(label, cells.get(i, [])), piece[..., 3], 0)
    save(piece, name)
