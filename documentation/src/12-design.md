# 12 — Design (MVP)

> The sources specify **no visual identity**. This file fixes only what the requirements demand (Tailwind, responsive, simple UX, role-based UIs, separate admin panel). Visual tokens are **TBD**; agents must not invent a brand; use the defaults in §3.

## 1. Principles
1. **Responsive, mobile-first** (NFR-11). Tailwind breakpoints `sm 640 / md 768 / lg 1024 / xl 1280`.
2. **Simple enough for a new user** to upload a note or post a skill request without training (NFR-13).
3. **Two UIs, one codebase:** student/faculty app and a separate admin panel (own route tree and login).
4. **Trust:** show verification state; never show email/ID to others.
5. **Safety:** safe-meeting tip on in-person sessions.
6. **Grounded AI:** citations always visible; "not found" is a normal, friendly state.
7. **Speed:** lazy-loaded routes, skeleton loaders (NFR-01).

## 2. Screen inventory (MVP only)

### Public
| Screen | Notes |
|---|---|
| Landing | What it is; register/login CTAs |
| Register (student / faculty) | Two routes or tabs |
| Verify email (OTP) | 6-digit input, resend, countdown |
| Verification pending | "ID check pending" / "rejected: reason" |
| Login | Blocked/suspended reason banner |
| Admin login | Separate URL, no public links |

### Student / Faculty (shell: top bar + sidebar on `lg+` / bottom tabs on mobile, notification bell)
| Screen | Notes |
|---|---|
| Dashboard | My notes, my requests, notifications |
| Profile (edit) + public profile | Photo, bio, skills offered/wanted, mentor rating |
| Notes library | Search + filters: course, teacher, department, semester, section, sort |
| Note detail | Metadata, download, reviews, "Ask AI" |
| Upload note | Drop-zone (PDF, size hint), metadata, status after submit = Pending |
| My notes | Status chips (pending / approved / rejected + reason) |
| AI assistant | Source picker, chat with citations, Summary / Quiz buttons, history |
| Quiz view | Question card, options, reveal answer + explanation |
| Skill exchange hub (students) | Tabs: Open requests · My requests · Volunteered |
| Create request | Skill + description |
| Request detail | Volunteer list with profile previews, select mentor |
| Session | Propose/confirm, mode, time, link or location, status, review form |
| Chat | Conversation list + thread |
| Notifications | List, read/unread |
| Account settings | Change password |

### Admin
| Screen | Notes |
|---|---|
| Dashboard | Pending verifications, pending notes, user counts |
| ID verifications | Queue + approve / reject with reason |
| Note approvals | Queue, file preview, approve / reject (reason required) |
| Users | Table, filters, suspend / block / reinstate with reason |
| Courses & teachers | CRUD courses, add teacher names |

## 3. Design tokens (TBD → Tailwind defaults)

| Token | Value |
|---|---|
| Brand / logo | Skill Bridge / **TBD** |
| Primary / accent | **TBD** |
| Neutral | Tailwind `slate` |
| Semantic | success green, warning amber, danger red, info blue |
| Font | **TBD** (system UI stack) |
| Radius / shadow | `rounded-lg` / `shadow-sm` |
| Dark mode | Not required |

Status colours: `pending` amber · `approved/verified/completed` green · `rejected/blocked` red · `suspended` orange · `open/proposed` blue · `scheduled/confirmed` indigo. Always include text, not colour alone.

## 4. Layout rules
- Content max width ~`max-w-6xl`; Tailwind spacing scale.
- Admin tables collapse to cards on mobile.
- Forms: single column on mobile, labels above fields, inline validation, primary action right-aligned (desktop) / full-width (mobile).

## 5. Shared components (build once)
`Button` · `TextField` / `TextArea` / `Select` · `FileDropzone` · `OtpInput` · `StatusBadge` · `RatingStars` · `ReviewCard` · `NoteCard` · `ProfileCard` · `SkillTag` · `Tabs` · `Modal` / `ConfirmDialog` · `Toast` · `DataTable` · `Pagination` · `FilterBar` · `EmptyState` · `Skeleton` · `NotificationItem` · `ChatBubble` / `ChatComposer` · `CitationChip` · `SafetyTip` · `RoleGuard`.

## 6. UX states and copy
- Every list/page defines loading (skeleton), empty (explain + CTA), error (retry), forbidden.
- Note status plain wording: "Pending review", "Approved", "Rejected — reason: …".
- Blocked/suspended login shows the admin's reason.
- AI: citations on every answer; "I couldn't find this in the selected notes"; failures show retry.
- Private AI uploads show: "Only you can see this note."
- Destructive/status actions (suspend, block, reject) need confirmation.

## 7. Accessibility baseline *(proposed)*
Semantic HTML, labelled inputs, visible focus, keyboard-operable menus/modals, sufficient contrast, `alt` text, status never by colour alone.

## 8. Frontend notes
- Tailwind only; server state via TanStack Query; forms with controlled inputs + schema validation.
- Access token kept **in memory**, refresh via httpOnly cookie (no `localStorage` tokens).
