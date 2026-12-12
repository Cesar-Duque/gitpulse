import { summarize, type Repo, type User } from "./api";

type OwnedRepo = Repo & { owner: { login: string }; private: boolean };

export async function loadPersonal(token: string, signal: AbortSignal) {
  if (!/^github_pat_[A-Za-z0-9_]+$/.test(token))
    throw Error("Use a fine-grained GitHub token starting with github_pat_.");
  async function read<T>(path: string): Promise<T> {
    const response = await fetch("https://api.github.com/user" + path, {
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
      },
      signal,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    if (response.status === 401)
      throw Error("Token rejected. Check its expiration and try again.");
    if (response.status === 403 || response.status === 429)
      throw Error(
        "GitHub denied access. Check repository permissions or retry after the rate limit resets.",
      );
    if (!response.ok)
      throw Error("Could not load your repositories. Try again later.");
    return response.json();
  }
  const { login, name, bio, followers, avatar_url, html_url, created_at } =
    await read<User>("");
  const repos: Repo[] = [];
  for (const visibility of ["private", "public"]) {
    for (let page = 1; ; page++) {
      const items = await read<OwnedRepo[]>(
        "/repos?affiliation=owner&visibility=" +
          visibility +
          "&per_page=100&page=" +
          page,
      );
      for (const r of items) {
        if (r.private !== (visibility === "private")) continue;
        if (r.owner.login.toLowerCase() !== login.toLowerCase()) continue;
        const {
          name,
          language,
          stargazers_count,
          forks_count,
          created_at,
          html_url,
          private: isPrivate,
        } = r;
        repos.push({
          fork: r.fork,
          archived: r.archived,
          name,
          language,
          stargazers_count,
          forks_count,
          created_at,
          html_url,
          private: isPrivate,
        });
      }
      if (items.length < 100) break;
    }
  }
  return {
    user: { login, name, bio, followers, avatar_url, html_url, created_at },
    ...summarize(repos),
    privateCount: repos.filter((r) => r.private).length,
  };
}
