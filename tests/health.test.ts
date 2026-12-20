import { expect, it } from "vitest";
import { GET } from "../src/app/api/health/route";
it("boots without external credentials", async () => {
  expect(await GET().json()).toEqual({ status: "ok", service: "nzwn" });
});
