import { markPath, signaturePaths } from "./logo-paths";

/**
 * Jawad's signature. Only a picture: the name also has to stand next to it as
 * text. The parts are separate so that the footer can write them in order.
 */
export function Signature({ className = "" }: { className?: string }) {
  const { box, fibre, letters, cells, end } = signaturePaths;
  return (
    <svg
      aria-hidden="true"
      viewBox={box}
      className={`h-auto fill-current ${className}`}
    >
      <path data-ink="fibre" d={fibre} />
      <path data-ink="letters" d={letters} />
      <path data-ink="cells" d={cells} />
      <path data-ink="end" d={end} />
    </svg>
  );
}

/** The J of the signature: the mark of the site, in its simple form for small sizes. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={markPath.box}
      className={`w-auto fill-current ${className}`}
    >
      <path d={markPath.shape} />
    </svg>
  );
}
