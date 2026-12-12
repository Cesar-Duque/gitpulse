import { randomBytes, createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { github } from "./github.mjs";
const random = () => randomBytes(32).toString("base64url");
const root = "/gitpulse/";
const assets = new URL("../dist/", import.meta.url);
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
};
export function createApp(config, provider = github(config), now = Date.now) {
  const { origin, clientId, clientSecret, slug } = config;
  const url = new URL(origin);
  const local = ["127.0.0.1", "localhost"].includes(url.hostname);
  if (url.origin !== origin || (!local && url.protocol !== "https:"))
    throw Error("Set a canonical HTTPS origin");
  const ready = Boolean(
    clientId && clientSecret && /^[a-z0-9-]+$/i.test(slug || ""),
  );
  const pending = new Map(),
    sessions = new Map();
  const secure = url.protocol === "https:";
  const prefix = secure ? "__Host-gp-" : "gp-dev-";
  const cookie = (key, value, seconds) =>
    prefix +
    key +
    "=" +
    value +
    "; Path=/; Max-Age=" +
    seconds +
    "; HttpOnly; SameSite=Lax" +
    (secure ? "; Secure" : "");
  const expired = (s) => now() >= s.end || now() >= s.last + 300000;
  function remove(key) {
    const session = sessions.get(key);
    if (!session) return;
    sessions.delete(key);
    void provider.revoke(session.token).catch(() => {});
  }
  function clean() {
    for (const [key, item] of pending)
      if (item.end <= now()) pending.delete(key);
    for (const [key, item] of sessions) if (expired(item)) remove(key);
  }
  const timer = setInterval(clean, 30000);
  timer.unref();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://avatars.githubusercontent.com; connect-src 'self' https://api.github.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    );
    const json = (status, body = {}) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    const redirect = (location) => {
      res.writeHead(303, { Location: location });
      res.end();
    };
    const cookies = (req.headers.cookie || "").split(/;\s*/);
    const read = (key) =>
      cookies.find((v) => v.startsWith(prefix + key + "="))?.split("=")[1];
    const sid = read("sid");
    try {
      const { pathname, searchParams } = new URL(req.url, origin);
      if (pathname === "/health")
        return json(200, { status: "ok", configured: ready });
      if (req.headers.host !== url.host) return json(400);
      if (pathname === "/") return redirect(root);
      if (
        pathname === root ||
        pathname === root + "pulse.svg" ||
        /^\/gitpulse\/assets\/[a-z0-9_.-]+\.(css|js|svg)$/i.test(pathname)
      ) {
        const file = pathname.slice(root.length) || "index.html";
        const body = await readFile(new URL(file, assets)).catch(() => null);
        if (!body) return json(404);
        res.writeHead(200, { "Content-Type": types[file.split(".").at(-1)] });
        return res.end(body);
      }
      if (!ready) return json(503, { error: "setup" });
      if (pathname === "/oauth/callback" && req.method === "GET") {
        const id = read("flow"),
          flow = pending.get(id);
        if (
          !flow ||
          flow.end <= now() ||
          flow.state !== searchParams.get("state")
        )
          return redirect(root + "?auth=invalid");
        pending.delete(id);
        const clear = cookie("flow", "", 0);
        res.setHeader("Set-Cookie", clear);
        const code = searchParams.get("code");
        if (!code || searchParams.has("error"))
          return redirect(root + "?auth=denied");
        try {
          const token = await provider.exchange(code, flow.verifier);
          remove(sid);
          const key = random(),
            tab = random();
          sessions.set(key, { token, tab, last: now(), end: now() + 900000 });
          res.setHeader("Set-Cookie", [clear, cookie("sid", key, 900)]);
          return redirect(root + "?auth=ok#" + tab);
        } catch {
          return redirect(root + "?auth=failed");
        }
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["x-gitpulse"] !== "1"
      )
        return json(403);
      if (pathname === "/oauth/start") {
        clean();
        if (pending.size + sessions.size >= 1000) return json(429);
        const id = random(),
          state = random(),
          verifier = random();
        pending.delete(read("flow"));
        pending.set(id, { state, verifier, end: now() + 600000 });
        res.setHeader("Set-Cookie", cookie("flow", id, 600));
        return json(200, {
          url: provider.authorize(
            state,
            createHash("sha256").update(verifier).digest("base64url"),
          ),
        });
      }
      const session = sessions.get(sid);
      if (!session || session.tab !== req.headers["x-gitpulse-tab"])
        return json(401);
      if (pathname === "/oauth/logout") {
        remove(sid);
        res.setHeader("Set-Cookie", cookie("sid", "", 0));
        return json(200);
      }
      if (expired(session)) {
        remove(sid);
        return json(401);
      }
      if (pathname === "/oauth/activity") {
        session.last = now();
        return json(200);
      }
      if (pathname !== "/oauth/profile") return json(404);
      try {
        const data = await provider.profile(session.token);
        if (!sessions.has(sid) || expired(session)) {
          remove(sid);
          return json(401);
        }
        return json(200, {
          ...data,
          slug,
          expiresIn: session.end - now(),
          idleIn: session.last + 300000 - now(),
        });
      } catch (e) {
        remove(sid);
        return json(e.message === "revoked" ? 401 : 502);
      }
    } catch {
      if (!res.headersSent) json(500);
      else res.end();
    }
  });
  server.on("close", () => {
    clearInterval(timer);
    for (const key of sessions.keys()) remove(key);
  });
  return server;
}
