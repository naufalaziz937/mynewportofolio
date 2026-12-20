import { afterAll, beforeAll, it, expect, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { published, Note, Media, connect } from "../src/lib/db";
import { POST, GET, PUT } from "../src/app/api/admin/route";
import { v2 as cloud } from "cloudinary";
vi.mock("../src/lib/auth", () => ({
  admin: async () => true,
  sameSite: () => true,
}));
let db: MongoMemoryServer;
beforeAll(async () => {
  db = await MongoMemoryServer.create();
  process.env.MONGODB_URI = db.getUri();
  process.env.MONGODB_DB_NAME = "nzwn_admin_test";
  await connect();
}, 120000);
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
const api = "http://localhost:3000/api/admin";
const post = (data: object) =>
  POST(new Request(api, { method: "POST", body: JSON.stringify(data) }));
it("initializes once and allows a draft, publishing, withdrawing and deleting", async () => {
  for (let i = 0; i < 2; i++)
    expect((await post({ op: "initialize" })).status).toBe(200);
  const record = {
    kind: "project",
    slug: "sample",
    title: "Draft",
    order: 5,
    published: false,
    visible: true,
  };
  const has = async () =>
    (await published()).some((d) => d.slug === record.slug);
  expect((await post({ op: "save", record })).status).toBe(200);
  expect(await has()).toBe(false);
  const list = await GET(new Request(api + "?module=project&q=Draft"));
  expect((await list.json()).total).toBe(1);
  expect(
    (await post({ op: "save", record: { ...record, published: true } })).status,
  ).toBe(200);
  expect(await has()).toBe(true);
  for (const op of ["unpublish", "remove"]) {
    expect((await post({ op, ...record })).status).toBe(200);
    expect(await has()).toBe(false);
  }
});
it("approves and hides guestbook notes", async () => {
  const msg = await Note.create({
    kind: "guest",
    message: "A note",
    name: "Guest",
    state: "pending",
  });
  for (const state of ["approved", "hidden", "rejected"]) {
    expect((await post({ op: "moderate", id: msg.id, state })).status).toBe(
      200,
    );
    expect((await Note.findById(msg.id))?.state).toBe(state);
  }
});
it("rejects active SVG and protects assets in drafts", async () => {
  const body = new FormData();
  body.set("file", new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }));
  expect((await PUT(new Request(api, { method: "PUT", body }))).status).toBe(
    400,
  );
  const asset = await Media.create({
    url: "https://example.org/asset.jpg",
    publicId: "test",
  });
  await post({
    op: "save",
    record: {
      kind: "project",
      slug: "image",
      title: "Image",
      order: 1,
      visible: true,
      published: false,
      image: asset.url,
    },
  });
  const destroy = vi.spyOn(cloud.uploader, "destroy");
  expect((await post({ op: "deleteMedia", id: asset.id })).status).toBe(409);
  expect(destroy).not.toHaveBeenCalled();
});
