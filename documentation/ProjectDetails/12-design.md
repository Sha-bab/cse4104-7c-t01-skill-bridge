# 12 — Design Guideline: Skill Bridge

> Derived from the 23 screens in the project (`skill_bridge_*/code.html`). Every token below matches the Tailwind config that all screens share, so this file documents the design that already exists rather than inventing a new one. Where a screen deviates or an accessibility issue exists, it is flagged under **Known issues**.

---

## 1. Brand

| Item | Decision |
|---|---|
| **Product** | Skill Bridge: course notes, cited AI, and peer mentoring for students |
| **Personality** | Friendly, calm, trustworthy, academic but not stiff |
| **Look** | Light theme, soft blush page background, white cards, teal-blue primary with orchid accent |
| **Logo** | Placeholder mark: `hub` Material icon in a rounded square with the teal→orchid gradient, followed by the wordmark "Skill Bridge" in Plus Jakarta Sans 600. Replace with a real logo when available |
| **Reference site** | None provided. The current screens are the reference |
| **Dark mode** | Not used. Config has `darkMode: 'class'` but no screen uses `dark:` styles. Out of scope for v1 |

---

## 2. Color

### 2.1 Brand palette

| Token | Hex | Use |
|---|---|---|
| `bridge` | `#3291B6` | Primary actions, links, active indicators, focus ring |
| `bridge-deep` | `#1F6B88` | Primary hover, text on tinted backgrounds, chip text |
| `bridge-darkest` | `#164E65` | Primary pressed, admin sidebar background |
| `bridge-mist` | `#E4F2F8` | Tinted backgrounds: chips, avatars, hover on outline buttons |
| `orchid` | `#BB8ED0` | AI features accent (AI avatar, AI buttons hover) |
| `orchid-deep` | `#7E4F96` | Text/icons on orchid tint |
| `orchid-mist` | `#F1E8F6` | AI action buttons and AI chips |
| `rose` | `#E0A8A8` | Decorative accent |
| `rose-deep` | `#9C5656` | Text on rose tint (peer/mentor tags) |
| `rose-mist` | `#F8ECEC` | Rose chip background |

**Signature gradient** (`.bridge-gradient`): `linear-gradient(135deg, #3291B6 0%, #BB8ED0 100%)`. Use only for the logo tile, hero highlight blocks, and thin progress/top bars. Never on body text areas or large form surfaces.

### 2.2 Neutrals

| Token | Hex | Use |
|---|---|---|
| `blush-page` | `#FBF7F7` | Page background, input background, subtle row fill |
| `blush` | `#F1E2E2` | Student sidebar background |
| `blush-border` | `#E8D6D6` | All borders and dividers |
| `surface` | `#FFFFFF` | Cards, header, modals, inputs on focus |
| `ink` | `#2B2430` | Primary text |
| `ink-soft` | `#5F5663` | Secondary text, icons, table headers |
| `ink-faint` | `#8C838F` | Placeholders and disabled hints only |

### 2.3 Semantic

| Meaning | Solid | Text | Background |
|---|---|---|---|
| Success / approved / verified | `success` `#10B981` | `success-text` `#047857` | `success-mist` `#ECFDF5` |
| Warning / pending | `warning` `#F59E0B` | `warning-text` `#B45309` | `warning-mist` `#FFFBEB` |
| Danger / rejected / error | `danger` `#DC2626` | `danger` | `danger-mist` `#FEE2E2` |
| Restriction / suspended | `restriction` `#EA580C` | `restriction` | `restriction-mist` `#FFF7ED` |
| Rating stars | `star-gold` `#F59E0B` | n/a | n/a |

### 2.4 Color rules

1. Page background is always `blush-page`; content sits on `surface` cards with a `blush-border` border.
2. One primary action per view uses solid `bridge`. Everything else is outline, tinted, or text.
3. Orchid is reserved for **AI-related** UI so users learn "purple = AI".
4. Status is never conveyed by color alone. Always pair with an icon or label text.
5. Admin area uses the same palette; only the sidebar changes to `bridge-darkest` with white text.

---

## 3. Typography

**Font family:** Plus Jakarta Sans (Google Fonts, weights 400/500/600/700) for everything. Fallback: `sans-serif`.
**Icons:** Material Symbols Outlined (variable, `wght 100..700`, `FILL 0..1`).

