import { Compare, Counter } from "./Compare";
import { Portuguese, pref, remember, message } from "./locale";
import { initial, filterRepos, order, timeline } from "./metrics";
import { Filters, Insights } from "./Explore";
import { useContext, useId, useMemo } from "react";
import { summarize } from "./api";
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
  p: source,
  mask = false,
  personal = false,
}: {
  p: Profile;
  personal?: boolean;
  mask?: boolean;
}) {
  const pt = useContext(Portuguese);
  const [f, change] = useState(initial);
  const [cumulative, accumulate] = useState(false);
  const p = useMemo(() => {
    const filtered = filterRepos(source.ranked, f, mask);
    const repos = filtered.map((r, i) =>
      mask && r.private
        ? { ...r, name: (pt ? "Privado " : "Private ") + (i + 1), html_url: "" }
        : r,
    );
    return { user: source.user, ...summarize(repos) };
  }, [source, f, mask, pt]);
  const { user: u, history } = p;
  const languages = p.languages.map((l) =>
    pt && l.name === "Other" ? { ...l, name: "Outras" } : l,
  );
  const ranked = order(p.ranked, f.sort);
  const [all, expand] = useState(personal);
  const known = languages.reduce((n, x) => n + x.value, 0);
  const gradient = "gradient-" + useId().replace(/[^a-z0-9]/gi, "");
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
              <CalendarDays size={15} /> {pt ? "Desde" : "Joined"}{" "}
              {u.created_at.slice(0, 4)}
            </span>
          </div>
          {u.bio && <p>{u.bio}</p>}
        </div>
        {!personal && (
          <button className="ml-auto" onClick={() => download(p, pt)}>
            <Download />
            {pt ? "Exportar PNG" : "Export PNG"}
          </button>
        )}
      </div>
      <Filters f={f} change={change} repos={source.ranked} mask={mask} />
      <div className="stats grid grid-cols-2 sm:grid-cols-4">
        {(
          [
            [pt ? "Repositórios" : "Repositories", p.total, BookMarked],
            [pt ? "Estrelas" : "Total stars", p.stars, Star],
            [pt ? "Forks" : "Total forks", p.forks, GitFork],
            [pt ? "Seguidores" : "Followers", u.followers, Users],
          ] as const
        ).map(([label, n, Icon]) => (
          <section key={label}>
            <i>
              <Icon />
            </i>
            <div>
              {label}
              <Counter value={n} />
            </div>
          </section>
        ))}
      </div>
      <div className="charts grid">
        <section>
          <h2>
            <ChartNoAxesCombined />
            {pt ? "Evolução dos projetos" : "Repository growth"}
          </h2>
          <button
            className="trend"
            aria-pressed={cumulative}
            onClick={() => accumulate(!cumulative)}
          >
            {cumulative
              ? pt
                ? "Acumulado"
                : "Cumulative"
              : pt
                ? "Por ano"
                : "Annual"}{" "}
            ↕
          </button>
          <p>
            {cumulative
              ? pt
                ? "Total acumulado por ano de criação"
                : "Running total by creation year"
              : pt
                ? "Repositórios criados em cada ano"
                : "Repositories by creation year"}
          </p>
          <div className="chart">
            {history.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timeline(history)}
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
                    dataKey={cumulative ? "total" : "repos"}
                    name={pt ? "Repositórios" : "Repositories"}
                    stroke={colors[0]}
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: "white" }}
                    fill={"url(#" + gradient + ")"}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p>
                {pt
                  ? "Nenhum repositório encontrado."
                  : "No repositories found."}
              </p>
            )}
          </div>
        </section>
        <section>
          <h2>
            <CodeXml />
            {pt ? "Linguagens" : "Languages"}
          </h2>
          <p>
            {pt
              ? "Repositórios com linguagem identificada"
              : "Repositories with a primary language"}{" "}
            · {known}
          </p>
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
                  <strong>{p.count}</strong>
                  {pt ? "Linguagens" : "Languages"}
                </div>
              </div>
              <div className="grow">
                {languages.map((l, i) => (
                  <div
                    title={l.value + (pt ? " repositórios" : " repositories")}
                    key={l.name}
                    className="legend flex items-center gap-2"
                  >
                    <em style={{ background: colors[i] }} />
                    {l.name}
                    <span className="ml-auto">
                      {(l.value / known).toLocaleString(
                        pt ? "pt-BR" : "en-US",
                        { style: "percent", maximumFractionDigits: 1 },
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p>{pt ? "Sem dados de linguagem." : "No language data."}</p>
          )}
        </section>
      </div>
      <Insights p={p} />
      <section>
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <h2>
            <Star />
            {pt ? "Repositórios" : "Repositories"} · {p.total}
          </h2>
          <select
            aria-label={pt ? "Ordenar" : "Sort"}
            value={f.sort}
            onChange={(e) => change({ ...f, sort: e.target.value })}
          >
            <option value="stars">{pt ? "Mais estrelas" : "Most stars"}</option>
            <option value="new">{pt ? "Mais recentes" : "Newest"}</option>
            <option value="name">{pt ? "Nome" : "Name"}</option>
            <option value="forks">{pt ? "Mais forks" : "Most forks"}</option>
          </select>
          {ranked.length > 5 && (
            <button className="plain" onClick={() => expand(!all)}>
              {all
                ? pt
                  ? "Ver menos"
                  : "Show less"
                : (pt ? "Ver todos (" : "View all (") + p.total + ")"}
            </button>
          )}
        </div>
        {(all ? ranked : ranked.slice(0, 5)).map((r, i) => (
          <a key={i} className="row" href={r.html_url || undefined}>
            <small>{i + 1}</small>
            <b>
              {r.name}{" "}
              {r.private && (
                <small className="block">{pt ? "Privado" : "Private"}</small>
              )}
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
            {r.html_url ? <ArrowUpRight /> : <LockKeyhole />}
          </a>
        ))}
        {!p.total && (
          <p>
            {pt ? "Nenhum repositório encontrado." : "No repositories found."}
          </p>
        )}
      </section>
    </motion.div>
  );
}
function params() {
  const q = new URLSearchParams(location.search);
  return [q.get("user") || "Cesar-Duque", q.get("compare") || ""];
}
const host = import.meta.env.VITE_AUTH_ORIGIN;
const remoteLogin =
  host &&
  new URL(host).protocol === "https:" &&
  new URL(host).origin !== location.origin
    ? new URL("/gitpulse/?auth=login", new URL(host).origin)
    : null;

function App() {
  const [pt, setPT] = useState(() =>
    pref("pt", navigator.language.startsWith("pt")),
  );
  useEffect(() => {
    remember("pt", pt);
    document.documentElement.lang = pt ? "pt-BR" : "en";
    document.title = pt
      ? "GitPulse · Análise do GitHub"
      : "GitPulse · GitHub analytics";
  }, [pt]);
  const [personal, privateMode] = useState(() =>
    new URLSearchParams(location.search).has("auth"),
  );
  const close = useCallback(() => privateMode(false), []);
  const [dark, theme] = useState(() =>
    pref("dark", window.matchMedia("(prefers-color-scheme: dark)").matches),
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    remember("dark", dark);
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
    const url = new URL(location.pathname, location.origin);
    if (names[1]) url.searchParams.set("compare", names[1]);
    url.searchParams.set("user", names[0]);
    try {
      await navigator.clipboard.writeText(url.href);
      tell(pt ? "Copiado!" : "Copied!");
      setTimeout(() => tell(""), 1800);
    } catch {
      window.prompt(pt ? "Copie o link" : "Copy this link", url.href);
    }
  }
  return (
    <Portuguese.Provider value={pt}>
      <header>
        <div className="wrap flex items-center justify-between">
          <a href="./" className="logo flex items-center gap-2">
            <i>
              <Activity />
            </i>
            GitPulse
          </a>
          <button
            className="ml-auto mr-2"
            onClick={() => setPT(!pt)}
            aria-label="Language / Idioma"
          >
            {pt ? "PT-BR" : "EN"}
          </button>
          <button
            type="button"
            aria-label={pt ? "Alternar tema" : "Toggle theme"}
            className="mr-4"
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <a
            className="flex items-center gap-1"
            href="https://github.com/Cesar-Duque/gitpulse"
          >
            GitHub <ArrowUpRight />
          </a>
        </div>
      </header>
      <main className="wrap">
        {personal ? (
          <PersonalView
            close={close}
            render={(p, mask) => (
              <Dashboard key={String(mask)} p={p} mask={mask} personal />
            )}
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
                  aria-label={pt ? "Usuário do GitHub" : "GitHub username"}
                  placeholder={pt ? "Usuário do GitHub" : "GitHub username"}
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
                    aria-label={pt ? "Segundo usuário" : "Second username"}
                    value={second}
                    placeholder={pt ? "Segundo usuário" : "Second username"}
                    onChange={(e) => other(e.target.value)}
                  />
                </label>
              )}
              <button className="blue">
                {compare
                  ? pt
                    ? "Comparar perfis"
                    : "Compare profiles"
                  : pt
                    ? "Analisar"
                    : "Analyze"}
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
                    {pt ? "Cancelar" : "Cancel"}
                  </>
                ) : (
                  <>
                    <GitCompareArrows />
                    {pt ? "Comparar" : "Compare"}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (remoteLogin) location.assign(remoteLogin);
                  else privateMode(true);
                }}
              >
                <LockKeyhole />
                {pt ? "Meus projetos" : "My repos"}
              </button>
              <button type="button" onClick={share}>
                <Link2 />
                {notice || (pt ? "Compartilhar" : "Share")}
              </button>
            </form>
            {error ? (
              <section role="alert">
                {message(error, pt)}
                <button className="mt-3" onClick={() => submit([...names])}>
                  {pt ? "Tentar novamente" : "Retry"}
                </button>
              </section>
            ) : profiles.length ? (
              <>
                {profiles.length === 2 && (
                  <Compare a={profiles[0]} b={profiles[1]} />
                )}
                <div className={profiles.length > 1 ? "pair" : ""}>
                  {profiles.map((p, i) => (
                    <Dashboard key={p.user.login + i} p={p} />
                  ))}
                </div>
              </>
            ) : (
              <section role="status" className="skeleton">
                {pt
                  ? "Carregando dados públicos…"
                  : "Loading public GitHub data…"}
              </section>
            )}
            <footer>
              {pt
                ? "GitHub · Dados públicos atualizados a cada nova consulta após 5 minutos"
                : "GitHub · Public results cached for 5 minutes"}
            </footer>
          </>
        )}
      </main>
    </Portuguese.Provider>
  );
}
if (remoteLogin && new URLSearchParams(location.search).get("auth") === "login")
  location.replace(remoteLogin);
else
  createRoot(document.getElementById("root")!).render(
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>,
  );
