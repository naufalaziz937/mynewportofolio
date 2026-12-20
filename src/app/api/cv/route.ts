import { Count } from "@/lib/db";
import { siteContent } from "@/lib/entries";
export const dynamic = "force-dynamic";
export async function GET() {
  const cv = (await siteContent()).find((d) => d.kind === "profile")?.cv;
  if (!cv) return new Response("No published CV", { status: 404 });
  await Count.updateOne(
    { _id: "cv" },
    { $inc: { total: 1 } },
    { upsert: true },
  );
  return Response.redirect(cv, 302);
}
