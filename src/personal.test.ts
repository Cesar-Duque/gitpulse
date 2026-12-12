import { test, expect, vi, afterEach } from "vitest";
import { loadPersonal } from "./personal";
import { load } from "./api";
const signal = new AbortController().signal;
const example = "github_pat_fixture";
const owner = { login: "tester" };
const repo = {
  owner,
  name: "fixture",
  private: true,
  created_at: "2025",
  forks_count: 2,
  stargazers_count: 1,
};
afterEach(() => vi.unstubAllGlobals());
test("keeps private results out of the public cache and drops extra fields", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ...owner, email: "hidden" }))
    .mockResolvedValueOnce(
      Response.json([
        repo,
        { ...repo, owner: { login: "org" } },
        { ...repo, private: false },
      ]),
    )
    .mockResolvedValueOnce(Response.json([{ ...repo, private: false }]))
    .mockResolvedValueOnce(Response.json(owner))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal("fetch", fetcher);
  const p = await loadPersonal(example, signal);
  expect(p.privateCount).toBe(1);
  expect(p.total).toBe(2);
  expect(p.user).not.toHaveProperty("email");
  expect((await load("tester", signal)).total).toBe(0);
  expect(fetcher.mock.calls[0][0]).toBe("https://api.github.com/user");
  expect(fetcher.mock.calls[1][1]).toMatchObject({
    cache: "no-store",
    redirect: "error",
    headers: { Authorization: "Bearer " + example },
  });
  expect(fetcher.mock.calls[3][1].headers).toBeUndefined();
});
test("private pagination", async () => {
  const f = vi
    .fn()

    .mockResolvedValueOnce(Response.json(owner))
    .mockResolvedValueOnce(Response.json(Array(100).fill(repo)))
    .mockResolvedValueOnce(Response.json([repo]))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal("fetch", f);
  expect((await loadPersonal(example, signal)).privateCount).toBe(101);
  expect(f.mock.calls[2][0]).toContain("page=2");
});
test("rejects classic tokens locally", async () => {
  const f = vi.fn();
  vi.stubGlobal("fetch", f);
  await expect(loadPersonal("invalid", signal)).rejects.toThrow("fine-grained");
  expect(f).not.toHaveBeenCalled();
});
test("redacts remote errors", async () => {
  vi.stubGlobal("fetch", async () => new Response("fixture", { status: 401 }));
  await expect(loadPersonal(example, signal)).rejects.toThrow("Token rejected");
});

test("queries private and public independently without silently counting public as private", async () => {
  const f = vi
    .fn()
    .mockResolvedValueOnce(Response.json(owner))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([{ ...repo, private: false }]));
  vi.stubGlobal("fetch", f);
  const p = await loadPersonal(example, signal);
  expect(p.privateCount).toBe(0);
  expect(p.total).toBe(1);
  expect(f.mock.calls[1][0]).toContain("visibility=private");
  expect(f.mock.calls[2][0]).toContain("visibility=public");
});
