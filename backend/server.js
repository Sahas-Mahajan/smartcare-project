const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { initSocket } = require('./socket/socketServer');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const sensorRoutes = require('./routes/sensorRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const fallRoutes = require('./routes/fallRoutes');
const alertRoutes = require('./routes/alertRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config();

// Load Mongoose Models
const models = require('./models');
console.log(`[Models] Loaded ${Object.keys(models).length} models: ${Object.keys(models).join(', ')}`);

// Connect to MongoDB
connectDB();

const app = express();
const httpServer = http.createServer(app);

// Initialize Socket.io Server
const io = initSocket(httpServer);

// Middleware: CORS Configuration
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://localhost:5000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman, ESP32)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive fallback to prevent breaking dev environments
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Middleware: Request Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Middleware: Body Parsing (Supports JSON, UrlEncoded, and raw Text/String payloads)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.text({ type: '*/*', limit: '10mb' }));

// Root Route: Basic API Welcome Info
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the SmartCare API - IoT-Based Real-Time Health & Fall Monitoring System',
    socketStream: 'Socket.io WebSocket server enabled',
    healthCheck: '/api/health',
    endpoints: {
      auth: '/api/auth',
      sensors: '/api/sensors',
      devices: '/api/devices',
      falls: '/api/falls',
      alerts: '/api/alerts',
      notifications: '/api/notifications',
    },
  });
});

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api', sensorRoutes); // Enables POST /api/telemetry, POST /api/data, etc.
app.use('/telemetry', sensorRoutes); // Direct root /telemetry
app.use('/data', sensorRoutes); // Direct root /data
app.use('/sensor', sensorRoutes); // Direct root /sensor
app.use('/sensors', sensorRoutes); // Direct root /sensors
app.use('/api/devices', deviceRoutes);
app.use('/api/device', deviceRoutes);
app.use('/devices', deviceRoutes); // Direct root /devices
app.use('/device', deviceRoutes); // Direct root /device
app.use('/api/falls', fallRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/notifications', notificationRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

// Start Server
let server = null;
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  server = httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[SmartCare Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    console.log(`[SmartCare Server] WebSockets enabled on port ${PORT}`);
    console.log(`[SmartCare Server] Health check available at: http://localhost:${PORT}/api/health`);

    try {
      const os = require('os');
      const nets = os.networkInterfaces();
      console.log(`[SmartCare Server] 📡 Ingestion Endpoints for IoT Hardware:`);
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          if (net.family === 'IPv4' && !net.internal) {
            console.log(`   ➜ http://${net.address}:${PORT}/api/telemetry (${name})`);
          }
        }
      }
      console.log(`   ➜ http://192.168.137.1:${PORT}/api/telemetry (Windows Mobile Hotspot default)`);
    } catch (netErr) {
      // Ignore network interface enumeration errors
    }
  });
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] Error: ${err.message}`);
});

module.exports = { app, server: httpServer, io };
