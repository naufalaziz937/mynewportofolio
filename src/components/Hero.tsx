"use client";
import { motion, useSpring, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import type { Entry } from "@/lib/content";
import { Art } from "./Art";
import { discover } from "./Album";
import "@/app/hero.css";
export function Sticker({
  name,
  items,
  position,
  image,
}: {
  name: string;
  items: Entry[];
  position: string;
  image?: string;
}) {
  const [flip, set] = useState(false);
  const face = name === "jump" || name === "wave";
  const reduce = useReducedMotion();
  return (
    <motion.button
      aria-label={"Discover " + name}
      className={"sticker " + position}
      initial={reduce ? false : { opacity: 0.6, rotate: -14, scale: 0.68 }}
      animate={{ opacity: 1, rotate: 0, scale: 1 }}
      whileHover={{ rotate: 9, scale: 1.06 }}
      whileTap={{ scale: 0.93 }}
      transition={{ type: "spring", stiffness: 300, damping: 15, mass: 0.8 }}
      onClick={() => {
        discover(items, name);
        if (face) set(!flip);
      }}
    >
      <Art
        name={flip ? (name === "jump" ? "wave" : "jump") : image || name}
        className="block w-full"
        priority={name === "jump"}
      />
    </motion.button>
  );
}
export function Hero({
  entry,
  site,
  items,
  links,
}: {
  entry: Entry;
  site?: Entry;
  items: Entry[];
  links: Entry[];
}) {
  const [open, menu] = useState(false);
  const reduce = useReducedMotion(),
    x = useSpring(0),
    y = useSpring(0);
  const has = (key: string) => links.some((s) => s.slug === key);
  const headline = entry.title.split(/\s+(?=\S+$)/);
  return (
    <div
      className="hero wrap"
      onPointerMove={(e) => {
        if (!reduce && e.pointerType === "mouse") {
          const b = e.currentTarget.getBoundingClientRect();
          x.set(((e.clientX - b.left) / b.width - 0.5) * 16);
          y.set(((e.clientY - b.top) / b.height - 0.5) * 16);
        }
      }}
    >
      <nav
        className="paper topbar"
        onKeyDown={(e) => {
          if (e.key === "Escape") menu(false);
        }}
      >
        <a href="#home" className="logo">
          {site?.title || "NZWN"}
        </a>
        {["home", "about", "projects", "playground", "contact"]
          .filter(has)
          .map((k) => (
            <a key={k} href={"#" + k} className={"navlink " + k}>
              {k}
              {k === "contact" ? " ↗" : ""}
            </a>
          ))}
        <button
          className="menubtn"
          aria-expanded={open}
          onClick={() => menu(!open)}
        >
          {open ? "Close ×" : "Menu +"}
        </button>
        {open && (
          <div className="menu paper">
            {links.map((s) => (
              <a key={s.slug} href={"#" + s.slug} onClick={() => menu(false)}>
                {s.slug}
              </a>
            ))}
            <Link href="/collection">Album</Link>
            <Link href="/guestbook">Guestbook</Link>
          </div>
        )}
      </nav>
      <div className="hero-main">
        <h1>
          {headline.map((line, i) => (
            <motion.span
              key={i}
              initial={reduce ? false : { opacity: 0.7, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.32 }}
            >
              {line}{" "}
            </motion.span>
          ))}
        </h1>
        <div className="scene">
          <motion.div className="mascot" style={{ x, y }}>
            <motion.div
              animate={reduce ? {} : { y: [0, -11, 0] }}
              transition={{ duration: 3.4, repeat: 2 }}
            >
              <Sticker
                name="jump"
                image={entry.image}
                items={items}
                position="jump"
              />
            </motion.div>
          </motion.div>
          {["code", "heart", "controller", "headphones"].map((k) => (
            <Sticker key={k} name={k} items={items} position={k} />
          ))}
        </div>
        <div className="intro">
          <h3>{site?.summary}</h3>
          <p>{entry.summary}</p>
          <div className="ctas">
            {entry.link &&
              (!entry.link.startsWith("#") || has(entry.link.slice(1))) && (
                <a className="btn primary" href={entry.link}>
                  {entry.cta || "Explore My Work"} ↓
                </a>
              )}
            {has("about") && (
              <a className="btn" href="#about">
                Get to Know Me
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
