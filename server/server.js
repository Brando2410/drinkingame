// Standalone Node.js + Socket.io Server for Boozy Kitten
import { createServer } from 'http';
import { Server } from 'socket.io';

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const rooms = new Map();

io.on('connection', (socket) => {
  console.log('[Socket.io] Client connected:', socket.id);

  socket.on('join_room', ({ roomId, player }) => {
    socket.join(roomId);
    console.log(`[Socket.io] Player ${player.name} joined room ${roomId}`);
    socket.to(roomId).emit('player_joined', player);
  });

  socket.on('game_action', ({ roomId, msg, senderId }) => {
    socket.to(roomId).emit('network_message', { msg, senderId });
  });

  socket.on('disconnect', () => {
    console.log('[Socket.io] Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Boozy Kitten WebSocket Server running on port ${PORT}`);
});
