const express = require('express');
const { readDB, writeDB } = require('../utils/db');

module.exports = function (io) {
  const router = express.Router();

  // GET /api/alerts - list all alerts, most recent first
  router.get('/', (req, res) => {
    const db = readDB();
    res.json(db.alerts);
  });

  // POST /api/alerts/:id/acknowledge
  router.post('/:id/acknowledge', (req, res) => {
    const db = readDB();
    const alert = db.alerts.find((a) => a.id === req.params.id);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    alert.acknowledged = true;
    alert.acknowledgedBy = req.user.name;
    alert.acknowledgedAt = new Date().toISOString();
    writeDB(db);

    io.emit('alert:update', alert);
    res.json(alert);
  });

  return router;
};
