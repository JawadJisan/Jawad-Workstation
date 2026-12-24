"""
Makes public/jawad.webp, the photo on the home page, from the original photo.

The picture is cropped, its background becomes white (white disappears into the
green of the section) and it turns grey. The person in it is not changed.
Everything runs on this computer. The originals never belong in the repository.

    uv run --python 3.12 --with "rembg[cpu]" --with pymatting \
        scripts/portrait-photo.py <original photo> public/jawad.webp
"""

import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from rembg import new_session, remove

# Left, top, width and height in the original: eyes at one third, 4:5.
LEFT, TOP, WIDTH, HEIGHT = 930, 207, 1440, 1800
SIZE = (1200, 1500)
# Rows of the result between which the fine outline (hair, beard) goes over
# into the smooth one (suit).
COLLAR = (690, 740)
# The darkest tone in the result. Above 0, so the folds of the suit stay
# visible and the letters of the name stay readable on it.
BLACK = 0.16


def crop(image: Image.Image) -> Image.Image:
    box = (LEFT, TOP, LEFT + WIDTH, TOP + HEIGHT)
    return image.crop(box).resize(SIZE, Image.Resampling.LANCZOS)


def numbers(image: Image.Image) -> np.ndarray:
    return np.asarray(image, dtype=np.float32) / 255


def main(source: str, target: str) -> None:
    photo = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    # The model sees more than the crop, so it knows where the arms go.
    model = new_session("isnet-general-use")
    fine = remove(
        photo,
        session=model,
        alpha_matting=True,
        alpha_matting_foreground_threshold=240,
        alpha_matting_background_threshold=15,
        alpha_matting_erode_size=12,
    )
    # Single hairs need the fine outline. On the suit it frays, because the
    # stairs behind it are just as dark. There the plain mask is better.
    hair = numbers(crop(fine.getchannel("A")))
    # What is left of the background next to the hair is faint: cut it off.
    hair = np.clip((hair - 0.3) / 0.6, 0, 1)
    mask = remove(photo, session=model, only_mask=True).convert("L")
    suit = numbers(crop(mask.filter(ImageFilter.GaussianBlur(5))))
    suit = np.clip((suit - 0.5) / 0.35, 0, 1)
    rows = np.arange(SIZE[1], dtype=np.float32)[:, None]
    below = np.clip((rows - COLLAR[0]) / (COLLAR[1] - COLLAR[0]), 0, 1)
    alpha = hair * (1 - below) + suit * below

    grey = numbers(crop(photo.convert("L")))
    tone = BLACK + (1 - BLACK) * grey
    result = tone * alpha + (1 - alpha)
    # A new image holds no EXIF data, so no place or camera either.
    clean = Image.fromarray((result * 255).round().astype(np.uint8))
    clean.convert("RGB").save(target, "WEBP", quality=86, method=6)


if __name__ == "__main__":
    main(*sys.argv[1:3])
