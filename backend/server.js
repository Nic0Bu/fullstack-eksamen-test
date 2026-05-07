const http = require('http');
const app = require('./app');
const { setupWebSocket } = require('./src/websocket/wsServer');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Attach WebSocket server to the same HTTP server
setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket ready on ws://localhost:${PORT}`);
});
