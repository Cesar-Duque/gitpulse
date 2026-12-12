import { useContext } from "react";
import { Portuguese, message } from "./locale";
import { remaining } from "./metrics";
import { Eye, EyeOff } from "lucide-react";
function SessionClock({ close }: { close: () => void }) {
  const pt = useContext(Portuguese);
  const [seconds, tick] = useState(300);
  useEffect(() => {
    const start = Date.now();
    let last = start;
    function check() {
      const left = remaining(start, last, Date.now());
      if (!left) {
        close();
        return;
      }
      tick(left);
    }
    function active() {
      const now = Date.now();
      if (remaining(start, last, now) > 0) last = now;
      check();
    }
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((name) => window.addEventListener(name, active, true));
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 1000);
    return () => {
      clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, active, true));
      document.removeEventListener("visibilitychange", check);
    };
  }, [close]);
  return (
    <b role="timer" className="timer">
      {pt ? "Encerra em" : "Ends in"} {Math.floor(seconds / 60)}:
      {String(seconds % 60).padStart(2, "0")}
    </b>
  );
}
import { flushSync } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LockKeyhole, X } from "lucide-react";
import { loadPersonal } from "./personal";
import { summarize, type Profile } from "./api";

export function PersonalView({
  close,
  render,
}: {
  close: () => void;
  render: (p: Profile, mask: boolean) => ReactNode;
}) {
  const pt = useContext(Portuguese);
  const [mask, hideNames] = useState(true);
  const [filter, choose] = useState("All");
  const [data, set] = useState<Awaited<ReturnType<typeof loadPersonal>>>();
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const hide = () => flushSync(close);
    window.addEventListener("pagehide", hide);
    window.addEventListener("popstate", close);

    return () => {
      controller.current?.abort();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("popstate", close);
    };
  }, [close]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 my-6">
        <h2>
          <LockKeyhole />
          {pt ? "Sessão privada" : "Private session"}
        </h2>
        {data && <SessionClock close={close} />}
        <button onClick={close}>
          <X />
          {pt ? "Encerrar" : "End session"}
        </button>
      </div>
      {data ? (
        <>
          <section className="mb-5" role="status">
            <h2>
              {data.total - data.privateCount} {pt ? "públicos" : "public"} ·{" "}
              {data.privateCount} {pt ? "privados" : "private"}
            </h2>
            <p>
              {data.privateCount
                ? pt
                  ? "Apenas seus projetos acessíveis com este token."
                  : "Only repositories owned by you and accessible to this token are counted."
                : pt
                  ? "O GitHub não retornou projetos privados para este token."
                  : "GitHub returned no owned private repositories for this token."}
            </p>
            <p>
              {pt
                ? "Sessão de até 15 minutos, encerrada após 5 minutos sem interação. Compartilhamento e exportação desativados."
                : "Session ends after 5 idle minutes or 15 minutes total. Sharing and export are disabled."}
            </p>
          </section>
          {!data.privateCount && (
            <section role="alert" className="mb-4">
              <h2>
                {pt ? "Verifique o acesso de" : "Check access for"} @
                {data.user.login}
              </h2>
              <p>
                {pt ? "Abra os" : "In"}{" "}
                <a
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                  href="https://github.com/settings/personal-access-tokens"
                >
                  {pt ? "ajustes do token" : "token settings"}
                </a>
                {pt
                  ? " e confira o proprietário, os repositórios selecionados e a permissão Metadata de leitura."
                  : " and verify the resource owner, selected repositories and Metadata read access."}
              </p>
              <button
                className="mt-3"
                onClick={() => {
                  choose("All");
                  set(undefined);
                }}
              >
                {pt ? "Usar outro token" : "Try another token"}
              </button>
            </section>
          )}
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
          <h2>
            {pt
              ? "Acesse seus projetos privados"
              : "Include your private repositories"}
          </h2>
          <p className="mt-3">
            {pt
              ? "Use um token de curta duração. Selecione sua conta e os repositórios desejados. Em Add permissions, marque Metadata como Read-only e salve. Confira se a permissão foi mantida."
              : "Choose your account and repositories. Under Add permissions, select Metadata (read-only) and verify it after saving. Use a short-lived token."}
          </p>
          <a
            className="inline-block my-4 underline"
            href="https://github.com/settings/personal-access-tokens/new"
            target="_blank"
            rel="noopener noreferrer"
          >
            {pt
              ? "Criar token de acesso refinado no GitHub"
              : "Create a fine-grained token on GitHub"}{" "}
            ↗
          </a>
          <form
            autoComplete="off"
            className="grid gap-3 my-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const field = e.currentTarget.elements.namedItem(
                "credential",
              ) as HTMLInputElement;
              const token = field.value.trim();
              field.value = "";
              const current = new AbortController();
              controller.current = current;
              wait(true);
              fail("");
              try {
                const result = await loadPersonal(token, current.signal);
                if (!current.signal.aborted) set(result);
              } catch (e) {
                if (!current.signal.aborted)
                  fail(
                    e instanceof TypeError
                      ? "Network error. Check your connection."
                      : (e as Error).message,
                  );
              } finally {
                if (!current.signal.aborted) wait(false);
              }
            }}
          >
            <label>
              <LockKeyhole />
              <input
                name="credential"
                aria-label={
                  pt ? "Token de acesso refinado" : "Fine-grained token"
                }
                type="password"
                autoComplete="new-password"
                placeholder="github_pat_…"
                required
                disabled={busy}
                spellCheck={false}
              />
            </label>
            <button disabled={busy} className="blue">
              {busy
                ? pt
                  ? "Carregando…"
                  : "Loading…"
                : pt
                  ? "Carregar meus projetos"
                  : "Load my repositories"}
            </button>
          </form>
          {error && <p role="alert">{message(error, pt)}</p>}
          <p className="mt-4">
            {pt
              ? "O token vai diretamente ao GitHub e não é salvo pelo GitPulse. Encerre a sessão para limpar os resultados. Para revogar o token, acesse o GitHub."
              : "The token goes directly to GitHub. GitPulse stores no token. End the session to clear results. Revoke the token separately on GitHub."}
          </p>
        </section>
      )}
    </>
  );
}
