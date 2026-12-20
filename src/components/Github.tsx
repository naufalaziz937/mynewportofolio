"use client";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import type { Entry } from "@/lib/content";
type Repo = {
  name: string;
  html_url: string;
  language: string;
  archived: boolean;
  private: boolean;
};
type Event = {
  created_at: string;
  type: string;
  repo: { name: string };
  public: boolean;
};
type Day = { date: string; contributionCount: number };

export default function Github({ config }: { config?: Entry }) {
  const [data, load] = useState<{
    user: string;
    repos: Repo[];
    events: Event[];
    days: Day[];
  } | null>();
  useEffect(() => {
    if (config?.githubEnabled === false) return;
    const controller = new AbortController();
    fetch("/api/github", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(load)
      .catch(() => {
        if (!controller.signal.aborted) load(null);
      });
    return () => controller.abort();
  }, [config?.githubEnabled]);
  if (config?.githubEnabled === false) return null;
  const user = data?.user || config?.username || "naufalaziz937";
  return (
    <aside className="paper bg-paper p-6 min-h-72">
      <h3>
        <a href={"https://github.com/" + user}>GitHub / {user} ↗</a>
      </h3>
      {data?.days.length ? (
        <div className="grid grid-rows-7 grid-flow-col my-5 gap-1">
          {data.days.map((d) => (
            <span
              key={d.date}
              title={d.date + " · " + d.contributionCount + " contributions"}
              className={
                "aspect-square rounded-xs " +
                (d.contributionCount > 3
                  ? "bg-blue"
                  : d.contributionCount
                    ? "bg-teal"
                    : "bg-lilac/30")
              }
            />
          ))}
        </div>
      ) : null}
      {data?.repos.length ? (
        <ul className="my-5">
          {data.repos.slice(0, 3).map((r) => (
            <li key={r.name} className="border-b py-2">
              <a href={r.html_url} className="underline font-bold">
                {r.name}
              </a>{" "}
              {r.language}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5">
          {data === undefined
            ? "Loading activity…"
            : "Public activity unavailable."}
        </p>
      )}
      {data?.events.slice(0, 2).map((e, i) => (
        <p className="text-sm mt-2" key={i}>
          {format(e.created_at, "dd MMM")} · {e.type.replace(/Event$/, "")} ·{" "}
          {e.repo.name}
        </p>
      ))}
    </aside>
  );
}
