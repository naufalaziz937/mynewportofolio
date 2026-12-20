import { it, expect, afterAll, beforeAll } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { Content, save, published, allow } from "../src/lib/db";
let db: MongoMemoryServer;
beforeAll(async () => {
  db = await MongoMemoryServer.create();
  process.env.MONGODB_URI = db.getUri();
  process.env.MONGODB_DB_NAME = "test_nzwn";
}, 120000);
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
it("isolates revisions and hides withdrawn content", async () => {
  const data = {
    kind: "project",
    slug: "sample",
    order: 1,
    title: "A",
    published: false,
    visible: true,
  };
  await save(data);
  expect(await published()).toHaveLength(0);
  await save({ ...data, published: true });
  await save({ ...data, title: "B" });
  expect((await published())[0].title).toBe("A");
  await save({ ...data, published: true, visible: false });
  expect(await published()).toHaveLength(0);
  expect(await Content.countDocuments()).toBe(1);
  const req = new Request("http://localhost");
  expect(await allow(req, "tests", 1)).toBe(true);
  expect(await allow(req, "tests", 1)).toBe(false);
});
it("keeps guest submissions pending, blocks cross-origin writes and keeps email private", async () => {
  const { POST } = await import("../src/app/api/messages/route");
  const { Note } = await import("../src/lib/db");
  const submit = (origin: string) =>
    POST(
      new Request("http://localhost:3000/api/messages", {
        method: "POST",
        headers: { origin },
        body: JSON.stringify({
          name: "Test",
          kind: "guest",
          message: "<b>text</b>",
          email: "test@example.org",
        }),
      }),
    );
  expect((await submit("https://example.org")).status).toBe(403);
  expect((await submit("http://localhost:3000")).status).toBe(201);
  const row = await Note.findOne({ kind: "guest" });
  expect(row?.state).toBe("pending");
  expect(row?.email).toBeUndefined();
});
