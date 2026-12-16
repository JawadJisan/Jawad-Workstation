import { withoutDrafts } from "@/lib/utils/drafts";

export type Epoch = {
  epoch: number;
  trainLoss: number;
  valLoss: number;
  /** From 0 to 1. */
  accuracy: number;
  learningRate: string;
  note: string;
};

export type TrainingRun = {
  name: string;
  status: string;
  /** Rows of the run_config window, for example OPTIMIZER and BATCH_SIZE. */
  config: readonly { label: string; value: string }[];
  /** At least one, oldest first. */
  epochs: readonly Epoch[];
  draft: boolean;
};

/** Model runs, newest first. Only numbers from real training belong here. */
export const runs = withoutDrafts<TrainingRun>([
  {
    // Invented numbers that show the layout in `pnpm dev`. Never published.
    name: "sample_run",
    status: "DRAFT // SAMPLE DATA",
    config: [
      { label: "MODEL", value: "sample" },
      { label: "OPTIMIZER", value: "sample" },
      { label: "BATCH_SIZE", value: "sample" },
    ],
    epochs: [
      [1, 1.48, 1.51, 0.31, "start"],
      [2, 1.02, 1.1, 0.48, ""],
      [3, 0.71, 0.82, 0.6, ""],
      [4, 0.52, 0.66, 0.69, ""],
      [5, 0.4, 0.58, 0.74, "validation loss slows down"],
      [6, 0.31, 0.55, 0.77, "best validation loss"],
      [7, 0.25, 0.57, 0.76, "overfitting starts"],
    ].map(([epoch, trainLoss, valLoss, accuracy, note]) => ({
      epoch: Number(epoch),
      trainLoss: Number(trainLoss),
      valLoss: Number(valLoss),
      accuracy: Number(accuracy),
      learningRate: "0.001",
      note: String(note),
    })),
    draft: true,
  },
]);
