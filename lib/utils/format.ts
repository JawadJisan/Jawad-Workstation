/** 7 becomes "07", or "007" with three digits. */
export function pad(total: number, digits = 2) {
  return String(total).padStart(digits, "0");
}

/** "2026-12-17 15:44 UTC", or "never". */
export function formatTime(date: Date | null) {
  return date
    ? `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`
    : "never";
}
