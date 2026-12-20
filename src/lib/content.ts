import { z } from "zod";
export const groups = {
  section: "Homepage",
  profile: "About & CV",
  project: "Projects",
  skill: "Skills",
  experience: "Experience",
  education: "Education",
  creative: "Creative works",
  playground: "Playground",
  sticker: "Stickers",
  collection: "Collection",
  egg: "Easter eggs",
  now: "Now",
  social: "Social links",
  seo: "SEO",
  site: "Website",
  integration: "Integrations",
};
export type Kind = keyof typeof groups;
export const single: Kind[] = [
  "profile",
  "playground",
  "collection",
  "seo",
  "site",
  "integration",
];
export const sections = [
  "home",
  "about",
  "projects",
  "skills",
  "experience",
  "education",
  "creative",
  "playground",
  "now",
  "contact",
];
export const art = [
  "jump",
  "wave",
  "controller",
  "headphones",
  "heart",
  "code",
  "mac",
  "vinyl",
];
export const fields: Record<Kind, string> = {
  section: "summary image cta link",
  profile: "summary body image cv interests availability email",
  project:
    "summary body image category status stack tags start end demo github gallery featured",
  skill: "category image",
  experience:
    "company category start end current summary body achievements image related",
  education:
    "company level field start end summary achievements courses certificates link image",
  creative: "summary body image category gallery embed link date tags",
  playground: "summary trail limit",
  sticker: "icon image condition summary",
  collection: "summary enabled",
  egg: "condition summary icon image",
  now: "summary body stack interests plans date related",
  social: "link",
  seo: "summary image",
  site: "summary image",
  integration: "username track artist image link spotify githubEnabled",
};
export const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);
export const kind = z.enum(Object.keys(groups) as [Kind, ...Kind[]]);
export const web = z.url({ protocol: /^https$/ }).max(1500);
const str = z.string().trim().max(3000),
  url = web.optional();
export const schema = z
  .object({
    kind,
    slug,
    title: z.string().trim().min(1).max(120),
    order: z.number().int().min(0).max(100000),
    published: z.boolean(),
    visible: z.boolean(),
    summary: str.optional(),
    body: z.string().max(60000).optional(),
    image: url,
    cv: url,
    cta: str.optional(),
    link: z.union([web, z.string().regex(/^#[a-z0-9-]+$/)]).optional(),
    interests: str.optional(),
    availability: str.optional(),
    email: z.email().optional(),
    category: str.optional(),
    status: str.optional(),
    stack: str.optional(),
    tags: str.optional(),
    start: z.iso.date().optional(),
    end: z.iso.date().optional(),
    demo: url,
    github: url,
    gallery: z.array(web).max(24).optional(),
    featured: z.boolean().optional(),
    company: str.optional(),
    current: z.boolean().optional(),
    achievements: str.optional(),
    related: str.optional(),
    level: str.optional(),
    field: str.optional(),
    courses: str.optional(),
    certificates: str.optional(),
    embed: z
      .url({
        protocol: /^https$/,
        hostname: /^(www\.youtube-nocookie\.com|player\.vimeo\.com)$/,
      })
      .optional(),
    date: z.iso.date().optional(),
    trail: z.boolean().optional(),
    limit: z.number().int().min(1).max(80).optional(),
    icon: z.enum(art).optional(),
    condition: z.enum([...sections, ...art]).optional(),
    enabled: z.boolean().optional(),
    plans: str.optional(),
    username: z
      .string()
      .regex(/^[a-zA-Z0-9-]{1,39}$/)
      .optional(),
    track: str.optional(),
    artist: str.optional(),
    spotify: z.boolean().optional(),
    githubEnabled: z.boolean().optional(),
  })
  .refine((v) => !single.includes(v.kind) || v.slug === v.kind, {
    message: "Keep the settings key unchanged",
  })
  .refine((v) => v.kind !== "section" || sections.includes(v.slug), {
    message: "Choose a section",
  })
  .refine((v) => !v.start || !v.end || v.end >= v.start, {
    message: "End date is before start date",
  })
  .refine(
    (v) =>
      !["sticker", "egg"].includes(v.kind) ||
      (!!v.condition && !!(v.icon || v.image)),
    { message: "Choose a discovery location and artwork" },
  )
  .refine((v) => v.kind !== "social" || !!v.link?.startsWith("https://"), {
    message: "Social links need an HTTPS URL",
  });
export type Entry = z.infer<typeof schema>;
export const noteSchema = z
  .object({
    kind: z.enum(["contact", "guest"]),
    name: z.string().trim().min(1).max(70),
    message: z.string().trim().min(1).max(3000),
    email: z.email().max(254).optional(),
    avatar: url,
    website: z.string().max(0).optional(),
  })
  .refine((n) => (n.kind === "guest" ? n.message.length <= 280 : !!n.email), {
    message: "Check your email or shorten the message",
  });
