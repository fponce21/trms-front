# trms-front

Front end for the Tuition Reimbursement Management System (Angular 19, Angular Material).
API: [trms](https://github.com/fponce21/trms).

## Run it locally

1. Start the API first (see the trms README). It listens on `http://localhost:8080`,
   set in `trms/environments/environment.ts`, and allows CORS from `http://localhost:4200`.
2. Start the front end:

```powershell
cd trms
npm install
npx ng serve
```

3. Open `http://localhost:4200`.

## What it does today

- **Register:** username, password (8 to 72 characters) and email. New accounts are
  always employees; the API decides the role, not the form.
- **Login:** HTTP Basic against `GET /login`.
