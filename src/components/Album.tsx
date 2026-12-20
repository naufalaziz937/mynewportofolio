"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Art } from "./Art";
import type { Entry } from "@/lib/content";
const key = "nzwn.album.v1";
function read() {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
}
function parse(s: string): string[] {
  try {
    const list = JSON.parse(s);
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function write(s: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    window.dispatchEvent(new Event("storage"));
    return true;
  } catch {
    toast.error("Enable local storage to collect stickers.");
    return false;
  }
}
function watch(fn: () => void) {
  window.addEventListener("storage", fn);
  return () => window.removeEventListener("storage", fn);
}
export function discover(entries: Entry[], location: string) {
  const ids = parse(read());
  for (const item of entries.filter((d) => d.condition === location)) {
    const id = item.kind + "/" + item.slug;
    if (ids.includes(id)) continue;
    ids.push(id);
    if (write(ids))
      toast(item.title + " unlocked!", {
        description: item.summary,
        icon: <Art name={item.image || item.icon || "heart"} className="w-8" />,
        action: (
          <Link href="/collection" className="underline">
            Album
          </Link>
        ),
      });
  }
}

export function Album({ entries }: { entries: Entry[] }) {
  const ids = parse(useSyncExternalStore(watch, read, () => "[]"));
  const count = entries.filter((s) =>
    ids.includes(s.kind + "/" + s.slug),
  ).length;
  return (
    <>
      <h2 className="my-6 text-3xl">
        {count} / {entries.length} collected
      </h2>
      <div className="overflow-hidden paper bg-paper h-6">
        <motion.div
          className="h-full bg-teal"
          initial={{ width: 0 }}
          animate={{ width: (100 * count) / Math.max(entries.length, 1) + "%" }}
        />
      </div>
      <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5 my-12">
        {entries.map((s) => {
          const found = ids.includes(s.kind + "/" + s.slug);
          return (
            <motion.details
              key={s.kind + s.slug}
              layout
              className="bg-paper paper p-4"
            >
              <summary className="list-none text-center font-bold">
                {found ? (
                  <Art
                    name={s.image || s.icon || "heart"}
                    className="mx-auto w-full h-32 object-contain mb-4"
                  />
                ) : (
                  <span className="grid place-items-center h-32 mb-4 font-display text-7xl">
                    ?
                  </span>
                )}
                {found ? s.title : "Locked"}
              </summary>
              <p className="mt-3">
                {found
                  ? s.summary || "Collected on this device."
                  : "Hint: " + s.condition}
              </p>
            </motion.details>
          );
        })}
      </section>
      {!!count && (
        <button
          className="btn"
          onClick={() =>
            confirm("Reset the album on this device?") && write([])
          }
        >
          Reset album
        </button>
      )}
    </>
  );
}
