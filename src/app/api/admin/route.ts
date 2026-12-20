import { defaults } from "@/lib/entries";
import { admin, sameSite } from "@/lib/auth";
import { Content, Note, Media, Count, Log, connect, save } from "@/lib/db";
import { kind, slug } from "@/lib/content";
import { z } from "zod";
import { v2 as cloud } from "cloudinary";
const json = Response.json.bind(Response);
const denied = () => json({ error: "Access denied" }, { status: 403 });
const id = z.string().regex(/^[a-f0-9]{24}$/);
const filters = z.object({
  module: z.enum([
    ...kind.options,
    "guest",
    "contact",
    "media",
    "activity",
    "dashboard",
  ]),
  q: z.string().max(80).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  sort: z.enum(["new", "old", "title", "order"]).default("order"),
  state: z.string().max(32).default(""),
});
export async function GET(req: Request) {
  if (!(await admin())) return denied();
  try {
    await connect();
    const {
      module: m,
      q,
      page,
      sort,
      state,
    } = filters.parse(Object.fromEntries(new URL(req.url).searchParams));
    if (m === "dashboard") {
      const [groups, notes, cv, recent] = await Promise.all([
        Content.aggregate([
          {
            $group: {
              _id: "$kind",
              total: { $sum: 1 },
              published: { $sum: { $cond: ["$visible", 1, 0] } },
              drafts: { $sum: { $cond: ["$draft.published", 0, 1] } },
            },
          },
        ]),
        Note.aggregate([
          {
            $group: {
              _id: { kind: "$kind", state: "$state" },
              total: { $sum: 1 },
            },
          },
        ]),
        Count.findById("cv").lean(),
        Log.find().sort({ createdAt: -1 }).limit(10).lean(),
      ]);
      return json({ groups, notes, cv: cv?.total || 0, recent });
    }
    const messages = m === "guest" || m === "contact";
    const content = kind.safeParse(m).success;
    const model = messages
      ? Note
      : m === "media"
        ? Media
        : m === "activity"
          ? Log
          : Content;
    const query: Record<string, unknown> =
      messages || content ? { kind: m } : {};
    if (q)
      query.$or = (
        messages
          ? ["name", "message"]
          : content
            ? ["title", "slug"]
            : m === "media"
              ? ["alt", "folder", "publicId"]
              : ["action", "target"]
      ).map((k) => ({
        [k]: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
      }));
    if (state) {
      if (messages) query.state = state;
      else if (content)
        query[state === "hidden" ? "visible" : "draft.published"] =
          state === "published";
      else if (m === "media") query.format = state;
    }
    const sortBy: Record<string, 1 | -1> =
      sort === "title"
        ? { [messages ? "name" : content ? "title" : "_id"]: 1 }
        : sort === "order" && content
          ? { "draft.order": 1 }
          : { createdAt: sort === "old" ? 1 : -1 };
    const collection = model.collection;
    const [rows, total] = await Promise.all([
      collection
        .find(query)
        .sort({ ...sortBy, _id: 1 })
        .skip((page - 1) * 12)
        .limit(12)
        .toArray(),
      collection.countDocuments(query),
    ]);
    return json({ rows, total });
  } catch {
    return json(
      { error: "Could not load records. Check database settings." },
      { status: 503 },
    );
  }
}
export async function POST(req: Request) {
  if (!sameSite(req) || !(await admin())) return denied();
  try {
    await connect();
    const data = await req.json();
    let target = "";
    if (data.op === "initialize") {
      const docs = defaults().map((d) => ({
        updateOne: {
          filter: { kind: d.kind, slug: d.slug },
          update: {
            $setOnInsert: {
              draft: d,
              live: d,
              visible: true,
              order: d.order,
              title: d.title,
            },
          },
          upsert: true,
        },
      }));
      await Content.bulkWrite(docs);
      await Log.create({
        action: "Initialize missing entries",
        target: "portfolio",
      });
      return json({ ok: true });
    }
    const op = z
      .enum([
        "save",
        "remove",
        "unpublish",
        "moderate",
        "deleteMessage",
        "deleteMedia",
      ])
      .parse(data.op);
    if (op === "save") {
      const d = await save(data.record);
      target = d.kind + "/" + d.slug;
    } else if (op === "remove" || op === "unpublish") {
      const filter = {
        kind: kind.parse(data.kind),
        slug: slug.parse(data.slug),
      };
      target = filter.kind + "/" + filter.slug;
      if (op === "remove") await Content.deleteOne(filter);
      else
        await Content.updateOne(filter, {
          $unset: { live: 1 },
          $set: { visible: false, "draft.published": false },
        });
    } else if (op === "deleteMedia") {
      const asset = await Media.findById(id.parse(data.id));
      if (!asset) return json({ error: "Missing media" }, { status: 404 });
      const refs = await Content.find({}, { draft: 1, live: 1 })
        .lean()
        .cursor();
      for await (const row of refs)
        if (
          JSON.stringify(row).includes(asset.url.replaceAll("&", "&amp;")) ||
          JSON.stringify(row).includes(asset.url)
        )
          return json(
            { error: "This asset is still in use." },
            { status: 409 },
          );
      configureCloud();
      const result = await cloud.uploader.destroy(asset.publicId, {
        resource_type: asset.resource === "video" ? "video" : "image",
        invalidate: true,
      });
      if (!["ok", "not found"].includes(result.result)) throw Error();
      target = asset.publicId;
      await asset.deleteOne();
    } else {
      const msg = await Note.findById(id.parse(data.id)).orFail();
      target = msg.kind + "/" + msg.id;
      if (op === "deleteMessage") await msg.deleteOne();
      else {
        msg.state = (
          msg.kind === "contact"
            ? z.enum(["read", "unread"])
            : z.enum(["approved", "rejected", "hidden", "pending"])
        ).parse(data.state);
        await msg.save();
      }
    }
    await Log.create({ action: op, target });
    return json({ ok: true });
  } catch (e) {
    return json(
      {
        error:
          e instanceof z.ZodError
            ? e.issues.map((i) => i.path.join(".") + " " + i.message).join(", ")
            : "Could not update record.",
      },
      { status: 400 },
    );
  }
}
function configureCloud() {
  cloud.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}
