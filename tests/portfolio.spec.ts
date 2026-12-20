import { test, expect } from "@playwright/test";
test("all public sections fit and the original illustrations render", async ({
  page,
}, info) => {
  test.setTimeout(160000);
  const errors: string[] = [];
  await page.addInitScript(() => {
    const values = { lcp: 0, cls: 0 };
    Object.assign(window, { metrics: values });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) values.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (
          "value" in entry &&
          "hadRecentInput" in entry &&
          !entry.hadRecentInput
        )
          values.cls += Number(entry.value);
    }).observe({ type: "layout-shift", buffered: true });
  });
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [1440, 390, 320, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 960 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator("#home .jump img").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
    await expect(page.locator("main > section")).toHaveCount(10);
    await page.evaluate(async () => {
      document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
      await Promise.all(
        Array.from(document.images).map((i) => i.decode().catch(() => null)),
      );
    });
    const metrics = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      broken: Array.from(document.images)
        .filter((i) => !i.naturalWidth)
        .map((i) => i.src),
      ...(window as Window & { metrics?: { lcp: number; cls: number } })
        .metrics,
      ttfb: performance
        .getEntriesByType("navigation")
        .map((e) => (e as PerformanceNavigationTiming).responseStart)[0],
    }));
    console.log({ viewport: width, ...metrics });
    await page.screenshot({
      path: info.outputPath("home-" + width + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    expect.soft(metrics.width).toBeLessThanOrEqual(width);
    expect.soft(metrics.broken).toEqual([]);
  }
  expect(errors).toEqual([]);
});
test("mobile menu and project navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu +", exact: true }).click();
  await page.locator('.menu a[href="#projects"]').click();
  await page.getByText("View Project", { exact: false }).first().click();
  await expect(
    page.getByRole("heading", { name: "Matriq UTBK" }),
  ).toBeVisible();
  await page.goto("/creative/moving-type");
  await expect(
    page.getByRole("heading", { name: "Moving type" }),
  ).toBeVisible();
});
test("collection persists, resets and playground supports placement and peeling", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Discover jump" }).click();
  await page.goto("/collection");
  await expect(page.getByText("1 / 9 collected")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Reset album").click();
  await expect(page.getByText("0 / 9 collected")).toBeVisible();
  await page.goto("/#playground");
  const board = page.getByTestId("board"),
    pieces = page.getByTestId("piece");
  await expect(pieces).toHaveCount(4);
  await board.click({ position: { x: 320, y: 56 } });
  await expect(pieces).toHaveCount(5);
  await page.getByRole("button", { name: "Rotate", exact: true }).click();
  await page.getByRole("button", { name: "Larger" }).click();
  await page.getByRole("button", { name: "Peel", exact: true }).click();
  await expect(pieces).toHaveCount(4);
  await page.getByRole("button", { name: "Reset" }).click();
});
test("messages remain private and admin operations fail closed", async ({
  page,
  request,
}) => {
  await page.goto("/guestbook");
  await page.getByLabel("Name").fill("Visitor");
  await page.getByLabel("Public note").fill("Private until approved");
  await page.getByText("Post note").click();
  await expect(page.getByText(/waiting for approval/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Private until approved")).toHaveCount(0);
  await page.goto("/#write");
  await page.getByLabel("Name", { exact: true }).fill("Visitor");
  await page.getByLabel("Email", { exact: true }).fill("visitor@example.org");
  await page.getByLabel("Message", { exact: true }).fill("Contact test");
  await page.getByText("Send message").click();
  await expect(page.getByText(/has been sent/)).toBeVisible();
  await page.goto("/admin");
  await expect(
    page.getByText("Private workspace", { exact: false }),
  ).toBeVisible();
  for (const method of ["GET", "POST", "PUT"])
    expect((await request.fetch("/api/admin", { method })).status()).toBe(403);
});
