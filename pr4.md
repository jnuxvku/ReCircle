## Changes
- Real map (Leaflet + OpenStreetMap) on home, map, route, and post detail screens
- Phone login flow (phone input, demo code `123456`) and login-skip for returning users
- Empty states for home list, map, and my shares
- Multi-photo attach (up to 5) in the write-post screen
- API entry point `src/api` (`classifyPhoto`, uses `VITE_API_URL` when set) and "Analyzing…" state on the snap screen
- Drop-off split rule moved to `src/logic.ts`
- Vitest tests (logic, i18n key parity, app flow) and CI workflow (test + build on PRs)
- `docs/API.md` with the endpoints the backend needs
- README notes for login, map, API, tests

## Notes
- Stacked on #4 (base: feat/interactions); merge #3 and #4 first
- Map tiles need internet access
- Login is a demo only; real method is still undecided
