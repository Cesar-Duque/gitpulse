const api = "https://api.github.com";
const timeout = () => AbortSignal.timeout(12000);
export function github(config, request = fetch) {
  const { clientId, clientSecret, origin } = config;
  const callback = origin + "/oauth/callback";
  return {
    authorize(state, challenge) {
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: callback,
        state,
        code_challenge: challenge,
        code_challenge_method: "S256",
      });
      return "https://github.com/login/oauth/authorize?" + params;
    },
    async exchange(code, verifier) {
      const response = await request(
        "https://github.com/login/oauth/access_token",
        {
          method: "POST",
          redirect: "error",
          signal: timeout(),
          headers: { Accept: "application/json" },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: callback,
            code,
            code_verifier: verifier,
          }),
        },
      );
      if (!response.ok) throw Error("exchange");
      const result = await response.json();
      if (!result.access_token || result.token_type?.toLowerCase() !== "bearer")
        throw Error("denied");
      return result.access_token;
    },
    async profile(token) {
      async function get(path) {
        const res = await request(api + path, {
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: "Bearer " + token,
            "User-Agent": "GitPulse",
          },
          redirect: "error",
          signal: timeout(),
        });
        if (!res.ok) throw Error(res.status === 401 ? "revoked" : "github");
        return res.json();
      }
      const {
        id,
        login,
        name,
        bio,
        followers,
        avatar_url,
        html_url,
        created_at,
      } = await get("/user");
      const repos = [];
      for (let page = 1; ; page++) {
        const items = await get(
          "/user/repos?affiliation=owner&visibility=all&per_page=100&page=" +
            page,
        );
        for (const item of items) {
          if (!id || item.owner?.id !== id) continue;
          const {
            name,
            private: restricted,
            language,
            stargazers_count,
            forks_count,
            created_at,
            html_url,
            fork,
            archived,
          } = item;
          repos.push({
            name,
            private: restricted,
            language,
            stargazers_count,
            forks_count,
            created_at,
            html_url,
            fork,
            archived,
          });
        }
        if (items.length < 100) break;
        if (page >= 100) throw Error("too_many");
      }
      return {
        user: { login, name, bio, followers, avatar_url, html_url, created_at },
        repos,
      };
    },
    async revoke(token) {
      const response = await request(
        api + "/applications/" + encodeURIComponent(clientId) + "/token",
        {
          method: "DELETE",
          redirect: "error",
          signal: timeout(),
          headers: {
            Authorization:
              "Basic " +
              Buffer.from(clientId + ":" + clientSecret).toString("base64"),
            "User-Agent": "GitPulse",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ access_token: token }),
        },
      );
      return response.ok || response.status === 404;
    },
  };
}
