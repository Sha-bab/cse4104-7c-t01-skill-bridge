# Frontend demo checklist

Run with two browsers (or one normal + one private window). Tick each box.

## Setup
- [ ] `server` and `client` running; `client/.env` points to the API
- [ ] Seed data: departments, admin account, at least one verified faculty member
- [ ] Two student accounts ready (A and B), both verified

## Demo script (01-prd.md §6)
1. [ ] `/welcome` shows the landing page; Register opens the form
2. [ ] Register student, enter the emailed code, home shows "ID check pending"
3. [ ] Admin login (`/admin/login`): approve the student under Verifications
4. [ ] Admin adds a course and assigns the faculty teacher (Courses)
5. [ ] Student uploads a PDF: My notes shows **Pending**
6. [ ] Admin previews and approves; student gets a notification; note is in the library; course filter works
7. [ ] Student B downloads the note and leaves a review
8. [ ] AI: question about the note returns an answer **with source chips**; an unrelated question returns "couldn't find this"
9. [ ] AI: summary and quiz generate; quiz reveals correct answer and explanation
10. [ ] A posts a skill request, B clicks "I can help", A selects B
11. [ ] A and B chat; messages appear instantly and the other side's bell count rises
12. [ ] Either schedules a session with a pasted link; either marks it complete; A reviews B
13. [ ] Admin suspends a user with a reason; that user's login shows the reason; reinstate works

## Safety checks
- [ ] Student cannot open any `/admin` page (redirects to admin login)
- [ ] Pending note never appears in the library or the AI note picker
- [ ] A cannot see B's private AI upload (use a second account to confirm)
- [ ] Public profile shows no email or student ID
- [ ] Refreshing the page keeps you logged in; Log out clears it

## Responsive and accessibility
- [ ] Phone width (375px): bottom tab bar, no sideways scrolling, forms usable
- [ ] Tab key reaches every button and shows a focus outline
- [ ] Status chips always show text, not only color

## Deployment
- [ ] Frontend host: build command `npm run build`, output `dist`, env `VITE_API_BASE_URL=https://<api-host>/api/v1`
- [ ] `client/vercel.json` present (page refresh on deep links works)
- [ ] Backend `CLIENT_URL` = the deployed frontend URL exactly (no trailing slash)
- [ ] Frontend and backend on different domains: refresh cookie must be `SameSite=None; Secure`. Ask the backend agent to confirm, then test login, refresh the page, and log out on the live site
- [ ] Socket.IO connects on the live backend (chat updates without refreshing)
