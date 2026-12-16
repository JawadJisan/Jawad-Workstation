import type { Metadata } from "next";
import type { ReactNode } from "react";

import { LossChart } from "@/components/shell/loss-chart";
import { KeyValues } from "@/components/ui/key-values";
import { columns, container, stickyAside } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { SectionTitle } from "@/components/ui/section-title";
import { StatTiles } from "@/components/ui/stat-tiles";
import { Window } from "@/components/ui/window";
import { site } from "@/content/site";
import { runs, type TrainingRun } from "@/content/training";
import { pad } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Training log",
  description:
    "Jawad's AI/ML training runs: loss curves, settings and notes per epoch.",
};

const tableHeadings = [
  "EPOCH",
  "TRAIN_LOSS",
  "VAL_LOSS",
  "ACCURACY",
  "LEARNING_RATE",
  "NOTE",
];

function percent(share: number) {
  return `${(share * 100).toFixed(1)}%`;
}

/** The epoch with the lowest validation loss. */
function bestEpoch(run: TrainingRun) {
  return run.epochs.reduce((best, row) =>
    row.valLoss < best.valLoss ? row : best,
  );
}

export default function TrainingLogPage() {
  const latest = runs.at(0);
  const best = latest ? bestEpoch(latest) : undefined;

  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-6`}>
          <PageIntro
            eyebrow={
              <SectionLabel
                name="Training.log"
                command={`${site.prompt}:~/training-log$ tail -f epochs.log`}
              />
            }
            title="AI/ML training log"
            text="A public record of the models I train while I learn: the loss curve, the settings and a short note on what changed."
          />
          <StatTiles
            className="grid-cols-2 gap-4 pt-2 lg:grid-cols-4"
            stats={[
              {
                label: "LATEST_RUN",
                value: latest?.name ?? "none yet",
                tone: "signal",
              },
              {
                label: "BEST_VAL_LOSS",
                value: best ? String(best.valLoss) : "n/a",
                tone: "neuron",
              },
              {
                label: "EPOCHS_LOGGED",
                value: pad(latest?.epochs.length ?? 0),
                tone: "text",
              },
              {
                label: "ACCURACY",
                value: best ? percent(best.accuracy) : "n/a",
                tone: "signal",
              },
            ]}
          />
        </div>
      </section>

      {latest ? (
        runs.map((run) => <Run key={run.name} run={run} />)
      ) : (
        <EmptyLog />
      )}
    </>
  );
}

function Run({ run }: { run: TrainingRun }) {
  const best = bestEpoch(run);

  return (
    <>
      <section className="border-b border-line bg-surface-dim/90">
        <h2 className="sr-only">Run {run.name}</h2>
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <Legend />
            <LossChart name={run.name} epochs={run.epochs} />
          </div>
          <aside className={`${stickyAside} lg:col-span-4 lg:pt-10`}>
            <Window title="run_config.yaml" status={run.status}>
              <div className="p-4 md:p-6">
                <KeyValues divided rows={run.config} />
              </div>
            </Window>
          </aside>
        </div>
      </section>

      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-6`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle highlight label="Epochs.stream" title="Epochs" />
            <p className="font-mono text-label-sm text-muted">
              {run.epochs.length} LOGGED, NEWEST FIRST
            </p>
          </div>
          <EpochTable name={run.name}>
            {run.epochs.toReversed().map((row) => {
              const highlighted = row === best;
              return (
                <tr
                  key={row.epoch}
                  className={`not-last:border-b ${
                    highlighted
                      ? "border-signal/50 bg-signal/25 text-signal"
                      : "border-line/50 text-muted"
                  }`}
                >
                  <th
                    scope="row"
                    className={`px-4 py-2 text-left font-normal ${highlighted ? "" : "text-text"}`}
                  >
                    ep_{pad(row.epoch, 3)}
                    {highlighted ? (
                      <>
                        {" "}
                        <span aria-hidden="true">*</span>
                        <span className="sr-only">(best)</span>
                      </>
                    ) : null}
                  </th>
                  <td className="px-4 py-2">{row.trainLoss}</td>
                  <td className="px-4 py-2">{row.valLoss}</td>
                  <td className="px-4 py-2">{percent(row.accuracy)}</td>
                  <td className="px-4 py-2">{row.learningRate}</td>
                  <td className="px-4 py-2">{row.note}</td>
                </tr>
              );
            })}
          </EpochTable>
        </div>
      </section>
    </>
  );
}

/** Shown until the first real run is added to content/training.ts. */
function EmptyLog() {
  return (
    <>
      <section className="border-b border-line bg-surface-dim/90">
        <h2 className="sr-only">Latest run</h2>
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <Legend />
            <LossChart name="waiting" epochs={[]} />
          </div>
          <aside className="min-w-0 lg:col-span-4 lg:pt-10">
            <Window title="run_config.yaml" status="IDLE">
              <p className="p-4 text-body-md text-pretty text-muted md:p-6">
                The settings of each run show up here. This page only holds
                numbers from real training, so it stays empty until the first
                run.
              </p>
            </Window>
          </aside>
        </div>
      </section>

      <section>
        <div className={`${container} flex flex-col gap-6`}>
          <SectionTitle highlight label="Epochs.stream" title="Epochs" />
          <EpochTable name="waiting">
            <tr>
              <td
                colSpan={tableHeadings.length}
                className="px-4 py-2 text-muted"
              >
                no runs logged yet
              </td>
            </tr>
          </EpochTable>
        </div>
      </section>
    </>
  );
}

function Legend() {
  return (
    <ul className="flex items-center justify-end gap-6 font-mono text-label-sm">
      <li className="flex items-center gap-1 text-signal">
        <span aria-hidden="true" className="h-0.5 w-3 bg-signal" />
        train_loss
      </li>
      <li className="flex items-center gap-1 text-neuron">
        <span aria-hidden="true" className="h-0.5 w-3 bg-neuron" />
        val_loss
      </li>
    </ul>
  );
}

function EpochTable({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label={`Epochs of ${name}`}
      tabIndex={0}
      className="overflow-x-auto rounded-md border border-line bg-surface-low"
    >
      <table className="w-full border-collapse font-mono text-label-md whitespace-nowrap">
        <thead>
          <tr className="border-b border-line bg-surface text-left text-muted">
            {tableHeadings.map((heading) => (
              <th key={heading} scope="col" className="px-4 py-2">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
