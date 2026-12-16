"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";

import { Window } from "@/components/ui/window";
import type { Epoch } from "@/content/training";
import { axisTicks } from "@/lib/utils/chart";

const series = [
  { key: "trainLoss", stroke: "stroke-signal", fill: "bg-signal" },
  { key: "valLoss", stroke: "stroke-neuron", fill: "bg-neuron" },
] as const;

/**
 * Training and validation loss per epoch. Hover, or focus and use the arrow
 * keys, to read one epoch. The table below the chart holds the same numbers.
 */
export function LossChart({
  name,
  epochs,
}: {
  name: string;
  epochs: readonly Epoch[];
}) {
  const last = epochs.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const current = epochs[picked ?? last];

  const ticks = axisTicks(
    Math.max(0, ...epochs.flatMap((row) => [row.trainLoss, row.valLoss])),
  );
  const top = ticks[ticks.length - 1];
  const firstEpoch = epochs[0]?.epoch ?? 0;
  const span = (epochs[last]?.epoch ?? 0) - firstEpoch || 1;

  // Positions in percent of the plot area.
  const x = (row: Epoch) => ((row.epoch - firstEpoch) / span) * 100;
  const y = (loss: number) => 100 - (loss / top) * 100;

  function pickNearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * 100;
    const distances = epochs.map((row) => Math.abs(x(row) - position));
    setPicked(distances.indexOf(Math.min(...distances)));
  }

  function pickByKey(event: KeyboardEvent) {
    const index = picked ?? last;
    const next = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setPicked(Math.min(last, Math.max(0, next)));
  }

  return (
    <Window
      plain
      accent
      title={`loss_curve.plot // ${name}`}
      status={
        current ? (
          <span className="hidden sm:inline">{readout(current)}</span>
        ) : null
      }
    >
      <div className="p-4">
        {current ? (
          <p className="pb-2 font-mono text-label-sm text-neuron sm:hidden">
            {readout(current)}
          </p>
        ) : null}
        <div className="relative h-72 font-mono text-label-sm text-faint">
          <div className="absolute inset-y-3 right-2 left-12">
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 border-t border-line/50"
                style={{ top: `${y(tick)}%` }}
              >
                <span className="absolute right-full -translate-y-1/2 pr-2">
                  {tick}
                </span>
              </div>
            ))}
            {current ? (
              <div
                role="slider"
                tabIndex={0}
                aria-label={`Loss curve of ${name}, by epoch`}
                aria-valuemin={firstEpoch}
                aria-valuemax={epochs[last].epoch}
                aria-valuenow={current.epoch}
                aria-valuetext={`Epoch ${current.epoch}, training loss ${current.trainLoss}, validation loss ${current.valLoss}`}
                className="absolute inset-0 touch-pan-y"
                onPointerDown={pickNearest}
                onPointerMove={pickNearest}
                onPointerLeave={() => setPicked(null)}
                onKeyDown={pickByKey}
                onBlur={() => setPicked(null)}
              >
                {picked === null ? null : (
                  <span
                    className="absolute inset-y-0 w-px bg-faint"
                    style={{ left: `${x(current)}%` }}
                  />
                )}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible"
                >
                  {series.map(({ key, stroke }) => (
                    <polyline
                      key={key}
                      points={epochs
                        .map((row) => `${x(row)},${y(row[key])}`)
                        .join(" ")}
                      fill="none"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                      className={stroke}
                    />
                  ))}
                </svg>
                {series.map(({ key, fill }) =>
                  epochs.map((row) => (
                    <span
                      key={`${key}-${row.epoch}`}
                      className={`absolute size-2 -translate-1/2 rounded-full ring-2 ring-surface-lowest ${fill}`}
                      style={{ left: `${x(row)}%`, top: `${y(row[key])}%` }}
                    />
                  )),
                )}
              </div>
            ) : (
              <p className="absolute inset-0 flex items-center justify-center">
                <span className="rounded-sm border border-line bg-surface px-4 py-2 text-label-md text-muted">
                  no runs logged yet
                </span>
              </p>
            )}
          </div>
        </div>
        {current ? (
          <p className="flex justify-between pr-2 pl-12 font-mono text-label-sm text-faint">
            <span>epoch {firstEpoch}</span>
            <span>epoch {epochs[last].epoch}</span>
          </p>
        ) : null}
      </div>
    </Window>
  );
}

function readout({ epoch, trainLoss, valLoss }: Epoch) {
  return `ep:${epoch} | train:${trainLoss} | val:${valLoss}`;
}
