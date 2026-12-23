# trms-front

React front end for the Tuition Reimbursement Management System.
API: [trms](https://github.com/fponce21/trms) (Spring Boot).

## Stack

| | |
|---|---|
| UI | React 19 + TypeScript, built with Vite |
| Routing | React Router |
| Server data | TanStack Query (caching, loading and error states, refetch after changes) |
| Tests | Vitest + React Testing Library (jsdom) |
| Lint | oxlint |

## Run it locally

Start the API first (see the trms README). It listens on `http://localhost:8080` and
allows CORS from `http://localhost:4200`, which is the port this app uses.

```powershell
npm install
npm run dev        # http://localhost:4200
```

| Command | What it does |
|---|---|
| `npm test` | Run the component tests once |
| `npm run test:watch` | Re-run tests on every change |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | Lint the code |

To point at a different API, create `.env.local` with `VITE_API_URL=http://host:port`.

## How it is organized

```
src/
  api/        client.ts: every HTTP call goes through one function (base URL,
              auth header, errors as ApiError with the status code); types.ts: API shapes
  auth/       AuthProvider + useAuth: who is logged in; RequireAuth guards pages
  pages/      LoginPage (login / register tabs) and DashboardPage, each with tests
```

## Features

- **Register:** username, password (8 to 72 characters) and email. The API decides the
  role; the form doesn't send one.
- **Login:** HTTP Basic, checked against `GET /login`. Credentials are kept in memory
  only, never in `localStorage`, so a refresh logs you out.
- **Dashboard:** submit a request (amount, description) and see all requests with
  their status. Who filed it and the `PENDING` status are set by the API, not the client.
