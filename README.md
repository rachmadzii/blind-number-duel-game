# Blind Number Duel

Real-time multiplayer guessing game built with Next.js App Router, TypeScript, Tailwind CSS, and Socket.IO.

## Features

- Create a private room and share the code with a friend
- Join an existing room using a 5-character room code
- Configurable number range (1-10 or 1-100)
- Hidden personal/opponent numbers until the match ends
- Turn-based guessing with higher/lower/correct feedback
- Closeness hints (far, close, very close)
- 12-second turn timer with automatic turn pass on timeout
- Rematch voting after a game ends
- Disconnect handling with opponent notification
- Client-side emoji reactions and motion effects
- In-memory game state only, no database required

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Realtime:** Socket.IO
- **Animation:** Framer Motion
- **Runtime:** Node.js with tsx

## Getting Started

```bash
npm install
npm run dev
```

Open two browser tabs to simulate two players locally.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run check` | Type-check without emitting |

## How to Play

1. Pick a number range (1-10 or 1-100)
2. Create a room to get a room code
3. Share the code with your opponent so they can join
4. Each player receives a secret number visible only to them
5. Take turns guessing the opponent's number
6. Use the hints (higher/lower + closeness) to narrow it down
7. First player to guess correctly wins

## Notes

- State resets whenever the Node server restarts.
- No persistent storage — all game data lives in memory.
