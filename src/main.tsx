import { PersonalView } from "./PersonalView";
import { LockKeyhole } from "lucide-react";
import { useCallback } from "react";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  Sun,
  Moon,
  Activity,
  Search,
  GitCompareArrows,
  ArrowUpRight,
  Download,
  Link2,
  Users,
  BookMarked,
  Star,
  GitFork,
  CalendarDays,
  X,
  ChartNoAxesCombined,
  CodeXml,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { motion, MotionConfig } from "framer-motion";
import { load, colors, type Profile } from "./api";
import { download } from "./card";
import "./style.css";

function Dashboard({
  p,
  personal = false,
}: {
  p: Profile;
  personal?: boolean;
}) {
  const { user: u, languages, history, ranked } = p;
  const [all, expand] = useState(personal);
  const known = languages.reduce((n, x) => n + x.value, 0);
  const gradient = "gradient-" + u.login;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="dashboard"
    >
      <div className="profile flex items-center gap-5">
        <img
          width="84"
          height="84"
          className="rounded-full"
          src={u.avatar_url}
          alt=""
        />
        <div className="min-w-0">
          <a href={u.html_url} className="flex items-center gap-2">
            <h1>{u.name || u.login}</h1>
            <ArrowUpRight />
          </a>
          <div className="flex items-center flex-wrap gap-3">
            <b>@{u.login}</b>
            <span className="inline-flex gap-1 items-center">
              <CalendarDays size={15} /> Joined {u.created_at.slice(0, 4)}
            </span>
          </div>
          {u.bio && <p>{u.bio}</p>}
        </div>
        {!personal && (
          <button className="ml-auto" onClick={() => download(p)}>
            <Download />
            Export PNG
          </button>
        )}
      </div>
      <div className="stats grid grid-cols-2 sm:grid-cols-4">
        {(
          [
            ["Repositories", p.total, BookMarked],
            ["Total stars", p.stars, Star],
            ["Total forks", p.forks, GitFork],
            ["Followers", u.followers, Users],
          ] as const
        ).map(([label, n, Icon]) => (
          <section key={label}>
            <i>
              <Icon />
            </i>
            <div>
              {label}
              <strong>{n.toLocaleString()}</strong>
            </div>
          </section>
        ))}
      </div>
      <div className="charts grid">
        <section>
          <h2>
            <ChartNoAxesCombined />
            Repository growth
          </h2>
          <p>
            {personal ? "Your repositories" : "Public repositories"} by creation
            year
          </p>
          <div className="chart">
            {history.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={history}
                  margin={{ top: 12, right: 18, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="#446aff"
                        stopOpacity={0.33}
                      />
                      <stop
                        offset="100%"
                        stopColor="#446aff"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="4 4"
                    stroke="#dde3ef"
                  />
                  <XAxis
                    dataKey="year"
                    tickMargin={9}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="repos"
                    name="Repositories"
                    stroke={colors[0]}
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: "white" }}
                    fill={"url(#" + gradient + ")"}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p>No repositories found.</p>
            )}
          </div>
        </section>
        <section>
          <h2>
            <CodeXml />
            Languages
          </h2>
          <p>Primary language across {known} classified repositories</p>
          {known ? (
            <div className="donut flex items-center justify-around gap-4">
              <div className="relative">
                <PieChart width={166} height={166}>
                  <Pie
                    data={languages}
                    dataKey="value"
                    innerRadius={59}
                    outerRadius={80}
                    startAngle={90}
                    endAngle={-270}
                    isAnimationActive={false}
                  >
                    {languages.map((l, i) => (
                      <Cell key={l.name} fill={colors[i]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
                <div className="absolute inset-0 grid place-content-center text-center pointer-events-none">
                  <strong>{p.count}</strong>Languages
                </div>
              </div>
              <div className="grow">
                {languages.map((l, i) => (
                  <div
                    title={l.value + " repositories"}
                    key={l.name}
                    className="legend flex items-center gap-2"
                  >
                    <em style={{ background: colors[i] }} />
                    {l.name}
                    <span className="ml-auto">
                      {+((100 * l.value) / known).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p>No language data.</p>
          )}
        </section>
      </div>
      <section>
        <div className="flex justify-between items-center">
          <h2>
            <Star />
            {personal ? "Repositories" : "Top repositories"}
          </h2>
          {ranked.length > 5 && (
            <button className="plain" onClick={() => expand(!all)}>
              {all ? "Show less" : "View all (" + p.total + ")"}
            </button>
          )}
        </div>
        {(all ? ranked : ranked.slice(0, 5)).map((r, i) => (
          <a key={r.name} className="row" href={r.html_url}>
            <small>{i + 1}</small>
            <b>
              {r.name} {r.private && <small className="block">Private</small>}
            </b>
            <span>{r.language}</span>
            <span>
              <Star />
              {r.stargazers_count}
            </span>
            <span>
              <GitFork />
              {r.forks_count}
            </span>
            <ArrowUpRight />
          </a>
        ))}
        {!p.total && <p>No repositories found.</p>}
      </section>
    </motion.div>
  );
}
function params() {
  const q = new URLSearchParams(location.search);
  return [q.get("user") || "Cesar-Duque", q.get("compare") || ""];
}
function App() {
  const [personal, privateMode] = useState(false);
  const close = useCallback(() => privateMode(false), []);
  const [dark, theme] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  const [names, submit] = useState(params),
    [name, input] = useState(names[0]),
    [second, other] = useState(names[1]),
    [compare, toggle] = useState(!!second);
  const [profiles, set] = useState<Profile[]>([]),
    [error, fail] = useState(""),
    [notice, tell] = useState("");
  useEffect(() => {
    function back() {
      const n = params();
      submit(n);
      input(n[0]);
      other(n[1]);
      toggle(!!n[1]);
    }
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    set([]);
    Promise.all(names.filter(Boolean).map((n) => load(n, controller.signal)))
      .then((data) => {
        if (!controller.signal.aborted) set(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message);
      });
    return () => controller.abort();
  }, [names]);
  function go(a: string, b: string) {
    const q = new URLSearchParams({ user: a });
    if (b) q.set("compare", b);
    history.pushState(null, "", "?" + q);
    submit([a, b]);
  }
  async function share() {
    const url = new URL(location.href);
    url.searchParams.set("user", names[0]);
    try {
      await navigator.clipboard.writeText(url.href);
      tell("Copied!");
      setTimeout(() => tell(""), 1800);
    } catch {
      window.prompt("Copy this link", url.href);
    }
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <a href="./" className="logo flex items-center gap-2">
            <i>
              <Activity />
            </i>
            GitPulse
          </a>
          <button
            type="button"
            aria-label="Toggle theme"
            className="ml-auto mr-4"
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <a
            className="flex items-center gap-1"
            href="https://github.com/Cesar-Duque/gitpulse"
          >
            Source code <ArrowUpRight />
          </a>
        </div>
      </header>
      <main className="wrap">
        {personal ? (
          <PersonalView
            close={close}
            render={(p) => <Dashboard p={p} personal />}
          />
        ) : (
          <>
            <form
              className="flex items-center gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                go(name.trim(), compare ? second.trim() : "");
              }}
            >
              <label>
                <Search />
                <input
                  required
                  pattern="[a-zA-Z0-9\-]{1,39}"
                  value={name}
                  aria-label="GitHub username"
                  placeholder="GitHub username"
                  onChange={(e) => input(e.target.value)}
                />
              </label>
              {compare && (
                <label>
                  <GitCompareArrows />
                  <input
                    required
                    autoFocus
                    pattern="[a-zA-Z0-9\-]{1,39}"
                    aria-label="Second username"
                    value={second}
                    placeholder="Second username"
                    onChange={(e) => other(e.target.value)}
                  />
                </label>
              )}
              <button className="blue">
                {compare ? "Compare profiles" : "Analyze"}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggle(!compare);
                  if (compare) {
                    other("");
                    input(names[0]);
                    go(names[0], "");
                  }
                }}
              >
                {compare ? (
                  <>
                    <X />
                    Cancel
                  </>
                ) : (
                  <>
                    <GitCompareArrows />
                    Compare
                  </>
                )}
              </button>
              <button type="button" onClick={() => privateMode(true)}>
                <LockKeyhole />
                My repos
              </button>
              <button type="button" onClick={share}>
                <Link2 />
                {notice || "Share"}
              </button>
            </form>
            {error ? (
              <section role="alert">
                {error}
                <button className="mt-3" onClick={() => submit([...names])}>
                  Retry
                </button>
              </section>
            ) : profiles.length ? (
              <div className={profiles.length > 1 ? "pair" : ""}>
                {profiles.map((p, i) => (
                  <Dashboard key={p.user.login + i} p={p} />
                ))}
              </div>
            ) : (
              <section role="status">Loading public GitHub data…</section>
            )}
            <footer>
              GitHub public data · Includes forks and archived repositories ·
              Cached for 5 minutes
            </footer>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
