/**
 * Still picture of the neural background from the Stitch screens. It is only a
 * drawing with fixed coordinates: no graph, no physics, no interaction. Jawad's
 * canvas network replaces it, and it can stay as the reduced-motion fallback.
 */
const NODES: ReadonlyArray<readonly [x: number, y: number, r: number]> = [
  [938, 956, 4],
  [965, 532, 4],
  [1214, 264, 2.5],
  [1060, 557, 4],
  [393, 166, 3.5],
  [633, 215, 2],
  [1115, 899, 2],
  [1231, 475, 3.5],
  [1351, 826, 4],
  [1343, 231, 4],
  [42, 921, 4],
  [141, 130, 2],
  [401, 970, 2.5],
  [1240, 100, 3.5],
  [680, 521, 4],
  [412, 601, 2.5],
  [1323, 371, 3.5],
  [21, 748, 2],
  [948, 740, 3],
  [845, 634, 2],
  [532, 392, 2.5],
  [1062, 365, 2],
  [155, 646, 2],
  [832, 180, 3],
  [1414, 70, 2.5],
  [119, 551, 3.5],
  [825, 499, 2],
  [1171, 714, 2.5],
  [1394, 346, 3],
  [190, 388, 3],
  [43, 489, 2],
  [287, 322, 2],
  [34, 131, 3.5],
  [1009, 251, 4],
  [397, 528, 4],
  [402, 819, 2.5],
  [870, 729, 3.5],
  [250, 474, 3.5],
];

const EDGES =
  "M965 532L1060 557M965 532L845 634M965 532L825 499M1214 264L1343 231M1214 264L1240 100M1214 264L1323 371M1231 475L1323 371M1343 231L1240 100M1343 231L1323 371M1343 231L1394 346M42 921L21 748M141 130L34 131M401 970L402 819M680 521L825 499M412 601L397 528M1323 371L1394 346M21 748L155 646M948 740L845 634M948 740L870 729M845 634L825 499M845 634L870 729M1062 365L1009 251M155 646L119 551M119 551L43 489M119 551L250 474M190 388L287 322M190 388L250 474M287 322L250 474M397 528L250 474";

export function StaticMesh() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 1024"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none fixed inset-0 size-full"
    >
      <path d={EDGES} className="fill-none stroke-signal/10" />
      {NODES.map(([x, y, r]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={r}
          className="fill-neuron/40"
        />
      ))}
    </svg>
  );
}
