# API documentation

Base URL: `http://localhost:3000/api`. All bodies are JSON. Authentication is the `token` cookie set by login (Postman and browsers send it automatically).

## Conventions

Success:

```json
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 10, "total": 42 } }
```

`meta` appears on paginated lists only. Error:

```json
{ "success": false, "error": { "code": "VALIDATION", "message": "Please check the highlighted fields", "fields": { "email": ["Enter a valid email address"] } } }
```

| Status | Meaning |
| --- | --- |
| 200, 201 | OK, created |
| 400 | Validation failed, invalid JSON, invalid business rule (for example marks above total) |
| 401 | Not signed in or session expired |
| 403 | Signed in but not allowed (wrong role, or not the owner) |
| 404 | Not found, invalid id, or hidden from you (another student's data) |
| 409 | Duplicate (email, class, submission) or linked records / locked state |
| 429 | Too many login or registration attempts |
| 500 | Unexpected server error (generic message, details logged server-side) |

List parameters: `page` (default 1), `limit` (default 10, max 50), `sort` (a field name, prefix `-` for descending), plus the filters listed per endpoint. Unknown sort fields fall back to the default.

## Authentication

| Method and path | Access | Body | Result |
| --- | --- | --- | --- |
| `POST /auth/register` | Public | `name`, `email`, `password` (8+ chars, letter and number), `role` (`student` or `teacher`), `className` (required for students, for example `10-A`) | 201, sets cookie. With `REQUIRE_TEACHER_APPROVAL=true`, teachers get `pendingApproval: true` and no cookie. 409 if email exists, 400 if class does not exist |
| `POST /auth/login` | Public | `email`, `password` | 200 and cookie. 401 for wrong email or password (same message), 403 if the account is deactivated |
| `POST /auth/logout` | Any | none | Clears the cookie |
| `GET /auth/me` | Signed in | none | The current user |

## Users (admin)

| Method and path | Access | Notes |
| --- | --- | --- |
| `GET /users` | Admin | Filters: `role`, `className`, `isActive` (`true` or `false`), `q` (name or email). Sort: `createdAt`, `name`, `email`, `className` |
| `POST /users` | Admin | Body: `name`, `email`, `password`, `role` (`student` or `teacher`), `className` (students), `isActive` (default true). 409 duplicate email |
| `GET /users/[id]` | Admin, or the user themself | Students also receive `performance` (graded count, average, history, per-subject averages) |
| `PUT /users/[id]` | Admin, or the user themself | Admin may change `name`, `email`, `className` (students), `isActive`, `password`. Everyone else: `name` and `password` only, and a password change requires `currentPassword`. Admins cannot deactivate themselves |
| `DELETE /users/[id]` | Admin | Cannot delete yourself. Student: their submissions are deleted too. Teacher: 409 if they created assignments (deactivate instead). Removes them as class teacher |

## Classes

| Method and path | Access | Notes |
| --- | --- | --- |
| `GET /classes` | Public (names only) and signed in (full) | Public so the registration form can list classes. Signed-in users also get class teacher and `studentCount` |
| `POST /classes` | Admin | Body: `className`, `section`, `classTeacherId` (optional, must be a teacher), `academicYear` (`2026-2027`). 409 if the class and section exist |
| `PUT /classes/[id]` | Admin | Same body. Renaming updates the class label on its students and assignments |
| `DELETE /classes/[id]` | Admin | 409 while students or assignments still use the class |

## Assignments

| Method and path | Access | Notes |
| --- | --- | --- |
| `GET /assignments` | Any role | Admin: all. Teacher: own. Student: own class only. Filters: `q` (title), `subject`, `className` (not for students), `dueBefore`, `status` (student: `pending`, `submitted`, `graded`, `overdue`; teacher and admin: `active`, `closed`). Sort: `createdAt`, `dueDate`, `title`, `totalMarks`. Students get their `submission` summary on each item; others get `counts` (`total`, `graded`, `students`) |
| `POST /assignments` | Teacher | Body: `title` (3 to 120), `description`, `subject`, `className` (must exist), `dueDate` (future), `totalMarks` (1 to 1000). `teacherId` comes from the session |
| `GET /assignments/[id]` | Admin, owner teacher, student of that class | Student receives their `submission` including the answer; teacher receives `counts`. 403 for another teacher, 404 for another class's student |
| `PUT /assignments/[id]` | Owner teacher | `totalMarks` cannot go below marks already awarded; the class cannot change once submissions exist (409) |
| `DELETE /assignments/[id]` | Owner teacher, admin | Deletes the assignment and its submissions |

## Submissions

| Method and path | Access | Notes |
| --- | --- | --- |
| `GET /submissions` | Any role | Student: only their own (forced from the session). Teacher: only for their assignments, 403 if `assignmentId` belongs to someone else. Filters: `assignmentId`, `status` (`submitted`, `graded`), `q` (student name, teachers and admins). Sort: `submittedAt`, `marksObtained`, `status`, `updatedAt` |
| `POST /submissions` | Student | Body: `assignmentId`, `answer` (1 to 10000). The assignment must belong to the student's class (404 otherwise). 409 if already submitted |
| `GET /submissions/[id]` | Owner student, owner teacher, admin | Populated with student and assignment |
| `PUT /submissions/[id]` | Student (own) or teacher (owner) | Student: body `answer`, allowed until graded (409 afterwards); updates `submittedAt`. Teacher: body `marksObtained` (0 to total marks) and `teacherFeedback`; sets status to `graded`. Marks above the total return 400 |
| `DELETE /submissions/[id]` | Student (own, before grading), admin | Graded work cannot be withdrawn by the student |

## Statistics

| Method and path | Access | Result |
| --- | --- | --- |
| `GET /stats` | Any role | Admin: totals, active and inactive users, weekly submissions, users by role, average score per class, recent activity. Teacher: own assignment counts, pending and evaluated, recent submissions, upcoming deadlines, average per assignment. Student: assignment counts by state, average, performance series, subject averages, due soon, latest feedback |

## Authorization matrix

| Resource | Admin | Teacher | Student |
| --- | --- | --- | --- |
| Users | full | none | own profile |
| Classes | full | read | read |
| Assignments | read, delete | own: full | own class: read |
| Submissions | read, delete | own assignments: read, grade | own: create, read, edit until graded |

## Suggested API test flow

1. `POST /auth/login` as admin, then `POST /classes` and `POST /users` (a teacher and a student).
2. Log in as the teacher: `POST /assignments`.
3. Log in as the student: `GET /assignments`, `POST /submissions`, repeat the POST (expect 409).
4. Log in as the teacher: `PUT /submissions/[id]` with marks above the total (expect 400), then valid marks.
5. As the student: `GET /submissions/[id]` shows marks and feedback; request another student's id (expect 404).
6. Call `GET /users` as the student (expect 403) and any route after logout (expect 401).
