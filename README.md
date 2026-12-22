# rapidquiz-frontend

Web client of Rapid Quiz: Vue 3, TypeScript, Vite, Pinia, Tailwind CSS. The rules, the clock and
the score live in the API (`rapidquiz-backend`); this app only shows questions and sends choices.

## Development

Needs Node.js 22.12+ and the API running at `http://localhost:8000` with seeded questions.

```sh
npm install
npm run dev        # http://localhost:5173 (fixed: the API's CORS list allows this origin)
```

Set `VITE_API_URL` in `.env` to use another API address. `npm run build` requires it.

## Checks

```sh
npm run lint
npm run format:check
npm run typecheck
npm test           # unit tests, API mocked
npm run test:e2e   # full games in a browser against the running API
```

End-to-end tests use Playwright's Chromium (`npx playwright install chromium`), or an installed
browser with `PW_CHANNEL=chrome`. They save scores to the API's database.

## Structure

- `src/api`: typed client; one retry on network failure, `ApiError` / `NetworkError`
- `src/stores/game.ts`: the active game, kept in `sessionStorage` so a reload resumes it
- `src/router/guard.ts`: keeps the player on the server's current question
- `src/pages`, `src/components`: screens and their parts
- `src/styles/main.css`: colour and font tokens
