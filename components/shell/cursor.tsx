export function Cursor({ className = "h-4 w-2.5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-cursor-blink bg-signal ${className}`}
    />
  );
}
