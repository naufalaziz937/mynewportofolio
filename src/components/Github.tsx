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
async function activity(user: string) {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (token) headers.Authorization = "Bearer " + token;
  const get = async (path: string) => {
    const r = await fetch("https://api.github.com/users/" + user + "/" + path, {
      headers,
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });
    return r.ok ? r.json() : [];
  };
  const [repos, events]: [Repo[], Event[]] = await Promise.all([
    get("repos?sort=pushed&per_page=12"),
    get("events/public?per_page=60"),
  ]);
  let days: Day[] = [];
  if (token) {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers,
      body: JSON.stringify({
        query:
          "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}",
        variables: { login: user },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    }).catch(() => null);
    if (res?.ok)
      days =
        (
          await res.json()
        ).data?.user?.contributionsCollection.contributionCalendar.weeks
          .flatMap((w: { contributionDays: Day[] }) => w.contributionDays)
          .slice(-112) || [];
  }
  return {
    repos: repos.filter((r) => !r.archived && !r.private),
    events: events.filter((e) => e.public),
    days,
  };
}
export default async function Github({ config }: { config?: Entry }) {
  const user =
    config?.username || process.env.GITHUB_USERNAME || "naufalaziz937";
  if (config?.githubEnabled === false || !/^[a-z0-9-]+$/i.test(user))
    return null;
  const data = await activity(user).catch(() => null);
  return (
    <aside className="paper bg-paper p-6">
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
        <p className="mt-5">Public activity unavailable.</p>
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
