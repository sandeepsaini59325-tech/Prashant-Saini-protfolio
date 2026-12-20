# Prashant Saini — Personal Portfolio

A React portfolio with a responsive, accessible interface, server-backed AI assistant, and validated contact form.

## Run locally

```sh
npm install
cp .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal. The development server proxies `/api` requests to the Express API on port `3001`.

## Enable the integrations

- Add `OPENAI_API_KEY` to the server environment to enable **Ask Prashant AI**. The key is read only by Express and must never be added to client code.
- Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `CONTACT_TO` to enable contact message delivery. Until configured, the form explicitly reports that the message was not sent.
- Public GitHub profile, repository, and recent-event data is fetched by the Express server from GitHub’s public API. No GitHub token is required or exposed to the browser. Successful data is cached server-side for five minutes; GitHub rate limits, unavailable event data, and stale data are reported explicitly.
- Optional: set `OPENAI_MODEL` and `PORT`.

Copy `.env.example` to `.env` for local setup. Never commit `.env` or share its contents.

## Production

```sh
npm run build
NODE_ENV=production npm start
```

The Express server serves the built frontend and API from the same origin. Configure the environment variables in the deployment platform’s secret manager.

## Updating portfolio content

Edit `src/data/portfolioContent.js` to update verified identity and education details, skill statuses, learning areas, journey stages, startup ideas, build-in-public updates, or repository review notes. Empty update and startup-idea lists are intentional until real content is ready.

The GitHub dashboard labels reviewed repositories as learning, experiment, or incomplete where appropriate. There are currently no featured case studies. Its activity visualization uses GitHub’s limited public events feed; it is **not** a contribution calendar or a contribution count. The AI assistant uses the same verified portfolio content and live public GitHub details when available.

Do not add unverified achievements, experience, project claims, contribution totals, contact details, or dates.
