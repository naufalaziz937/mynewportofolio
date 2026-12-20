import { siteContent } from "@/lib/entries";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const pages = (await siteContent())
    .filter((d) => ["project", "creative"].includes(d.kind))
    .map(
      (d) =>
        "/" + (d.kind === "project" ? "projects" : "creative") + "/" + d.slug,
    );
  return ["", "/guestbook", "/collection", ...pages].map((path) => ({
    url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") + path,
  }));
}
