const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const User = require('../models/User');
const emitter = require('./emitter');
const { registerExamSocketHandlers } = require('./exam.socket');

/**
 * Initialize Socket.io server with JWT handshake authentication and exam monitoring handlers.
 */
function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token;
      if (!token && socket.handshake.headers?.authorization) {
        const authHeader = socket.handshake.headers.authorization;
        if (authHeader.startsWith('Bearer ')) {
          token = authHeader.slice(7).trim();
        }
      }

      if (!token) {
        return next(new Error('Unauthorized: Missing authentication token'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);

      if (!user || !user.isActive) {
        return next(new Error('Unauthorized: Account is invalid or inactive'));
      }

      socket.user = user;
      return next();
    } catch (_err) {
      return next(new Error('Unauthorized: Invalid or expired token'));
    }
  });

  emitter.setIO(io);

  io.on('connection', (socket) => {
    socket.join(emitter.getUserRoom(socket.user._id));
    registerExamSocketHandlers(io, socket);
  });

  return io;
}

module.exports = { initSocketServer };
