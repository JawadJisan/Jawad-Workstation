import AxeBuilder from "@axe-core/playwright";
import {
  type CDPSession,
  expect as baseExpect,
  type Page,
  test,
} from "@playwright/test";
import { Secret, TOTP } from "otpauth";
import pg from "pg";

import { runNode } from "../../scripts/local-postgres.mjs";
import { DATABASE_PORT } from "./global-setup";

// There is one owner, so these tests build on each other.
test.describe.configure({ mode: "serial", timeout: 60_000 });

// `pnpm dev` builds each page at its first visit, which can take a while.
const expect = baseExpect.configure({ timeout: 20_000 });

const DATABASE = `postgresql://postgres:postgres@localhost:${DATABASE_PORT}/neural_shell`;
const SIGN_IN = "./authenticate_passkey";

let page: Page;
let cdp: CDPSession;
let authenticatorId: string;
let totpKey = "";
let backupCodes: string[] = [];
const problems: string[] = [];

async function query(sql: string) {
  const client = new pg.Client(DATABASE);
  await client.connect();
  try {
    return (await client.query(sql)).rows;
  } finally {
    await client.end();
  }
}

/** Codes work once. This lets a test use the current one again. */
async function freshCode() {
  await query(`UPDATE "Totp" SET "lastUsedStep" = 0`);
  return new TOTP({ secret: Secret.fromBase32(totpKey) }).generate();
}

const lockStepUp = () =>
  query(`UPDATE "SessionState" SET "stepUpUntil" = NULL`);

const setVerified = (isUserVerified: boolean) =>
  cdp.send("WebAuthn.setUserVerified", { authenticatorId, isUserVerified });

/** A new device without any passkeys. */
async function newDevice() {
  if (authenticatorId) {
    await cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId });
  }
  ({ authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  }));
}

const click = (name: string) => page.getByRole("button", { name }).click();

async function expectAccessible() {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test.beforeAll(async ({ browser }) => {
  // A retry starts from nothing too.
  await query(`TRUNCATE "User", "Totp", "BackupCode", "AuthAttempt" CASCADE`);
  page = await (await browser.newContext()).newPage();
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/Content Security Policy|hydrat/i.test(message.text())) {
      problems.push(message.text());
    }
  });
  cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await newDevice();
});

test.afterAll(async () => {
  await page.context().close();
});

test("strangers are sent to the login page", async ({ request }) => {
  for (const cookie of ["", "better-auth.session_token=forged.forged"]) {
    for (const path of ["/dashboard", "/dashboard/settings/security"]) {
      await page.context().clearCookies();
      if (cookie) {
        const [name, value] = cookie.split("=");
        await page
          .context()
          .addCookies([{ name, value, url: "http://localhost:3000" }]);
      }
      await page.goto(path);
      await expect(page).toHaveURL("/login");
    }
  }
  await page.context().clearCookies();

  for (const path of ["get-session", "sign-up/email", "update-session"]) {
    expect((await request.get(`/api/auth/${path}`)).status()).toBe(404);
    expect((await request.post(`/api/auth/${path}`)).status()).toBe(404);
  }
  const options = await request.get(
    "/api/auth/passkey/generate-register-options",
  );
  expect(options.status()).toBe(403);
  expect(await options.json()).toEqual({ error: "ENROLMENT_REQUIRED" });
});

test("private pages have one strict policy and stay out of caches", async () => {
  const response = await page.goto("/login");
  const headers = response!.headers();
  const policy = headers["content-security-policy"];

  expect(policy).toContain("'strict-dynamic'");
  expect(/script-src[^;]*/.exec(policy)![0]).not.toContain("unsafe-inline");
  // Two policies would both apply.
  expect(policy.match(/default-src/g)).toHaveLength(1);
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["x-robots-tag"]).toContain("noindex");
  await expectAccessible();
});

test("the enrolment code registers the first passkey, once", async () => {
  const output = runNode(DATABASE, ["scripts/owner-enrol.mjs"]);
  const code = /Code:\s+(\S+)/.exec(output)![1];

  await page.goto("/login/enrol");
  await expectAccessible();
  await page.getByLabel("ENROLMENT_CODE").fill("AAAA-AAAA-AAAA-AAAA");
  await click("./continue");
  await expect(page.getByText("wrong, used or expired")).toBeVisible();

  await page.getByLabel("ENROLMENT_CODE").fill(code);
  await click("./continue");
  await page.getByLabel("PASSKEY_NAME").fill("laptop");
  await click("./create_passkey");
  await expect(page.getByText("Your passkey is ready.")).toBeVisible();

  await page.goto("/login/enrol");
  await page.getByLabel("ENROLMENT_CODE").fill(code);
  await click("./continue");
  await expect(page.getByText("wrong, used or expired")).toBeVisible();
});

