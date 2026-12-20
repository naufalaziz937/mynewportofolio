"use client";
import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { Entry } from "@/lib/content";
import { discover } from "./Album";
import { Art } from "./Art";
export function Reveal({
  id,
  items,
  children,
}: {
  id: string;
  items: Entry[];
  children: ReactNode;
}) {
  return (
    <section id={id} className="band">
      <motion.div
        className="wrap relative"
        initial={{ opacity: 0.85, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        onViewportEnter={() => discover(items, id)}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.32 }}
      >
        {children}
      </motion.div>
    </section>
  );
}
export function Timeline({
  rows,
  projects,
}: {
  rows: Entry[];
  projects: Entry[];
}) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 55%"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 25 });
  const reduce = useReducedMotion();
  return (
    <ol className="journey" ref={ref}>
      <motion.li
        aria-hidden
        className="line absolute w-1 origin-top inset-y-0 left-0 bg-ink"
        style={{ scaleY: reduce ? 1 : progress }}
      />
      {rows.length
        ? rows.map((e, i) => (
            <motion.li
              key={e.slug}
              initial={{ y: 18 }}
              whileInView={{ y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              {e.image && (
                <Art name={e.image} alt={e.company} className="w-16" />
              )}
              <strong>
                {[e.start, e.current ? "Present" : e.end]
                  .filter(Boolean)
                  .join(" – ")}
              </strong>
              <h3>{e.title}</h3>
              <p>
                {[e.company, e.level, e.field, e.category]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
              {[e.summary, e.achievements, e.courses, e.certificates].map(
                (p, j) => (p ? <p key={j}>{p}</p> : null),
              )}
              {e.body && (
                <div
                  className="rich"
                  dangerouslySetInnerHTML={{ __html: e.body }}
                />
              )}
              {e.link && (
                <a className="underline" href={e.link}>
                  Certificate ↗
                </a>
              )}
              {projects
                .filter((p) =>
                  e.related
                    ?.split(",")
                    .map((s) => s.trim())
                    .includes(p.slug),
                )
                .map((p) => (
                  <Link
                    className="underline mr-3"
                    key={p.slug}
                    href={"/projects/" + p.slug}
                  >
                    {p.title}
                  </Link>
                ))}
            </motion.li>
          ))
        : [
            "20 Sep 2026 · Site verification",
            "23 Sep 2026 · Refining the favicon",
            "06 Oct 2026 · Beyond the Code",
          ].map((s) => (
            <li key={s}>
              <strong>Portfolio build log</strong>
              <h3>{s}</h3>
            </li>
          ))}
    </ol>
  );
}
