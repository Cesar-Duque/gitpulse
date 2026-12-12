import { useContext, useState, useEffect } from "react";
import { Portuguese } from "./locale";
import type { Profile } from "./api";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
export function Counter({ value }: { value: number }) {
  const pt = useContext(Portuguese);
  const [n, set] = useState(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    function step(time: number) {
      const t = Math.max(0, Math.min(1, (time - start) / 420));
      set(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <strong aria-label={String(value)}>
      {n.toLocaleString(pt ? "pt-BR" : "en-US")}
    </strong>
  );
}
export function Compare({ a, b }: { a: Profile; b: Profile }) {
  const pt = useContext(Portuguese);
  const years = [
    ...new Set([...a.history, ...b.history].map((r) => r.year)),
  ].sort();
  const series = years.map((year) => ({
    year,
    left: a.history.find((r) => r.year === year)?.repos || 0,
    right: b.history.find((r) => r.year === year)?.repos || 0,
  }));
  return (
    <section className="mb-6">
      <h2>{pt ? "Comparação geral" : "Profile comparison"}</h2>
      <p>
        {pt
          ? "Criações por ano antes dos filtros. Variação do segundo perfil em relação ao primeiro."
          : "Annual repository creation before filters. Changes compare the second profile with the first."}
      </p>
      <div className="flex flex-wrap gap-4 my-3">
        <b>● {a.user.login}</b>
        <b style={{ color: "var(--teal)" }}>● {b.user.login}</b>
      </div>
      {series.length > 0 && (
        <div style={{ height: 160 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ left: -20, right: 16, top: 10 }}>
              <XAxis dataKey="year" tickLine={false} />
              <YAxis allowDecimals={false} tickLine={false} />
              <Tooltip />
              <Area
                dataKey="left"
                name={a.user.login}
                stroke="var(--blue)"
                fill="#4561ed"
                fillOpacity={0.09}
                strokeWidth={2}
                dot
                isAnimationActive={false}
              />
              <Area
                dataKey="right"
                name={b.user.login}
                stroke="var(--teal)"
                fill="#1cb598"
                fillOpacity={0.09}
                strokeWidth={2}
                dot
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        {(
          [
            [pt ? "Repositórios" : "Repositories", a.total, b.total],
            [pt ? "Estrelas" : "Stars", a.stars, b.stars],
            ["Forks", a.forks, b.forks],
            [
              pt ? "Seguidores" : "Followers",
              a.user.followers,
              b.user.followers,
            ],
          ] as const
        ).map(([label, x, y]) => (
          <div key={label}>
            {label}
            <div>
              {x} → {y}{" "}
              <b>
                {x
                  ? ((y - x) / x).toLocaleString(pt ? "pt-BR" : "en-US", {
                      style: "percent",
                      signDisplay: "exceptZero",
                      maximumFractionDigits: 1,
                    })
                  : "—"}
              </b>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
