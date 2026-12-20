import { siteContent } from "@/lib/entries";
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

export async function GET() {
  const config = (await siteContent()).find((s) => s.kind === "integration");
  const user =
    config?.username || process.env.GITHUB_USERNAME || "naufalaziz937";
  if (config?.githubEnabled === false || !/^[a-z0-9-]+$/i.test(user))
    return Response.json(null);
  const data = await activity(user).catch(() => null);
  return Response.json({
    user,
    days: data?.days || [],
    repos:
      data?.repos.slice(0, 3).map(({ html_url, name, language }) => ({
        html_url,
        name,
        language,
      })) || [],
    events:
      data?.events.slice(0, 2).map(({ type, repo, created_at }) => ({
        type,
        created_at,
        repo: { name: repo.name },
      })) || [],
  });
}
