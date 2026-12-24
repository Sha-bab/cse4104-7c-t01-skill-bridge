# Frontend tests

Run from `client/`:

```
npm i -D vitest@2 jsdom @testing-library/react@16 @testing-library/dom @testing-library/user-event @testing-library/jest-dom@6
```

Add to the `scripts` block in `client/package.json`:

```
"test": "vitest run"
```

Then `npm test`. These tests need no backend: they mock the API.

| File | What it proves |
|---|---|
| `src/__tests__/auth-guards.test.tsx` | Logged-out users go to /welcome; unverified students stay on home and profile; students cannot open /admin; admins cannot open student pages |
| `src/__tests__/login-and-api.test.tsx` | A suspended login shows the admin's reason; password show/hide; one shared token refresh for parallel requests |
| `src/__tests__/components.test.tsx` | Code boxes accept paste and ignore letters; quiz locks answers, explains them and scores |

Browser tests against the live backend are still the manual checklist in `frontend-demo-checklist.md`.
