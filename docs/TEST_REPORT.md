# Test report

Tested on 29 December 2026 with Node.js 22, MongoDB 9.0 and Chromium on Linux, from a clean copy of the ZIP file.

## Automatic API tests: 44 of 44 passed

Run them yourself in laplearn\server with npm test. They use a separate database that must end with _test.

| File | What it checks |
|---|---|
| auth.test.js | First user becomes admin (also with two at the same time), login, login limit, password change, deactivation |
| permissions.test.js | Roles, own courses only, private files, wrong file types, live link time, attendance, reports |
| enrollment.test.js | Double request, last seat with two approvals at once, payments, receipts |
| learning.test.js | Submissions, late work, quizzes, points, certificate rules, public verify page |
| internship.test.js | The full path from application to certificate |
| chat.test.js | Who may chat, live message, typing, seen, online status, chat files |
| ai.test.js | AI off without a key, sources, daily limit, drafts |

## Browser test: 36 steps passed

A full run with a visitor, a student, two trainers and the admin: contact form, verify, search, register, create and publish a course, upload, enroll, approve, payment, plan and join a class, assignment, marks, quiz with page refresh, lessons, certificate, review, live chat between two browsers, internship from application to completion, doubts, announcements, attendance, new trainer, deactivation, reports, CSV and quick search.

All pages were also opened as visitor, admin, trainer and student in phone size (375 px, light and dark mode) and desktop size (light mode, and dark mode on a few pages). No page was wider than the screen, and there were no unexpected browser errors. The QR code of a certificate was read by a program and has the right address.

## Not tested

- **Windows.** The commands are standard, but they were run on Linux.
- **MongoDB Atlas.** The app was tested with a real local MongoDB server only.
- **A real AI service.** The AI helper was tested with a small fake server.
- **A real Google Meet or Zoom call.** Only the opening of the link was tested.
- **Firefox, Safari and real phones.** Only Chromium was used.
- **Deployment on Render or a VPS,** and many users at the same time.
