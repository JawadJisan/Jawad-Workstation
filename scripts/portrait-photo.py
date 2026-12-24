"""
Makes the pictures in public/portrait/ from the original photos.

For every look: straighten the whole photo by the line between the eyes, crop it
so that the eyes and the chin are always in the same place, make the background
white, turn it grey, and work out how far forward everything is. The person in
the photo is never changed. Everything runs on this computer, and the originals
never belong in the repository.

    uv run --no-project --python 3.12 --with "rembg[cpu]" --with pymatting \
        --with mediapipe --with scipy \
        scripts/portrait-photo.py <folder with photos> <folder with models> public/portrait

The second folder holds the face model, face_landmarker.task, from
storage.googleapis.com/mediapipe-models/face_landmarker
"""

import json
import sys
from pathlib import Path

import mediapipe as mp
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from rembg import new_session, remove
from scipy import interpolate, ndimage

LOOKS = {
    "straight": "IMG_20261209_094507.jpg.jpeg",
    "smile": "IMG_20261209_123712070.jpg.jpeg",
    "sunglasses": "IMG_20261209_123650797.jpg.jpeg",
    "relaxed": "IMG_20261209_124230498.jpg.jpeg",
}
# The result is a square. The middle between the eyes is always at EYES, and
# the chin is always this far from it.
SIDE = 1400
EYES = (0.5, 0.36)
CHIN = 0.2
# Pieces of the background that the cutter took for hair or collar.
LEFTOVERS = {
    "smile": [[(688, 120), (860, 120), (860, 208), (822, 206), (775, 200), (738, 184), (700, 178)]],
    "sunglasses": [[(470, 690), (546, 690), (558, 735), (572, 778), (470, 790)]],
}
RELIEF_SIDE = 350
# White in the relief is this far in front of black, measured in sides.
RELIEF = 0.35
# The darkest tone. Above 0, so the folds of the suit stay visible.
BLACK = 0.16


def landmarks(photo: Image.Image, model: Path) -> np.ndarray:
    """Finds 478 points of the face, in three dimensions. A small face is searched in a closer crop."""
    options = mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_buffer=model.read_bytes()),
        min_face_detection_confidence=0.3,
    )
    width, height = photo.size
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as finder:
        for part in (1, 0.6, 0.4):
            for left in np.linspace(0, 1 - part, 1 if part == 1 else 4):
                for top in np.linspace(0, 1 - part, 1 if part == 1 else 4):
                    x, y = int(left * width), int(top * height)
                    w, h = int(part * width), int(part * height)
                    piece = np.asarray(photo.crop((x, y, x + w, y + h)))
                    found = finder.detect(
                        mp.Image(mp.ImageFormat.SRGB, np.ascontiguousarray(piece))
                    ).face_landmarks
                    if not found:
                        continue
                    # Forward is measured in the same unit as across.
                    return np.array(
                        [[x + p.x * w, y + p.y * h, -p.z * w] for p in found[0]]
                    )
    raise SystemExit("No face found.")


def named(face: np.ndarray) -> dict[str, np.ndarray]:
    at = lambda *ids: face[list(ids), :2].mean(axis=0)
    return {
        "left": at(33, 133),
        "right": at(362, 263),
        "mouth": at(13, 14),
        "chin": at(152),
    }


def frame(points: dict[str, np.ndarray]):
    """The turn, size and place that bring a photo into the common square."""
    eyes = (points["left"] + points["right"]) / 2
    across = points["right"] - points["left"]
    angle = np.arctan2(across[1], across[0])
    scale = CHIN * SIDE / np.linalg.norm(points["chin"] - eyes)
    turn = scale * np.array(
        [[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]]
    )
    shift = np.array(EYES) * SIDE - turn @ eyes
    return turn, shift


def warp(image: Image.Image, turn, shift, fill) -> Image.Image:
    back = np.linalg.inv(turn)
    start = -back @ shift
    # Shrinking in one go would skip pixels, so large photos are softened first.
    shrink = float(np.sqrt(abs(np.linalg.det(back))))
    if shrink > 1:
        image = image.filter(ImageFilter.GaussianBlur((shrink - 1) * 0.5))
    return image.transform(
        (SIDE, SIDE),
        Image.Transform.AFFINE,
        (back[0, 0], back[0, 1], start[0], back[1, 0], back[1, 1], start[1]),
        Image.Resampling.BICUBIC,
        fillcolor=fill,
    )


def numbers(image: Image.Image) -> np.ndarray:
    return np.asarray(image, dtype=np.float32) / 255


