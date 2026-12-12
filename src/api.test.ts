import { expect, test, vi, afterEach } from "vitest";
import { summarize, load } from "./api";
const repo = {
  name: "test",
  html_url: "",
  language: "JS",
  stargazers_count: 2,
  forks_count: 1,
  created_at: "2022-01-02",
};
test("empty profile", () => expect(summarize([]).history).toEqual([]));
test("includes zero years", () =>
  expect(
    summarize([repo, { ...repo, created_at: "2024" }]).history[1].repos,
  ).toBe(0));
test("stars and ranking", () => {
  const s = summarize([repo, { ...repo, stargazers_count: 7, language: null }]);
  expect(s.stars).toBe(9);
  expect(s.ranked[0].stargazers_count).toBe(7);
  expect(s.languages[0].value).toBe(1);
});
test("groups long tail", () =>
  expect(
    summarize(
      Array.from({ length: 8 }, (_, i) => ({ ...repo, language: String(i) })),
    ).languages.at(-1)?.value,
  ).toBe(3));
afterEach(() => {
  vi.unstubAllGlobals();
});
const signal = new AbortController().signal;
test("pagination and cache", async () => {
  const get = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ login: "dev" }))
    .mockResolvedValueOnce(Response.json(Array(100).fill(repo)))
    .mockResolvedValueOnce(Response.json([repo]));
  vi.stubGlobal("fetch", get);
  expect((await load("dev", signal)).forks).toBe(101);
  await load("DEV", signal);
  expect(get).toHaveBeenCalledTimes(3);
});
test("limit", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 403 }));
  await expect(load("limit", signal)).rejects.toThrow("limit");
});
test("invalid login", async () => {
  await expect(load("../a", signal)).rejects.toThrow("username");
});
