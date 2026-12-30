# API documentation

Base address: http://localhost:5000/api

Send the login token with every request that needs a login:

```
Authorization: Bearer YOUR_TOKEN
```

- Data is sent and received as JSON. Requests with files use multipart/form-data.
- Lists with pages return items, total, page and pages.
- Every error looks like the example below. "fields" is present only for form errors.

```json
{ "message": "title: This field is required", "fields": { "title": "This field is required" } }
```

| Status | Meaning |
|---|---|
| 200, 201 | Success, created |
| 400 | Wrong data |
| 401 | Not logged in, or the login has expired |
| 403 | Logged in, but not allowed |
| 404 | Not found |
| 409 | Conflict, for example a full batch or a double request |
| 410 | The certificate was cancelled |
| 429 | Too many attempts, or the daily AI limit is used |

## Login and profile

| Method | Address | Who | What it does |
|---|---|---|---|
| POST | /auth/register | Everyone | Create an account. The first account becomes admin, all others are students |
| POST | /auth/login | Everyone | Log in and get a token |
| GET | /auth/me | Logged in | The logged-in user |
| PUT | /auth/password | Logged in | Change the password. Old tokens stop working |
| PUT | /profile | Logged in | Save profile, notification choices and league setting |
| POST | /profile/photo | Logged in | Upload a profile photo (form field: file) |
| POST | /profile/resume | Student | Upload a resume (form field: file) |
| POST | /profile/saved-courses/:courseId | Student | Save or unsave a course |
| GET | /achievements | Student | XP, streak, place and badges |
| GET | /leaderboard | Logged in | Top 20 students by XP |

## Public website

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /public/home | Everyone | Data for the home page |
| GET | /public/site | Everyone | Contact details and switches |
| GET | /public/courses | Everyone | Published courses. Query: search, category, level, price, sort, page |
| GET | /public/courses/:id | Everyone | One course with laps, batches and reviews |
| GET | /public/internships | Everyone | Open internships. Query: search, mode, domain, payType, page |
| GET | /public/internships/:id | Everyone | One internship |
| GET | /public/trainers | Everyone | Trainers with courses and ratings |
| GET | /public/verify/:code | Everyone | Check a certificate. Returns name, course and date |
| POST | /public/contact | Everyone | Send a contact message |

## Courses, batches and learning

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /courses | Logged in | My courses. The admin sees all courses |
| POST | /courses | Admin, trainer | Create a course |
| GET | /courses/:id | Logged in | Course room with laps, lessons and progress |
| PUT | /courses/:id | Admin, trainer | Edit a course |
| PUT | /courses/:id/status | Admin, trainer | Publish, archive or move back to draft |
| POST | /courses/:id/thumbnail | Admin, trainer | Upload a thumbnail (form field: file) |
| GET | /courses/:id/students | Admin, trainer | Students with progress and attendance |
| POST | /courses/:id/laps | Admin, trainer | Add a lap |
| PUT | /laps/:lapId | Admin, trainer | Rename a lap |
| PUT | /laps/:lapId/move | Admin, trainer | Move a lap up or down |
| DELETE | /laps/:lapId | Admin, trainer | Delete an empty lap |
| POST | /laps/:lapId/lessons | Admin, trainer | Add a lesson |
| GET | /lessons/:lessonId | Logged in | Read a lesson |
| PUT | /lessons/:lessonId | Admin, trainer | Edit a lesson or publish its summary |
| PUT | /lessons/:lessonId/move | Admin, trainer | Move a lesson up or down |
| DELETE | /lessons/:lessonId | Admin, trainer | Delete a lesson |
| POST | /lessons/:lessonId/materials | Admin, trainer | Add a file (form field: file) or a link (url) |
| DELETE | /lessons/:lessonId/materials/:materialId | Admin, trainer | Delete a material |
| GET | /courses/:id/batches | Logged in | Batches of a course |
| POST | /courses/:id/batches | Admin, trainer | Add a batch |
| PUT | /batches/:batchId | Admin, trainer | Edit a batch |
| DELETE | /batches/:batchId | Admin, trainer | Delete an unused batch |
| POST | /enrollments | Student | Ask to join a batch |
| DELETE | /enrollments/:id | Student | Cancel a waiting request |
| GET | /enrollments | Admin | All requests. Query: status, search, course, page |
| PUT | /enrollments/:id/approve | Admin | Approve and take a seat |
| PUT | /enrollments/:id/reject | Admin | Reject a request or remove a student |
| PUT | /lessons/:lessonId/complete | Student | Mark a lesson as done or not done |
| PUT | /lessons/:lessonId/note | Student | Save a private note |
| GET | /courses/:id/certificate-rules | Student | Which certificate rules are met |
| POST | /courses/:id/review | Student | Rate the course and the trainer |