| Token | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display-lg` | 48 / 56 | 700 | -0.48px | Landing hero only (mobile: `display-lg-mobile` 32 / 40) |
| `headline-lg` | 30 / 38 | 600 | -0.2px | Page titles (`h1`) |
| `headline-md` | 24 / 32 | 600 | -0.1px | Section titles, auth page titles |
| `title-lg` | 20 / 28 | 600 | 0 | Card titles |
| `title-md` | 18 / 26 | 600 | 0 | Logo wordmark, small card titles |
| `body-lg` | 16 / 26 | 400 | 0 | Long-form reading (note content) |
| `body-md` | 15 / 22 | 500 | 0 | Emphasised body, list item titles |
| `body-sm` | 14 / 21 | 400 | 0 | Default UI text, inputs, table cells |
| `label-lg` | 16 / 24 | 600 | 0.16px | Primary button text |
| `label-md` | 14 / 20 | 600 | 0.14px | Secondary buttons, form labels |
| `label-sm` | 12 / 16 | 600 | 0.24px | Chips, table headers (uppercase, `tracking-wider`), metadata |

Rules: one `h1` per page, `text-balance` on hero and auth headings, body text color is `ink`, secondary is `ink-soft`.

---

## 4. Layout, spacing, shape

### 4.1 Spacing scale

| Token | Value | Use |
|---|---|---|
| `gutter-xs` | 4px | Icon to text micro-gap |
| `gutter-sm` | 8px | Inline gaps |
| `gutter-md` | 16px | Card internal gaps, form field spacing |
| `gutter-lg` | 24px | Card padding, section gaps |
| `gutter-xl` | 32px | Page margin (`page-margin`) |
| `section` | 64px | Landing section spacing (`section-mobile` 32px) |
| `sidebar` | 240px | Sidebar width |

### 4.2 Radius

| Token | Value | Use |
|---|---|---|
| `sm` | 6px | Small inner elements |
| `DEFAULT` / `btn` | 10px | Buttons, inputs, nav items |
| `md` | 12px | Medium containers |
| `lg` / `card` | 16px | Cards, panels, alerts |
| `xl` | 24px | Hero blocks, large feature panels |
| `full` | 9999px | Chips, avatars, notification dots |

### 4.3 Elevation

Flat by default: cards use a 1px `blush-border` border, **no resting shadow**. Shadows appear only on interaction:

- Card hover: `0 4px 14px rgba(43,36,48,0.08)` plus `-translate-y-0.5`
- Row hover: `0 4px 14px rgba(43,36,48,0.06)`
- `shadow-sm` is allowed on small floating elements (dropdowns, avatars)

### 4.4 App shell

- **Top bar:** sticky, 64px high, `surface` background, bottom border `blush-border`. Logo left, global search center (hidden below `sm`), notifications bell and profile pill right.
- **Student sidebar** (≥`lg`): 240px, `blush` background, right border `blush-border`, 16px padding, 6px gaps between items. Hidden below `lg`.
- **Admin sidebar** (≥`lg`): 240px, `bridge-darkest` background, white text.
- **Content area:** `blush-page`, 24–32px padding.
- **Grids:** mobile single column, `md` two columns, `lg` three columns for card lists. Dashboards use a 12-column grid (e.g. 8 / 4 split).

### 4.5 Breakpoints

Tailwind defaults: `sm` 640, `md` 768, `lg` 1024. Mobile first. Design target for mockups is 1024px tall desktop with full mobile support.

---

## 5. Components

### 5.1 Buttons

| Variant | Classes (essence) |
|---|---|
| **Primary** | `bg-bridge hover:bg-bridge-deep active:bg-bridge-darkest text-white font-label text-label-lg px-6 py-3 rounded-btn` |
| **Primary (compact)** | same with `text-label-md px-5 py-2.5` |
| **Secondary / outline** | `bg-transparent border border-bridge text-bridge-deep hover:bg-bridge-mist text-label-md px-5 py-2.5 rounded-btn` |
| **AI action** | `bg-orchid-mist text-orchid-deep hover:bg-orchid hover:text-ink text-label-sm px-3.5 py-2 rounded-btn` |
| **Icon button** | `w-10 h-10 rounded-btn hover:bg-blush-page text-ink-soft hover:text-ink` |
| **Destructive** | Use `danger` tokens; confirm before irreversible actions |

All buttons: `inline-flex items-center justify-center gap-2`, `transition-colors duration-state-change` (200ms). Full-width on auth forms and mobile.

### 5.2 Inputs

- Height ≥ 40px, `rounded-btn`, 1px `blush-border` border, `blush-page` background.
- Placeholder `ink-faint`, text `ink` at `body-sm`.
- Focus: background becomes `surface`, border `bridge`, ring `ring-4 ring-bridge/35`.
- Labels above fields at `label-md`; helper/error text below at `label-sm`. Errors use `danger` plus an icon.
- OTP boxes: 48×48, centered `headline-md` digits, `tabular-nums`, active box has `border-bridge ring-4 ring-bridge/20`.

### 5.3 Cards

Base: `bg-surface border border-blush-border rounded-card p-6`.

- **Interactive card:** add `transition-transform duration-card-hover ease-card-hover hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(43,36,48,0.08)]`.
- **List row card:** `p-4 bg-blush-page/50 hover:bg-surface`, flex row on `sm+`.
- **Highlight card:** `bridge-gradient rounded-card p-5 sm:p-7` with white text (once per page at most).
- **Alert card:** `{semantic}-mist` background, 1px semantic border, `rounded-card p-4`, icon + text.

### 5.4 Chips and badges

Shape: `rounded-full px-2.5 py-1 text-label-sm`, optional leading 16px icon.

| Purpose | Style |
|---|---|
| Category / subject / default | `bg-bridge-mist text-bridge-deep` |
| Approved / verified | `bg-success-mist text-success-text` |
| Pending | `bg-warning-mist text-warning-text` |
| Rejected / error | `bg-danger-mist text-danger` |
| Peer / mentor | `bg-rose-mist text-rose-deep` |
| AI | `bg-orchid-mist text-orchid-deep` |

### 5.5 Navigation

- Nav item: 10px radius, icon (20px) + `label-md` text. Active: `bg-bridge-mist text-bridge-deep`. Hover: `bg-surface`.
- Admin nav on dark sidebar: white text, active item uses a lighter translucent fill.
- Profile pill in the top bar: 32px avatar (`bg-bridge-mist border-2 border-bridge`, initials in `label-sm`) plus name.
- Notification dot: 10px `bg-bridge` circle with 2px `surface` border (use `bg-warning` for urgent).

### 5.6 Tables (admin)

- Wrapper: card with `overflow-hidden`.
- Header cells: `px-5/6 py-3.5`, `label-sm`, uppercase, `tracking-wider`, `ink-soft`, with `scope="col"`.
- Rows: 1px `blush-border` divider, hover `bg-blush-page`.
- Status column always uses chips. Row actions use icon or compact outline buttons.

### 5.7 AI surfaces

AI Assistant, AI Chat, and AI Quiz use **orchid** as the accent so they are visually distinct from the rest of the app.

- AI avatar: 32px circle `bg-orchid text-ink`.
- AI suggestion buttons: orchid-mist style (5.1).
- Answers must show **citations** (the landing page promises "cited AI"). Render citations as small `bridge-mist` chips linking to the source note.
- Quiz: one question per card, selectable answer rows with `border-blush-border`, selected row `border-bridge bg-bridge-mist`, correct `success`, incorrect `danger`, always with an icon and text feedback.

### 5.8 Ratings

Five stars in `star-gold`, filled for the selected value, outline otherwise. Always show the numeric value next to the stars.

---

## 6. Iconography and imagery

- Material Symbols Outlined only. Sizes: 16 (inline in chips), 20 (nav, buttons), 24 (headers), 32 (feature tiles).
- Decorative icons get `aria-hidden="true"`; icon-only buttons need `aria-label`.
- Avatars are initials on `bridge-mist` with a `bridge` border until profile photos exist.
- No stock photography is required. Use the gradient and icon tiles for visual interest.

---

## 7. Motion

| Token | Duration | Easing | Use |
|---|---|---|---|
| `state-change` | 200ms | `ease` | Color, background, border changes |
| `card-hover` | 200ms | `ease-out` | Card lift on hover |
| `surface-enter` | 250ms | `cubic-bezier(0.2, 0, 0, 1)` | Modals, dropdowns, sheets appearing |

Keep motion subtle. Respect `prefers-reduced-motion` by disabling the card lift and surface transitions.

---

## 8. Accessibility

- **Focus:** every interactive element shows `focus-visible:ring-4 ring-bridge/35` with `outline-none`. Never remove it without a replacement.
- **Landmarks and labels:** `aside` has `aria-label`, search has an `sr-only` label, tables use `scope="col"`.
- **Touch targets:** at least 40×40px.
- **Color independence:** status = color + icon + text.

### Known issues to fix

Contrast ratios computed against WCAG 2.1 AA (4.5:1 normal text, 3:1 large text and UI components):

| Pair | Ratio | Status | Fix |
|---|---|---|---|
| `ink` on `surface` | 15.0 | Pass | n/a |
| `ink-soft` on `surface` | 7.0 | Pass | n/a |
| `bridge-deep` on `bridge-mist` | 5.2 | Pass | n/a |
| `success-text` on `success-mist` | 5.2 | Pass | n/a |
| `warning-text` on `warning-mist` | 4.8 | Pass | n/a |
| `rose-deep` on `rose-mist` | 4.7 | Pass | n/a |
| `orchid-deep` on `orchid-mist` | 5.1 | Pass | n/a |
| **White on `bridge` (primary button)** | **3.6** | **Fails AA for text** | Use `bridge-deep` `#1F6B88` (6.0) as the button resting color, or make button text 18px+ bold. Keep `bridge` for non-text accents |
| **`bridge` text on white (links)** | **3.6** | **Fails AA** | Use `bridge-deep` for link text |
| **`danger` on `danger-mist`** | **3.95** | **Fails AA for small text** | Use a darker red such as `#B91C1C` for text |
| **`ink-faint` on white** | **3.65** | **Fails AA** | Placeholders and decorative hints only, never essential information |

