# Database schema

The database is named laplearn. Every model is one file in server/models. All models have createdAt and updatedAt, except AiUsage. The picture is in docs/diagrams/er-diagram.png.

## People and files

| Model | Purpose | Important fields |
|---|---|---|
| User | Admin, trainers and students in one collection | email (unique), password (hash), role, isActive, isOwner, savedCourses, xp, streak |
| StoredFile | One record for each private file | owner, purpose, course / conversation / application, storedName |
| Notification | Messages of the bell | user, type, title, link, isRead |
| ContactMessage | Public contact form | name, email, subject, message, isRead |
| Setting | One record with site settings | supportEmail, registrationOpen |

## Learning

| Model | Purpose | Important fields |
|---|---|---|
| Course | A course | trainer, category, level, fee, status, certificate rules, rating average |
| Lap | A module of a course | course, title, order |
| Lesson | A lesson of a lap | lap, course, content, videoUrl, materials[ ], summary |
| Batch | A group with dates and seats | course, seatLimit, seatsTaken |
| Enrollment | A student in a course | student + course (unique), batch, status |
| LessonProgress | Lesson done, and the private note | student + lesson (unique), completed, note |
| LiveSession | A live class | course, batch, startAt, durationMin, link, status |
| Attendance | One mark for each student and class | session + student (unique), status |
| Assignment, Submission | Tasks and student work | dueAt, maxMarks / assignment + student (unique), marks, isLate |
| Quiz, QuizAttempt | Quizzes and results | questions[ ] / quiz + student + attemptNo (unique), expiresAt, answers |
| Doubt | Question with answers[ ] | course, author, solved |
| Announcement | News | scope (all, course, batch) |
| Review | Rating after completion | student + course (unique), courseRating, trainerRating |

## Internships, certificates, money

| Model | Purpose | Important fields |
|---|---|---|
| Internship | A role | mentor, mode, payType, seats, seatsTaken, lastDate |
| Application | A student's application and internship | internship + student (unique), status, history[ ], offerNumber, finalReport, score |
| InternTask | Task or project | application, dueAt, status |
| WorkLog | Daily or weekly log | application, date, hours, mentorComment |
| Certificate | Issued certificate | certificateId (unique), student + source (unique), revoked |
| Payment | Fee with entries[ ] | source (unique), amount, paid, entries with receipt numbers |
| Conversation, Message | One-to-one chat | student + trainer (unique) / sender, text, file, seenAt |
| AiUsage | Daily AI counter | user + day (unique), count |

## What was merged, and why

- **Material is inside Lesson.** Material is always shown with its lesson, so one read is enough. The file details are in StoredFile, which protects all private files with one rule.
- **Questions are inside Quiz, answers are inside Doubt, receipts are inside Payment.** They are never used alone.
- **The private note is inside LessonProgress.** Both belong to one student and one lesson.
- **Added:** StoredFile, Setting and AiUsage.

## How wrong data is prevented

- **Double enrollment:** the unique index on student + course.
- **Overfull batch:** the seat is taken in one step, and only when seatsTaken is lower than seatLimit. Two approvals at the same time cannot both get the last seat.
- **Paying too much:** the balance check and the save are one step too.
- **Two admins at the start:** isOwner has a unique index, so only one first user can win.
- **Two certificates:** the unique index on student + source.
