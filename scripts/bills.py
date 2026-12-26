"""Writes the see-through bills in src/assets from two public domain scans.

    pip install pillow numpy && python3 scripts/bills.py

The paper is removed and only the printed lines stay, as transparency. The colour comes from the note, in CSS.
Both scans are from Wikimedia Commons:
  File:Obverse of the series 2009 $100 Federal Reserve Note.jpg
  File:100-Livres-back-Lebanon-1972.jpg
"""

import io
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

COMMONS = "https://upload.wikimedia.org/wikipedia/commons"
WIDTH = 960
# margin: the empty edge of the scan. frame: the printed border to leave out, as left, top, right and bottom.
BILLS = {
    "usd": {
        "url": f"{COMMONS}/7/7b/Obverse_of_the_series_2009_%24100_Federal_Reserve_Note.jpg",
        "margin": 0.02,
        "paper": 31,
        "strength": 1.7,
        "frame": (0, 0, 1, 1),
    },
    "lbp": {
        "url": f"{COMMONS}/c/cd/100-Livres-back-Lebanon-1972.jpg",
        "margin": 0.03,
        "paper": 41,
        "strength": 2.0,
        "frame": (0.065, 0.055, 0.938, 0.933),
    },
}


def engraving(scan: Image.Image, margin: float, paper: int, strength: float, frame: tuple) -> Image.Image:
    w, h = scan.size
    scan = scan.crop((int(w * margin * 0.6), int(h * margin), int(w * (1 - margin * 0.6)), int(h * (1 - margin))))
    scan = scan.resize((WIDTH, round(WIDTH * scan.height / scan.width)), Image.Resampling.LANCZOS)
    light = scan.convert("LAB").getchannel("L")
    around = light.filter(ImageFilter.MaxFilter(paper)).filter(ImageFilter.GaussianBlur(paper))
    darker = (np.asarray(around, float) - np.asarray(light, float)) / 255
    ink = Image.fromarray((np.clip((darker - 0.05) * strength, 0, 1) * 255).astype(np.uint8))
    bill = Image.new("RGBA", scan.size)
    bill.putalpha(ink)
    left, top, right, bottom = frame
    return bill.crop((int(left * bill.width), int(top * bill.height), int(right * bill.width), int(bottom * bill.height)))


def main(folder: str) -> None:
    for name, bill in BILLS.items():
        options = dict(bill)
        request = urllib.request.Request(options.pop("url"), headers={"User-Agent": "image-script/1.0"})
        with urllib.request.urlopen(request, timeout=60) as reply:
            scan = Image.open(io.BytesIO(reply.read())).convert("RGB")
        image = engraving(scan, **options)
        image.save(f"{folder}/bill-{name}.webp", quality=1, alpha_quality=50, method=6)
        print(name, image.size)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "src/assets")
