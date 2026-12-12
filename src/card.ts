import { colors, type Profile } from "./api";
export function download(p: Profile, pt = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#101b42";
  c.fillRect(0, 0, 1200, 630);
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = "white",
    max = 1050,
  ) {
    c.fillStyle = color;
    c.font = "600 " + size + "px Segoe UI, sans-serif";
    c.fillText(value, x, y, max);
  }
  text("GitPulse", 70, 85, 36, "#92aeff");
  text(
    pt ? "PERFIL PÚBLICO GITHUB" : "PUBLIC GITHUB PROFILE",
    825,
    80,
    22,
    "#b9c9ef",
  );
  text(p.user.name || p.user.login, 70, 205, 64);
  text("@" + p.user.login, 70, 265, 33, "#92aeff");
  [p.total, p.stars, p.forks, p.user.followers].forEach((n, i) => {
    text(n.toLocaleString(), 70 + i * 272, 395, 55, "white", 238);
    text(
      (pt
        ? ["Repositórios", "Estrelas", "Forks", "Seguidores"]
        : ["Repositories", "Stars", "Forks", "Followers"])[i],
      70 + i * 272,
      443,
      26,
      "#c4d1fa",
    );
  });
  let x = 70;
  const total = p.languages.reduce((s, a) => s + a.value, 0);
  p.languages.forEach((a, i) => {
    const w = (1060 * a.value) / total;
    c.fillStyle = colors[i];
    c.fillRect(x, 510, w, 16);
    x += w;
  });
  text(
    p.languages
      .map((a) => (pt && a.name === "Other" ? "Outras" : a.name))
      .join("   ·   ") || "github.com/" + p.user.login,
    70,
    580,
    26,
    "#dce6ff",
  );
  const a = document.createElement("a");
  a.download = p.user.login + "-gitpulse.png";
  a.href = canvas.toDataURL();
  a.click();
}
