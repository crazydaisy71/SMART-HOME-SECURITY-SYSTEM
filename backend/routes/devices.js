const express = require('express');
const { readDB, writeDB } = require('../utils/db');

module.exports = function (io) {
  const router = express.Router();

  // GET /api/devices - list all devices + current system arm state
  router.get('/', (req, res) => {
    const db = readDB();
    res.json({ system: db.system, devices: db.devices });
  });

  // POST /api/devices/system/arm  { mode: "away" | "home" }
  router.post('/system/arm', (req, res) => {
    const { mode } = req.body;
    const validModes = ['away', 'home'];
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: "mode must be 'away' or 'home'" });
    }

    const db = readDB();
    db.system.armed = true;
    db.system.mode = mode;
    db.system.lastChangedBy = req.user.name;
    db.system.lastChangedAt = new Date().toISOString();
    writeDB(db);

    io.emit('system:update', db.system);
    res.json(db.system);
  });

  // POST /api/devices/system/disarm
  router.post('/system/disarm', (req, res) => {
    const db = readDB();
    db.system.armed = false;
    db.system.mode = 'disarmed';
    db.system.lastChangedBy = req.user.name;
    db.system.lastChangedAt = new Date().toISOString();
    writeDB(db);

    io.emit('system:update', db.system);
    res.json(db.system);
  });

  // PATCH /api/devices/:id  { status: "locked" | "unlocked" | ... }
  router.patch('/:id', (req, res) => {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }

    const db = readDB();
    const device = db.devices.find((d) => d.id === req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    device.status = status;
    writeDB(db);

    io.emit('device:update', device);
    res.json(device);
  });

  return router;
};
