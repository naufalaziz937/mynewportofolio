import { expect, test } from "@playwright/test";
test("a sticker can be dragged and nudged with keyboard", async ({ page }) => {
  await page.goto("/#playground");
  const heart = page.getByRole("button", { name: "Move heart" });
  await heart.scrollIntoViewIfNeeded();
  const box = await heart.boundingBox();
  if (!box) throw Error("Missing heart");
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 135, y - 40, { steps: 16 });
  await page.mouse.up();
  await expect
    .poll(async () => (await heart.boundingBox())!.x)
    .toBeGreaterThan(box.x + 50);
  await expect
    .poll(async () =>
      Number.parseFloat(
        await heart.evaluate((n) => n.parentElement!.style.left),
      ),
    )
    .toBeGreaterThan(27);
  await heart.press("Delete");
  await expect(heart).toHaveCount(0);
});
test("all detail views fit at 320 and expose a heading", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of [
    "projects/matriq",
    "projects/one-minute",
    "projects/remotion",
    "creative/moving-type",
    "guestbook",
    "collection",
    "admin",
  ]) {
    const result = await page.goto("/" + path);
    expect(result?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.screenshot({
      path: info.outputPath(path.replace("/", "-") + ".png"),
      fullPage: true,
    });
    expect
      .soft(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      )
      .toBe(320);
  }
});
test("exposes only published routes in sitemap", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/projects/matriq");
  expect(xml).not.toContain("/admin");
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/api/music")).status()).toBe(200);
});
