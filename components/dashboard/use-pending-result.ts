"use client";

import { useState, useTransition } from "react";

import type { Result } from "@/lib/utils/result";

/** Runs something that returns a Result, and keeps its error for display. */
export function usePendingResult() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function run<Data>(
    task: () => Promise<Result<Data>>,
    onSuccess?: (data: Data) => void,
  ) {
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await task();
        if (result.ok) onSuccess?.(result.data);
        else setError(result.error.message);
      } catch {
        setError("No answer from the server. Try again.");
      }
    });
  }

  return { pending, error, run };
}
