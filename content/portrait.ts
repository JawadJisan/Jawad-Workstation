/**
 * The looks of the figure on the home page. Each one is a real photo, prepared
 * by scripts/portrait-photo.py, which also prints where the eyes are. Places
 * are parts of the picture's side: 0 is left or top, 1 is right or bottom.
 */
export type Look = {
  id: string;
  label: string;
  alt: string;
  photo: string;
  /** Red: how far forward. Green: where the person is. */
  relief: string;
  leftEye: readonly [number, number];
  rightEye: readonly [number, number];
  glasses: boolean;
};

type Facts = Pick<Look, "id" | "label" | "alt" | "glasses"> & {
  /** Across. The photos are turned and cropped so that eyes are always at 0.36 down. */
  eyes: readonly [number, number];
};

const look = ({ id, label, alt, eyes, glasses }: Facts): Look => ({
  id,
  label,
  alt: `Jawad Jisan in a dark suit and tie, ${alt}`,
  photo: `/portrait/${id}.webp`,
  relief: `/portrait/${id}-relief.png`,
  leftEye: [eyes[0], 0.36],
  rightEye: [eyes[1], 0.36],
  glasses,
});

export const looks: readonly Look[] = [
  look({
    id: "straight",
    label: "Straight",
    alt: "looking into the camera",
    eyes: [0.4449, 0.5551],
    glasses: false,
  }),
  look({
    id: "smile",
    label: "Smile",
    alt: "smiling, with sunglasses",
    eyes: [0.4452, 0.5548],
    glasses: true,
  }),
  look({
    id: "sunglasses",
    label: "Sunglasses",
    alt: "looking calm, with sunglasses",
    eyes: [0.4443, 0.5557],
    glasses: true,
  }),
  look({
    id: "relaxed",
    label: "Relaxed",
    alt: "with a slight smile",
    eyes: [0.4451, 0.5549],
    glasses: false,
  }),
];
