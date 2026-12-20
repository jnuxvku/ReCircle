# Backend API (draft)

What the frontend needs from the backend. The app currently runs on sample data; set `VITE_API_URL` to call a server. Only `POST /classify` is wired in the code so far (`src/api/index.ts`). The rest describes what the screens need, so the backend and the frontend can agree before connecting.

Types follow `src/data.ts`. All times are local (Da Nang, UTC+7). Weights are kilograms.

## Classification

`POST /classify`

- Request: `{ "image": "<data URL or null>" }`
- Response (one of):
  - `{ "status": "ok", "cat": "recyclable|food|other|hazard", "material": "pet|cardboard|paper|alu|food", "kg": 0.4, "confidence": 94, "itemKey": "result.item" }`
  - `{ "status": "unsure", "confidence": 52 }` (the app asks a follow-up question)
  - `{ "status": "rejected", "reason": "hazard|not-recyclable" }` (shows the "not for pickup" screen)

## Posts

- `GET /posts?lat&lng&radius` returns `Post[]` near a point, without the giver's exact address.
- `POST /posts` creates a post from the draft: `{ cat, title, qty, kg, windowIdx, door, photos[] }`.
- `GET /posts/:id` returns one post.
- `POST /posts/:id/favorite` and `DELETE /posts/:id/favorite` toggle a favorite.

The exact address is only shown to the collector after the pickup is confirmed.

## Pickups

- `POST /posts/:id/reserve` with `{ "time": "17:30" }` returns a `Pickup` (`confirmed` or `waiting`).
- `GET /pickups?date=today` returns the collector's pickups.
- `POST /pickups/:postId/complete` with `{ "kg": 0.4, "sorted": "yes|partly|no", "photos": [] }`.

## Drop-off and impact

- `POST /dropoffs` with `{ "scaleKg": 4.1, "postIds": ["p1", "p2"] }`.
  The server splits the scale weight by estimate share (see `splitByEstimate` in `src/logic.ts`), marks the posts `confirmed`, and returns the final weight and CO₂e per post.
- `GET /impact` returns `{ co2, items, kg, points, confirmed }` for the signed-in user.

## CO₂e

`CO₂e = confirmed weight × factor`. The factors in `src/data.ts` (`FACTOR`) are placeholders. The final values come from the EPA WARM v16 rule table (Data team). Until the scrap dealer confirms the weight, the app shows the number as an estimate.

## Auth

The app has a phone-number login screen with a demo code. A real backend needs:

- `POST /auth/send-code` with `{ phone }`
- `POST /auth/verify` with `{ phone, code }`, which returns a session token

The login method is still undecided (phone, Zalo, or something else).
