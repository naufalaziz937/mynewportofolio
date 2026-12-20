import { test, expect } from "@playwright/test";
import { encode } from "next-auth/jwt";
test("the isolated editor publishes a skill to the live homepage", async ({
  page,
}, info) => {
  const secret = process.env.NZWN_TEST_KEY!;
  const value = await encode({
    token: { email: "editor@example.test", sub: "local-test-editor" },
    secret,
    maxAge: 180,
  });
  await page.context().addCookies([
    {
      name: "next-auth.session-token",
      value,
      url: "http://127.0.0.1:3219",
      httpOnly: true,
    },
  ]);
  await page.goto("/admin");
  await expect(page.getByText("Add missing starter content")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Add missing starter content").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Initialize missing entries", { exact: false }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("dashboard.png") });
  await page.getByRole("button", { name: "Skills", exact: true }).click();
  await page.getByText("Add entry").click();
  await page.getByLabel("title", { exact: true }).fill("Browser test skill");
  await page.getByLabel("Permanent key").fill("browser-test-skill");
  await page.getByText("Save changes").click();
  await expect(
    page.getByRole("heading", { name: "Browser test skill" }),
  ).toBeVisible();
  const home = await page.context().newPage();
  await home.goto("/");
  await expect(home.getByText("Browser test skill")).toHaveCount(0);
  await page
    .locator("article")
    .filter({ hasText: "Browser test skill" })
    .getByText("Edit", { exact: false })
    .click();
  await page.getByLabel("Publish this revision on save").check();
  await page.getByText("Save changes").click();
  await expect(
    page.getByRole("heading", { name: "Browser test skill" }),
  ).toBeVisible();
  await home.reload();
  await expect(home.getByText("Browser test skill")).toBeVisible();
});
