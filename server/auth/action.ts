import "server-only";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import type { z } from "zod";

import type { CacheTag } from "@/lib/cache-tags";
import { fail, type Result } from "@/lib/utils/result";
import type { OwnerActor, Visitor } from "@/server/services/actor";
import { record } from "@/server/services/audit";

import { ownerFrom } from "./owner";
import { visitorFrom } from "./visitor";

type OwnerOptions<Schema extends z.ZodType> = {
  /** The name in the audit log, for example "passkey.remove". */
  action: string;
  schema: Schema;
  /** Ask for a TOTP code first, unless one was entered just now. */
  stepUp?: boolean;
  /** Also allowed before TOTP is set up. */
  duringSetup?: boolean;
  /** The table it changes. The audit log finds the id in the input or result. */
  entity?: string;
  /** Public data that is out of date afterwards. */
  tags?: readonly CacheTag[];
};

function idOf(value: unknown): string | undefined {
  return typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string"
    ? value.id
    : undefined;
}

/** An action without input is called without arguments. */
type Input<Schema extends z.ZodType> =
  undefined extends z.input<Schema> ? [] : [input: z.input<Schema>];

const UNEXPECTED = fail("UPSTREAM", "Something went wrong. Try again.");

/**
 * Wraps every private Server Action: checks the owner, the step-up and the
 * input, runs one service function, writes the audit log and expires cache tags.
 */
export function ownerAction<Schema extends z.ZodType, Data>(
  options: OwnerOptions<Schema>,
  run: (input: z.output<Schema>, owner: OwnerActor) => Promise<Result<Data>>,
) {
  return async (...[input]: Input<Schema>): Promise<Result<Data>> => {
    const requestHeaders = await headers();
    const owner = await ownerFrom(requestHeaders);
    if (!owner || (!owner.totpReady && !options.duringSetup)) {
      return fail("UNAUTHENTICATED", "Sign in again.");
    }
    // Before the first setup there is no code to ask for.
    if (options.stepUp && owner.totpReady && !owner.steppedUp) {
      return fail("STEP_UP_REQUIRED", "Enter a code to continue.");
    }
    const parsed = options.schema.safeParse(input);
    if (!parsed.success) {
      return fail("VALIDATION", parsed.error.issues[0].message);
    }

    let result: Result<Data>;
    try {
      result = await run(parsed.data, owner);
    } catch (error) {
      console.error(`[action] "${options.action}" failed:`, error);
      result = UNEXPECTED;
    }
    await record({
      actor: owner,
      visitor: visitorFrom(requestHeaders),
      action: options.action,
      outcome: result.ok ? "SUCCESS" : "FAILURE",
      entity: options.entity,
      entityId:
        options.entity &&
        (idOf(parsed.data) ?? (result.ok ? idOf(result.data) : undefined)),
    });
    if (result.ok) options.tags?.forEach((tag) => updateTag(tag));
    return result;
  };
}

/** For the few actions that work without signing in. They limit themselves. */
export function publicAction<Schema extends z.ZodType, Data>(
  options: { action: string; schema: Schema },
  run: (input: z.output<Schema>, visitor: Visitor) => Promise<Result<Data>>,
) {
  return async (...[input]: Input<Schema>): Promise<Result<Data>> => {
    const parsed = options.schema.safeParse(input);
    if (!parsed.success) {
      return fail("VALIDATION", parsed.error.issues[0].message);
    }
    try {
      return await run(parsed.data, visitorFrom(await headers()));
    } catch (error) {
      console.error(`[action] "${options.action}" failed:`, error);
      return UNEXPECTED;
    }
  };
}
