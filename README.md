# EduTrack: Student Assignment & Performance Tracker

A role-based full-stack web app where **admins** manage students, teachers and classes, **teachers** create and evaluate assignments, and **students** submit work and track their marks.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS, MongoDB + Mongoose, Next.js Route Handlers, React Hook Form, Zod and the Fetch API.

## Features

| Role | What they can do |
| --- | --- |
| Admin | Dashboard with live statistics, charts and recent activity; add, edit, delete, search, filter, activate and deactivate students and teachers; create classes and sections, assign class teachers, manage academic years; view any student's profile and performance |
| Teacher | Dashboard (assignments, pending submissions, evaluated work, upcoming deadlines); create, edit, delete assignments with class, subject, deadline and total marks; view submissions per assignment; evaluate with marks and feedback; "Save and open next" workflow |
| Student | Dashboard with performance chart; see only their class's assignments; filter by pending, submitted, graded, overdue; submit and edit an answer until it is graded; view marks and teacher feedback; assignment history and subject-wise progress |

Interface: indigo and violet SaaS design, light and dark themes, responsive sidebar (drawer on mobile, icon rail on tablet), animated statistics, interactive charts, search, filters, server-side sorting and pagination, modal forms, confirmation dialogs, toast notifications, loading skeletons, empty states and error pages.

## Setup

Requirements: Node.js 20 or newer and MongoDB (a free MongoDB Atlas cluster, or a local install).

```bash
npm install
npm run dev        # first run creates .env.local for you (random JWT secret, local MongoDB URI)
npm run seed       # demo data: admin, teachers, students, classes, assignments
```

Run `npm run seed` before you try the app. A fresh database has no classes, so nobody can register as a student, and no admin to create them. Prefer an empty database? Create just an admin and keep everything else untouched:

```bash
npm run create-admin -- "Your Name" you@example.com "YourPassword1"
```

### MongoDB: pick one

**MongoDB Atlas (no installation, recommended on Windows)**
1. Create a free cluster at mongodb.com/atlas and add a database user.
2. Network Access: allow your IP address.
3. Connect, Drivers, copy the connection string, and paste it as `MONGODB_URI` in `.env.local`. If the password has special characters (`@ : / ?`), URL-encode them.
4. Restart `npm run dev`.

**Local MongoDB**: install MongoDB Community Server (it runs as a Windows service) and keep the default `MONGODB_URI=mongodb://127.0.0.1:27017`.

### Environment variables (`.env.local`)

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB` | Database name, default `student_assignment_tracker` |
| `JWT_SECRET` | At least 32 random characters (generated for you on first run) |
| `REQUIRE_TEACHER_APPROVAL` | `true` keeps self-registered teachers inactive until an admin activates them |

Never commit `.env.local`. Only `.env.example` (placeholders) belongs in the repository.

### Troubleshooting

| Message | Fix |
| --- | --- |
| "MONGODB_URI is missing" or "JWT_SECRET is missing" | Run `npm run setup`, then restart `npm run dev` |
| "Cannot reach the database" | The URI is wrong, MongoDB is not running, or (Atlas) your IP is not allowed |
| Registration shows no classes | Run `npm run seed`, or sign in as admin and create a class first |

### Demo logins (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@school.test` | `Admin@123` |
| Teacher | `priya@school.test` | `Password@123` |
| Student | `aarav@student.test` | `Password@123` |

The first admin can only be created by the seed script; public registration creates students and teachers only. Change these passwords before any real deployment.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check without emitting files |
| `npm run seed` | Load demo data (wipes the four collections) |
| `npm run create-admin -- "Name" email "Password1"` | Add an admin without touching other data |
| `npm run setup` | Create `.env.local` if it is missing (runs automatically before dev and seed) |

## Pages

| Page | Route |
| --- | --- |
| Login, Registration | `/login`, `/register` |
| Admin dashboard | `/admin` |
| Student list, student profile | `/admin/students`, `/admin/students/[id]` |
| Teacher list | `/admin/teachers` |
| Class management | `/admin/classes` |
| Teacher dashboard | `/teacher` |
| Assignment list, add, edit, details | `/teacher/assignments`, `/new`, `/[id]/edit`, `/[id]` |
| Submission evaluation | `/teacher/assignments/[id]/submissions/[submissionId]` |
| Student dashboard | `/student` |
| Assignment list, details | `/student/assignments`, `/student/assignments/[id]` |
| Submission page | `/student/assignments/[id]/submit` |
| User profile | `/admin/profile`, `/teacher/profile`, `/student/profile` |

