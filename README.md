# GitPulse

[![Test and deploy](https://github.com/Cesar-Duque/gitpulse/actions/workflows/pages.yml/badge.svg)](https://github.com/Cesar-Duque/gitpulse/actions/workflows/pages.yml) · [MIT License](LICENSE)

Explore a public GitHub profile, compare two developers and download a 1200 × 630 PNG summary.

**[Open GitPulse](https://cesar-duque.github.io/gitpulse/)** · [Example comparison](https://cesar-duque.github.io/gitpulse/?user=Cesar-Duque&compare=octocat) · [Mobile layout](docs/mobile.png)

![GitPulse dashboard showing repository history and language distribution](docs/dashboard.png)

## Using the dashboard

Enter a GitHub username and select **Analyze**. Choose **Compare** to add a second username. **Share** copies a link to the current results. Use the sun or moon button to switch themes.

## My repos — private session

1. Select **My repos** and open the [fine-grained token settings](https://github.com/settings/personal-access-tokens/new).
2. Choose your personal account, a short expiration and selected repositories. Keep only **Metadata (read-only)**. No account permissions are needed.
3. Enter the token directly in GitPulse and select **Load my repositories**. Never send a token in chat, an issue or a URL.

The browser requests the authenticated account and its owned repositories directly from GitHub. Private totals depend on token access. GitPulse does not save the token or cache private results. Share, compare and PNG export are unavailable in this view. End the session or reload to clear it. The view expires after 15 minutes. [Revoke the token on GitHub](https://github.com/settings/personal-access-tokens) if you no longer need it.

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

Run `npm test` for the Vitest suite and `npm run build` for type checking and production assets. Use `npm run preview` to inspect the build.

React and TypeScript power the dashboard. Recharts renders the graphs, Framer Motion handles transitions and Tailwind CSS supports the responsive layout. Canvas generates the PNG locally.

GitHub Actions checks pull requests and publishes successful main builds to GitHub Pages. Change the base path in vite.config.ts if deploying under a different repository name.
