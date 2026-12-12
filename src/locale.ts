import { createContext } from "react";
export const Portuguese = createContext(true);
export function pref(key: string, fallback: boolean) {
  try {
    return (localStorage.getItem("gp-" + key) ?? String(fallback)) === "true";
  } catch {
    return fallback;
  }
}
export function remember(key: string, value: boolean) {
  try {
    localStorage.setItem("gp-" + key, String(value));
  } catch {
    /* Preferences are optional. */
  }
}
export function message(error: string, pt: boolean) {
  if (!pt) return error;
  if (error.startsWith("Profile not"))
    return "Perfil não encontrado. Confira o usuário.";
  if (error.startsWith("GitHub request"))
    return (
      "Limite de consultas atingido. Tente novamente " +
      (error.includes("after ")
        ? "após " + error.split("after ")[1]
        : "mais tarde.")
    );
  if (error.startsWith("Enter a"))
    return "Informe o usuário sem o endereço do GitHub.";
  if (error.startsWith("Use a fine"))
    return "Use um token de acesso refinado com prefixo github_pat_.";
  if (error.startsWith("Token rejected"))
    return "Token recusado. Verifique a validade.";
  if (error.startsWith("GitHub denied"))
    return "Acesso negado. Verifique as permissões ou aguarde a renovação do limite de consultas.";
  return "Não foi possível carregar os dados. Verifique a conexão e tente novamente.";
}