## Live classes, assignments, quizzes, doubts

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /sessions | Logged in | Live classes. Query: course |
| POST | /sessions | Admin, trainer | Plan a live class |
| PUT | /sessions/:id | Admin, trainer | Edit or reschedule |
| PUT | /sessions/:id/cancel | Admin, trainer | Cancel a class |
| PUT | /sessions/:id/recording | Admin, trainer | Save a recording link |
| POST | /sessions/:id/join | Logged in | Get the meeting link (from 10 minutes before the start) |
| GET | /sessions/:id/attendance | Admin, trainer | Attendance list of a class |
| PUT | /sessions/:id/attendance | Admin, trainer | Save attendance |
| GET | /attendance/mine | Student | My attendance in each course |
| GET | /assignments | Logged in | Assignments. Query: course |
| POST | /assignments | Admin, trainer | Create an assignment (optional form field: file) |
| PUT | /assignments/:id | Admin, trainer | Edit an assignment |
| DELETE | /assignments/:id | Admin, trainer | Delete an assignment without submissions |
| POST | /assignments/:id/submit | Student | Submit file, text or link |
| GET | /assignments/:id/submissions | Admin, trainer | Submissions of an assignment |
| PUT | /submissions/:submissionId/grade | Admin, trainer | Give marks or return the work |
| GET | /quizzes | Logged in | Quizzes of a course. Query: course |
| GET | /quizzes/results/mine | Student | My quiz results |
| POST | /quizzes | Admin, trainer | Create a draft quiz |
| PUT | /quizzes/:id | Admin, trainer | Edit a quiz |
| PUT | /quizzes/:id/publish | Admin, trainer | Publish or hide a quiz |
| DELETE | /quizzes/:id | Admin, trainer | Delete an unused quiz |
| GET | /quizzes/:id/attempts | Admin, trainer | All attempts of a quiz |
| POST | /quizzes/:id/start | Student | Start or continue an attempt. Correct answers are not sent |
| POST | /attempts/:attemptId/submit | Student | Submit answers. The server checks the time and marks them |
| GET | /attempts/:attemptId | Logged in | Result review |
| GET | /doubts | Logged in | Doubts of a course. Query: course, solved |
| POST | /doubts | Logged in | Ask a doubt |
| POST | /doubts/:id/answers | Logged in | Answer a doubt |
| PUT | /doubts/:id/solved | Logged in | Mark as solved or open |
| DELETE | /doubts/:id | Logged in | Delete a doubt |
| GET | /announcements | Logged in | My announcements. Query: course |
| POST | /announcements | Admin, trainer | Write to a batch, a course or everyone |
| DELETE | /announcements/:id | Admin, trainer | Delete an announcement |

## Internships

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /internships | Admin, trainer | Internships I manage |
| POST | /internships | Admin, trainer | Create an internship |
| PUT | /internships/:id | Admin, trainer | Edit an internship |
| POST | /internships/:id/apply | Student | Apply with a note and resume (form field: file) |
| GET | /applications | Logged in | Applications. Query: internship, status, search, page |
| GET | /applications/:id | Logged in | One application with tasks and work logs |
| PUT | /applications/:id/status | Admin, trainer | Move to the next status |
| GET | /applications/:id/offer-letter | Logged in | Offer letter PDF |
| POST | /applications/:id/tasks | Admin, trainer | Assign a task or project |
| DELETE | /tasks/:taskId | Admin, trainer | Delete an unused task |
| PUT | /tasks/:taskId/submit | Student | Submit task work |
| PUT | /tasks/:taskId/review | Admin, trainer | Approve or ask for changes |
| POST | /applications/:id/logs | Student | Add a work log |
| PUT | /logs/:logId/comment | Admin, trainer | Comment on a work log |
| POST | /applications/:id/report | Student | Submit the final report (form field: file) |
| PUT | /applications/:id/evaluation | Admin, trainer | Save score and comments |

