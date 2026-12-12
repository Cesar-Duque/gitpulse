import { useContext } from "react";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  CodeXml,
  CalendarDays,
  Star,
} from "lucide-react";
import { Portuguese } from "./locale";
import { initial } from "./metrics";
import type { Repo, Profile } from "./api";
export function Filters({
  repos,
  f,
  change,
  mask,
}: {
  repos: Repo[];
  f: typeof initial;
  change: (value: typeof initial) => void;
  mask: boolean;
}) {
  const pt = useContext(Portuguese);
  const years = [...new Set(repos.map((r) => r.created_at.slice(0, 4)))]
    .sort()
    .reverse();
  const languages = [...new Set(repos.map((r) => r.language || "-"))].sort();
  function select(
    key: keyof typeof initial,
    title: string,
    choices: string[][],
  ) {
    return (
      <select
        aria-label={title}
        value={f[key]}
        onChange={(e) => change({ ...f, [key]: e.target.value })}
      >
        <option value="">{title}</option>
        {choices.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div className="filters">
      <SlidersHorizontal size={18} />
      <label>
        <Search />
        <input
          type="search"
          autoComplete="off"
          value={f.name}
          aria-label={pt ? "Buscar repositório" : "Find repository"}
          placeholder={
            mask
              ? pt
                ? "Buscar só públicos"
                : "Search public only"
              : pt
                ? "Buscar repositório"
                : "Find repository"
          }
          onChange={(e) => change({ ...f, name: e.target.value })}
        />
      </label>
      {select(
        "language",
        pt ? "Linguagem" : "Language",
        languages.map((l) => [
          l,
          l === "-" ? (pt ? "Sem linguagem" : "Unclassified") : l,
        ]),
      )}
      {select(
        "year",
        pt ? "Ano" : "Year",
        years.map((y) => [y, y]),
      )}
      {select("fork", pt ? "Origem" : "Source", [
        ["no", pt ? "Originais" : "Originals"],
        ["yes", pt ? "Só forks" : "Forks only"],
      ])}
      {select("archived", pt ? "Estado" : "Status", [
        ["no", pt ? "Ativos" : "Active"],
        ["yes", pt ? "Arquivados" : "Archived"],
      ])}
      <button
        title={pt ? "Limpar filtros" : "Clear filters"}
        aria-label={pt ? "Limpar filtros" : "Clear filters"}
        onClick={() => change(initial)}
      >
        <RotateCcw />
      </button>
    </div>
  );
}
export function Insights({ p }: { p: Profile }) {
  const pt = useContext(Portuguese);
  const peak = [...p.history].sort((a, b) => b.repos - a.repos)[0];
  const best = p.ranked[0],
    lang = p.languages[0];
  if (!best) return null;
  return (
    <div className="insights">
      {(
        [
          [
            CodeXml,
            pt ? "Linguagem em destaque" : "Leading language",
            lang ? lang.name + " · " + lang.value : "—",
          ],
          [
            CalendarDays,
            pt ? "Mais criações" : "Peak creation year",
            peak?.year +
              " · " +
              peak?.repos +
              " " +
              (pt ? "projetos" : "projects"),
          ],
          [
            Star,
            pt ? "Mais estrelas" : "Most stars",
            best.stargazers_count
              ? best.name + " · " + best.stargazers_count
              : "—",
          ],
        ] as const
      ).map(([Icon, label, value]) => (
        <div key={label}>
          <Icon size={18} />
          <div>
            {label}
            <b>{value}</b>
          </div>
        </div>
      ))}
    </div>
  );
}
