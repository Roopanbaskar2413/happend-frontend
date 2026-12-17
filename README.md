# happend-frontend

Frontend for Happend, a trip planner for day-by-day itineraries — builds and displays the itinerary, handles live disruptions ("running late," weather, a closed spot, etc.), and includes a conversational AI Guide for the trip. Talks to [happend-backend](https://github.com/Roopanbaskar2413/happend-backend), which has the actual planning logic and the Guide's API.

## Stack

React + Vite, React Router 7, `@dnd-kit` for drag-to-reorder itinerary items, Vitest + React Testing Library for unit tests, Playwright for end-to-end tests.

## Running locally

```
npm install
npm run dev          # dev server
npm run build         # production build
npm test              # unit tests (Vitest, jsdom)
npm run test:e2e      # Playwright end-to-end tests (needs the backend checked out at ../backend)
```

Node 22.12 or newer is needed (Vitest 5).

## Safety and error handling

- Every link whose URL comes from the API goes through `ExternalLink`, which renders only absolute `http`/`https` URLs, so a stored `javascript:` link can't run.
- An error boundary around the routes shows a recovery screen instead of a blank page, and resets when you navigate.
- API errors are turned into readable text, including FastAPI's 422 validation lists (which used to show as `[object Object]`).
- The AI Guide needs a signed-in user. Signed-out visitors get an inline sign-in in the Guide panel (the unsaved itinerary stays on screen), and 401, 413, 422 and 429 replies each get a clear message. Messages over 2,000 characters are stopped before sending.

### Environment variables

| Variable | Used for |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API. |

See the backend repo's README for what it needs to actually run (database, AI Guide provider keys, etc.).
