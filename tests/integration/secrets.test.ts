import { Secret, TOTP } from "otpauth";
import { describe, expect, it, vi } from "vitest";

import { hashCode, randomCode, seal, unseal } from "@/server/services/crypto";
import { matchTotpStep, newTotpSecret, totpUri } from "@/server/services/totp";

import { stubEnv } from "./env";

stubEnv();

describe("seal", () => {
  it("opens only for the row it was made for", () => {
    const sealed = seal("গোপন secret", "totp:1");

    expect(sealed).toMatch(/^v1:/);
    expect(sealed).not.toContain("secret");
    expect(unseal(sealed, "totp:1")).toBe("গোপন secret");
    expect(() => unseal(sealed, "totp:2")).toThrow();
  });

  it("never gives the same text twice", () => {
    expect(seal("a", "x")).not.toBe(seal("a", "x"));
  });

  it("refuses changed text, short tags, unknown versions and other keys", () => {
    const sealed = seal("secret", "x");
    const [version, iv, tag, data] = sealed.split(":");
    const changed = Buffer.from(data, "base64url");
    changed[0] ^= 1;

    for (const wrong of [
      [version, iv, tag, changed.toString("base64url")].join(":"),
      [version, iv, tag.slice(0, 6), data].join(":"),
      ["v2", iv, tag, data].join(":"),
      "nonsense",
    ]) {
      expect(() => unseal(wrong, "x")).toThrow();
    }

    vi.stubEnv("ENCRYPTION_KEY", "f".repeat(64));
    vi.resetModules();
    return import("@/server/services/crypto").then((other) => {
      expect(() => other.unseal(sealed, "x")).toThrow();
      stubEnv();
    });
  });
});

describe("codes to write down", () => {
  it("are long, different and easy to type", () => {
    const codes = new Set(Array.from({ length: 200 }, randomCode));
    expect(codes.size).toBe(200);
    for (const code of codes) {
      expect(code).toMatch(/^([A-Z2-7]{4}-){3}[A-Z2-7]{4}$/);
    }
  });

  it("match without dashes and in lower case", () => {
    const code = randomCode();
    expect(hashCode(` ${code.toLowerCase().replaceAll("-", " ")} `)).toBe(
      hashCode(code),
    );
  });
});

describe("matchTotpStep", () => {
  const secret = newTotpSecret();
  const now = Date.UTC(2026, 11, 17, 12, 0, 10);
  const step = Math.floor(now / 30_000);
  const codeAt = (time: number) =>
    new TOTP({ secret: Secret.fromBase32(secret) }).generate({
      timestamp: time,
    });

  it("accepts a clock that is one step off, and says which step it was", () => {
    expect(matchTotpStep(secret, codeAt(now), now)).toBe(step);
    expect(matchTotpStep(secret, codeAt(now - 30_000), now)).toBe(step - 1);
    expect(matchTotpStep(secret, codeAt(now + 30_000), now)).toBe(step + 1);
  });

  it("refuses older codes and nonsense", () => {
    expect(matchTotpStep(secret, codeAt(now - 90_000), now)).toBeNull();
    expect(matchTotpStep(secret, "", now)).toBeNull();
  });

  it("puts what an authenticator app needs in the QR code", () => {
    expect(totpUri(secret)).toContain(`secret=${secret}`);
    expect(totpUri(secret)).toMatch(/^otpauth:\/\/totp\/neural_shell/);
  });
});
