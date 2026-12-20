import { cache } from "react";
import { type Kind, type Entry, sections, art } from "./content";
import { Content, published, connect } from "./db";
export function defaults() {
  const list: Entry[] = [];
  function add(
    kind: Kind,
    slug: string,
    title: string,
    extra: Partial<Entry> = {},
  ) {
    list.push({
      kind,
      slug,
      title,
      order: list.length,
      published: true,
      visible: true,
      ...extra,
    });
  }
  const headings = [
    "Hey, I'm NZWN!",
    "A Little About Me",
    "Stuff I've Built",
    "My Creative Toolbox",
    "My Journey So Far",
    "Always Learning",
    "Beyond the Code",
    "Let's Play!",
    "What I'm Up To",
    "Let's Make Cool Stuff!",
  ];
  sections.forEach((k, i) =>
    add(
      "section",
      k,
      headings[i],
      i === 0
        ? {
            summary:
              "A creative developer who loves experimenting with technology, design, and everything in between.",
            cta: "Explore My Work",
            link: "#projects",
          }
        : {},
    ),
  );
  add("site", "site", "NZWN", { summary: "I build things for the internet." });
  add("profile", "profile", "NZWN", {
    summary:
      "I’m NZWN, a creative developer from Indonesia. I like working on both sides of a screen, from the software underneath to the way a button feels when you press it.",
    interests:
      "Away from the code, I make videos, play games and collect songs. Sometimes a track turns into a motion sketch. Sometimes it turns into a whole app.",
  });
  add("project", "matriq", "Matriq UTBK", {
    summary:
      "Plan a study week, practice UTBK questions and see which topics need another look.",
    category: "Education",
    featured: true,
  });
  add("project", "one-minute", "01:00 — One Minute", {
    summary:
      "How quickly can you name a song? I’m exploring different ways to play a music guessing game.",
    category: "Music",
    status: "Experimental",
  });
  add("project", "remotion", "Remotion Experiments", {
    summary:
      "A sketchbook of moving type, coded graphics and short stories told frame by frame.",
    stack: "Remotion",
  });
  add("creative", "moving-type", "Moving type", {
    summary:
      "A kinetic type study. Watch one word repeat in three colors, each a beat behind the last.",
    category: "Motion graphics",
  });
  [
    "React",
    "Next.js",
    "TypeScript",
    "Tailwind CSS",
    "Supabase",
    "MongoDB",
    "GitHub",
    "Figma",
    "Framer Motion",
    "Remotion",
    "Vercel",
  ].forEach((k, i) =>
    add("skill", k.toLowerCase().replace(/[^a-z]+/g, "-"), k, {
      category: [
        "Frontend",
        "Frontend",
        "Programming languages",
        "Frontend",
        "Backend",
        "Databases",
        "DevOps",
        "Design",
        "Frontend",
        "Creative tools",
        "DevOps",
      ][i],
    }),
  );
  art.forEach((icon) =>
    add("sticker", icon, icon[0].toUpperCase() + icon.slice(1), {
      icon,
      condition: icon,
    }),
  );
  add("egg", "flip", "B-side", {
    condition: "vinyl",
    icon: "heart",
    summary: "You found the other side of the record.",
  });
  add("social", "github", "GitHub", {
    link: "https://github.com/naufalaziz937",
  });
  add("social", "tiktok", "TikTok", {
    link: "https://www.tiktok.com/@nzwn.tsx",
  });
  add("social", "instagram", "Instagram", {
    link: "https://www.instagram.com/nzwn.sqlite/",
  });
  add("social", "youtube", "YouTube", {
    link: "https://www.youtube.com/@nzwn.sqlite",
  });
  return list;
}
export const siteContent = cache(async () => {
  if (!process.env.MONGODB_URI) return defaults();
  await connect();
  const live = await published();
  return live.some((row) => row.kind === "section") ||
    (await Content.exists({ kind: "section", live: { $exists: true } }))
    ? live
    : [...defaults(), ...live].filter(
        (v, i, a) =>
          !a.slice(i + 1).some((x) => x.kind === v.kind && x.slug === v.slug),
      );
});
