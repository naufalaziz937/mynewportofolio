"use client";
import { useEffect, useState } from "react";
import { Art } from "./Art";
export default function Music() {
  const [song, set] = useState<{
    status: string;
    title?: string;
    artist?: string;
    image?: string;
    url?: string;
  }>({ status: "Player offline" });
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      if (!document.hidden)
        fetch("/api/music", { signal: controller.signal })
          .then((r) => r.json())
          .then(set)
          .catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return (
    <aside className="paper bg-lilac p-6">
      <strong>{song.status}</strong>
      <div className="flex gap-4 items-center py-4">
        <Art name={song.image || "vinyl"} className="w-22 rounded-lg" />
        <div>
          {song.url ? (
            <a className="underline font-bold" href={song.url}>
              {song.title} ↗
            </a>
          ) : (
            <strong>{song.title || "On pause"}</strong>
          )}
          <p>{song.artist}</p>
        </div>
      </div>
      <div className="flex gap-1 h-9 items-center" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            className="flex-1 bg-ink rounded"
            style={{
              height: song.status === "Now playing" ? 10 + ((i * 17) % 24) : 4,
              animation:
                song.status === "Now playing"
                  ? "pulseBeat .6s " + (i % 6) * 0.1 + "s infinite alternate"
                  : "none",
            }}
          />
        ))}
      </div>
    </aside>
  );
}
