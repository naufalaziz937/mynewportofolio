import { it, expect, vi, afterEach } from "vitest";
import { GET } from "../src/app/api/github/route";
vi.mock("../src/lib/entries", () => ({
  siteContent: async () => [{ kind: "integration", username: "verified-user" }],
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("returns only public fields to the browser", async () => {
  vi.stubEnv("GITHUB_TOKEN", "");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      Response.json(
        url.includes("/repos")
          ? [
              { name: "hidden", private: true },
              { name: "visible", private: false, extra: "private data" },
            ]
          : [
              { public: false },
              {
                public: true,
                type: "PushEvent",
                repo: { name: "visible" },
                payload: "restricted",
              },
            ],
      ),
    ),
  );
  const response = await GET();
  const data = await response.json();
  expect(data.user).toBe("verified-user");
  expect(data.repos).toEqual([{ name: "visible" }]);
  expect(data.events).toEqual([
    { type: "PushEvent", repo: { name: "visible" } },
  ]);
});
