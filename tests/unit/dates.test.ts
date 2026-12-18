import { describe, expect, it } from "vitest";

import {
  formatDue,
  fromDue,
  isPast,
  startOfToday,
  todayAsDay,
  toDue,
} from "@/lib/utils/dates";
import { decodeParam, slugify } from "@/lib/utils/slug";

// 00:30 on 18 December in Dhaka, still the 17th in UTC.
const justAfterMidnight = new Date("2026-12-17T18:30:00Z");

describe("dates", () => {
  it("uses the day in Dhaka, not the day of the server", () => {
    expect(todayAsDay(justAfterMidnight)).toEqual(
      new Date("2026-12-18T00:00:00Z"),
    );
    expect(startOfToday(justAfterMidnight)).toEqual(
      new Date("2026-12-17T18:00:00Z"),
    );
  });

  it("gives back what was entered", () => {
    for (const [date, time] of [
      ["2026-12-31", ""],
      ["2026-12-31", "23:59"],
      ["2027-01-01", "00:00"],
      ["", ""],
    ]) {
      expect(fromDue(toDue(date, time))).toEqual({ date, time });
    }
    expect(formatDue(toDue("2026-12-31", "09:05"))).toBe("2026-12-31 09:05");
  });

  it("calls a whole day late only when it is over", () => {
    expect(isPast(toDue("2026-12-18", ""), justAfterMidnight)).toBe(false);
    expect(isPast(toDue("2026-12-17", ""), justAfterMidnight)).toBe(true);
    expect(isPast(toDue("2026-12-18", "00:29"), justAfterMidnight)).toBe(true);
    expect(isPast(toDue("2026-12-18", "00:31"), justAfterMidnight)).toBe(false);
    expect(isPast(toDue("", ""), justAfterMidnight)).toBe(false);
  });
});

describe("slugs", () => {
  it("keeps letters of every language", () => {
    expect(slugify("Master's applications")).toBe("masters-applications");
    expect(slugify("  AI/ML  learning! ")).toBe("ai-ml-learning");
    expect(slugify("থিসিস ২০২৭")).toBe("থিসিস-২০২৭");
    expect(slugify("!!!")).toBe("item");
    expect(slugify("a".repeat(59) + " b")).toBe("a".repeat(59));
  });

  it("reads an address, also a broken one", () => {
    expect(decodeParam(encodeURIComponent("থিসিস"))).toBe("থিসিস".normalize());
    expect(decodeParam("%E0%A4%A")).toBe("%E0%A4%A");
  });
});
