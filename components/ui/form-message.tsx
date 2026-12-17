/** The result of a form or button, announced by screen readers. */
export function FormMessage({ error, ok }: { error?: string; ok?: string }) {
  return (
    <p role="status" className="min-w-0 font-mono text-label-sm">
      {error ? <span className="text-error">[error] {error}</span> : null}
      {!error && ok ? <span className="text-signal">[ok] {ok}</span> : null}
    </p>
  );
}
