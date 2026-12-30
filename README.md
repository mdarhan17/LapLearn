# LapLearn

**One lap closer to your career.**

LapLearn is a course and internship management platform for colleges. Students learn in small modules called laps, trainers teach and guide interns, and the admin manages everything.

Built with MongoDB, Express, React and Node.js (MERN).

![Home page](docs/screenshots/home.png)
![Student dashboard](docs/screenshots/student-dashboard.png)
![Dark mode](docs/screenshots/dark-mode-league.png)

## What you need

- Node.js 22 or newer (nodejs.org)
- MongoDB: a local MongoDB server, or a free MongoDB Atlas cluster (see docs/MONGODB_ATLAS.md)
- VS Code (or any editor)

## Start on Windows

Open a terminal (Command Prompt) and follow the steps. "Run in" tells you the folder.

**1. Install the packages.** Run in: laplearn

```
npm run install:all
```

**2. Create the settings file.** Run in: laplearn\server

```
cd server
copy .env.example .env
```

**3. Create a secret key.** Run in: laplearn\server

```
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Open server\.env in VS Code. Paste the result after JWT_SECRET= and check MONGO_URI. The database name laplearn must be in the address.

**4. Add the demo data (optional).** Run in: laplearn\server

```
npm run seed
```

**5. Start the website and the API.** Run in: laplearn

```
cd ..
npm run dev
```

**6. Open** http://localhost:5173 in your browser. Press Ctrl + C in the terminal to stop.

## Demo login

| Role | Email | Password |
|---|---|---|
| Admin | admin@laplearn.demo | Admin@123 |
| Trainer | arjun@laplearn.demo (also fathima@, kiran@) | Trainer@123 |
| Student | asha@laplearn.demo (also rahul@, sneha@ and 12 more) | Student@123 |

Certificate for the verify page: LAP-2026-DEMO2345

These passwords are public. Do not use the demo data on a real website.

Without demo data, the first person who registers becomes the admin.

## All commands

| Command | Run in | What it does |
|---|---|---|
| npm run install:all | laplearn | Installs all packages |
| npm run dev | laplearn | Starts API (5000) and website (5173) |
| npm run seed | server | Adds demo data. Never deletes anything |
| npm run seed -- --reset | server | DELETES all LapLearn data, then adds demo data |
| npm test | server | Runs the API tests on a separate test database |
| npm run build | laplearn | Builds the website for production |
| npm start | laplearn | Starts the finished app on http://localhost:5000 |

The live class "React questions hour" of the demo starts 5 minutes after you run the seed command, so you can try the Join button at once.

## Problems and answers

| Message | What to do |
|---|---|
| The database name is missing in MONGO_URI | Add /laplearn after the server address in server\.env |
| JWT_SECRET is missing | Do step 3 |
| MongoDB is not connected | Start your local MongoDB service, or check the Atlas password and IP access list |
| Port 5000 is already in use | Close the other program. Or change PORT in server\.env and the api address in client\vite.config.js |
| ws proxy error: EPIPE (only with npm run dev) | Harmless. A browser tab was closed while the chat was connected |
| npm.ps1 cannot be loaded (PowerShell) | Use Command Prompt instead of PowerShell |

## Change the name or logo

Name, tagline, caption, colours for PDFs and the logo are in one file: brand.config.json

## Extra features

XP points, daily streak, nine badges, league table, focus timer, calendar, quick search (Ctrl + K), private lesson notes, saved courses, confetti, and 18 original doodle characters with eyes that follow the mouse. Lappy, the helper in the corner, gives tips and can be hidden.

## Limits of this version

- Payments are recorded by hand. No online payment is connected.
- LapLearn does not send emails. The admin can set a new password for a user.
- Live classes open in Google Meet or Zoom. The trainer pastes the link.
- The AI helper is off until you add a key. See docs/CODE_GUIDE.md.

## Documents

| File | Content |
|---|---|
| docs/MONGODB_ATLAS.md | Free cloud database, step by step |
| docs/API.md | All API addresses |
| docs/LapLearn.postman_collection.json | Import this file in Postman |
| docs/DATABASE.md | Models and why some were merged |
| docs/diagrams | DFD level 0 and 1, use case and ER diagram |
| docs/CODE_GUIDE.md | How the code works, in simple English |
| docs/PRESENTATION.md | Demo steps and viva questions |
| docs/DEPLOYMENT.md | GitHub and deployment |
| docs/TEST_REPORT.md | What was tested and what was not |
