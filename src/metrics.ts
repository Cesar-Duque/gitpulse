import type { Repo } from "./api";
export const initial = {
  name: "",
  year: "",
  language: "",
  fork: "",
  archived: "",
  sort: "stars",
};
export function filterRepos(repos: Repo[], f: typeof initial, mask: boolean) {
  return repos.filter(
    (r) =>
      (!f.name ||
        ((!mask || !r.private) &&
          r.name.toLowerCase().includes(f.name.trim().toLowerCase()))) &&
      (!f.year || r.created_at.slice(0, 4) === f.year) &&
      (!f.language || (r.language || "-") === f.language) &&
      (!f.fork || !!r.fork === (f.fork === "yes")) &&
      (!f.archived || !!r.archived === (f.archived === "yes")),
  );
}
export function order(repos: Repo[], sort: string) {
  return [...repos].sort((a, b) =>
    sort === "name"
      ? a.name.localeCompare(b.name)
      : sort === "new"
        ? b.created_at.localeCompare(a.created_at)
        : sort === "forks"
          ? b.forks_count - a.forks_count
          : b.stargazers_count - a.stargazers_count,
  );
}
export function timeline(rows: { year: string; repos: number }[]) {
  let total = 0;
  return rows.map((row) => ({ ...row, total: (total += row.repos) }));
}
export function remaining(start: number, last: number, now: number) {
  return Math.max(
    0,
    Math.ceil((Math.min(start + 900000, last + 300000) - now) / 1000),
  );
}
