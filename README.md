# TCI AI frontend

Angular 21 with PrimeNG Aura and NgRx Store. Light mode uses white surfaces
with yellow accents. Dark mode uses near-black surfaces with yellow accents.

## Start on your Mac

Use Node.js 22.12+ or Node.js 24. Start the TCI FastAPI backend on
`http://127.0.0.1:8000`, then run:

```sh
npm ci
npm start
```

Open [TCI AI Workspace](http://127.0.0.1:4200). The Angular dev server proxies
`/api/` to FastAPI. Sign in with an account created by the backend CLI.

The workspace supports knowledge base browsing, document downloads,
administrator batch uploads and ingestion submission, status refresh, and
saved conversations with citations. Search/indexing and answers require
the backend model providers to be configured. Use the backend Swagger
admin routes to create departments and knowledge bases.

NgRx actions, reducers, state, facades and auth navigation effects live in
`src/app/state`. Typed server models live in `src/app/models`. The auth
guard and same-origin bearer interceptor live in `src/app/core`.
Session tokens are held in memory, so a full reload requires sign-in again.
The light/dark preference persists in the browser.

Run `npm run build` to produce static output under
`dist/tci-ai-frontend/browser`. Serve the SPA with a fallback to
`index.html` and proxy `/api/` to FastAPI on the same origin.

## Administration

Sign in as an administrator and select **Admin** in the header. The dashboard
shows workspace totals, document status and downloads, and a drop area for
uploads. It also supports creating and renaming departments, assigning users
to departments, and granting or revoking administrator access. Apply the
latest backend image before opening the dashboard.
