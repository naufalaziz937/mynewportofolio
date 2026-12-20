import { readFileSync } from "node:fs";
import { art } from "../src/lib/content";
import { it, expect } from "vitest";
it.each(art)("ships the %s original vector", (name) => {
  const svg = readFileSync("public/stickers/" + name + ".svg", "utf8");
  expect(svg).toMatch(/viewBox=/);
  expect(svg).not.toMatch(/<script|<foreignObject|mcp\/asset/);
});
