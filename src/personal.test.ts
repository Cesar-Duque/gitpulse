import { test, expect, vi, afterEach } from "vitest";
import { loadPersonal } from "./personal";
afterEach(() => {
  vi.unstubAllGlobals();
});
test("uses only same-origin session and counts selected repositories", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      Response.json({
        user: { login: "a" },
        repos: [{ name: "demo", private: true, created_at: "2022-01-01" }],
        expiresIn: 900000,
        idleIn: 300000,
      }),
    );
  vi.stubGlobal("fetch", fetch);
  const p = await loadPersonal("test", new AbortController().signal);
  expect(p.privateCount).toBe(1);
  expect(fetch).toHaveBeenCalledWith(
    "/oauth/profile",
    expect.objectContaining({
      credentials: "same-origin",
      cache: "no-store",
      headers: { "X-GitPulse": "1", "X-GitPulse-Tab": "test" },
    }),
  );
});
test("does not reuse expired data", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }));
  await expect(
    loadPersonal("tab", new AbortController().signal),
  ).rejects.toThrow("401");
});
