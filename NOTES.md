# NOTES.md — Source Acknowledgements

As required by the exam description, this file acknowledges the starter code used in this project.

## Starter Code Used

This project is based on three prior mandatory assignments (Oblig 1, 2, and 3) delivered individually by the team members:

### Oblig 1 — Web Components
- **Nicolai (Nic0Bu)**: `dice-poker-die.js`, `dice-poker-board.js`, `dice-poker-monitor.js` from oblig1 were used as the conceptual starting point for the Web Components in this project. The components have been significantly extended to support multiplayer game state, betting phases, and real-time updates.
- **Emil (emilllarsen)**: Emil's additional `dice-poker-player.js` component (beyond the oblig1 requirements) was used as inspiration for the `dice-poker-player` Web Component in this project.
- **Pose (Posepilt)**: Pose's oblig1 served as reference for component event structure.

### Oblig 3 — Backend Architecture
- **Nicolai (Nic0Bu)**: Nic's oblig3 backend served as the primary structural base:
  - Controller/model/route separation pattern
  - Mongoose model field naming conventions (`player1`/`player2`, `eloRating`, `bio`, etc.)
  - Auth middleware structure
  - Multer upload configuration
  - Seeding script approach
- **Emil (emilllarsen)**: Emil's oblig3 contributed:
  - Services layer architecture (controllers call services, not models directly)
  - Game state fields (`rolls`, `holds`, `outcome`) in the Match model
  - Tournament `bracket` structure with rounds and match tracking
  - Validators folder pattern
- **Pose (Posepilt)**: Pose's oblig3 contributed:
  - Trophy model concept (we embedded it but took the idea from Pose)
  - Tournament `standings` array structure
  - Comment room structure

### Frontend
- All three team members' oblig3 frontends had similar React + Vite + React Router structures. The final frontend uses this as a base, unified into one consistent codebase.

## External References
- JWT authentication pattern: [jwt.io](https://jwt.io/introduction)
- Elo rating algorithm: [Wikipedia — Elo rating system](https://en.wikipedia.org/wiki/Elo_rating_system)
- Web Components: [MDN Web Docs — Web Components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
- WebSocket server (ws library): [ws GitHub](https://github.com/websockets/ws)
- Bcrypt password hashing: [bcryptjs npm](https://www.npmjs.com/package/bcryptjs)
- Rate limiting: [express-rate-limit npm](https://www.npmjs.com/package/express-rate-limit)
