# Code guide

## The way of one request

Example: a student marks a lesson as completed.

1. **Page:** client/src/pages/course/LessonPage.jsx calls api.put('/lessons/ID/complete').
2. **Service:** client/src/services/api.js adds the login token.
3. **Route:** server/routes/courses.routes.js finds the address and runs three checks: protect (logged in?), allow('student') (right role?) and validate (right data?).
4. **Controller:** server/controllers/learning.controller.js does the work.
5. **Access rule:** server/utils/access.js checks that the student joined this course.
6. **Model:** server/models/LessonProgress.js saves the data in MongoDB.
7. The answer goes back to the page, and the page shows the new progress.

When something is wrong, the code throws new HttpError(403, 'message'). The central error handler in middleware/error.js sends it to the browser.

## Server folders

| Folder | Content |
|---|---|
| config | .env settings, database connection, brand file |
| models | Shape of the data |
| routes | Address, role and data check for each request |
| controllers | The work for each request |
| middleware | Login check, validation, upload, limits, errors |
| sockets | Real-time chat and online status |
| utils | Shared rules: access.js, files.js, progress.js, points.js, pdf.js, notify.js, reminders.js, ai.js |
| seed | Demo data |
| tests | Automatic API tests |

Read these four first: app.js, routes/courses.routes.js, utils/access.js, controllers/enrollments.controller.js

## Client folders

| Folder | Content |
|---|---|
| components | Reusable parts: ui.jsx (buttons, cards, tables, modals), Form.jsx, TrackBar.jsx, Doodle.jsx |
| pages/public | Website pages |
| pages/app | Pages after login |
| pages/course | The course room and its tabs |
| layouts | Top menu for the website, sidebar for the app |
| context | Shared state: login, theme, small messages, live connection |
| hooks | useFetch loads data and gives data, loading, error, reload |
| utils | Date and money format, category colours |

## Common changes

| I want to... | Open |
|---|---|
| change the name or logo | brand.config.json |
| change colours, glass or glow | client/src/index.css |
| add a course category | server/models/Course.js and client/src/utils/categories.js |
| add a doodle or its sentences | client/src/components/Doodle.jsx |
| change the points | XP in server/utils/points.js |
| change the demo courses | server/seed/content.js |
| add a sidebar link | client/src/layouts/menu.js, and a route in client/src/App.jsx |

## Security in short

- Passwords are hashed with bcrypt. The token has a version number, so a password change logs out all other devices.
- Buttons are hidden for the wrong role, but the server checks every request again.
- Private files have no public address. GET /api/files/:id checks the rule in utils/files.js first.
- The first bytes of an upload must match its type, so a renamed program is refused.
- Correct quiz answers are sent only after the quiz, and the server checks the time.
- The meeting link is sent only from 10 minutes before the class.

One thing to know: the token is kept in the localStorage of the browser. This is simple and common for student projects. An httpOnly cookie is safer against script attacks and is a good next step.

## AI helper (optional)

Add these lines to server/.env and restart the server. Use any service with an OpenAI-style chat API. The base address is the part before /chat/completions.

```
AI_API_KEY=your_key
AI_BASE_URL=https://the-service/v1
AI_MODEL=model_name
AI_DAILY_LIMIT=20
```

The helper finds the lessons that share the most words with the question, and sends only those lessons to the AI. The answer shows the lesson names. Summaries and quizzes are saved as drafts until the trainer publishes them. Without a key, all AI buttons are hidden.
