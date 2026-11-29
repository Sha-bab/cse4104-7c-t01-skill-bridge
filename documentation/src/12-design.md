# Design

> The source documents specify **no visual identity** (no colours, fonts, logo, mockups). This file therefore fixes only what the sources require (Tailwind, responsive, simple UX, role-based UIs, separate admin panel) and leaves visual tokens as **TBD for you to decide**. Agents must not invent a brand; use the neutral defaults in §3 until you fill them in.

## 1. Principles (derived from requirements)
1. **Responsive, mobile-first** — desktop, tablet, mobile (NFR-11). Tailwind default breakpoints `sm 640 / md 768 / lg 1024 / xl 1280`.
2. **Simple enough for a new user** to upload a note or send a skill request without training (NFR-13): few fields, clear labels, inline help.
3. **Three UIs, one codebase** (diagram): Student UI, Faculty UI, Admin panel. The admin panel is a **separate route tree and login** (NFR-08).
4. **Trust and identity** — real-identity profiles, verification state visible, reputation/badges shown (Proposal 4A).
5. **Safety visible** — report/block entry points on content and profiles; safe-meeting guidance on in-person sessions (Proposal 4F).
6. **Grounded AI** — citations always visible; "advisory" label on exam topics (BR-AI04).
7. **Page speed** — lazy-loaded routes, skeleton loaders (NFR-01).
8. Works on recent Chrome, Firefox, Edge, Safari (NFR-12).

## 2. Screen inventory

Priority tags as in `00` §5.

### Public
| Screen | Notes | Priority |
|---|---|---|
| Landing | What Skill Bridge is; register/login CTAs | MVP |
| Register (student / faculty) | Tabs or two routes; fields per FR-01/02 | MVP |
| Verify email (OTP) | 6-digit style input, resend, countdown | MVP |
| Verification pending | Shows "ID check pending" state | MVP |
| Login | Identifier + password; blocked/suspended reason banner | MVP |
| Admin login | Separate URL, no links from public UI | MVP |

### Student / Faculty (shared shell: top bar + sidebar/bottom-nav, notification bell)
| Screen | Notes | Priority |
|---|---|---|
| Dashboard | Activity, my notes, requests, stars, notifications (FR-08) | MVP |
| Profile (view / edit) | Photo, bio, skills offered/wanted, projects, reputation (FR-09–11) | MVP |
| Public profile | No email/ID | MVP |
| Notes library | Search + filters (course, teacher, department, semester, section, type, sort) | MVP |
| Note detail | Preview/metadata, download, stars/reviews, "Ask AI", report | MVP |
| Upload note | File drop-zone, metadata, status after submit = Pending | MVP |
| My resources | Status chips (pending/approved/rejected + reason), view/download counts | MVP |
| AI assistant | Source picker, chat with citations, action buttons (summary, quiz …), history | MVP |
| Quiz view | Question card, options, reveal answer + explanation | MVP |
| Skill exchange hub | Tabs: Browse public requests · My requests · Incoming | MVP |
| Create skill request | Direct vs public toggle | MVP |
| Request detail | Volunteers list with profile previews, select mentor | MVP |
| Session | Propose/confirm, mode, time, location or Meet link, status, review form | MVP |
| Chat | Conversation list + thread | MVP |
| Notifications | List, read/unread | MVP |
| Account settings | Change password, request deletion | MVP |
| Global feed | Posts, composer, stars, comments | PLANNED |
| Leaderboard | Ranked by stars | PLANNED |
| Flashcards / Viva / Exam topics / Note checker views | | STRETCH / PLANNED |
| Faculty: classes & seminars, research posts, interested students, student search | | PLANNED |
| Faculty: resource statistics | | PLANNED |

### Admin / Moderator
| Screen | Notes | Priority |
|---|---|---|
| Dashboard | Pending approvals, reports, key stats (FR-47) | MVP |
| ID verifications | Queue + approve/reject with reason | MVP |
| Note approvals | Queue, preview file, metadata, approve / reject (reason required) | MVP |
| Users & faculty | Table, filters, status actions | MVP |
| Courses & tutors | CRUD courses, attach faculty | MVP |
| Reports | List + detail with screenshot, action panel (warn/restrict/block/dismiss) | PLANNED |
| Restricted accounts | With reasons | PLANNED |
| Statistics; skill-share oversight; reviews | | PLANNED |

## 3. Design tokens

Fill in the **TBD** values. Until then use Tailwind defaults.

| Token | Value |
|---|---|
| Brand name / logo | Skill Bridge / **TBD** |
| Primary colour | **TBD** |
| Secondary / accent | **TBD** |
| Neutral scale | Tailwind `slate` or `gray` (default) |
| Semantic colours | success = green, warning = amber, danger = red, info = blue (Tailwind defaults) |
| Font family | **TBD** (system UI stack default) |
| Radius / shadow | Tailwind `rounded-lg` / `shadow-sm` default |
| Dark mode | **TBD** (not required by sources) |

Status colour mapping (suggested; keep consistent everywhere):
`pending` = amber · `approved/verified/completed` = green · `rejected/blocked/dismissed` = red · `suspended/restricted` = orange · `open/proposed` = blue · `scheduled/confirmed` = indigo.

## 4. Layout rules
- App shell: top bar (logo, search, notification bell, avatar menu) + left sidebar on `lg+`; bottom tab bar on mobile.
- Content max width ~`max-w-6xl`, 4/8 px spacing grid (Tailwind scale).
- Tables on desktop (admin) collapse to cards on mobile.
- Forms: single column on mobile, labels above fields, inline validation messages, primary action right-aligned (desktop) / full-width (mobile).

## 5. Component inventory (shared, build once)
`Button` · `IconButton` · `TextField` / `TextArea` / `Select` / `MultiSelect` · `FileDropzone` (type/size hints, progress) · `OtpInput` · `StatusBadge` · `RatingStars` (input + display) · `ReviewCard` · `NoteCard` · `ProfileCard` · `SkillTag` · `Tabs` · `Modal` / `ConfirmDialog` · `Toast` · `DataTable` · `Pagination` · `FilterBar` · `EmptyState` · `Skeleton` · `NotificationItem` · `ChatBubble` / `ChatComposer` · `CitationChip` (AI source) · `AdvisoryBanner` · `ReportDialog` (reason + screenshot) · `SafetyTip` (in-person sessions) · `RoleGuard` (route wrapper).

## 6. UX states and copy rules
- Every list/page defines **loading** (skeleton), **empty** (explain + CTA), **error** (retry), **forbidden/unauthorised**.
- Resource status always visible to the uploader with plain wording: "Pending review", "Approved", "Rejected — reason: …".
- Blocked/suspended login shows the admin's reason.
- AI answers show citations; "not found in the selected notes" is a normal, friendly state; AI failures show retry (BR-AI07).
- Exam topics show: "Suggestions only; not guaranteed exam content."
- Private AI uploads show: "Only you can see this note."
- Never display another user's email/ID except the research-interest flow (BR-P02).
- Destructive actions (delete, block, remove) require confirmation.

## 7. Accessibility baseline *(proposed; not in sources)*
Semantic HTML, labelled inputs, visible focus states, keyboard-operable menus/modals, sufficient colour contrast, `alt` text for avatars/images, status not conveyed by colour alone (always include text).

## 8. Frontend implementation notes
- Tailwind only (no extra CSS framework); component variants via utility classes.
- Server state via TanStack Query; forms with controlled inputs + schema validation.
- Route guards by role; admin tree isolated (`/admin/*`).
- No browser storage of access tokens in `localStorage` *(proposed)*: keep access token in memory; refresh via httpOnly cookie.
