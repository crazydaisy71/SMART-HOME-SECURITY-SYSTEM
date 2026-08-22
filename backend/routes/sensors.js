const express = require('express');
const { readDB, writeDB } = require('../utils/db');

module.exports = function (io) {
  const router = express.Router();

  // GET /api/sensors - list all sensors
  router.get('/', (req, res) => {
    const db = readDB();
    res.json(db.sensors);
  });

  // POST /api/sensors/:id/trigger - simulate a sensor firing (e.g. from a test button)
  router.post('/:id/trigger', (req, res) => {
    const db = readDB();
    const sensor = db.sensors.find((s) => s.id === req.params.id);
    if (!sensor) {
      return res.status(404).json({ error: 'Sensor not found' });
    }

    sensor.state = 'triggered';
    sensor.lastTriggered = new Date().toISOString();

    const alert = {
      id: 'a' + (db.alerts.length + 1) + '_' + Date.now(),
      sensorId: sensor.id,
      type: sensor.type,
      location: sensor.location,
      severity: sensor.type === 'smoke' ? 'critical' : 'warning',
      message: buildAlertMessage(sensor),
      acknowledged: false,
      createdAt: new Date().toISOString()
    };
    db.alerts.unshift(alert);
    writeDB(db);

    io.emit('sensor:update', sensor);
    io.emit('alert:new', alert);

    res.json({ sensor, alert });
  });

  // POST /api/sensors/:id/clear - reset sensor back to clear state
  router.post('/:id/clear', (req, res) => {
    const db = readDB();
    const sensor = db.sensors.find((s) => s.id === req.params.id);
    if (!sensor) {
      return res.status(404).json({ error: 'Sensor not found' });
    }
    sensor.state = sensor.type === 'contact' ? 'closed' : 'clear';
    writeDB(db);

    io.emit('sensor:update', sensor);
    res.json(sensor);
  });

  return router;
};

function buildAlertMessage(sensor) {
  switch (sensor.type) {
    case 'motion':
      return `Motion detected in ${sensor.location}`;
    case 'contact':
      return `${sensor.location} door/window opened`;
    case 'smoke':
      return `Smoke detected in ${sensor.location}`;
    default:
      return `${sensor.location} sensor triggered`;
  }
}
