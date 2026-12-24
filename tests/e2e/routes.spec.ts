import { expect, test } from "@playwright/test";

test("every response has the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
});

test("the daily job is closed to visitors", async ({ request }) => {
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
});

test("the health check answers", async ({ request }) => {
  expect(await (await request.get("/api/health")).json()).toEqual({
    status: "ok",
  });
});

test("the sitemap, feed and robots file list the content", async ({
  request,
}) => {
  const text = async (url: string) => (await request.get(url)).text();
  expect(await text("/sitemap.xml")).toContain("/projects/uniconnect</loc>");
  expect(await text("/rss.xml")).toContain("/blog/sample-post</link>");
  expect(await text("/robots.txt")).toContain("Disallow: /dashboard");
});

test("the tab icon, the phone icon and the manifest load", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const links = page.locator(
    'link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]',
  );
  const addresses = await links.evaluateAll((all) =>
    all.map((link) => link.getAttribute("href") ?? ""),
  );
  expect(addresses.map((address) => address.split("?")[0]).sort()).toEqual([
    "/apple-icon.png",
    "/favicon.ico",
    "/icon.svg",
    "/manifest.webmanifest",
  ]);
  for (const address of addresses)
    expect((await request.get(address)).status()).toBe(200);

  const { icons } = await (await request.get("/manifest.webmanifest")).json();
  for (const { src } of icons)
    expect((await request.get(src)).headers()["content-type"]).toBe(
      "image/png",
    );
});

for (const route of ["/", "/projects/uniconnect", "/blog/sample-post"]) {
  test(`${route} has a share image and its own address`, async ({
    page,
    request,
  }) => {
    await page.goto(route);
    const canonical = page.locator('link[rel="canonical"]');
    expect(new URL((await canonical.getAttribute("href")) ?? "").pathname).toBe(
      route,
    );

    const image = page.locator('meta[property="og:image"]').first();
    const { pathname, search } = new URL(
      (await image.getAttribute("content")) ?? "",
    );
    const response = await request.get(pathname + search);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  });
}
