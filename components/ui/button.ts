/** Class names for buttons, shared by <button> and <Link>. */
const base =
  "inline-flex items-center justify-center gap-2 rounded-sm border font-mono transition-colors";

const variants = {
  primary: "border-signal bg-signal text-on-signal hover:bg-signal-soft",
  secondary:
    "border-line bg-surface text-signal hover:border-signal hover:bg-surface-high",
  outline: "border-signal/60 text-signal hover:bg-signal hover:text-on-signal",
  quiet:
    "border-line bg-surface text-muted hover:border-signal hover:text-signal",
} as const;

const sizes = {
  lg: "px-6 py-2 text-label-lg",
  md: "px-6 py-2 text-label-md",
  sm: "px-6 py-1 text-label-sm",
  xs: "px-4 py-1 text-label-sm",
} as const;

export function buttonStyles(
  variant: keyof typeof variants = "primary",
  size: keyof typeof sizes = "lg",
) {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}