## Project structure

```
app/
  (auth)/login, register        public pages
  (dashboard)/                  shared shell + admin/, teacher/, student/ areas
  api/auth|users|classes|assignments|submissions|stats   Route Handlers
components/                     Navbar, Sidebar, DashboardCard, AssignmentCard, AssignmentForm,
                                StudentTable, TeacherTable, SearchBar, FilterDropdown, StatusBadge,
                                Modal, ConfirmationDialog, LoadingSpinner, ToastNotification, ...
models/                         User, Assignment, Submission, Class (Mongoose)
lib/                            mongodb.ts, auth.ts, auth-edge.ts, api.ts, validators.ts, utils.ts
services/stats.ts               dashboard and performance aggregation
hooks/useApi.ts                 fetch wrapper, useFetch, useDebounce, useCountUp
middleware.ts                   redirects unauthenticated users and wrong-role visits
scripts/seed.ts                 demo data
docs/                           API.md and Postman collection
```

## Security

- Passwords hashed with bcrypt (cost 12); the `password` field is `select: false` and never returned.
- Login issues a signed JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production). The token is never readable by page scripts.
- Three layers of access control: middleware (route prefix), the dashboard layout (re-checks the account, so a deactivated user is locked out immediately), and `requireAuth([...roles])` at the top of every API handler.
- All input validated on the server with Zod; ObjectIds validated before any query; unknown fields are stripped.
- Ownership is derived from the session, never from the request body (`teacherId`, `studentId`).
- Login and registration are rate limited per IP; login returns one generic message for unknown email or wrong password.
- Changing your own password requires your current password.

## How the database rules are met

| Rule | Implementation |
| --- | --- |
| Unique email | Unique index on `users.email`, plus a friendly 409 check |
| Hashed passwords | bcrypt in the register, create-user and update handlers |
| ObjectId references | `Assignment.teacherId`, `Submission.assignmentId/studentId`, `Class.classTeacherId` |
| Students cannot read others' submissions | Student queries force `studentId` from the session; another student's id returns 404 |
| Students only see their class's assignments | List filters by the student's class; direct access to another class's assignment returns 404 |
| Marks not above total | Checked in the evaluation handler against the assignment; total marks cannot be edited below marks already awarded |
| No duplicate submissions | Unique index on `{ assignmentId, studentId }`; a second POST returns 409. **Resubmission is permitted until the teacher grades the work**, by editing the existing submission |
| Deletion handling | Deleting an assignment deletes its submissions; deleting a student deletes their submissions; deleting a class teacher unassigns them from classes; a teacher who created assignments and a class that still has students or assignments cannot be deleted (409), deactivate instead |

Classes are referenced by their `label` (for example `10-A`), which is unique. Renaming a class updates its students and assignments automatically. Update the class's academic year when a new year starts.

## Testing

Import `docs/postman-collection.json` into Postman or Thunder Client. Cookies are stored automatically after a login request. Run the folder in order: log in as the role you want to test, then the requests for that role. The expected results and error cases are in `docs/API.md`.

Manual checklist: registration and login, wrong-role access, student and teacher CRUD, class management, assignment create/edit/delete, student submission and edit, evaluation with marks above the total, feedback visible to the student, search, filters, sorting, pagination, dark mode, 360 px mobile layout, API error handling and MongoDB connectivity (stop MongoDB and confirm a friendly error appears).

## GitHub

```bash
git init
git add .
git commit -m "Initial commit: Student Assignment & Performance Tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/student-assignment-tracker.git
git push -u origin main
```

Commit in small steps (one feature each) for a meaningful history. Add MongoDB, application and API-testing screenshots to `docs/screenshots/` and link them here.

## Deployment

Deploy to Vercel or any Node host, use a MongoDB Atlas cluster (allow the host's IP), and set `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET` and `REQUIRE_TEACHER_APPROVAL` as environment variables. The login rate limiter is in-memory per instance; use a shared store such as Redis if you run several instances.
