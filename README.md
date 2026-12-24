# Code Legal

OA practice platform built with Next.js and MongoDB: questions, contests with ratings, paid plans, projects, a job board and an admin dashboard.

## Run it on your computer

Needs Node 22+ and MongoDB (a free MongoDB Atlas cluster, or Docker). To try code execution locally you also need Python, Node, g++ and a JDK.

```bash
npm install
cp .env.example .env
docker compose up -d        # local MongoDB; skip if you use Atlas
```

In `.env` set:

    MONGODB_URI=mongodb://localhost:27017/?directConnection=true   # or your Atlas string
    AUTH_SECRET=<32+ random characters>
    ADMIN_EMAIL=you@example.com
    ADMIN_PASSWORD=<10+ characters>
    ALLOW_UNSAFE_LOCAL_JUDGE=true     # local only, see "Code judge"
    COOKIE_SECURE=false               # local only

Then:

```bash
npm run db:push             # creates indexes
npm run db:seed -- --demo
npm run dev                 # http://localhost:3000
```

Demo logins (password `demo-password-123`): `demo_asha@demo.invalid` (free), `pro@demo.invalid` (both plans).
Admin: the email and password from `.env`, then open `/admin`.

MongoDB must run as a replica set because payments and ratings use transactions. Atlas and the bundled Docker setup already do.

## Adding your questions

Admin → Questions. Upload a JSON file (template linked on that page) or add one at a time.
Every question needs test cases; samples are shown to users, the rest are hidden.
Questions read from standard input and print to standard output, as in most online assessments.

**Free and premium is decided by the number:** 1 to 200 are free, 201 and up need OA Premium.
The demo questions occupy 1 to 250, so remove them before uploading yours:

```bash
npm run db:seed -- --clear-demo
```

## Code judge

Submitted code is untrusted. In production use one of:

- `JUDGE0_URL` with `JUDGE0_KEY` (RapidAPI) or `JUDGE0_TOKEN` (self-hosted)
- `PISTON_URL` for a self-hosted Piston

`ALLOW_UNSAFE_LOCAL_JUDGE=true` runs code directly on your machine with no sandbox. **Never enable it on a server.**

## Payments

Set the three `RAZORPAY_*` values. Add a webhook for `payment.captured` pointing to `https://<your-domain>/api/billing/webhook`.
Prices and the free limit are in `src/lib/plans.ts`. Plans last 365 days and do not auto-renew.

## Before you launch

- Run `npm run db:seed -- --clear-demo` so no dummy accounts or content remain.
- Rotate the Judge0 key that was committed in the old repository.
- Not built yet: email verification, password reset, invoices and refunds. Add terms, privacy and refund pages.
- Rate limits are kept in memory, so they apply per server instance.

## Commands

`npm run dev`, `npm run build`, `npm start`, `npm test`, `npm run typecheck`
