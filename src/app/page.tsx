import { siteContent } from "@/lib/entries";
import { Hero } from "@/components/Hero";
export const dynamic = "force-dynamic";
export default async function Page() {
  const rows = await siteContent(),
    entry = rows.find((r) => r.kind === "section" && r.slug === "home");
  return (
    <main id="home">
      {entry && (
        <Hero
          entry={entry}
          site={rows.find((r) => r.kind === "site")}
          items={rows.filter((d) => ["sticker", "egg"].includes(d.kind))}
          links={[entry]}
        />
      )}
    </main>
  );
}
