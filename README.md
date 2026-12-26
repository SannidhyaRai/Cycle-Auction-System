# Cycle Auction System

[![CI](https://github.com/SannidhyaRai/Cycle-Auction-System/actions/workflows/ci.yml/badge.svg)](https://github.com/SannidhyaRai/Cycle-Auction-System/actions/workflows/ci.yml)

A full-stack campus marketplace for cycle auctions built for Shiv Nadar University students.

The app supports user registration and login, auction listings, bidding, seller and bidder dashboards, complaints, admin moderation, winner declaration, and in-app notifications.

## Features

- Student-only authentication using `@snu.edu.in` email addresses
- Auction browsing with detail pages
- Live bidding over WebSockets: new bids and results appear instantly for everyone viewing
- Anti-sniping: a bid in the last 2 minutes resets the timer to 2 minutes, so others can respond
- Sell flow with image upload and listing creation
- Bid validation with minimum increment enforcement
- User dashboards for:
  - `My Profile`
  - `My Bids`
  - `My Listings`
  - `Notifications`
- Complaint submission from auction pages
- Admin panel for:
  - ending auctions
  - reviewing complaints
  - responding to complaints
- Winner declaration when an auction is ended
- Handover: the winner and seller, and nobody else, see each other's contact details and can mark the cycle as handed over
- Live notifications when you're outbid, an auction ends or a complaint is updated, with an unread count in the navbar

## Architecture

The project is split into two apps:

- `src/`: frontend app built with React + TanStack Start + TanStack Router
- `backend/`: Express + TypeScript API backed by MySQL

### High-Level Flow

1. The frontend renders pages and calls backend REST APIs.
2. The backend handles auth, auction queries, bidding rules, complaints, admin actions, and notifications.
3. MySQL stores students, cycles, auctions, bids, complaints, payments, and notifications.
4. Uploaded cycle photos are stored on the backend filesystem under `backend/uploads/`.

## Tech Stack

### Frontend

- React 19
- TanStack Start
- TanStack Router
- TypeScript
- Tailwind CSS 4
- Lucide React
- Sonner

### Backend

- Node.js
- Express
- TypeScript
- MySQL 8 compatible database
- `mysql2`
- `jsonwebtoken`
- `bcryptjs`
- `multer`
- `ws`

## Project Structure

```text
Cycle-Auction-System/
|-- src/                 Frontend
|   |-- routes/          Pages
|   |-- components/
|   |-- lib/             API calls, login state, live updates
|-- backend/
|   |-- src/
|   |   |-- routes/      Endpoints: read the request, send the response
|   |   |-- services/    Rules and database queries: bidding, closing, handover
|   |   |-- middleware/  Login checks, rate limits, uploads, errors
|   |-- tests/
|   |-- database/        SQL files
|   |-- uploads/         Cycle photos
|-- package.json
|-- vite.config.ts
|-- wrangler.jsonc
```

## Local Setup

### Prerequisites

- Node.js 22.12+
- npm
- MySQL 8

### Install

```bash
npm install
npm run backend:install
```

### Backend Environment

Create `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mydb
DB_USER=root
DB_PASSWORD=your_mysql_password
PORT=4000
JWT_SECRET=
PUBLIC_BACKEND_URL=http://localhost:4000
```

The backend does not start without a `JWT_SECRET` of at least 32 characters. Generate one with the command below. `FRONTEND_URL` and `TRUST_PROXY` are only needed when deployed (see the Render section).

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Database Init

```bash
cd backend
npm run db:init
```

This runs the SQL files in `backend/database/` to create or upgrade all tables. It keeps existing data and is safe to run again, so run it after pulling changes that touch that folder.

### Run Locally

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
npm run dev
```

## Useful Scripts

Frontend:

```bash
npm run dev
npm run build
npm run preview
npm run lint
npm run typecheck
npm test
```

Backend:

```bash
cd backend
npm run dev
npm run build
npm run start
npm run db:init
npm run typecheck
npm test
npm run test:watch
```

## Tests

The tests start the real API and use a real MySQL database, so they also cover locking and simultaneous requests. They check:

- bidding rules, identical bids at the same moment, and late bids that extend the auction
- closing auctions: the right winner, exactly once, even while bids are still arriving
- admin access, forged logins and password guessing
- who can see contact details after a sale
- live updates and outbid notifications

They use a separate `cyclehub_test` database, which is deleted and rebuilt on every run, and refuse to run on a database whose name does not end in `_test`. If your MySQL user is not allowed to create databases, run this once as the MySQL root user, with your own user name:

```sql
GRANT ALL ON cyclehub_test.* TO 'your_user'@'localhost';
```

Then run `npm test`. GitHub Actions runs the linter, type checks, tests and builds on every push to `main` and every pull request.

## Admin Access

Admin status is stored in the `student` table (`is_admin` column). To promote a user to admin, set `is_admin = 1` directly in the database:

```sql
UPDATE student SET is_admin = 1 WHERE student_id = '22103025';
```

Then the user logs in and the backend automatically assigns the `admin` role.

## Payment Status

The codebase includes a `payment` table, but a live gateway is not integrated yet.

Current status:

- winner declaration is implemented
- notifications are implemented
- payment gateway is intentionally not wired yet

## Payment Gateway Cost Notes

Live payment gateways are not free.

- Razorpay charges per successful transaction in live mode:
  - [Razorpay pricing](https://razorpay.com/pricing)
- Cashfree also charges transaction fees in live mode:
  - [Cashfree gateway charges](https://www.cashfree.com/payment-gateway-charges/)
  - [Cashfree pricing help](https://www.cashfree.com/docs/help/account/pricing)

Sandbox/testing integration is free. Real payment collection is not.

## Concrete Deployment Setup For This Repo

For this exact repo, the simplest hosted setup is:

- Frontend: Vercel
- Backend: Render Web Service
- Database: Aiven MySQL free tier

References:

- [Vercel Hobby](https://vercel.com/docs/accounts/plans/hobby)
- [Render free web services](https://render.com/docs/free)
- [Aiven MySQL free tier](https://aiven.io/docs/products/mysql/concepts/mysql-free-tier)

### Frontend on Vercel

Deploy from the repo root.

Use:

- Build command: `npm run build`
- Output directory: `dist/client`

Set:

```env
VITE_API_URL=https://your-backend-service.onrender.com
```

### Backend on Render

Deploy from `backend/`.

Use:

- Build command:

```bash
npm install && npm run build
```

- Start command:

```bash
npm run start
```

Set:

```env
DB_HOST=your_aiven_host
DB_PORT=your_aiven_port
DB_NAME=your_db_name
DB_USER=your_aiven_user
DB_PASSWORD=your_aiven_password
PORT=10000
JWT_SECRET=replace_with_a_long_secret
PUBLIC_BACKEND_URL=https://your-backend-service.onrender.com
FRONTEND_URL=https://your-frontend.vercel.app
TRUST_PROXY=1
```

- `FRONTEND_URL`: the only site allowed to call the API from a browser. Separate several with commas. Without it, only `localhost` is allowed.
- `TRUST_PROXY`: Render puts one proxy in front of the app. Without this, all visitors share one rate limit.

### Database on Aiven

Create a free MySQL instance and use its connection details in the backend env vars.

Run migrations against it:

```bash
cd backend
npm run db:init
```

### Important Upload Limitation

This repo currently stores uploaded images on the backend filesystem.

That means on free cloud hosting:

- uploads are fine for demos
- uploads are not durable across redeploys/restarts

If you want production-safe image storage later, move uploads to Cloudinary, S3, ImageKit, or similar object storage.

## Zero-Cost Demo Path

If you want to spend nothing for now:

- Vercel Hobby for frontend
- Render free web service for backend
- Aiven free MySQL

Caveats:

- backend may sleep on free Render
- uploaded images are not persistent
- live payments are still paid if you integrate a gateway later

## Deployment Checklist

- [ ] push repo to GitHub
- [ ] create Aiven MySQL instance
- [ ] deploy backend to Render
- [ ] set backend env vars
- [ ] run `npm run db:init` against hosted DB
- [ ] deploy frontend to Vercel
- [ ] set `VITE_API_URL`
- [ ] promote admin users via SQL (`UPDATE student SET is_admin = 1`)

## Known Limitations

- live updates are kept in memory, so run a single backend instance (several would need Redis pub/sub)
- uploads are stored on local disk, not object storage
- payment gateway is not integrated yet