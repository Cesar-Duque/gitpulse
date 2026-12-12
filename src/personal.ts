import { summarize, type Repo, type User } from "./api";
export async function post(
  action: "start" | "profile" | "activity" | "logout",
  tab = "",
  signal?: AbortSignal,
) {
  const res = await fetch("/oauth/" + action, {
    method: "POST",
    headers: { "X-GitPulse": "1", "X-GitPulse-Tab": tab },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    keepalive: action === "logout",
    signal,
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
export async function loadPersonal(tab: string, signal: AbortSignal) {
  const start = Date.now();
  const {
    user,
    repos,
    slug,
    expiresIn,
    idleIn,
  }: {
    user: User;
    repos: Repo[];
    slug: string;
    expiresIn: number;
    idleIn: number;
  } = await post("profile", tab, signal);
  return {
    user,
    ...summarize(repos),
    privateCount: repos.filter((r) => r.private).length,
    slug,
    start: start + expiresIn - 900000,
    last: start + idleIn - 300000,
  };
}
