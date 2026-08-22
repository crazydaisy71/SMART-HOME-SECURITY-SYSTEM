require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const { authenticate } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const buildDeviceRoutes = require('./routes/devices');
const buildSensorRoutes = require('./routes/sensors');
const buildAlertRoutes = require('./routes/alerts');
const startSimulator = require('./simulator');

const app = express();
const server = http.createServer(app);

const corsOrigin = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*';

const io = new Server(server, {
  cors: { origin: corsOrigin, methods: ['GET', 'POST'] }
});

app.use(cors({ origin: corsOrigin }));
app.use(express.json());

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes (require a valid JWT)
app.use('/api/devices', authenticate, buildDeviceRoutes(io));
app.use('/api/sensors', authenticate, buildSensorRoutes(io));
app.use('/api/alerts', authenticate, buildAlertRoutes(io));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Optionally serve the static frontend from the same server
app.use(express.static(path.join(__dirname, '..', 'frontend')));

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Smart Home Security backend running on port ${PORT}`);
  startSimulator(io);
});
