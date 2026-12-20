import mongoose, { Schema } from "mongoose";
import { createHash } from "node:crypto";
import sanitize from "sanitize-html";
import { schema, groups, type Entry } from "./content";
const globalDB = globalThis as typeof globalThis & {
  nzwn?: Promise<typeof mongoose>;
};
export async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw Error("Database unavailable");
  globalDB.nzwn ??= mongoose
    .connect(uri, {
      dbName: process.env.MONGODB_DB_NAME || "nzwn_portfolio_dev",
      serverSelectionTimeoutMS: 4500,
      maxPoolSize: 8,
    })
    .catch((e) => {
      delete globalDB.nzwn;
      throw e;
    });
  return globalDB.nzwn;
}
const entry = new Schema(
  {
    kind: { type: String, enum: Object.keys(groups), required: true },
    slug: { type: String, required: true },
    draft: { type: Schema.Types.Mixed, required: true },
    live: Schema.Types.Mixed,
    order: Number,
    visible: Boolean,
    title: String,
  },
  { timestamps: true },
);
entry.index({ kind: 1, slug: 1 }, { unique: true });
entry.index({ kind: 1, visible: 1, order: 1 });
entry.index({ title: "text" });
const note = new Schema(
  {
    kind: { type: String, enum: ["contact", "guest"], required: true },
    name: { type: String, required: true },
    email: String,
    message: { type: String, required: true },
    avatar: String,
    state: {
      type: String,
      enum: ["pending", "approved", "hidden", "rejected", "unread", "read"],
      required: true,
    },
  },
  { timestamps: true },
);
note.index({ kind: 1, state: 1, createdAt: -1 });
const event = new Schema(
  { action: String, target: String },
  { timestamps: true },
);
event.index({ createdAt: -1 });
const counter = new Schema({
  _id: String,
  total: { type: Number, default: 0 },
  expires: Date,
});
counter.index({ expires: 1 }, { expireAfterSeconds: 0 });
const media = new Schema(
  {
    publicId: { type: String, unique: true, required: true },
    url: { type: String, required: true },
    resource: String,
    format: String,
    bytes: Number,
    alt: String,
    folder: String,
  },
  { timestamps: true },
);
media.index({ folder: 1, createdAt: -1 });
function model<T extends Schema>(
  name: string,
  s: T,
): mongoose.Model<mongoose.InferSchemaType<T>> {
  return mongoose.models[name] || mongoose.model(name, s);
}
export const Content = model("PortfolioEntry", entry),
  Note = model("PortfolioMessage", note),
  Log = model("PortfolioEvent", event),
  Count = model("PortfolioCounter", counter),
  Media = model("PortfolioMedia", media);
export function clean(input: unknown) {
  const data = schema.parse(input);
  if (data.body)
    data.body = sanitize(data.body, {
      allowedTags: [
        "p",
        "br",
        "strong",
        "em",
        "h2",
        "h3",
        "ul",
        "ol",
        "li",
        "code",
        "pre",
        "blockquote",
        "a",
        "img",
        "s",
      ],
      allowedAttributes: { a: ["href", "title"], img: ["src", "alt"] },
      allowedSchemes: ["https"],
      allowProtocolRelative: false,
    });
  return data;
}
export async function save(input: unknown) {
  const data = clean(input);
  await connect();
  const { kind, slug, order, title, visible } = data;
  const live = data.published ? { live: data, order, visible } : {};
  await Content.updateOne(
    { kind, slug },
    { $set: { draft: data, title, ...live } },
    { upsert: true, runValidators: true },
  );
  return data;
}
export async function published() {
  await connect();
  const docs = await Content.find(
    { visible: true, live: { $exists: true } },
    { live: 1 },
  )
    .sort({ order: 1, slug: 1 })
    .lean();
  return docs.map((d) => d.live as Entry);
}
export async function allow(req: Request, bucket: string, max = 5) {
  const address = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-real-ip")
    : "local";
  const id = createHash("sha256")
    .update(
      [
        bucket,
        address,
        Math.floor(Date.now() / 600000),
        process.env.AUTH_SECRET,
      ].join(":"),
    )
    .digest("hex");
  const row = await Count.findOneAndUpdate(
    { _id: id },
    {
      $inc: { total: 1 },
      $setOnInsert: { expires: new Date(Date.now() + 1200000) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return !!row && row.total <= max;
}
