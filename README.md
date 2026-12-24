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
              auth header, errors as ApiError carrying the API's Problem Details);
              types.ts: API shapes (user, request, page, problem)
  auth/       AuthProvider + useAuth: who is logged in; RequireAuth guards pages
  pages/      LoginPage (login / register tabs) and DashboardPage, each with tests
```

## Features

- **Register:** username, password (8 to 72 characters) and email. The API decides the
  role; the form doesn't send one.
- **Login:** HTTP Basic, checked against `GET /login`, which also returns the user's
  role. Credentials are kept in memory only, never in `localStorage`, so a refresh logs
  you out. Logging out also clears cached data, so the next user never sees it.
- **Dashboard, by role:**
  - Employees see "My requests" and a form to submit one (amount, description).
  - Managers see "All requests" with an Employee column, and no form.
  - The role only decides what to show. The API enforces who can see and do what.
- **Paging:** 10 per page, newest first, with Previous/Next. Each page is cached
  separately, and the old page stays on screen while the next one loads.
- **Errors:** a `400` shows the API's own field messages (for example
  `amount: numeric value out of bounds`); a `403` explains that only employees can submit.
- Who filed a request and the `PENDING` status are set by the API, not the client.
