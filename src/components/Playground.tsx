"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Art } from "./Art";
import { art, type Entry } from "@/lib/content";
import { discover } from "./Album";
type Piece = {
  id: number;
  image: string;
  x: number;
  y: number;
  size: number;
  angle: number;
};
const seed: Piece[] = [
  ["mac", 15, 23],
  ["heart", 23, 72],
  ["wave", 49, 48],
  ["vinyl", 79, 31],
].map(([image, x, y], id) => ({
  id,
  image: String(image),
  x: Number(x),
  y: Number(y),
  angle: id * 7 - 10,
  size: id === 2 ? 26 : 17,
}));
export default function Playground({
  items,
  settings,
}: {
  items: Entry[];
  settings?: Entry;
}) {
  const board = useRef<HTMLDivElement>(null),
    seq = useRef(5),
    last = useRef(0),
    dragging = useRef(false);
  const [height, resize] = useState(340);
  const [pieces, set] = useState(() => seed.slice(0, settings?.limit)),
    [selected, select] = useState(2),
    [choice, choose] = useState("controller"),
    [trail, trace] = useState<{ x: number; y: number; id: number }[]>([]);
  const reduce = useReducedMotion();
  const max = settings?.limit ?? 32;
  const current = pieces.find((p) => p.id === selected);

  const constrain = useCallback((p: Piece) => {
    const clamp = (x: number, r: number) => Math.max(r, Math.min(100 - r, x));
    const el = board.current;
    if (!el) return p;
    const width = Math.min(
      (el.clientWidth * p.size) / 100,
      el.clientHeight * 0.48,
    );
    return {
      ...p,
      x: clamp(p.x, (width * 50) / el.clientWidth),
      y: clamp(p.y, (width * 50) / el.clientHeight),
    };
  }, []);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      resize(board.current?.clientHeight || 340);
      set((old) => old.map(constrain));
    });
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, [constrain]);
  function edit(id: number, patch: Partial<Piece>) {
    set((old) =>
      old.map((p) => (p.id === id ? constrain({ ...p, ...patch }) : p)),
    );
  }
  function add(x: number, y: number) {
    if (pieces.length >= max) return;
    const p = constrain({
      id: seq.current++,
      image: choice,
      x,
      y,
      size: 18,
      angle: 0,
    });
    set((old) => [...old, p]);
    select(p.id);
    discover(items, choice);
  }
  function remove(id: number) {
    set((old) => old.filter((p) => p.id !== id));
    select(-1);
  }
  return (
    <div className="max-w-6xl mx-auto">
      <p className="my-6 text-center">
        {settings?.summary ||
          "Pick a sticker, then tap the paper. Drag to move or pull the corner to peel."}
      </p>
      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {art.map((s) => (
          <button
            key={s}
            aria-label={"Choose " + s}
            aria-pressed={choice === s}
            className="p-2 rounded-xl aria-pressed:bg-yellow"
            onClick={() => choose(s)}
          >
            <Art name={s} className="w-10 h-10 object-contain" />
          </button>
        ))}
      </div>
      <div
        className="paper relative overflow-hidden bg-white h-[clamp(340px,39vw,500px)] select-none"
        ref={board}
        data-testid="board"
        onPointerMove={(e) => {
          if (
            reduce ||
            settings?.trail === false ||
            dragging.current ||
            e.pointerType !== "mouse" ||
            performance.now() - last.current < 100
          )
            return;
          last.current = performance.now();
          const b = e.currentTarget.getBoundingClientRect(),
            id = seq.current++,
            x = e.clientX - b.x,
            y = e.clientY - b.y;
          trace((old) => [...old.slice(-5), { id, x, y }]);
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget || dragging.current) return;
          const b = e.currentTarget.getBoundingClientRect();
          add(
            ((e.clientX - b.x) * 100) / b.width,
            ((e.clientY - b.y) * 100) / b.height,
          );
        }}
      >
        {trail.map((t) => (
          <motion.div
            key={t.id}
            style={{ left: t.x, top: t.y }}
            className="absolute pointer-events-none w-7"
            animate={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.45 }}
          >
            <Art name={choice} />
          </motion.div>
        ))}
        <AnimatePresence>
          {pieces.map((p) => (
            <motion.div
              key={p.id}
              data-testid="piece"
              className="absolute aspect-square touch-none cursor-grab"
              style={{
                left: p.x + "%",
                top: p.y + "%",
                width: "min(" + p.size + "%, " + height * 0.48 + "px)",
                translate: "-50% -50%",
              }}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ rotate: 42, scale: 0.08, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 15,
                mass: 0.8,
              }}
              drag
              dragConstraints={board}
              dragElastic={0.05}
              dragMomentum={false}
              dragSnapToOrigin
              dragTransition={{ bounceDamping: 40, bounceStiffness: 650 }}
              onDragStart={() => {
                dragging.current = true;
                select(p.id);
              }}
              onDragEnd={(_, info) => {
                const b = board.current!.getBoundingClientRect();
                const dx =
                    info.offset.x + (reduce ? 0 : info.velocity.x * 0.032),
                  dy = info.offset.y + (reduce ? 0 : info.velocity.y * 0.032);
                edit(p.id, {
                  x: p.x + (100 * dx) / b.width,
                  y: p.y + (100 * dy) / b.height,
                });
                setTimeout(() => {
                  dragging.current = false;
                }, 80);
              }}
              onPointerDown={() => {
                select(p.id);
                set((old) => [...old.filter((o) => o.id !== p.id), p]);
              }}
            >
              <button
                aria-label={"Move " + p.image}
                onFocus={() => select(p.id)}
                aria-pressed={selected === p.id}
                className="size-full rounded-xl cursor-grab"
                style={{ transform: "rotate(" + p.angle + "deg)" }}
                onClick={() => {
                  if (!dragging.current) {
                    discover(items, p.image);
                    if (["wave", "jump"].includes(p.image))
                      edit(p.id, {
                        image: p.image === "wave" ? "jump" : "wave",
                      });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Delete") remove(p.id);
                  if (e.key.startsWith("Arrow")) {
                    e.preventDefault();
                    edit(p.id, {
                      x:
                        p.x +
                        (e.key === "ArrowLeft"
                          ? -3
                          : e.key === "ArrowRight"
                            ? 3
                            : 0),
                      y:
                        p.y +
                        (e.key === "ArrowUp"
                          ? -3
                          : e.key === "ArrowDown"
                            ? 3
                            : 0),
                    });
                  }
                }}
              >
                <Art
                  name={p.image}
                  className="pointer-events-none w-full h-full object-contain"
                />
              </button>
              {selected === p.id && (
                <button
                  aria-label="Peel sticker"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerUp={() => remove(p.id)}
                  onClick={() => remove(p.id)}
                  className="absolute right-0 bottom-0 rounded-full border-2 bg-yellow size-8"
                >
                  ×
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-7 flex flex-wrap gap-3 justify-center">
        <button
          className="btn primary"
          disabled={pieces.length >= max}
          onClick={() => add(50, 50)}
        >
          Place
        </button>
        <button
          className="btn"
          disabled={!current}
          onClick={() =>
            current && edit(selected, { angle: current.angle + 20 })
          }
        >
          Rotate
        </button>
        {[-1, 1].map((n) => (
          <button
            className="btn"
            key={n}
            disabled={!current}
            onClick={() =>
              current &&
              edit(selected, {
                size: Math.min(38, Math.max(12, current.size + 3 * n)),
              })
            }
          >
            {n < 0 ? "Smaller" : "Larger"}
          </button>
        ))}
        <button
          className="btn"
          disabled={!current}
          onClick={() => remove(selected)}
        >
          Peel
        </button>
        <button
          className="btn"
          onClick={() => {
            set(seed.slice(0, max));
            select(2);
            trace([]);
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
