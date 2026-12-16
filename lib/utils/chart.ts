/** Four equal steps from 0 up to a round number at or above `max`. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0, 0.25, 0.5, 0.75, 1];
  const roughStep = max / 4;
  const power = 10 ** Math.floor(Math.log10(roughStep));
  const nice = [1, 2, 2.5, 5, 10].find((size) => size * power >= roughStep);
  const step = (nice ?? 10) * power;
  return [0, 1, 2, 3, 4].map((index) => Number((index * step).toPrecision(6)));
}
