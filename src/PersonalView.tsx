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
  render: (p: Profile) => ReactNode;
}) {
  const [filter, choose] = useState("All");
  const [data, set] = useState<Awaited<ReturnType<typeof loadPersonal>>>();
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const hide = () => flushSync(close);
    window.addEventListener("pagehide", hide);
    window.addEventListener("popstate", close);
    const timer = setTimeout(close, 15 * 60 * 1000);
    return () => {
      clearTimeout(timer);
      controller.current?.abort();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("popstate", close);
    };
  }, [close]);
  return (
    <>
      <div className="flex items-center justify-between gap-2 my-6">
        <h2>
          <LockKeyhole />
          Private session
        </h2>
        <button onClick={close}>
          <X />
          End session
        </button>
      </div>
      {data ? (
        <>
          <section className="mb-5" role="status">
            <h2>
              {data.total - data.privateCount} public · {data.privateCount}{" "}
              private
            </h2>
            <p>
              {data.privateCount
                ? "Only repositories owned by you and accessible to this token are counted."
                : "GitHub returned no owned private repositories for this token."}
            </p>
            <p>
              Sharing, comparison and PNG export are disabled. This view closes
              after 15 minutes.
            </p>
          </section>
          {!data.privateCount && (
            <section role="alert" className="mb-4">
              <h2>Check access for @{data.user.login}</h2>
              <p>
                In{" "}
                <a
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                  href="https://github.com/settings/personal-access-tokens"
                >
                  token settings
                </a>
                , verify Resource owner is {data.user.login}, Repository access
                includes private repositories and Metadata has read access.
                Organization and collaborator repositories are excluded.
              </p>
              <button
                className="mt-3"
                onClick={() => {
                  choose("All");
                  set(undefined);
                }}
              >
                Try another token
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
                {option} (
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
          )}
        </>
      ) : (
        <section className="max-w-2xl mx-auto my-10">
          <h2>Include your private repositories</h2>
          <p className="mt-3">
            Use a short-lived fine-grained token. Choose your personal account,
            select the repositories to include and keep only Metadata
            (read-only). Leave account permissions empty.
          </p>
          <a
            className="inline-block my-4 underline"
            href="https://github.com/settings/personal-access-tokens/new"
            target="_blank"
            rel="noopener noreferrer"
          >
            Create a fine-grained token on GitHub ↗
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
                aria-label="Fine-grained token"
                type="password"
                autoComplete="new-password"
                placeholder="github_pat_…"
                required
                disabled={busy}
                spellCheck={false}
              />
            </label>
            <button disabled={busy} className="blue">
              {busy ? "Loading…" : "Load my repositories"}
            </button>
          </form>
          {error && <p role="alert">{error}</p>}
          <p className="mt-4">
            The token goes directly to GitHub for this request and its pages.
            GitPulse stores no token. Results stay in this tab for up to 15
            minutes. Ending the session clears the view. Revoke the token
            separately on GitHub.
          </p>
        </section>
      )}
    </>
  );
}
