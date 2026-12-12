import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createApp } from "./app.mjs";
import { github } from "./github.mjs";
const config = {
  origin: "https://example.org",
  clientId: "demo",
  clientSecret: "fixture",
  slug: "app",
};
async function setup(t) {
  let now = 0,
    challenge;
  const revoked = [];
  const provider = {
    ...github(config),
    async exchange(code, verifier) {
      assert.equal(
        createHash("sha256").update(verifier).digest("base64url"),
        challenge,
      );
      if (code === "fail") throw Error();
      return "fake-" + code;
    },
    async revoke(token) {
      revoked.push(token);
    },
    async profile(token) {
      if (token === "fake-revoked") throw Error("revoked");
      return { user: { login: token.slice(5) }, repos: [] };
    },
  };
  const server = createApp(config, provider, () => now);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  // Use node:http to model the TLS proxy forwarding the original host.
  const { request } = await import("node:http");
  function send(path, { cookie = "", tab = "", origin = config.origin } = {}) {
    return new Promise((resolve, reject) => {
      const req = request(
        base + "/oauth/" + path,
        {
          method: path.startsWith("callback") ? "GET" : "POST",
          headers: {
            host: "example.org",
            cookie,
            origin,
            "x-gitpulse": "1",
            "x-gitpulse-tab": tab,
          },
        },
        (res) => {
          let body = "";
          res.on("data", (chunk) => (body += chunk));
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, body }),
          );
        },
      );
      req.on("error", reject);
      req.end();
    });
  }
  async function start() {
    const r = await send("start");
    const url = new URL(JSON.parse(r.body).url);
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    challenge = url.searchParams.get("code_challenge");
    return {
      cookie: r.headers["set-cookie"][0].split(";")[0],
      path: "callback?state=" + url.searchParams.get("state"),
    };
  }
  async function login(code) {
    const f = await start();
    const r = await send(f.path + "&code=" + code, f);
    const sid = r.headers["set-cookie"][1];
    assert.match(sid, /^__Host-gp-sid=.*HttpOnly; SameSite=Lax; Secure/);
    assert.equal(
      (await send(f.path + "&code=" + code, f)).headers.location,
      "/gitpulse/?auth=invalid",
    );
    return { cookie: sid.split(";")[0], tab: r.headers.location.split("#")[1] };
  }
  return { send, start, login, revoked, advance: (ms) => (now += ms) };
}
test("origin, state, browser binding, cancellation and failed exchange", async (t) => {
  const { send, start, advance } = await setup(t);
  assert.equal(
    (await send("start", { origin: "https://elsewhere.example" })).status,
    403,
  );
  const f = await start();
  assert.match((await send(f.path)).headers.location, /invalid/);
  assert.match(
    (await send("callback?state=wrong", f)).headers.location,
    /invalid/,
  );
  assert.match(
    (await send(f.path + "&error=access_denied", f)).headers.location,
    /denied/,
  );
  const g = await start();
  assert.match(
    (await send(g.path + "&code=fail", g)).headers.location,
    /failed/,
  );
  const h = await start();
  advance(600000);
  assert.match((await send(h.path + "&code=a", h)).headers.location, /invalid/);
});
test("isolated accounts, logout and revoked access", async (t) => {
  const { send, login, revoked } = await setup(t);
  const a = await login("alice"),
    b = await login("bob");
  assert.equal((await send("profile", { ...b, tab: a.tab })).status, 401);
  const r = await send("profile", a);
  assert.equal(r.headers["cache-control"], "no-store");
  assert.equal(JSON.parse(r.body).user.login, "alice");
  assert.ok(!r.body.includes("fake-"));
  assert.equal((await send("logout", a)).status, 200);
  assert.deepEqual(revoked, ["fake-alice"]);
  assert.equal((await send("profile", a)).status, 401);
  assert.equal((await send("profile", b)).status, 200);
  assert.equal((await send("profile", await login("revoked"))).status, 401);
});
test("idle and absolute timeouts", async (t) => {
  const { send, login, advance } = await setup(t);
  const a = await login("a"),
    b = await login("b");
  for (let i = 0; i < 4; i++) {
    advance(210000);
    assert.equal((await send("activity", a)).status, 200);
  }
  assert.equal((await send("profile", b)).status, 401);
  advance(60000);
  assert.equal((await send("profile", a)).status, 401);
});
test("partial access and pagination only expose allowed owned metadata", async () => {
  const api = github(config, async (url) =>
    Response.json(
      url.endsWith("/user")
        ? { id: 1, login: "abc", email: "hidden" }
        : url.endsWith("page=1")
          ? Array(100).fill({ owner: { id: 2 } })
          : [
              {
                owner: { id: 1 },
                name: "allowed",
                private: true,
                description: "hidden",
              },
            ],
    ),
  );
  const result = await api.profile("fixture");
  assert.equal(result.repos.length, 1);
  assert.equal(result.repos[0].private, true);
  assert.ok(!JSON.stringify(result).includes("hidden"));
});
