import { expect, it } from "vitest";
import { defaults } from "../src/lib/entries";
import { clean } from "../src/lib/db";
it("validates each initial record and its identity", () => {
  const list = defaults().map(clean);
  expect(new Set(list.map((d) => d.kind + "/" + d.slug)).size).toBe(
    list.length,
  );
  expect(list.filter((d) => d.kind === "section")).toHaveLength(10);
});
