/** 7 becomes "07", or "007" with three digits. */
export function pad(total: number, digits = 2) {
  return String(total).padStart(digits, "0");
}
