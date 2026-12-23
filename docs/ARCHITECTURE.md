# Architecture and implementation plan

## 1. Principles
- The backend is the only authority. The UI hides things for convenience; every rule is enforced in the API.
- Thin routes and controllers, business logic in services, validation at the edge (Zod), one error shape.
- Nothing from the client is trusted for identity, scores, time or evaluation results.
- Untrusted code never runs in the API process.

## 2. Backend layers
`route -> validate -> authenticate -> authorize -> controller -> service -> model`

- **Response envelope:** success `{ success: true, data, meta? }`, failure `{ success: false, error: { code, message, details? } }`. Frontend error handling keys off `error.code`.
- **Validation:** Zod schemas per endpoint. Request bodies are `.strict()`, so unexpected fields (such as `role`) are rejected, not silently ignored.
- **NoSQL injection:** a sanitizer strips `$`/dotted keys and schemas force string types, so `{ "email": { "$ne": null } }` is a 400.
- **Security middleware:** helmet, CORS allow-list, 100 kb body limit, global rate limit plus a stricter limit on auth endpoints.
- **Audit log:** append-only `AuditLog` written for logins, registrations, password events and every member create/update (with from/to diffs).

## 3. Authentication and authorization (Phase 1)
- Passwords: bcrypt (12 rounds in production), 8-72 characters, letter + number. Unknown emails still cost one bcrypt comparison, so timing does not reveal which emails exist.
- Access token: JWT (HS256, 7 days) containing only `sub` and `tv` (token version). Role and status are loaded from the database on every request, so demotion and deactivation apply immediately.
- `tokenVersion` is incremented on logout, password change/reset and deactivation, which revokes all outstanding tokens.
- Registration always creates a `member` in `pending` status (configurable). Staff are created only by an admin.
- Password reset: random 32-byte token, only its SHA-256 is stored, 30-minute expiry, single use. The forgot-password response is identical whether or not the email exists.
- Safeguards: an admin cannot demote or deactivate themselves, and the last active admin cannot be removed.

| Capability | admin | mentor | member |
|---|---|---|---|
| List/search members, stats | yes | yes | no |
| Read a member profile | any | any | own |
| Create members, change role/status/level | yes | no | no |
| Edit own name and picture | yes | yes | yes |

Mentor permissions are modelled as flags on the user (`mentorPermissions.canPublishChallenges`) so later phases can check them without schema changes.

## 4. Frontend
Route guards by role (`ProtectedRoute`, `GuestRoute`), contexts for auth/theme/toasts, services as the only place that talks to the API, forms with React Hook Form + Zod. Design tokens are CSS variables, so light/dark is a single class switch. Modules that are not built yet render an explicit "not built yet" page, not fake data.

## 5. Data model plan
Implemented: `Users`, `AuditLogs`, `Courses`, `Lessons`, `Resources`, `CourseEnrollments`, `LessonProgress`, `Quizzes`, `Questions`, `QuizSessions`, `QuizAttempts`, `AttendanceWeeks`, `AttendanceSessions`, `AttendanceRecords`. Planned collections and the phase that introduces them:

| Phase | Collections |
|---|---|
| 2 (implemented) | Courses, Lessons, Resources, CourseEnrollments, LessonProgress |
| 3 (implemented) | Quizzes, Questions, QuizSessions, QuizAttempts |
| Attendance (implemented early) | AttendanceWeeks, AttendanceSessions, AttendanceRecords |
| 4 | Challenges, Submissions, Evaluations, EvaluationTestResults |
| 5 | ScoreTransactions, Achievements, MemberAchievements |
| 6 | Workshops, WorkshopAttendance, Announcements |

Key design decisions for later phases:
- **Quiz answer key** lives on `Questions` with `select: false` and is only read inside the grading service. Question payloads sent before submission are built from an explicit allow-list of fields. Time limits are enforced from a server-side `startedAt`.
- **Attempt limits** are enforced with a unique compound index on `(quiz, member, attemptNumber)` so concurrent requests cannot exceed the limit.
- **ScoreTransactions** are append-only. Idempotency comes from a unique index on `(member, activityType, activityId, status: 'posted')`. Corrections are new reversing transactions with an audit entry. Finalizing a result and posting its transaction happen in one MongoDB transaction (Atlas supports these).
- **Overall score** = weighted category averages, each normalized to 0-100; categories with no activity are excluded and the remaining weights are re-normalized (no penalty), as specified.
- **Leaderboard** is computed from verified transactions, never from a mutable total.

## 6. Challenge evaluation (Phase 4 design)
```
Submission -> clone repo at pinned commit -> Dispatcher -> evaluator (htmlCss | javascript | react | express)
          -> standardized result -> Evaluation + TestResults -> mentor review -> ScoreTransaction
```
- Jobs go through a queue; a **separate worker process** runs each evaluation in a throwaway Docker container: no network, read-only root filesystem, non-root user, CPU/memory/pids limits, wall-clock timeout, no environment secrets, container removed afterward.
- If evaluation errors or times out, the submission becomes `needs_review`; no score is assigned.
- **Hosting constraint:** Render web services cannot start Docker containers. The evaluation worker needs its own host with Docker (a small VPS), talking to the API through the job queue / database. This changes the deployment plan from the original spec and should be decided before Phase 4.

