/**
 * The owner's dates. "Today" is today in Dhaka, wherever the server runs.
 * Bangladesh has no daylight saving time, so the offset is fixed.
 */
const ZONE = "Asia/Dhaka";
const OFFSET = "+06:00";

export type Due = { dueAt: Date | null; allDay: boolean };

const dateIn = (zone: string, date: Date) =>
  // Swedish dates are written as 2026-12-17.
  new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(date);

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** Midnight UTC of today's date, the form in which whole days are stored. */
export const todayAsDay = (now = new Date()) =>
  new Date(`${dateIn(ZONE, now)}T00:00:00Z`);

/** The moment today began in Dhaka, for tasks with a time. */
export const startOfToday = (now = new Date()) =>
  new Date(`${dateIn(ZONE, now)}T00:00:00${OFFSET}`);

/** Turns the two form fields into what the database keeps. */
export function toDue(date: string, time: string): Due {
  if (!date) return { dueAt: null, allDay: true };
  return time
    ? { dueAt: new Date(`${date}T${time}:00${OFFSET}`), allDay: false }
    : { dueAt: new Date(`${date}T00:00:00Z`), allDay: true };
}

/** The other way round, for the form. */
export function fromDue({ dueAt, allDay }: Due): {
  date: string;
  time: string;
} {
  if (!dueAt) return { date: "", time: "" };
  return allDay
    ? { date: dateIn("UTC", dueAt), time: "" }
    : { date: dateIn(ZONE, dueAt), time: timeFormat.format(dueAt) };
}

/** A whole day is overdue when it is over, a time as soon as it has passed. */
export function isPast({ dueAt, allDay }: Due, now = new Date()): boolean {
  if (!dueAt) return false;
  return dueAt < (allDay ? todayAsDay(now) : now);
}

/** "2026-12-20" or "2026-12-20 18:00". */
export function formatDue(due: Due): string {
  const { date, time } = fromDue(due);
  return time ? `${date} ${time}` : date;
}
