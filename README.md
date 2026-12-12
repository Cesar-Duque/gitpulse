# GitPulse 2.0

[![Test and deploy](https://github.com/Cesar-Duque/gitpulse/actions/workflows/pages.yml/badge.svg)](https://github.com/Cesar-Duque/gitpulse/actions/workflows/pages.yml) · [![CodeQL](https://github.com/Cesar-Duque/gitpulse/actions/workflows/codeql.yml/badge.svg)](https://github.com/Cesar-Duque/gitpulse/actions/workflows/codeql.yml) · [MIT License](LICENSE)

Explore a public GitHub profile, compare two developers and download a 1200 × 630 PNG summary.

**[Open GitPulse](https://cesar-duque.github.io/gitpulse/)** · [Example comparison](https://cesar-duque.github.io/gitpulse/?user=Cesar-Duque&compare=octocat) · [Mobile layout](docs/mobile.png)

![GitPulse dashboard showing repository history and language distribution](docs/dashboard.png)

## Em português

Abra o [GitPulse](https://cesar-duque.github.io/gitpulse/) e use o botão **EN** para mudar para português. Pesquise um perfil, filtre os projetos ou compare duas contas. Em **Meus projetos**, os nomes privados começam ocultos. A sessão termina após cinco minutos sem interação ou 15 minutos no total.

## Using the dashboard

Enter a GitHub username and select **Analyze**. Choose **Compare** to add a second username. **Share** copies a link to the public profiles without your filters. The app stores only your language and theme preferences in local storage.

- Search by repository name and filter by primary language, creation year, fork status and archive status. Sort by stars, forks, name or newest first.
- Filters update repository stats, charts, highlights and the exported PNG. Follower counts always reflect the account. Toggle Annual / Cumulative to change the timeline.
- The [comparison overview](docs/compare.png) uses unfiltered profiles. Percentages show the second account relative to the first. A dash indicates a zero baseline.

## My repos — private session

1. Select **My repos** and **Sign in with GitHub** on the hosted service. Verify the app name and requested permissions on GitHub.
2. Use **Select repositories** to install the GitHub App on your personal account. Grant read-only metadata access to the repositories you want included. For an existing installation, use **Manage access**.
3. Return to the dashboard and select **Refresh**. Totals cover accessible repositories you own. Private names and links start hidden, but the browser receives metadata including names. Sharing, comparison and export are disabled in this view.

The service processes metadata in memory. It uses OAuth state, PKCE and an HttpOnly, Secure, SameSite=Lax cookie over HTTPS. A separate tab identifier prevents a stale tab from fetching another session. GitHub tokens stay on the server. The browser checks access every minute while the dashboard is open. End the session explicitly when done. The server expires sessions after five idle minutes or 15 minutes total and attempts to revoke the token on logout or expiry. A restart clears memory and can interrupt revocation. To withdraw access, [review GitHub authorizations](https://github.com/settings/apps/authorizations) and [manage installations](https://github.com/settings/installations). Older personal tokens must be [revoked separately](https://github.com/settings/personal-access-tokens).

## Hosting OAuth

- Deploy one Node 24 instance with `render.yaml` or a free Render web service. Build with `npm ci --include=dev && npm run build` and start with `npm start`. The app uses `RENDER_EXTERNAL_URL` or an explicit `APP_ORIGIN` without a trailing slash. Local development defaults to `http://127.0.0.1:5192`. Sessions do not survive service restarts.
- Register a public GitHub App with the service URL as homepage and `/oauth/callback` on that origin as callback. Keep user token expiration enabled. Disable webhooks and authorization during installation. Request only repository Metadata read access.
- Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `GITHUB_APP_SLUG` in the server environment. Keep secrets out of Vite variables, source control and logs. Check `/health` for configuration presence, then verify an actual login at `/gitpulse/`.
- After testing, set the GitHub Actions repository variable `GITPULSE_AUTH_ORIGIN` to the verified HTTPS origin and rebuild Pages. Pages handles public searches and links to the service. The hosted frontend calls its own backend.

## Reading the charts

- The dashboard includes public repositories owned by the account, including forks and archives. It sums their stars and forks. Rankings sort by stars, then forks.
- The timeline groups currently public repositories by creation year. It does not measure commits or deleted projects.
- Each repository with a primary language contributes one vote. The chart groups smaller categories into Other when there are more than six languages.

In public mode GitPulse requests public data directly from the GitHub REST API without a token. Each profile requires a user request and one request per page of up to 100 repositories, plus an empty page for exact multiples. Results stay in memory for five minutes. GitHub may temporarily limit requests from shared networks.

## Development

Use Node.js 24 and npm.

```sh
git clone https://github.com/Cesar-Duque/gitpulse.git
cd gitpulse
npm ci
npm run dev
```

Run `npm test` for frontend and Node integration tests and `npm run build` for type checking and production assets. Use `npm run preview` to inspect the build.

React and TypeScript power the dashboard. Recharts renders the graphs, Framer Motion handles transitions and Tailwind CSS supports the responsive layout. Canvas generates the PNG locally.

Dependabot checks npm and GitHub Actions weekly. CodeQL scans JavaScript and TypeScript on main pushes, pull requests and a weekly schedule. GitHub Actions checks pull requests and publishes successful main builds to GitHub Pages. Change the base path in vite.config.ts if deploying under a different repository name.
