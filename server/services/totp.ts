import "server-only";

import { Secret, TOTP } from "otpauth";

const PERIOD = 30;

const build = (secret: string) =>
  new TOTP({
    issuer: "neural_shell",
    label: "owner",
    algorithm: "SHA1",
    digits: 6,
    period: PERIOD,
    secret: Secret.fromBase32(secret),
  });

/** 160 random bits in base32. */
export const newTotpSecret = () => new Secret({ size: 20 }).base32;

/** The address inside the QR code. */
export const totpUri = (secret: string) => build(secret).toString();

/**
 * The 30-second step a code belongs to, or null if it is wrong. One step before
 * and after is fine too, for clocks that are a little off.
 */
export function matchTotpStep(
  secret: string,
  code: string,
  now = Date.now(),
): number | null {
  const delta = build(secret).validate({
    token: code,
    timestamp: now,
    window: 1,
  });
  return delta === null ? null : Math.floor(now / 1000 / PERIOD) + delta;
}
