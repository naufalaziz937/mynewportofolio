import { siteContent } from "@/lib/entries";
import { Album } from "@/components/Album";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sticker album" };
export default async function Page() {
  const rows = await siteContent(),
    config = rows.find((d) => d.kind === "collection");
  return (
    <main className="min-h-screen py-12 bg-yellow">
      <div className="wrap">
        <Link href="/" className="btn">
          ← Find stickers
        </Link>
        <h1 className="mt-10">{config?.title || "Sticker album"}</h1>
        <p>
          {config?.summary || "Try tapping the artwork around the portfolio."}
        </p>
        {config?.enabled === false ? (
          <p>Collecting is paused.</p>
        ) : (
          <Album
            entries={rows.filter((d) => ["sticker", "egg"].includes(d.kind))}
          />
        )}
      </div>
    </main>
  );
}