export async function PUT(req: Request) {
  if (!sameSite(req) || !(await admin())) return denied();
  try {
    await connect();
    if (Number(req.headers.get("content-length")) > 4400000) throw Error();
    const form = await req.formData(),
      file = form.get("file");
    if (!(file instanceof File) || file.size > 4200000) throw Error();
    const signatures: Record<string, [number, string]> = {
      "image/png": [0, "89504e470d0a1a0a"],
      "image/jpeg": [0, "ffd8ff"],
      "image/webp": [8, "57454250"],
      "video/mp4": [4, "66747970"],
      "application/pdf": [0, "255044462d"],
    };
    const buf = Buffer.from(await file.arrayBuffer()),
      sig = signatures[file.type];
    if (
      !sig ||
      !buf
        .toString("hex", sig[0], sig[0] + sig[1].length / 2)
        .startsWith(sig[1])
    )
      throw Error();
    const folder = slug.parse(form.get("folder")),
      alt = z.string().trim().min(1).max(180).parse(form.get("alt"));
    configureCloud();
    const r = await cloud.uploader.upload(
      "data:" + file.type + ";base64," + buf.toString("base64"),
      {
        folder: "nzwn/" + folder,
        resource_type: file.type === "video/mp4" ? "video" : "image",
        allowed_formats: ["png", "jpg", "jpeg", "webp", "pdf", "mp4"],
      },
    );
    await Media.create({
      url: r.secure_url,
      publicId: r.public_id,
      format: r.format,
      resource: r.resource_type,
      bytes: r.bytes,
      folder,
      alt,
    });
    await Log.create({ action: "upload", target: r.public_id });
    return json({ url: r.secure_url });
  } catch {
    return json(
      {
        error:
          "Check Cloudinary settings, folder, alt text and file type (max 4.2 MB). SVG is blocked.",
      },
      { status: 400 },
    );
  }
}
