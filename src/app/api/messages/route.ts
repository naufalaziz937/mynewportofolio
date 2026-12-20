import { connect, Note, allow } from "@/lib/db";
import { sameSite } from "@/lib/auth";
import { noteSchema } from "@/lib/content";
export async function POST(req: Request) {
  if (!sameSite(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  try {
    if (Number(req.headers.get("content-length")) > 24000)
      return Response.json({ error: "Message too long" }, { status: 413 });
    const parsed = noteSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success)
      return Response.json(
        { error: "Check the required fields and message length." },
        { status: 400 },
      );
    const { kind, name, message, email, avatar } = parsed.data;
    await connect();
    if (!(await allow(req, "messages")))
      return Response.json(
        { error: "Please wait ten minutes before posting again." },
        { status: 429 },
      );
    await Note.create({
      name,
      message,
      kind,
      ...(kind === "contact"
        ? { email, state: "unread" }
        : { avatar, state: "pending" }),
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Messages are unavailable right now. Your text is still here." },
      { status: 503 },
    );
  }
}
