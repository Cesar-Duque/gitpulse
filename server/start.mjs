import { createApp } from "./app.mjs";
const env = process.env;
const port = Number(env.PORT || 5192);
const origin =
  env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || "http://127.0.0.1:" + port;
createApp({
  origin,
  clientId: env.GITHUB_CLIENT_ID,
  clientSecret: env.GITHUB_CLIENT_SECRET,
  slug: env.GITHUB_APP_SLUG,
}).listen(port, origin.startsWith("https://") ? "0.0.0.0" : "127.0.0.1");
