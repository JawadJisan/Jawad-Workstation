/** Class names for buttons, shared by <button> and <Link>. */
const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border transition-colors";

const variants = {
  primary:
    "border-signal bg-signal font-medium text-on-signal hover:bg-signal-soft",
  secondary:
    "border-signal/40 bg-surface-lowest text-signal hover:border-signal hover:bg-surface",
  outline: "border-signal/60 text-signal hover:bg-signal hover:text-on-signal",
  /* The two on green ground. */
  ink: "border-on-signal bg-on-signal font-medium text-signal hover:bg-surface-lowest",
  "ink-outline":
    "border-on-signal text-on-signal hover:bg-on-signal hover:text-signal",
  quiet:
    "border-line bg-surface text-muted hover:border-signal hover:text-signal",
} as const;

const sizes = {
  lg: "px-6 py-3 text-body-lg",
  md: "px-5 py-2 text-body-md",
  sm: "px-4 py-1 text-body-md",
  xs: "px-3 py-0.5 text-body-md",
} as const;

export function buttonStyles(
  variant: keyof typeof variants = "primary",
  size: keyof typeof sizes = "lg",
) {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}
