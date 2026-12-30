# Presentation notes

## One minute introduction

"Colleges often use one tool for courses, another for live classes and a spreadsheet for internships. LapLearn brings them together. A course is a race with small laps, so students always know where they are. When they finish, they can work as an intern and get a certificate that anyone can check with a QR code. It is built with MongoDB, Express, React and Node.js."

## Before the demo

Run in: laplearn\server

```
npm run seed -- --reset
```

This deletes all LapLearn data and creates fresh demo data. A live class starts 5 minutes later, so you can show the Join button. Open two different browsers, for example Chrome and Edge, for the live chat.

## Demo steps (about 10 minutes)

1. **Home page.** Click the stops on the track. Point at the lanes. Click a doodle.
2. **Verify.** Enter LAP-2026-DEMO2345. Only name, course and date are shown.
3. **Admin** (admin@laplearn.demo). Show the charts, approve one enrollment, record a payment and open the receipt.
4. **Trainer** (arjun@laplearn.demo). Open the MERN course. Show laps, live classes, attendance, and review one submission.
5. **Student** (asha@laplearn.demo). Press Continue learning, mark a lesson as completed, then take a quiz.
6. **Chat.** Put the trainer and the student next to each other. Show typing, seen and online status.
7. **Internship.** Open My internships. Show tasks, work logs and the offer letter.
8. **Certificate.** Download it and scan the QR code. A phone can open the link only after deployment, because localhost works only on your computer.
9. **Reports.** Choose a date range and export a CSV.
10. **Dark mode and phone view.** Press F12 and use the device toolbar.

## Viva questions

**Why MongoDB?** The data is a set of documents. A quiz with its questions is one document, so one read is enough. Mongoose adds rules, references and indexes.

**What is JWT?** A signed text with the user id. The browser sends it with each request. The server checks the signature with the secret key, so nobody can change it.

**How do you save passwords?** As a bcrypt hash. It cannot be turned back into the password.

**A student changes the id in the URL. What happens?** The server checks the owner or the enrollment for each request and answers 403.

**How do you stop an overfull batch?** The check and the change are one MongoDB operation: increase seatsTaken only when it is lower than seatLimit.

**How does the chat work?** Socket.IO keeps a connection open. The server saves each message and sends it to the room of the receiver. Access is checked for every message.

**Can a student find the quiz answers in the browser?** No. Before submission the server sends only questions and options. The server also checks the time and marks the answers.

**Why is the live link hidden before the class?** The link is not in the list. The server sends it from 10 minutes before the start.

**How is the certificate verified?** Each one has a unique ID, saved in the database. The QR code opens the public page with this ID. The admin can cancel a certificate.

**Difference between authentication and authorization?** Authentication: who are you? Authorization: what may you do? Here they are protect and allow in middleware/auth.js.

**What is middleware?** A function between the request and the controller, for example login check, validation or upload.

**Why Context API and not Redux?** Only login, theme and the live connection are shared. Context is enough and simpler.

**What does useEffect do?** It runs code after React draws the page, for example to load data.

**What are the limits of your project?** No online payment, no emails, and the video call is outside the app. Files are saved on the server disk.

**What would you add next?** Online payment, email reset for passwords, cloud file storage and a mobile app.