test("a passkey without a fingerprint or PIN is refused", async () => {
  // A tampered page that doesn't ask the device to check who is there.
  await page.route("**/generate-authenticate-options", async (route) => {
    const response = await route.fetch();
    const options = await response.json();
    expect(options.userVerification).toBe("required");
    await route.fulfill({
      response,
      json: { ...options, userVerification: "discouraged" },
    });
  });
  await setVerified(false);
  await page.goto("/login");
  const answer = page.waitForResponse("**/verify-authentication");
  await click(SIGN_IN);
  expect((await answer).status()).toBeGreaterThanOrEqual(400);
  await expect(page.getByText("This passkey was not accepted.")).toBeVisible();
  expect(await query(`SELECT * FROM "Session"`)).toHaveLength(0);

  await page.unroute("**/generate-authenticate-options");
  await setVerified(true);
});

test("the first sign-in has to finish the setup", async () => {
  await page.goto("/login");
  let answer: unknown;
  await page.route("**/verify-authentication", async (route) => {
    const response = await route.fetch();
    answer = await response.json();
    await route.fulfill({ response });
  });
  await click(SIGN_IN);
  await expect(page).toHaveURL("/login/setup");
  // The session token must never reach scripts on the page.
  expect(answer).toEqual({ ok: true });
  await page.unroute("**/verify-authentication");
  await page.goto("/dashboard/settings/security");
  await expect(page).toHaveURL("/login/setup");

  await click("./link_authenticator");
  totpKey = (await page.getByTestId("totp-key").textContent())!;
  await expectAccessible();
  await page.getByLabel("TOTP_CODE").fill("000000");
  await click("./confirm");
  await expect(page.getByText("That code is wrong")).toBeVisible();
  await page
    .getByLabel("TOTP_CODE")
    .fill(new TOTP({ secret: Secret.fromBase32(totpKey) }).generate());
  await click("./confirm");

  const codes = page.getByRole("listitem");
  await expect(codes).toHaveCount(10);
  backupCodes = await codes.allTextContents();
  await expectAccessible();
  await click("./i_saved_them");
  await click("later");
  await expect(
    page.getByRole("heading", { name: "Command center" }),
  ).toBeVisible();
});

test("the session cookie is closed to scripts, and no address is stored", async () => {
  const cookie = (await page.context().cookies()).find(({ name }) =>
    name.endsWith("session_token"),
  );
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  const days = (cookie!.expires - Date.now() / 1000) / 86_400;
  expect(days).toBeGreaterThan(6.9);
  expect(days).toBeLessThanOrEqual(7);

  const [session] = await query(`SELECT "ipAddress" FROM "Session"`);
  expect(session.ipAddress || null).toBeNull();
});

test("a second passkey needs a step-up", async () => {
  await lockStepUp();
  // The old device already has a passkey, so this is a new one.
  await newDevice();
  await page.goto("/dashboard/settings/security");
  await expectAccessible();

  await page.getByLabel("PASSKEY_NAME").fill("phone");
  await click("./create_passkey");
  const dialog = page.getByRole("dialog", { name: "Confirm it's you" });
  await expect(dialog).toBeVisible();
  await expectAccessible();

  await page.keyboard.press("Escape");
  await expect(page.getByText("Cancelled.")).toBeVisible();

  await click("./create_passkey");
  await dialog.getByLabel("CODE").fill(await freshCode());
  await dialog.getByRole("button", { name: "./verify" }).click();
  await expect(
    page.getByRole("button", { name: "Remove passkey phone" }),
  ).toBeVisible();
});

test("a passkey can be removed, but not the last one", async () => {
  await page.getByRole("button", { name: "Remove passkey laptop" }).click();
  await expect(
    page.getByRole("button", { name: "Remove passkey laptop" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Remove passkey phone" }).click();
  await expect(page.getByText("This is your only passkey.")).toBeVisible();
});

test("signing out ends the session on the server", async () => {
  const cookies = await page.context().cookies();
  await page.getByRole("button", { name: "sign out", exact: true }).click();
  await expect(page).toHaveURL("/login");
  expect(await query(`SELECT * FROM "Session"`)).toHaveLength(0);

  // A copy of the old cookie is worthless.
  await page.context().addCookies(cookies);
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
  await page.context().clearCookies();
});

test("a backup code and a TOTP code replace a lost passkey", async () => {
  await newDevice();
  await page.goto("/login");
  await page.getByRole("link", { name: /Lost your passkey/ }).click();
  await expect(page).toHaveURL("/login/recovery");
  await expectAccessible();
  await page.getByLabel("BACKUP_CODE").fill(backupCodes[0]);
  await page.getByLabel("TOTP_CODE").fill(await freshCode());
  await click("./continue");
  await page.getByLabel("PASSKEY_NAME").fill("new laptop");
  await click("./create_passkey");
  await page.getByRole("link", { name: "./sign_in" }).click();

  await click(SIGN_IN);
  // TOTP survived the recovery, so there is no setup this time.
  await expect(
    page.getByRole("heading", { name: "Command center" }),
  ).toBeVisible();

  await page.goto("/dashboard/settings/security");
  await expect(page.getByText("9 / 10")).toBeVisible();
  await expect(page.getByText("recovery")).toBeVisible();
});

test("nothing broke the page rules on the way", () => {
  expect(problems).toEqual([]);
});
