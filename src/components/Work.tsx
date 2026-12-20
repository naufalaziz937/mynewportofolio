"use client";
import "@/app/work.css";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { Art } from "./Art";
import type { Entry } from "@/lib/content";
import Link from "next/link";
export const isVideo = (url: string) => /\.(mp4|webm)(\?|$)/i.test(url);
export function Cover({ data: d }: { data: Entry }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      layoutId={d.kind + "-" + d.slug}
      className={
        "cover " +
        (d.slug === "matriq"
          ? "bg-teal"
          : d.slug === "one-minute"
            ? "bg-pink"
            : "bg-lilac")
      }
    >
      {d.image ? (
        <Art
          name={d.image}
          alt={d.title}
          className="absolute inset-0 size-full object-cover"
        />
      ) : d.slug === "matriq" ? (
        <div className="study bg-paper paper">
          <div className="font-display text-blue">Matriq</div>
          {[
            "Penalaran Umum",
            "Literasi Bahasa Indonesia",
            "Pengetahuan Kuantitatif",
          ].map((s, i) => (
            <div
              key={s}
              className={
                "border rounded-md p-2 font-bold " +
                ["bg-yellow", "bg-lilac", "bg-white"][i]
              }
            >
              {s}
            </div>
          ))}
        </div>
      ) : d.slug === "one-minute" ? (
        <>
          <div className="absolute left-[6%] top-[24%] font-bold text-[4cqw]">
            GUESS THE SONG<p className="font-display text-[17cqw]">01:00</p>
            <div className="flex items-center gap-[.6cqw]">
              {Array.from({ length: 23 }, (_, i) => (
                <i
                  className="bg-ink rounded w-[1cqw]"
                  key={i}
                  style={{
                    height: 2 + Math.abs(Math.sin(i * 0.61)) * 10 + "cqw",
                  }}
                />
              ))}
            </div>
          </div>
          <Art className="absolute w-[58%] -right-2 top-[15%]" name="vinyl" />
        </>
      ) : (
        <div
          className="-rotate-6 font-display text-[22cqw] leading-[.84]"
          style={{ WebkitTextStroke: ".45cqw #211f23" }}
        >
          {["text-blue", "text-paper", "text-yellow"].map((c, i) => (
            <motion.div
              key={c}
              className={c}
              initial={false}
              animate={reduce ? {} : { x: [0, 12, 0] }}
              transition={{ delay: i * 0.16, duration: 1.3, repeat: 2 }}
            >
              MOVE!
            </motion.div>
          ))}
          <Art
            name="heart"
            className="absolute w-[20%] right-0 bottom-1 rotate-12"
          />
        </div>
      )}
    </motion.div>
  );
}
export function Works({ list }: { list: Entry[] }) {
  return (
    <div className="works">
      {list.map((d, i) => (
        <motion.article
          key={d.slug}
          initial={{ opacity: 0.55, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          whileHover={{ y: -10, rotate: -1 }}
          transition={{
            type: "spring",
            stiffness: 200,
            damping: 25,
            delay: (i % 3) * 0.05,
          }}
          className="paper p-4 bg-white"
        >
          <Cover data={d} />
          <div className="p-2 flex flex-1 flex-col items-start gap-5">
            <strong className="text-sm">
              {[d.category, d.stack, d.status].filter(Boolean).join(" · ")}
            </strong>
            <h3 className="font-display font-normal text-2xl">{d.title}</h3>
            <p>{d.summary}</p>
            <Link href={"/projects/" + d.slug} className="btn mt-auto">
              View Project ↗
            </Link>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
export function Gallery({ data }: { data: Entry }) {
  const [i, set] = useState(0);
  const urls = data.gallery || [],
    url = urls[i];
  if (!url) return null;
  return (
    <section className="my-10">
      <AnimatePresence mode="wait">
        <motion.div
          key={url}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {isVideo(url) ? (
            <video
              controls
              preload="none"
              className="max-h-[70vh] w-full"
              src={url}
            />
          ) : (
            <Art
              name={url}
              alt={data.title + " " + (i + 1)}
              className="max-h-[70vh] w-full object-contain"
            />
          )}
        </motion.div>
      </AnimatePresence>
      {urls.length > 1 && (
        <div className="flex items-center gap-5 justify-center mt-6">
          <button
            className="btn"
            onClick={() => set((i + urls.length - 1) % urls.length)}
          >
            Previous
          </button>
          {i + 1} / {urls.length}
          <button className="btn" onClick={() => set((i + 1) % urls.length)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}
