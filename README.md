# Spanish Poker Dice Platform

IDG2100 2026 — Group Exam Project  
Team: Nicolai (Nic0Bu), Emil (emilllarsen), Pose (Posepilt)

## Tech Stack

- **Frontend**: React 19, React Router 7, Vite 6, Sass, Web Components
- **Backend**: Express 4, Mongoose 8, Node.js, WebSocket (ws)
- **Database**: MongoDB (local)

## Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally on default port 27017

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your values (MongoDB URI, JWT secrets, email config)
npm run seed    # populate database with dummy data
npm run dev     # start server on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev     # start on http://localhost:5173
```

## Demo Accounts (after seeding)

All accounts use password: `Password123`

| Email | Role |
|-------|------|
| admin@pokerdiice.com | Admin |
| nic@pokerdice.com | User |
| pose@pokerdice.com | User |
| emil@pokerdice.com | User |
| diceking@pokerdice.com | User |

## Features

- JWT authentication (access + refresh tokens, httpOnly cookies)
- Email verification for new accounts
- Role-based access control (user / admin)
- Real-time game via WebSocket (dice rolling, betting, reveal)
- Real-time comments via WebSocket
- Spanish Poker Dice game with betting system
- Elo rating (per time control, adapted for 2–5 players)
- Points system (100 pts/week grant)
- Tournament system (random-pairing, round-based)
- Admin dashboard with security incident logging
- Responsive UI with dark/light theme
- Web Components game board

## Project Structure

```
exam-project/
├── backend/
│   ├── src/
│   │   ├── config/       # DB connection
│   │   ├── controllers/  # HTTP handlers
│   │   ├── middleware/   # auth, rate limit, upload
│   │   ├── models/       # Mongoose schemas
│   │   ├── routes/       # Express routers
│   │   ├── services/     # Business logic (auth, email, elo, game)
│   │   └── websocket/    # WebSocket server + game handler
│   ├── scripts/seed.js   # Database seeder
│   ├── app.js
│   └── server.js
└── frontend/
    ├── public/components/ # Web Components (vanilla JS)
    └── src/
        ├── api/          # Fetch wrappers
        ├── context/      # React context (auth, appearance, socket)
        ├── pages/        # All route pages
        │   ├── admin/    # Admin pages
        │   └── static/   # Static info pages
        ├── components/   # Shared components (Header, Footer)
        └── styles/       # Global SCSS
```
