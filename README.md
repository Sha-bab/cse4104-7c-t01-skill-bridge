# Skill Bridge
An AI-Powered Academic Collaboration and Skill-Sharing Platform

## Project Description

Skill Bridge is a campus-only web platform where students, teachers, and alumni can share course notes, teach skills to each other, and get recognised for their contributions. Every member is verified through a university email and institutional ID, helping maintain a genuine and trustworthy academic community.

Currently, academic study materials are scattered across Facebook groups, Google Drive, and YouTube. Juniors and seniors rarely collaborate, and students lack a trusted platform to share and teach their skills. Skill Bridge addresses these challenges by bringing organised academic resources, peer mentoring, and AI-powered learning assistance together in one platform.

The AI assistant uses Retrieval-Augmented Generation (RAG) to answer questions using approved course materials with source citations. It can also transform study notes into quizzes, flashcards, summaries, and viva questions while helping teachers prepare learning materials and assessments.

**Skill Bridge — Learn Together. Share Knowledge. Build Skills.**

## Team Information

| Field         | Details        |
| --------------| ---------------|
| **Team Name** | CSE4104-7C-T01 |
| **Section**   | 7C             |
| **Team Leader** | Muhammad Shabab Sayem (11230321377) |

### Team Members

|No.| Member Name            | Student ID  |
| - | -----------------------| ------------|
| 1 | Shabab Sayem           | 11230321377 |
| 2 | Afifah Tasnova         | 11230321532 |
| 3 | Maksudul Hassan Pranto | 11230321567 |

## Proposed Features

### 1. Verified Registration and Profiles
- Separate student and teacher registration.
- University email verification and admin ID verification.
- Profiles displaying skills offered and skills wanted.
- Reputation scores and achievement badges.

### 2. Personalised Academic Feed
- Recommended notes, videos, and people based on department, semester, and courses.
- Keyword search across academic resources and user profiles.

### 3. Notes and Video Sharing
- Upload PDFs, DOCX files, slides, and educational videos.
- Organised by course, teacher, semester, and section.
- Admin approval before publication.
- Ratings, reviews, and content reporting.

### 4. AI Learning Assistant
- Question answering with citations from approved academic notes.
- Automatic note summarisation.
- Quiz and flashcard generation.
- Viva questions and model answers.
- Identification of important exam topics.
- AI-powered note checker.

### 5. Peer-to-Peer Skill Exchange
- Students can post requests to learn specific skills.
- Other students can volunteer as peer mentors.
- Online sessions through Google Meet or in-person meetings.
- In-app text chat and post-session ratings.

### 6. Platform Management and Safety
- Role-based access for students, teachers, and administrators.
- Admin dashboards for verification and content moderation.
- Notifications and user management.
- Block and report functionality.

### 7. Teacher Tools (Later Phase)
- Resource usage analytics.
- AI-assisted quiz and assessment generation.
- Student progress monitoring.

## Technology Stack

| Layer              | Technology                                        |
| ------------------ | ------------------------------------------------- |
| **Frontend** | React (Vite), React Router, Tailwind CSS, TanStack Query|
| **Backend** | Node.js, Express (TypeScript) |
| **Database** | MongoDB Atlas with Mongoose |
| **Vector Search** | MongoDB Atlas Vector Search |
| **Authentication** | JWT with refresh tokens, bcrypt |
| **File Storage** | Cloudinary or AWS S3 / Cloudflare R2 |
| **AI** | LLM API (e.g. Google Gemini), Hugging Face models |
| **Video Meetings** | Google Calendar API (Google Meet links) |
| **Email** | Resend, SendGrid, or Brevo |
| **Deployment** | Vercel/Netlify, Render/Railway, GitHub Actions. |

## Current Development Progress

### Backend (`server/`) — Core Deliverable Implemented
- **Architecture & Setup:** Modular Express + TypeScript backend (`server/src/modules/`) with Zod environment/request validation, centralized error handling, rate limiting, and `/api/v1/health`.
- **Database (`MongoDB Atlas` + `Mongoose 8`):** 29 Mongoose models defined (21 active collections for the core deliverable; 8 models prepared for later-phase features).
- **Authentication & RBAC:** Student/faculty registration with university-domain checks, 6-digit email OTP verification, JWT access + rotating `httpOnly` refresh cookies, separate admin login, and role/verification guards.
- **Administration:** Admin dashboard, institutional ID verification queue (approve/reject), user suspend/block/reinstate, course & faculty assignment, and note approval/reindexing.
- **Academic, Skills & Profiles:** Departments, courses, skills catalogue, student offered/wanted skills, profile updates, avatar upload/streaming, and user dashboard summary.
- **Notes & Reviews:** PDF note upload (stored in MongoDB GridFS), admin approval workflow, filtered library search, authenticated downloads, and 1–5 ratings/reviews.
- **AI Learning Assistant (RAG):** PDF text extraction & chunking, Gemini embeddings + Atlas Vector Search (`note_chunk`), grounded Q&A with citations, summary/quiz generation, and private AI note threads.
- **Skill Exchange, Sessions & Real-Time Chat:** Skill requests, mentor volunteering & selection, session scheduling/completion/reviews, REST + Socket.IO chat, and live in-app notifications.

### Frontend (`client/`) — MVP Built (Step 18)
- **Pages & Routing:** 24 pages across student/faculty and admin route trees (`/welcome`, `/login`, `/register`, `/verify-email`, `/`, `/profile`, `/users/:id`, `/notes`, `/notes/:id`, `/notes/upload`, `/my-notes`, `/ai`, `/ai/history`, `/skills`, `/skills/new`, `/skills/:id`, `/chat`, `/notifications`, `/admin`, `/admin/verifications`, `/admin/users`, `/admin/notes`, `/admin/courses`).
- **API & Real-Time:** Axios client (`services/api.ts`) with in-memory access token, shared refresh-token rotation, blob PDF/avatar fetching, and Socket.IO (`context/Realtime.tsx`) for live chat and notifications.
- **Quality & Testing:** TypeScript strict mode (`0` errors), Vite production build passing, and `18` automated Vitest + React Testing Library tests passing (`npm test`). See [frontend-progress.md](documentation/reports/frontend-progress.md) for details.

### Remaining Work
- Run the full end-to-end demo checklist (`documentation/frontend-demo-checklist.md`) against the live backend.
- Complete Part 2 of the backend readiness audit with authenticated admin/student/faculty responses.
- Configure the MongoDB Atlas Vector Search index and Gemini API key on the deployed environment.

## Project Structure

- `client/` — React + Vite + Tailwind CSS frontend
- `server/` — Express + TypeScript backend (`npm run dev`, `npm run seed`, `npm run sync-indexes`)
- `documentation/` — SRS, PRD, architecture docs, and progress reports