---

## 9. Voice and content style

- Plain, encouraging, student-friendly English. Sentence case for headings and buttons ("Upload note", not "Upload Note").
- Page titles follow `Page name — Skill Bridge`.
- Buttons start with a verb: "Request a skill", "Submit review", "Verify email".
- Empty states: one friendly line plus one primary action.
- Errors say what happened and what to do next.

---

## 10. Screen inventory

**Public / auth:** Landing (editorial split), Login, Register, Email OTP verification, Registration status.
**Student:** Dashboard, Notes library, Note detail, My notes, Upload note, Skills hub, Create skill request, Skill request detail, Session detail, Post-session review, Profile.
**AI:** AI assistant home, AI chat, AI quiz.
**Admin:** Admin login, Admin dashboard, User verification, Note approval review.

---

## 11. Implementation notes

- Stack in the prototypes: Tailwind CSS (CDN) with the shared `tailwind.config` extend block (colors, radius, spacing, font sizes, transitions as listed above), Plus Jakarta Sans, Material Symbols.
- When building the real app, move the config into one shared file so tokens are defined once, not copied into each screen.
- Prefer the named tokens (`bg-bridge`, `rounded-card`, `text-label-md`) over raw hex or pixel values.
- Treat the HTML prototypes as the visual source of truth for layout; this file is the source of truth for tokens and rules.