## 7. Phase plan
| Phase | Scope | Exit criteria |
|---|---|---|
| 1 (done) | Foundation, auth, RBAC, member management, shells | auth/RBAC tests pass; admin can approve and manage members end to end |
| 2 (implemented) | Courses, lessons, resources, enrollment, progress, bookmarks and Cloudinary uploads | member completes a lesson and sees course progress |
| 3 (implemented) | Lesson-mapped quiz builder, 4-choice questions, timed taking, server grading, QR codes, live sessions and leaderboard | member scans QR, takes quiz, score stored; answer key never in any pre-submit response |
| 4 | Challenges, GitHub submissions, dispatcher, HTML/CSS + JS evaluators, sandbox worker, mentor review | submission evaluated in a sandbox; failure path becomes `needs_review` |
| 5 | ScoreTransactions, weighted scoring, performance page, leaderboard, achievements | leaderboard updates from finalized results; no duplicate transactions |
| 6 | Admin analytics, workshops/attendance, announcements, exports, settings | admin dashboard shows only real data |
| 7 | End-to-end tests, security review, query optimization, deployment docs | full workflow tests green; deployed to Vercel/Render/Atlas |

## 8. Known trade-offs (Phase 1)
- The token is stored in `localStorage` (simple and works across the Vercel/Render domains) but is readable by any XSS. The mitigations are strict React escaping, no `dangerouslySetInnerHTML`, and short-lived revocable tokens. Moving to httpOnly cookies later means same-site hosting (a shared parent domain) plus CSRF protection.
- Logging out revokes every session for that account, not just the current device.
- Registration reveals whether an email is already registered (409). The alternative hides that at the cost of a worse sign-up experience; the rate limiter bounds enumeration.
- Profile pictures are https links; profile picture uploads are still future work.
- Member search uses an escaped case-insensitive regex, fine for department-sized data; add a text index if the roster grows large.

## 9. Phase 2 learning content and uploads
- Published courses are visible to members; drafts and archived courses are limited to admins and mentors. Admins and mentors manage courses, lessons and resources.
- Members enroll explicitly. Lesson completion and bookmarks are stored per member and lesson; a compound unique index prevents duplicate progress rows.
- Members open a course, select a lesson, and see its content and attached PDF resources in that lesson view. Course-level files without a lesson remain listed separately.
- Staff can rename courses and delete lessons. Deleting a lesson also removes its attached resources and member progress/bookmarks, then closes any gaps in the course's lesson order.
- Thumbnails and PDFs upload directly from the browser to Cloudinary using a server-generated signed request. The API secret is never returned. PDFs use Cloudinary's `image` resource type so normal PDF assets receive a delivery URL; free Cloudinary plans may require enabling PDF/ZIP delivery in Security settings. Signed requests pin the destination folder and accepted formats; the browser also checks file types and sizes. Configure Cloudinary's account upload limit for server-side size enforcement.

## 10. Phase 3 quizzes
- Each lesson has at most one quiz. A live session has a short join code and QR URL; the QR is generated in the browser.
- Members must be authenticated and can submit one attempt per session. A session advances through a shared current question; each question has its own server-started deadline. Staff can advance early, and the session auto-advances when the host page reaches the question deadline. The live board ranks correct answers first, then answered questions and response speed. Scores are finalized by the API when the session ends.
- Correct option indexes use `select: false`; member quiz and attempt responses are explicit allow-lists and never contain answer keys. Staff receive the leaderboard, while each member sees only their own result.

## 11. Course attendance
- An `AttendanceWeek` belongs to a course and has a unique label within that course. Staff must create the week before opening its check-in.
- Opening a week creates one `AttendanceSession` and snapshots current course enrollees as pending `AttendanceRecords`. The QR encodes an authenticated member route with an unguessable session code. An enrolled member scan immediately changes their record to present; closing the session changes remaining pending records to absent.
- Staff can edit a record after close. Edits and check-ins are written to the audit log. Members can read only their own absence totals and recent attendance; staff can read and manage the course roster.
- Course attendance analytics aggregate present, absent and pending records per week. The selected course is validated by the API and weeks without an opened session remain visible with zero counts.

## 12. Course leaderboards
- The current product has a single GDG Web Development department rather than a department collection. Staff choose a course within it.
- Each course leaderboard includes its enrolled members and aggregates submitted quiz attempts linked through lessons. Ranking uses weighted accuracy (`sum(correct) / sum(question count)`), then quiz count and correct answers. Unscored members remain visible at the bottom.

## 13. Workshops
- A `Workshop` is the single upcoming workshop slot for a course, with a scheduled date/time, active mentor reference and lab number. The unique course index makes edits replace the course's next slot rather than creating duplicate upcoming entries.
- Members can only read upcoming workshops attached to published courses. Admins create and edit; mentors can view the schedule but cannot change it.

## 14. Events
- Events are department-wide records with title, description, optional start/end time and location. Admins can create, edit and delete; dates may remain unspecified. Mentors have read-only staff access and members receive only the public event fields.
- Event times are stored as dates and displayed in each viewer's local timezone.

## 15. Mentor course scope
- Users with the mentor role store assigned course IDs in `mentorCourses`; admin create/update validation requires at least one valid assignment and clears assignments when a user leaves the mentor role.
- Course, quiz, attendance, course analytics, leaderboard and staff workshop endpoints filter by or verify the assigned course. Course-specific authorization is enforced in services as well as the UI. Admins retain department-wide access.
