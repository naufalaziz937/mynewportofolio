import { Suspense } from "react";
import Link from "next/link";
import loadable from "next/dynamic";
import { Hero, Sticker } from "@/components/Hero";
import { siteContent } from "@/lib/entries";
import type { Entry, Kind } from "@/lib/content";
import { Art } from "@/components/Art";
import { Works, Cover } from "@/components/Work";
import { Reveal, Timeline } from "@/components/Reveal";
import Music from "@/components/Music";
import Github from "@/components/Github";
import Message from "@/components/Message";
import "./home.css";
const Playground = loadable(() => import("@/components/Playground"));
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const seo = (await siteContent()).find((d) => d.kind === "seo");
  const title = seo?.title || "NZWN — The Creative Playground";
  const description =
    seo?.summary ||
    "Creative development, digital experiments and motion design by NZWN in Indonesia.";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      title,
      description,
      images: [seo?.image || "/opengraph-image"],
    },
  };
}
export default async function Home() {
  const rows = await siteContent();
  const list = (k: Kind) => rows.filter((d) => d.kind === k);
  const links = list("section"),
    profile = list("profile")[0],
    site = list("site")[0],
    settings = list("integration")[0];
  const items =
    list("collection")[0]?.enabled === false
      ? []
      : [...list("sticker"), ...list("egg")];
  const work = list("project").sort(
    (a, b) => Number(!!b.featured) - Number(!!a.featured),
  );
  const social = (
    <div className="social">
      {list("social").map((s) => (
        <a className="btn" href={s.link} key={s.slug}>
          {s.title} ↗
        </a>
      ))}
    </div>
  );
  function content(s: Entry) {
    switch (s.slug) {
      case "home":
        return <Hero entry={s} links={links} items={items} site={site} />;
      case "about":
        return (
          <div className="split about">
            <div className="polaroid paper">
              <div className="bg-pink border-2 overflow-hidden aspect-square flex items-end">
                {profile?.image || s.image ? (
                  <Art
                    name={(profile?.image || s.image)!}
                    alt={profile?.title || "NZWN"}
                    className="size-full object-cover"
                  />
                ) : (
                  <Sticker name="wave" items={items} position="portrait" />
                )}
              </div>
              <p className="font-note text-center text-3xl mt-3">me!</p>
              <Sticker name="vinyl" position="record" items={items} />
            </div>
            <div>
              <h2>{s.title}</h2>
              <p>{profile?.summary}</p>
              {profile?.body && (
                <div
                  className="rich"
                  dangerouslySetInnerHTML={{ __html: profile.body }}
                />
              )}
              <p>{profile?.interests}</p>
              <p className="font-note text-3xl">
                UI/UX + creative coding + motion
              </p>
              {profile?.cv && (
                <a className="btn mt-4" download href="/api/cv">
                  ↓ Download CV
                </a>
              )}
            </div>
          </div>
        );
      case "projects":
        return (
          <>
            <Sticker name="mac" items={items} position="computer" />
            <Works list={work} />
          </>
        );
      case "skills":
        return (
          <div className="toolbox">
            {list("skill").map((k) => (
              <span title={k.category} className="paper" key={k.slug}>
                {k.image && <Art name={k.image} className="w-8" />}
                {k.title}
              </span>
            ))}
          </div>
        );
      case "experience":
        return <Timeline rows={list("experience")} projects={work} />;
      case "education":
        return (
          <div className="notebook paper">
            <Sticker name="code" items={items} position="brackets" />
            {list("education").length ? (
              <Timeline rows={list("education")} projects={work} />
            ) : (
              <div>
                <h3>On my desk</h3>
                <p className="font-note text-3xl">
                  UTBK practice design
                  <br />
                  Creative coding with Remotion
                  <br />
                  Interaction design for touch
                </p>
              </div>
            )}
          </div>
        );
      case "creative":
        return list("creative").map((d) => (
          <article className="split gallery" key={d.slug}>
            <Link href={"/creative/" + d.slug} aria-label={"View " + d.title}>
              <Cover data={d} />
            </Link>
            <div>
              <h3>{d.title}</h3>
              <p>{d.summary}</p>
              <Link className="btn primary mt-7" href={"/creative/" + d.slug}>
                View artwork ↗
              </Link>
            </div>
          </article>
        ));
      case "playground":
        return <Playground items={items} settings={list("playground")[0]} />;
      case "now":
        return (
          <>
            <div className="today">
              <Music />
              <Suspense fallback={<p>Loading activity…</p>}>
                <Github config={settings} />
              </Suspense>
              <div>
                {list("now").length ? (
                  list("now").map((n) => (
                    <article key={n.slug} className="mb-6">
                      <h3>{n.title}</h3>
                      <time>{n.date}</time>
                      <p>{n.summary}</p>
                      {n.body && (
                        <div
                          className="rich"
                          dangerouslySetInnerHTML={{ __html: n.body }}
                        />
                      )}
                      {[n.stack, n.interests, n.plans].map((v, i) =>
                        v ? (
                          <p key={i}>
                            <strong>
                              {["Learning", "Interests", "Next"][i]}
                            </strong>{" "}
                            · {v}
                          </p>
                        ) : null,
                      )}
                    </article>
                  ))
                ) : (
                  <>
                    <Sticker
                      name="headphones"
                      items={items}
                      position="phones"
                    />
                    <p className="font-note text-3xl text-center">
                      Find the hidden record!
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="social mt-10">
              <Link className="btn" href="/guestbook">
                Guestbook
              </Link>
              <Link className="btn" href="/collection">
                Sticker album
              </Link>
            </div>
          </>
        );
      case "contact":
        return (
          <>
            <div className="closing">
              <h2>
                {s.title.split(/\s+(?=cool stuff)/i).map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <Sticker name="wave" items={items} position="bye" />
              <p>
                {s.summary ||
                  "Got an idea, a project, or just something cool to talk about?"}
              </p>
              {profile?.availability && <p>{profile.availability}</p>}
              <div className="flex gap-4 flex-wrap my-8">
                <a className="btn primary" href="#write">
                  Get in touch ↓
                </a>
                {profile?.email && (
                  <a className="btn" href={"mailto:" + profile.email}>
                    Email me ↗
                  </a>
                )}
              </div>
            </div>
            {social}
            <div id="write" className="split mt-16">
              <div>
                <h3 className="font-note text-5xl">Sampai jumpa!</h3>
                <p className="mt-6">
                  <Link href="/guestbook" className="underline">
                    Sign the guestbook
                  </Link>{" "}
                  ·{" "}
                  <Link className="underline" href="/collection">
                    Sticker album
                  </Link>
                </p>
              </div>
              <Message />
            </div>
          </>
        );
    }
  }
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: profile?.title || "NZWN",
            sameAs: list("social").map((s) => s.link),
          }).replace(/</g, "\\u003c"),
        }}
      />
      {links.map((s) =>
        s.slug === "home" ? (
          <section id="home" key={s.slug}>
            {content(s)}
          </section>
        ) : (
          <Reveal key={s.slug} id={s.slug} items={items}>
            {!["about", "contact"].includes(s.slug) && <h2>{s.title}</h2>}
            {s.summary && s.slug !== "contact" && (
              <p className="mb-8 text-xl">{s.summary}</p>
            )}
            {s.image && s.slug !== "about" && (
              <Art
                name={s.image}
                alt={s.title}
                className="max-h-96 object-contain my-6"
              />
            )}
            {content(s)}
            {s.link && s.cta && (
              <a href={s.link} className="btn mt-8">
                {s.cta}
              </a>
            )}
          </Reveal>
        ),
      )}
    </main>
  );
}
