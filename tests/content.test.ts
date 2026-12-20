import { it, expect } from "vitest";
import { clean } from "../src/lib/db";
import { noteSchema } from "../src/lib/content";
const item = {
  kind: "project",
  slug: "sample",
  order: 1,
  title: "Hi",
  published: true,
  visible: true,
};
it("rejects unsafe links and invalid date ranges", () => {
  expect(() => clean({ ...item, link: "javascript:alert(1)" })).toThrow();
  expect(() =>
    clean({ ...item, start: "2026-03-04", end: "2025-01-01" }),
  ).toThrow();
});
it("retains editor markup without active content", () =>
  expect(
    clean({
      ...item,
      body: '<p onclick="bad()">Hello</p><script>alert(1)</script>',
    }).body,
  ).toBe("<p>Hello</p>"));
it("requires contact email and rejects traps", () => {
  expect(
    noteSchema.safeParse({ kind: "contact", name: "A", message: "hello" })
      .success,
  ).toBe(false);
  expect(
    noteSchema.safeParse({
      kind: "guest",
      name: "A",
      message: "hello",
      website: "spam",
    }).success,
  ).toBe(false);
});
