# Blind Number Duel

Real-time multiplayer guessing game built with Next.js App Router, TypeScript, Tailwind CSS, and Socket.IO.

## Features

- Create or join rooms with a short room code
- Auto-match players by selected number range
- In-memory game state only, no database
- Hidden personal/opponent numbers until the match ends
- Turn-based guessing with higher/lower/correct feedback
- Closeness hints, turn timer, restart voting, disconnect handling
- Client-side emoji reactions and motion effects

## Scripts

- `npm install`
- `npm run dev`
- `npm run check`
- `npm run build`

## Notes

- State resets whenever the Node server restarts.
- Open two browser tabs to simulate two players locally.