---

## 12. Implementation status (frontend MVP)

Built screens (route): Landing `/welcome` · Login `/login` · Register `/register` · Verify email `/verify-email` · Status/Dashboard `/` · Profile `/profile` · Public profile `/users/:id` · Notes `/notes` · Note detail `/notes/:id` · Upload `/notes/upload` · My notes `/my-notes` · AI assistant `/ai` · AI history `/ai/history` · Skill exchange `/skills` · Request detail (volunteers, sessions, review) `/skills/:id` · Chat `/chat` · Notifications `/notifications` · Admin login `/admin/login` · Admin dashboard `/admin` · Verifications `/admin/verifications` · Note approvals `/admin/notes` · Users `/admin/users` · Courses `/admin/courses`.

Deviations from the prototypes and this guideline:
- Sessions are scheduled directly (no propose/confirm), per DEC-23. The session form lives on the request detail page, not a separate screen.
- Post-session review is a form inside the session card, not a separate page.
- Contrast fixes from section 8 are applied: primary buttons and links use `bridge-deep`, danger text is `#B91C1C`.
- `ink-faint` is not used.
- Layout follows 4.4 (sidebar on `lg+`, scrollable bottom tab bar below). Prototype-level details (hero imagery, exact spacing) are matched screen by screen; see the change log for progress.

## 13. Open items

| Item | Status |
|---|---|
| Real logo | TBD. Currently a gradient tile with the `hub` icon |
| Dark mode | Not planned for v1 |
| Contrast fixes in section 8 | Recommended before launch |
| Illustration or photography style | Not defined; the product currently relies on icons and gradient |