## Dashboard, chat, files, certificates, payments

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /dashboard | Logged in | Dashboard of the logged-in role |
| GET | /calendar | Logged in | Events of a month. Query: from, to |
| GET | /search | Logged in | Quick search. Query: q |
| GET | /files/:id | Logged in | Download a private file after an access check |
| GET | /chats | Student, trainer | My chats and allowed contacts |
| POST | /chats | Student, trainer | Start a chat |
| GET | /chats/unread | Student, trainer | Number of unread messages |
| GET | /chats/:id/messages | Student, trainer | Messages. Query: before |
| POST | /chats/:id/messages | Student, trainer | Send a file or text (form field: file) |
| GET | /notifications | Logged in | My notifications. Query: unread, page |
| PUT | /notifications/read-all | Logged in | Mark all as read |
| PUT | /notifications/:id/read | Logged in | Mark one as read |
| GET | /certificates | Logged in | Certificates I may see |
| POST | /certificates/course/:courseId/claim | Student | Claim my course certificate |
| POST | /certificates/course/:courseId/issue | Admin, trainer | Issue for a student who meets the rules |
| GET | /certificates/:id/pdf | Logged in | Certificate PDF with QR code |
| PUT | /certificates/:id/revoked | Admin | Cancel a certificate or make it valid again |
| GET | /payments | Admin, student | Payments and balance. Query: state, search, page |
| POST | /payments/:id/entries | Admin | Record a payment |
| GET | /payments/receipts/:receiptNo | Admin, student | Receipt PDF |

## Admin

| Method | Address | Who | What it does |
|---|---|---|---|
| GET | /admin/users | Admin | Users. Query: role, active, search, page |
| GET | /admin/users/:id | Admin | One user with courses, internships and payments |
| POST | /admin/trainers | Admin | Create a trainer account |
| GET | /admin/trainer-options | Admin | Short trainer list for forms |
| PUT | /admin/users/:id/active | Admin | Activate or deactivate an account |
| PUT | /admin/users/:id/password | Admin | Set a new password for a user |
| GET | /admin/contact-messages | Admin | Messages of the contact form |
| PUT | /admin/contact-messages/:id | Admin | Mark as read or new |
| GET | /admin/settings | Admin | Site settings |
| PUT | /admin/settings | Admin | Save site settings |
| GET | /admin/reports/:type | Admin | Report. Types: students, enrollments, attendance, quizzes, internships, revenue. Query: from, to, format=csv |

## AI helper (optional)

| Method | Address | Who | What it does |
|---|---|---|---|
| POST | /ai/courses/:courseId/ask | Logged in | Ask the AI helper (optional feature) |
| POST | /ai/lessons/:lessonId/summary | Admin, trainer | Draft a lesson summary with AI |
| POST | /ai/lessons/:lessonId/quiz | Admin, trainer | Draft a quiz with AI |

## Live events (Socket.IO)

Connect with the same token:

```js
const socket = io("http://localhost:5000", { auth: { token } });
```

| Direction | Event | Data |
|---|---|---|
| Browser to server | chat:send | conversationId, text. The answer has ok and message |
| Browser to server | chat:typing | conversationId, typing |
| Browser to server | chat:seen | conversationId |
| Server to browser | chat:message | The new message |
| Server to browser | chat:typing | conversationId, typing |
| Server to browser | chat:seen | conversationId, seenAt |
| Server to browser | chat:presence | userId, online |
| Server to browser | notification | The new notification |

The server checks the login and the membership of the chat for every event.
