import { siteContent } from "@/lib/entries";
import { Cover, Gallery } from "@/components/Work";
import { notFound } from "next/navigation";
import Link from "next/link";
type Props = { params: Promise<{ category: string; slug: string }> };
async function find({ params }: Props) {
  const { category, slug } = await params;
  const d = (await siteContent()).find(
    (d) =>
      d.kind ===
        (category === "projects"
          ? "project"
          : category === "creative"
            ? "creative"
            : "") && d.slug === slug,
  );
  if (!d) notFound();
  return { d, category };
}
export async function generateMetadata(props: Props) {
  const { d, category } = await find(props);
  return {
    title: d.title,
    description: d.summary,
    alternates: { canonical: "/" + category + "/" + d.slug },
    openGraph: {
      title: d.title,
      description: d.summary,
      images: [d.image || "/opengraph-image"],
    },
  };
}
export default async function Detail(props: Props) {
  const { d, category } = await find(props);
  return (
    <main className="wrap py-12">
      <Link className="btn" href={"/#" + category}>
        ← Back to {category}
      </Link>
      <h1 className="my-10">{d.title}</h1>
      <div className="grid lg:grid-cols-2 gap-12 items-start">
        <Cover data={d} />
        <section className="text-lg">
          <strong>
            {[d.category, d.status, d.date, d.start, d.end]
              .filter(Boolean)
              .join(" · ")}
          </strong>
          <p className="my-6 text-2xl">{d.summary}</p>
          <p>{d.stack}</p>
          <p>{d.tags}</p>
          <div className="my-8 flex flex-wrap gap-4">
            {[d.demo, d.github, d.link].map((url, i) =>
              url ? (
                <a key={i} className="btn primary" href={url}>
                  {["Live demo", "GitHub", "Open work"][i]} ↗
                </a>
              ) : null,
            )}
          </div>
        </section>
      </div>
      {d.body && (
        <section
          className="rich max-w-3xl mx-auto py-10"
          dangerouslySetInnerHTML={{ __html: d.body }}
        />
      )}
      <Gallery data={d} />
      {d.embed && (
        <iframe
          className="aspect-video w-full"
          title={d.title}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allowFullScreen
          src={d.embed}
        />
      )}
    </main>
  );
}
