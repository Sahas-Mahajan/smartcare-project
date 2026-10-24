const { Server } = require('socket.io');
const {
  registerCaregiverAnalyzing,
  unregisterCaregiverAnalyzing,
  unregisterSocket,
} = require('./activeCaregiverRegistry');

let io = null;

/**
 * Initialize Socket.io with the HTTP server
 * @param {import('http').Server} httpServer
 * @param {Object} options Custom options
 * @returns {import('socket.io').Server}
 */
const initSocket = (httpServer, options = {}) => {
  const allowedOrigins = [
    process.env.CLIENT_URL,
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://localhost:5000',
  ].filter(Boolean);

  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        callback(new Error(`Socket CORS: Origin ${origin} not allowed`));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
    transports: ['websocket', 'polling'],
    ...options,
  });

  io.on('connection', (socket) => {
    const transport = socket.conn.transport.name;
    console.log(`[Socket.io] Client connected: ${socket.id} (Transport: ${transport})`);

    // Auto-join global telemetry broadcast room
    socket.join('devices:all');

    // Handle room subscription for a specific device (supports string deviceId or object with user identity)
    socket.on('join:device', (payload) => {
      let deviceId;
      let caregiverData = { socketId: socket.id };

      if (typeof payload === 'string') {
        deviceId = payload;
      } else if (payload && typeof payload === 'object') {
        deviceId = payload.deviceId;
        caregiverData.userId = payload.userId || null;
        caregiverData.email = payload.userEmail || payload.email || null;
        caregiverData.name = payload.userName || payload.name || 'Caregiver';
        caregiverData.role = payload.role || 'caregiver';
      }

      if (deviceId) {
        const normalizedDeviceId = String(deviceId).trim().toUpperCase();
        const normalizedRoom = `device:${normalizedDeviceId}`;
        socket.join(normalizedRoom);

        // Register caregiver actively analyzing this device
        registerCaregiverAnalyzing(normalizedDeviceId, caregiverData);

        console.log(`[Socket.io] Socket ${socket.id} joined room: ${normalizedRoom}`);
        socket.emit('joined:device', { deviceId: normalizedDeviceId, room: normalizedRoom });
      }
    });

    // Handle room unsubscribe for a device
    socket.on('leave:device', (payload) => {
      const deviceId = typeof payload === 'string' ? payload : payload?.deviceId;
      if (deviceId) {
        const normalizedDeviceId = String(deviceId).trim().toUpperCase();
        const normalizedRoom = `device:${normalizedDeviceId}`;
        socket.leave(normalizedRoom);

        // Unregister caregiver from this device
        unregisterCaregiverAnalyzing(socket.id, normalizedDeviceId);

        console.log(`[Socket.io] Socket ${socket.id} left room: ${normalizedRoom}`);
        socket.emit('left:device', { deviceId: normalizedDeviceId, room: normalizedRoom });
      }
    });

    // Heartbeat ping/pong
    socket.on('ping:stream', () => {
      socket.emit('pong:stream', { timestamp: new Date().toISOString() });
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket.io] Client disconnected: ${socket.id} (Reason: ${reason})`);
      unregisterSocket(socket.id);
    });
  });

  return io;
};

/**
 * Get active Socket.io instance
 * @returns {import('socket.io').Server | null}
 */
const getIO = () => {
  return io;
};

module.exports = {
  initSocket,
  getIO,
};
