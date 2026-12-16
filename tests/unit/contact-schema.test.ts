import { expect, it } from "vitest";

import { contactInput } from "@/lib/schemas/contact";

const valid = {
  name: "  Ada  ",
  email: " ada@example.com ",
  scope: "WORK",
  message: "Hello Jawad, nice site.",
};

it("trims the text", () => {
  expect(contactInput.parse(valid)).toEqual({
    name: "Ada",
    email: "ada@example.com",
    scope: "WORK",
    message: "Hello Jawad, nice site.",
    website: "",
  });
});

it.each([
  ["an empty name", { name: "   " }],
  ["a line break in the name", { name: "Ada\r\nBcc: x@example.com" }],
  ["a bad email address", { email: "ada" }],
  ["an unknown scope", { scope: "OTHER" }],
  ["a message of only spaces", { message: " ".repeat(20) }],
  ["a message that is too long", { message: "a".repeat(2001) }],
])("refuses %s", (_, change) => {
  expect(contactInput.safeParse({ ...valid, ...change }).success).toBe(false);
});