def outline(photo: Image.Image, model, turn, shift) -> np.ndarray:
    """How solid every pixel is: fine at the hair, smooth on the suit."""
    fine = remove(
        photo,
        session=model,
        alpha_matting=True,
        alpha_matting_foreground_threshold=240,
        alpha_matting_background_threshold=15,
        alpha_matting_erode_size=12,
    ).getchannel("A")
    hair = np.clip((numbers(warp(fine, turn, shift, 0)) - 0.3) / 0.6, 0, 1)
    mask = remove(photo, session=model, only_mask=True).convert("L")
    suit = numbers(warp(mask.filter(ImageFilter.GaussianBlur(5)), turn, shift, 0))
    suit = np.clip((suit - 0.5) / 0.35, 0, 1)
    rows = np.arange(SIDE, dtype=np.float32)[:, None] / SIDE
    collar = EYES[1] + CHIN
    below = np.clip((rows - collar) / 0.03, 0, 1)
    alpha = hair * (1 - below) + suit * below
    # Only the person: drop islands that belong to the background.
    parts, count = ndimage.label(alpha > 0.4)
    if count > 1:
        sizes = ndimage.sum(np.ones_like(alpha), parts, range(1, count + 1))
        keep = ndimage.binary_dilation(parts == 1 + np.argmax(sizes), iterations=6)
        alpha = alpha * keep
    return alpha


def bulge(solid: np.ndarray, radius: float) -> np.ndarray:
    """Round like a pillow: highest where the edge is `radius` away or more."""
    inside = np.minimum(ndimage.distance_transform_edt(solid), radius)
    return np.sqrt(radius**2 - (radius - inside) ** 2)


def relief(face: np.ndarray, turn, shift, alpha) -> np.ndarray:
    """
    How far forward everything is, in sides. The face comes from its measured
    points. Hair, neck and suit are not measured: they are rounded like a pillow.
    """
    small = RELIEF_SIDE / SIDE
    solid = numbers(Image.fromarray(alpha).resize((RELIEF_SIDE, RELIEF_SIDE))) * 255 > 0.5
    form = bulge(solid, 0.13 * RELIEF_SIDE)

    places = (face[:, :2] @ turn.T + shift) * small
    forward = face[:, 2] * np.sqrt(np.linalg.det(turn)) * small
    rows, columns = np.mgrid[0:RELIEF_SIDE, 0:RELIEF_SIDE]
    measured = interpolate.griddata(places, forward, (columns, rows), method="linear")
    known = ~np.isnan(measured)
    # Both parts have to meet at the outline of the face.
    rim = known & ~ndimage.binary_erosion(known, iterations=6)
    measured = np.where(known, measured, 0) + np.median(form[rim] - measured[rim])
    share = np.clip(ndimage.distance_transform_edt(known) / 14, 0, 1)
    form = form * (1 - share) + measured * share
    # Beyond the edge the nearest place counts, or the edge would fall back.
    nearest = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return ndimage.gaussian_filter(form[tuple(nearest)], 1.2) / RELIEF_SIDE


def main(photos: str, models: str, target: str) -> None:
    models, target = Path(models), Path(target)
    target.mkdir(parents=True, exist_ok=True)
    cutter = new_session("isnet-general-use")
    places, wanted = {}, None
    for look, name in LOOKS.items():
        photo = ImageOps.exif_transpose(Image.open(Path(photos) / name)).convert("RGB")
        found = landmarks(photo, models / "face_landmarker.task")
        points = named(found)
        turn, shift = frame(points)
        alpha = outline(photo, cutter, turn, shift)
        rest = Image.new("L", (SIDE, SIDE), 255)
        for shape in LEFTOVERS.get(look, []):
            ImageDraw.Draw(rest).polygon(shape, fill=0)
        alpha = alpha * numbers(rest.filter(ImageFilter.GaussianBlur(2)))
        # Arms that leave the picture fade out instead of being cut.
        across = np.arange(SIDE, dtype=np.float32) / SIDE
        alpha = alpha * np.clip(np.minimum(across, 1 - across) / 0.07, 0, 1)
        grey = numbers(warp(photo.convert("L"), turn, shift, 255))
        places[look] = {
            key: [round(float(v), 4) for v in (turn @ at + shift) / SIDE]
            for key, at in points.items()
        }
        # Sun and shade: the same middle tone in the face as the first photo.
        x, y = np.array(EYES) * SIDE
        face = grey[int(y) : int(y + CHIN * SIDE * 0.7), int(x - 130) : int(x + 130)]
        tone = float(np.median(face))
        wanted = wanted or tone
        grey = grey ** (np.log(wanted) / np.log(tone))
        picture = (BLACK + (1 - BLACK) * grey) * alpha + (1 - alpha)
        # New images hold no EXIF data, so no place or camera either.
        Image.fromarray((picture * 255).round().astype(np.uint8)).convert("RGB").save(
            target / f"{look}.webp", "WEBP", quality=76, method=6
        )
        form = np.clip(relief(found, turn, shift, alpha) / RELIEF, 0, 1)
        # Red is how far forward, green is where the person is.
        person = numbers(Image.fromarray(alpha).resize((RELIEF_SIDE, RELIEF_SIDE))) * 255
        layers = np.stack([form, person, np.zeros_like(form)], axis=-1)
        Image.fromarray((layers * 255).round().clip(0, 255).astype(np.uint8)).save(
            target / f"{look}-relief.png", optimize=True
        )
        print(look, "scale", round(float(np.sqrt(np.linalg.det(turn))), 2), "tone", round(tone, 2))
    print(json.dumps(places, indent=2))


if __name__ == "__main__":
    main(*sys.argv[1:4])
