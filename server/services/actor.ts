import "server-only";

export type OwnerActor = {
  kind: "owner";
  userId: string;
  sessionId: string;
  /** A TOTP or backup code was entered in the last few minutes. */
  steppedUp: boolean;
  /** False until the first TOTP setup is finished. */
  totpReady: boolean;
};

/** Who is asking. Every private service function takes one. */
export type Actor =
  | OwnerActor
  | { kind: "visitor" }
  | { kind: "system" }
  | { kind: "app"; appId: string }
  | { kind: "agent"; agentId: string };

/** Who sent a request, for limits and the audit log. */
export type Visitor = { ipHash: string; userAgent: string | null };

/**
 * Refuses any actor that isn't listed. Entry points have already checked, so a
 * refusal here is a bug and not an expected failure.
 */
export function allow<Kind extends Actor["kind"]>(
  actor: Actor,
  ...kinds: Kind[]
): asserts actor is Extract<Actor, { kind: Kind }> {
  if (!(kinds as string[]).includes(actor.kind)) {
    throw new Error(`The actor "${actor.kind}" may not do this.`);
  }
}
