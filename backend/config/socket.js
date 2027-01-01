const { Server } = require('socket.io');
const { verifyToken } = require('../config/jwt');
const User = require('../models/User');

let ioInstance = null;

const initSocket = (httpServer, allowedOrigins) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PATCH'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('_id name role isActive');

      if (!user || !user.isActive) {
        return next(new Error('Unauthorized user'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically by Socket.IO
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

const emitToRole = (role, event, payload) => {
  if (!ioInstance || !role) return;
  ioInstance.to(`role:${role}`).emit(event, payload);
};

module.exports = { initSocket, getIO, emitToUser, emitToRole };
