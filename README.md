# GDG Web Development Hub

Learning, assessment and department-management platform for a university Web Development Department.

**Status: Phases 1–3 implemented; Phase 6 attendance workflow added early** (course-linked weekly attendance, QR check-in, editable rosters and member absence summaries).
See `docs/ARCHITECTURE.md` for the design and the phase plan.

## Stack

React 18 + Vite + Tailwind 3 · Express 4 · MongoDB Atlas + Mongoose 8 · JWT · bcrypt · Zod

## Quick start

Requirements: Node 20+, a MongoDB Atlas cluster.

### 1. Atlas
Create a database user for this app (not your Atlas admin login) and add your IP to the Network Access list.
Copy the connection string and append a database name (for example `/gdg-hub`).

### 2. Backend
```bash
cd backend
cp .env.example .env      # then fill in MONGODB_URI and JWT_SECRET
npm install
npm run seed              # dev data; prints a random password once
npm run dev               # http://localhost:5000
```
Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

Seeded accounts (all share the printed password): `admin@gdg.local`, `mentor1@gdg.local`, `mentor2@gdg.local`, `member1@gdg.local` ... `member5@gdg.local`.
The seed script refuses to run when `NODE_ENV=production`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev               # http://localhost:5173 (proxies /api to :5000)
```

## Tests
```bash
cd backend && npm test        # 27 tests: auth, authorization, validation, audit
cd frontend && npm test       # 14 tests: login flow, route guards, members page
```
Backend tests use `mongodb-memory-server`, which downloads a MongoDB binary on first run.
If that is blocked on your network, run a local `mongod` and set `TEST_MONGODB_URI=mongodb://127.0.0.1:27017/gdg-test`
(or point `MONGOMS_SYSTEM_BINARY` at an installed `mongod`).

## Environment variables

| Variable | Where | Notes |
|---|---|---|
| `MONGODB_URI` | backend | Atlas connection string |
| `JWT_SECRET` | backend | 32+ characters; the server refuses to start otherwise |
| `JWT_EXPIRES_IN` | backend | default `7d` |
| `CLIENT_URL` | backend | allowed browser origins, comma-separated; the first is used in reset-password emails |
| `REQUIRE_MEMBER_APPROVAL` | backend | `true` = new registrations wait for an admin |
| `SMTP_*`, `MAIL_FROM` | backend | optional; without SMTP, reset links print to the server console in development |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | backend | optional; required for signed course thumbnail and PDF uploads |
| `VITE_API_URL` | frontend | production API base URL, e.g. `https://your-api.onrender.com/api` |

### Phase 2 course content and uploads
Members open a course, select a lesson, read its text or video content, and open PDFs attached to that lesson. Course editors can rename courses and remove lessons; removing a lesson also removes its PDFs and saved progress. Configure Cloudinary credentials in the backend environment to enable signed uploads. The API secret stays on the server. PDFs upload as Cloudinary `image` assets; on Cloudinary free plans, enable **Allow delivery of PDF and ZIP files** in the product environment's Security settings so members can open them. The editor accepts JPG/PNG/WebP thumbnails up to 5 MB and PDFs up to 10 MB in the browser. Set a suitable account-level upload size limit in Cloudinary as the server-side cap. The backend signs the upload folder and allowed formats.

### Phase 3 quizzes
Admins and mentors create one quiz per lesson with four-choice questions and a time limit per question. Publishing enables a live session with a QR code and join code. Questions advance in sync for all members, each with its own timer; staff see rankings update after responses and can move to the next question. At the end, members see their own score. Quiz answer keys stay server-side until grading; QR codes are rendered locally in the browser.

### Course attendance
Staff open **Attendance**, choose a course, create a week label, then select that week and open QR check-in. Enrolled members scan the QR while signed in; they are marked present immediately. Closing the session marks everyone else absent. Staff can correct a week’s roster afterward. Members see their absence counts, recent attendance and recent quiz scores on their dashboard. One attendance session is allowed per course week. The **Analytics** page lets staff choose a course and compare present, absent and pending check-ins across weeks, with weekly attendance percentages.

The **Leaderboard** page ranks enrolled members by weighted accuracy across their submitted quizzes for a selected course. Members without scores remain listed at the bottom. This version models a single GDG Web Development department, with course selection inside it.

### Workshops
Admins can schedule one next-workshop slot per course with its date, time, active mentor and lab number, then edit the slot as plans change. Members have a read-only Workshops page listing only upcoming workshops for published courses.

### Events
Admins can add, edit and remove department events with a title, description, date, time and location. Events may be posted with the date marked “to be specified later”. Members see the event schedule in a read-only Events page. Admins can also remove a course workshop from the Workshops page.

### Mentor course access
When an admin creates or edits a mentor account, they must assign one or more courses. Mentor course lists, course editing, quizzes, attendance, analytics, leaderboards and workshop views are restricted to those assignments. The API checks the assignment on every course-specific request.

## Deploying (summary)
- **Backend on Render:** root `backend`, build `npm install`, start `npm start`, set the env vars above (`NODE_ENV=production`, `CLIENT_URL=https://your-app.vercel.app`).
- **Frontend on Vercel:** root `frontend`, framework Vite, set `VITE_API_URL`. `vercel.json` already rewrites all routes to `index.html`.
- **Atlas:** allow Render's outbound IPs, or `0.0.0.0/0` with a strong database password if you accept that trade-off.
- **First admin in production:** the seed script refuses to run there. Run once from your machine (or the Render shell) with the production `MONGODB_URI`/`JWT_SECRET` set:
  `ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' ADMIN_FIRST_NAME=Ada ADMIN_LAST_NAME=Lovelace npm run create-admin`. Everything else is then done from the Members page.

## Project layout
```
backend/src   config, models, middlewares, validators, services, controllers, routes, utils
              (evaluators/, workers/, jobs/ are reserved for Phase 4)
frontend/src  components, pages (auth, member, admin), layouts, routes, services, context, validations
docs          architecture and phase plan
```
# gdg_web_hub
