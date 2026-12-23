import { type Letter, letterNetwork } from "@/components/network/glyphs";
import { seeded } from "@/components/network/random";

/**
 * A word in letters made of connected cells, one letter per column. Only a
 * picture: the word itself belongs in a heading next to it.
 */
export function CellLetters({
  word,
  className = "",
}: {
  word: readonly Letter[];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`grid ${className}`}
      style={{ gridTemplateColumns: `repeat(${word.length}, minmax(0, 1fr))` }}
    >
      {word.map((letter, index) => (
        <LetterCells key={index} letter={letter} seed={index * 57 + 3} />
      ))}
    </div>
  );
}

function LetterCells({ letter, seed }: { letter: Letter; seed: number }) {
  const { cells, links } = letterNetwork(letter);
  const random = seeded(seed);
  // Cells are never all the same size.
  const sizes = cells.map(() => 0.34 + random() * 0.14);
  /** `extra` makes everything wider, for the light edge around the letter. */
  const draw = (extra: number) => (
    <>
      {links.map(([from, to], index) => (
        <line
          key={index}
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          strokeWidth={0.36 + extra * 2}
        />
      ))}
      {cells.map(({ x, y }, index) => (
        <circle
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          r={(sizes[index] + extra).toFixed(2)}
          stroke="none"
        />
      ))}
    </>
  );
  return (
    <svg
      viewBox="-0.6 -0.6 5.2 7.2"
      className="mx-auto h-auto w-3/4 max-w-36 overflow-visible fill-current stroke-current"
      strokeLinecap="round"
    >
      {/* Keeps the letter readable where it lies on the picture. */}
      <g className="fill-dish stroke-dish">{draw(0.16)}</g>
      {draw(0)}
    </svg>
  );
}
