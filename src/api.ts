export type Repo = {
  private?: boolean;
  fork?: boolean;
  archived?: boolean;
  name: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  created_at: string;
  html_url: string;
};
export type User = {
  login: string;
  name: string | null;
  bio: string | null;
  followers: number;
  avatar_url: string;
  html_url: string;
  created_at: string;
};
export const colors = [
  "#3459ee",
  "#12b49b",
  "#ffae42",
  "#9865ea",
  "#fb7281",
  "#a5b2c8",
];
export function summarize(repos: Repo[]) {
  const counts = new Map<string, number>(),
    years = new Map<number, number>();
  let stars = 0,
    forks = 0;
  for (const r of repos) {
    stars += r.stargazers_count;
    forks += r.forks_count;
    const year = Number(r.created_at.slice(0, 4));
    years.set(year, (years.get(year) || 0) + 1);
    if (r.language) counts.set(r.language, (counts.get(r.language) || 0) + 1);
  }
  const all = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));
  const languages =
    all.length > 6
      ? [
          ...all.slice(0, 5),
          {
            name: "Other",
            value: all.slice(5).reduce((n, x) => n + x.value, 0),
          },
        ]
      : all;
  const history = [];
  for (
    let year = Math.min(...years.keys());
    year <= new Date().getFullYear();
    year++
  )
    history.push({ year: String(year), repos: years.get(year) || 0 });
  return {
    stars,
    forks,
    languages,
    history,
    total: repos.length,
    count: all.length,
    ranked: [...repos].sort(
      (a, b) =>
        b.stargazers_count - a.stargazers_count ||
        b.forks_count - a.forks_count,
    ),
  };
}
export type Profile = ReturnType<typeof summarize> & { user: User };
const cache = new Map<string, { data: Profile; time: number }>();
async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const r = await fetch("https://api.github.com/users/" + path, {
    signal,
    credentials: "omit",
  });
  if (r.status === 404) throw Error("Profile not found. Check the username.");
  if ([403, 429].includes(r.status)) {
    const reset = Number(r.headers.get("x-ratelimit-reset"));
    throw Error(
      "GitHub request limit reached. Try again " +
        (reset
          ? "after " + new Date(reset * 1000).toLocaleTimeString()
          : "later") +
        ".",
    );
  }
  if (!r.ok) throw Error("GitHub returned " + r.status + ". Try again later.");
  return r.json();
}
export async function load(login: string, signal: AbortSignal) {
  if (!/^[a-z\d-]{1,39}$/i.test(login))
    throw Error("Enter a GitHub username without the URL.");
  const key = login.toLowerCase(),
    hit = cache.get(key);
  if (hit && Date.now() - hit.time < 300000) return hit.data;
  const user = await get<User>(key, signal);
  const repos: Repo[] = [];
  for (let page = 1; ; page++) {
    const items = await get<Repo[]>(
      key + "/repos?type=owner&per_page=100&page=" + page,
      signal,
    );
    repos.push(...items);
    if (items.length < 100) break;
  }
  const data = { user, ...summarize(repos) };
  cache.set(key, { data, time: Date.now() });
  return data;
}
