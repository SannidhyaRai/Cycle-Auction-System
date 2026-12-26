# CycleHub: Fix List

Work from top to bottom. Items marked **(confirmed)** were reproduced by running the app; the rest come from reading the code.

## 1. Must fix: the app is broken or unsafe without these

- [x] **Auctions end 5½ hours early in India (confirmed).** Remove `dateStrings: true` in `backend/src/db.ts` and set the MySQL session timezone to UTC. Check that countdowns, bid times and "ended" status all agree afterwards.
- [x] **Expired auctions never get a winner (confirmed).** Add a job that runs every minute, closes expired auctions, sets the winner and notifies both sides. Share the closing code with the admin "End" button.
- [x] **Anyone can forge an admin login (confirmed).** Set `JWT_SECRET` in `backend/.env`, remove the default in `backend/src/auth.ts`, and refuse to start without it.
- [x] **One malformed request crashes the backend (confirmed).** Validate every request body with `zod`, and send async errors to a single Express error handler.
- [x] **Refreshing an auction page gives a 500 when `VITE_API_URL` is not set (confirmed).** Use a full backend URL when the page is rendered on the server.
- [x] **Refreshing `/admin` always redirects to login (confirmed).** `beforeLoad` in `src/routes/admin.tsx` also runs on the server, where `localStorage` does not exist. Do the check in the browser only.

## 2. Core bugs: a visitor trying the demo would notice

- [x] Save the listing title and condition. Both are collected in the form and then thrown away, so the condition filter does not work.
- [x] Store the cycle's year as a year, not as `age` (My Listings shows "2021 years old").
- [x] Return prices as numbers so they show as `₹6,300`, not `₹6300.00`.
- [x] Stop sellers bidding on their own cycles.
- [x] Lock the auction row while ending it, so a late bid cannot slip in.
- [x] Switch the auction page to "ended" when the countdown reaches zero, without a refresh.
- [x] Validate price, duration and description length in the form (the API now does).
- [x] Allow longer descriptions (the database limit is 150 characters).
- [x] Shorten or widen complaint notifications: a long admin reply can exceed the 255-character column.
- [x] Use `AuthProvider` everywhere. The navbar, profile and other pages still read `localStorage` directly.
- [x] Only log users out on a 401, not on any network error.

## 3. Security basics

- [x] Accept only JPG, PNG and WebP uploads, check the actual file contents, and choose the file extension on the server.
- [x] Rate-limit login and registration.
- [x] Enforce the minimum password length on the server.
- [x] Limit CORS to the frontend's address and add `helmet`.
- [x] Stop calling users "verified", because email addresses are not checked.
- [x] Run `npm audit fix` in both apps, then re-test.

## 4. Honest content

- [x] Replace the hardcoded homepage stats ("50+ cycles sold", "₹2L+ traded") with real counts, or remove them.
- [x] Remove the invented "watching" number.
- [x] Remove "Secure payments" and the 5% fee until payments exist.

## 5. What will make it stand out

- [x] **Live bidding with WebSockets** instead of polling every 3 seconds.
- [x] **Outbid notifications**, with an unread badge in the navbar.
- [ ] **Anti-sniping:** extend the auction by 2 minutes when a bid lands in the last 2 minutes.
- [ ] **After a win:** show the buyer and seller each other's contact details, with a "mark as handed over" step.
- [ ] **Search, sorting and pagination** on the auctions page.
- [ ] Let sellers edit or cancel a listing that has no bids.
- [ ] **Email verification and password reset:** send a link by email. Needs an email service such as Resend or Brevo.

## 6. Code quality: what a reviewer will look at

- [ ] Split `backend/src/index.ts` (977 lines) into routes, services and middleware.
- [ ] Test the bidding rules, two simultaneous bids, auction closing and admin access.
- [ ] Add GitHub Actions to run lint, type checks, tests and the build.
- [ ] Fetch cover photos in the main auction query instead of one query per auction.
- [ ] Replace `any` with real types and clear the 60 lint errors (11 in the frontend, 49 in the backend).
- [x] Add `tsx` to the backend's dev dependencies.
- [ ] Delete `backend/*.err`, `backend/scratch/`, unused UI components and dependencies, and one of the two lockfiles.

## 7. Presentation

- [ ] **Fix the frontend deployment steps (confirmed).** The README says to deploy `dist/client` to Vercel, but the build targets Cloudflare and that folder has no HTML. Deploy to Cloudflare Workers, or switch the build to Vercel. `npm run preview` fails for the same reason.
- [ ] Deploy a live demo, with uploads in Cloudinary or similar so images survive restarts.
- [ ] Add a seed script with sample auctions and a demo student account. Keep any public demo admin read-only.
- [ ] Put the demo link, screenshots and a short GIF of live bidding at the top of the README.
- [ ] Add a README section on the hard parts: concurrent bids, timezones and closing auctions.
- [ ] Rename the package from `tanstack_start_ts` and use clear commit messages from now on.

## Not needed for a portfolio

- Real payments. A Razorpay test-mode checkout is plenty if you want one.
- Microservices, Kubernetes or a mobile app.
