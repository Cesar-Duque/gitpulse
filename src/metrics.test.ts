import { test, expect } from "vitest";
import { initial, filterRepos, order, remaining, timeline } from "./metrics";
const r = {
  name: "Hidden",
  created_at: "2024-05-03",
  fork: true,
  archived: true,
  private: true,
  language: "Rust",
  html_url: "",
  stargazers_count: 1,
  forks_count: 0,
};
const list = [
  r,
  {
    ...r,
    private: false,
    name: "Visible",
    language: "Go",
    fork: false,
    archived: false,
    created_at: "2023",
    stargazers_count: 3,
  },
];
test("masked search never matches a private name", () => {
  expect(filterRepos(list, { ...initial, name: "hidden" }, true)).toHaveLength(
    0,
  );
  expect(filterRepos(list, { ...initial, name: "hidden" }, false)).toEqual([r]);
});
test("compound filters", () => {
  expect(
    filterRepos(
      list,
      {
        ...initial,
        year: "2024",
        language: "Rust",
        fork: "yes",
        archived: "yes",
      },
      true,
    ),
  ).toEqual([r]);
  expect(
    filterRepos(list, { ...initial, fork: "no", archived: "no" }, false),
  ).toEqual([list[1]]);
});
test("order does not mutate", () => {
  expect(order(list, "stars")[0].name).toBe("Visible");
  expect(list[0]).toBe(r);
});
test("running total", () =>
  expect(
    timeline([
      { year: "2020", repos: 3 },
      { year: "2021", repos: 2 },
    ])[1].total,
  ).toBe(5));
test("idle cutoff", () => expect(remaining(0, 2, 300002)).toBe(0));
test("absolute cutoff despite activity", () =>
  expect(remaining(0, 899000, 900000)).toBe(0));
test("activity resets idle limit", () =>
  expect(remaining(0, 250000, 260000)).toBe(290));
