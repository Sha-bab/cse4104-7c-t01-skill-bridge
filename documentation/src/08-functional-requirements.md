# 08 — Functional Requirements (MVP)

> `FR-01`–`FR-61` come from the SRS. Only `MVP` rows are built; `CUT` rows are listed in §7 so nothing is lost. `FR-Gxx` are derived requirements (Proposal / UC diagram / ER).
> "Adjusted" means the MVP implements a simplified version.

## 1. Authentication and accounts

| ID | Requirement | Note |
|---|---|---|
| FR-01 | Student registers with name, email, student ID, password. | + department, semester, section |
| FR-02 | Faculty registers with email, password, department. | + name; expertise/achievements |
| FR-03 | Login with ID/email + password. | |
| FR-04 | Faculty login with email + password. | same endpoint as FR-03 |
| FR-05 | Admin logs in via separate admin panel. | |
| FR-06 | Suspended/blocked accounts cannot log in; reason shown. | |
| FR-07 | Change password after verifying current. | |
| FR-G01 | Admin approves/rejects institutional ID verification (students **and** faculty). | |
| FR-G02 | Email OTP at registration (expire, resend, attempt limit). | |

## 2. Student / faculty functions

| ID | Requirement | Note |
|---|---|---|
| FR-08 | Personal dashboard. | **Adjusted:** my notes, my requests, notifications (no stars) |
| FR-09 | Update profile: name, About, picture, password. | |
| FR-10 | List skills offered. | |
| FR-G12 | List skills wanted. | |
| FR-12 | Upload notes. | **Adjusted:** PDF only |
| FR-13 | Uploads stay `pending` until approved. | |
| FR-14 | Notified on approve/reject with reason. | |
| FR-16 | Download approved notes. | |
| FR-35 | Faculty profile: department, expertise, achievements. | |
| FR-37 | Faculty share notes. | Same upload flow as students |
| FR-22 | Post a skill request for anyone to respond to. | **Adjusted:** "Open requests" page, no feed |
| FR-G09 | Volunteer on a request; learner sees all volunteers. | replaces accept/decline |
| FR-G10 | Learner selects a mentor. | |
| FR-24 | Arrange a session: date, time, mode, location or meeting link. | **Adjusted:** link is pasted |
| FR-25 | Text chat between learner and mentor. | |
| FR-26 | After completion, learner rates and reviews mentor. | |

## 3. AI assistance

| ID | Requirement | Note |
|---|---|---|
| FR-27 | Upload own note and discuss it with AI. | |
| FR-G13 | Q&A over approved notes with citations. | |
| FR-G14 | Text extraction + embedding indexing of approved and private notes. | |
| FR-28 | AI summary and easy explanation. | |
| FR-29 | AI MCQ quiz with answers and explanations. | **Adjusted:** quiz only; flashcards CUT |

## 4. Admin

| ID | Requirement | Note |
|---|---|---|
| FR-46 | Admin panel login. | |
| FR-47 | Dashboard summary. | **Adjusted:** pending verifications, pending notes, user counts |
| FR-48 | View/manage users and faculty. | **Adjusted:** suspend / block / reinstate (no hard remove) |
| FR-51 | Approve or reject notes (reason on reject). | |
| FR-54 | Add courses. | |
| FR-55 | Add teachers against courses. | Verified `faculty` user linked via `CourseFaculty` (DEC-25) |

## 5. General system

| ID | Requirement | Note |
|---|---|---|
| FR-58 | Store all data in the database. | |
| FR-59 | In-app notifications. | Events in `11-appflow.md` §6 |
| FR-60 | Search and filter notes, courses, skills, users. | |
| FR-G16 | Filter notes by course code, teacher, department, semester, section. | |
| FR-61 | Track views/downloads/stars. | **Adjusted:** only review average + count; counters CUT |

## 6. Traceability: FR → module

| Module | FRs |
|---|---|
| `auth` | FR-01–07, 46, G01, G02 |
| `users` | FR-08–10, 35, G12 |
| `courses` | FR-54, 55 |
| `resources` | FR-12–14, 16, 37, 51, 60, 61, G16 |
| `skill-requests` / `sessions` | FR-22, 24, 26, G09, G10 |
| `chat` | FR-25 |
| `notifications` | FR-14, 59 |
| `ai` | FR-27–29, G13, G14 |
| `admin` | FR-47, 48, 51, G01 |

## 7. CUT requirements (not built this semester)

| ID | Requirement | Reason |
|---|---|---|
| FR-11 | Project links | Not core |
| FR-15, 45 | View/download statistics | Needs `resource_interaction`; revive #4 |
| FR-17–20, 38, 40, 52, G03 | Feed, stars, leaderboard, comments | Not a core pillar |
| FR-21, FR-23 | Direct request, accept/decline | Public flow only |
| FR-29 (flashcards), 30, 31, 32, G15 | Flashcards, viva, exam topics, note checker, shorten/expand | Add later via AI registry |
| FR-33, 49, 50, 53, G05 | Reports, restricted-account views, warn/restrict/block | Admin suspend/block remains |
| FR-34, 36, 39, 41–44 | Research interest, classes/seminars, queries, student search | Faculty extras |
| FR-56, 57 | Platform stats, skill-share oversight | Read-only; later |
| G04, G07, G08, G19 | Reputation, collaboration posts, reminders, moderator | Not core |
| G06 | Video approval | Videos CUT |
| G11 (auto) | Generated Google Meet link | Pasted link in MVP |
| G17, G18, G20 | Personalised feed, semantic recs, teacher AI tools | Stretch/later |
