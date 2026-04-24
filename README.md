# Cycle Auction System

A full-stack campus marketplace for cycle auctions built for Shiv Nadar University students.

The app supports user registration and login, auction listings, bidding, seller and bidder dashboards, complaints, admin moderation, winner declaration, and in-app notifications.

## Features

- Student-only authentication using `@snu.edu.in` email addresses
- Auction browsing with detail pages and live bidding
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
- Notification flow for complaint updates and auction outcomes

## Architecture

The project is split into two apps:

- `src/`: frontend app built with React + TanStack Start + TanStack Router
- `backend/`: Express + TypeScript API backed by MySQL

### High-Level Flow

1. The frontend renders pages and calls backend REST APIs.
2. The backend handles auth, auction queries, bidding rules, complaints, admin actions, and notifications.
3. MySQL stores users, student metadata, cycles, auctions, bids, complaints, payments, and notifications.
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

## Project Structure

```text
Cycle-Auction-System/
|-- src/
|-- public/
|-- backend/
|   |-- src/
|   |-- database/
|   |-- uploads/
|-- package.json
|-- vite.config.ts
|-- wrangler.jsonc
```

## Local Setup

### Prerequisites

- Node.js 18+
- npm
- MySQL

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
JWT_SECRET=replace_this_with_a_long_secret
ADMIN_EMAILS=admin@snu.edu.in
PUBLIC_BACKEND_URL=http://localhost:4000
```

### Database Init

```bash
cd backend
npm run db:init
```

Notes:

- Duplicate migration messages on re-run are expected.
- `01_initial_schema.sql` creates the full latest schema for a fresh database.
- Later SQL files exist so older databases can be upgraded too.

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
```

Backend:

```bash
cd backend
npm run dev
npm run build
npm run start
npm run db:init
```

## Admin Access

Admin users are controlled by email in `backend/.env`.

```env
ADMIN_EMAILS=admin1@snu.edu.in,admin2@snu.edu.in
```

Then:

1. restart the backend
2. log out
3. log back in with one of those emails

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
ADMIN_EMAILS=admin@snu.edu.in
PUBLIC_BACKEND_URL=https://your-backend-service.onrender.com
```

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
- [ ] restart backend after env changes
- [ ] log in again for admin role changes

## Known Limitations

- uploads are stored on local disk, not object storage
- payment gateway is not integrated yet
- migration runner is intentionally tolerant of duplicate changes
