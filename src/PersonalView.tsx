import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { Portuguese } from "./locale";
import { remaining } from "./metrics";
import { Eye, EyeOff, LockKeyhole, X } from "lucide-react";
import { loadPersonal, post } from "./personal";
import { summarize, type Profile } from "./api";

export function PersonalView({
  close,
  render,
}: {
  close: () => void;
  render: (p: Profile, mask: boolean) => ReactNode;
}) {
  const pt = useContext(Portuguese);
  const [auth] = useState(() =>
    new URLSearchParams(location.search).get("auth"),
  );
  const [tab] = useState(() =>
    auth === "ok" && /^#[\w-]{43}$/.test(location.hash)
      ? location.hash.slice(1)
      : "",
  );
  const [mask, hideNames] = useState(true);
  const [filter, choose] = useState("All");
  const [data, set] = useState<Awaited<ReturnType<typeof loadPersonal>>>();
  const [error, fail] = useState(
    auth === "denied"
      ? "denied"
      : auth && auth !== "login" && !tab
        ? "failed"
        : "",
  );
  const [busy, wait] = useState(!!tab);
  const [seconds, tick] = useState(300);
  const controller = useRef<AbortController | null>(null);
  const end = useCallback(() => {
    controller.current?.abort();
    if (tab) void post("logout", tab).catch(() => {});
    close();
  }, [close, tab]);
  const refresh = useCallback(async () => {
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    wait(true);
    try {
      const result = await loadPersonal(tab, c.signal);
      if (!c.signal.aborted) {
        set(result);
        tick(remaining(result.start, result.last, Date.now()));
      }
    } catch (e) {
      if (!c.signal.aborted) {
        set(undefined);
        fail((e as Error).message === "401" ? "expired" : "failed");
        void post("logout", tab).catch(() => {});
      }
    } finally {
      if (!c.signal.aborted) wait(false);
    }
  }, [tab]);
  useEffect(() => {
    if (auth) history.replaceState(null, "", location.pathname);
    if (tab) void refresh();
    function hide() {
      flushSync(end);
    }
    window.addEventListener("pagehide", hide);
    window.addEventListener("popstate", end);
    return () => {
      controller.current?.abort();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("popstate", end);
    };
  }, [auth, tab, end, refresh]);
  useEffect(() => {
    if (!data) return;
    let last = data.last;
    let stopped = false;
    function check() {
      const left = remaining(data!.start, last, Date.now());
      if (!left) end();
      else tick(left);
    }
    function active() {
      const now = Date.now();
      if (now - last < 15000 || !remaining(data!.start, last, now)) return;
      last = now;
      void post("activity", tab).catch(() => {
        if (!stopped) end();
      });
    }
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((e) => window.addEventListener(e, active, true));
    const timer = setInterval(check, 1000);
    const poll = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", check);
      events.forEach((e) => window.removeEventListener(e, active, true));
    };
  }, [data, end, refresh, tab]);
  async function login() {
    const c = new AbortController();
    controller.current = c;
    wait(true);
    try {
      const { url } = await post("start", "", c.signal);
      if (new URL(url).origin !== "https://github.com") throw Error();
      if (!c.signal.aborted) location.assign(url);
    } catch {
      fail("failed");
      wait(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 my-6">
        <h2>
          <LockKeyhole />
          {pt ? "Sessão privada" : "Private session"}
        </h2>
        {data && (
          <b role="timer" className="timer">
            {pt ? "Encerra em" : "Ends in"} {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, "0")}
          </b>
        )}
        <button onClick={end}>
          <X />
          {pt ? "Encerrar" : "End session"}
        </button>
      </div>
      {data ? (
        <>
          <section className="mb-5">
            <h2>
              @{data.user.login} · {data.total - data.privateCount}{" "}
              {pt ? "públicos" : "public"} · {data.privateCount}{" "}
              {pt ? "privados" : "private"}
            </h2>
            <p>
              {pt
                ? "Apenas repositórios da sua conta acessíveis ao GitPulse. Para incluir outros privados, instale ou configure o app e atualize a lista."
                : "Only your own accessible repositories count. Install or configure the app and refresh to include more private repositories."}
            </p>
            <div className="my-3 flex flex-wrap items-center gap-4">
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://github.com/apps/" + data.slug + "/installations/new"
                }
              >
                {pt ? "Selecionar repositórios" : "Select repositories"} ↗
              </a>
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href="https://github.com/settings/installations"
              >
                {pt ? "Gerenciar acesso" : "Manage access"} ↗
              </a>
              <button disabled={busy} onClick={refresh}>
                {pt ? "Atualizar" : "Refresh"}
              </button>
            </div>
            <p>
              {pt
                ? "Sessão de até 15 minutos ou 5 minutos sem interação. Compartilhamento e exportação desativados."
                : "Session ends after 5 idle minutes or 15 minutes total. Sharing and export are disabled."}
            </p>
          </section>
          <div className="flex gap-2 flex-wrap mb-6">
            {["All", "Private", "Public"].map((option, i) => (
              <button
                key={option}
                aria-pressed={filter === option}
                className={filter === option ? "blue" : ""}
                onClick={() => choose(option)}
              >
                {pt ? ["Todos", "Privados", "Públicos"][i] : option} (
                {
                  [
                    data.total,
                    data.privateCount,
                    data.total - data.privateCount,
                  ][i]
                }
                )
              </button>
            ))}
            <button
              className="ml-auto"
              aria-pressed={mask}
              onClick={() => hideNames(!mask)}
            >
              {mask ? <Eye /> : <EyeOff />}
              {pt
                ? mask
                  ? "Mostrar nomes privados"
                  : "Ocultar nomes privados"
                : mask
                  ? "Show private names"
                  : "Hide private names"}
            </button>
          </div>
          {render(
            filter === "All"
              ? data
              : {
                  user: data.user,
                  ...summarize(
                    data.ranked.filter(
                      (r) => r.private === (filter === "Private"),
                    ),
                  ),
                },
            mask,
          )}
        </>
      ) : (
        <section className="max-w-2xl mx-auto my-10">
          <h2>{pt ? "Meus projetos" : "My repositories"}</h2>
          <p className="my-3">
            {pt
              ? "Entre com o GitHub e escolha quais repositórios privados incluir. O GitPulse precisa apenas da leitura de metadados. Os nomes privados começam ocultos."
              : "Sign in with GitHub and choose which private repositories to include. GitPulse needs read-only metadata. Private names start hidden."}
          </p>
          {error && (
            <p role="alert" className="mb-3">
              {error === "denied"
                ? pt
                  ? "Autorização cancelada."
                  : "Authorization cancelled."
                : error === "expired"
                  ? pt
                    ? "A sessão expirou ou o acesso foi revogado."
                    : "Session expired or access revoked."
                  : pt
                    ? "Não foi possível conectar ao GitHub. Tente novamente mais tarde."
                    : "Could not connect to GitHub. Try again later."}
            </p>
          )}
          {location.hostname.endsWith(".github.io") ? (
            <p>
              {pt
                ? "Login indisponível no momento."
                : "Login currently unavailable."}
            </p>
          ) : (
            <button className="blue" disabled={busy} onClick={login}>
              {busy
                ? pt
                  ? "Conectando…"
                  : "Connecting…"
                : pt
                  ? "Entrar com GitHub"
                  : "Sign in with GitHub"}
            </button>
          )}
          <p className="mt-4">
            {pt
              ? "A sessão termina em até 15 minutos."
              : "Sessions last up to 15 minutes."}{" "}
            <a
              className="underline"
              target="_blank"
              rel="noreferrer"
              href="https://github.com/settings/apps/authorizations"
            >
              {pt ? "Revisar autorizações" : "Review authorizations"} ↗
            </a>
          </p>
        </section>
      )}
    </>
  );
}
