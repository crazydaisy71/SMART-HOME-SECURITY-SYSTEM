const { readDB, writeDB } = require('./utils/db');

// Every so often, if the system is armed, randomly trip a sensor.
// This exists purely so the dashboard has live activity to demo.
// Disable by setting ENABLE_SIMULATOR=false in your environment.
function startSimulator(io) {
  if (process.env.ENABLE_SIMULATOR === 'false') return;

  setInterval(() => {
    const db = readDB();
    if (!db.system.armed) return;

    // 15% chance per tick to trigger a random sensor
    if (Math.random() > 0.15) return;

    const sensor = db.sensors[Math.floor(Math.random() * db.sensors.length)];
    sensor.state = 'triggered';
    sensor.lastTriggered = new Date().toISOString();

    const alert = {
      id: 'a' + (db.alerts.length + 1) + '_' + Date.now(),
      sensorId: sensor.id,
      type: sensor.type,
      location: sensor.location,
      severity: sensor.type === 'smoke' ? 'critical' : 'warning',
      message: `${sensor.type === 'motion' ? 'Motion detected' : sensor.type === 'smoke' ? 'Smoke detected' : 'Contact opened'} in ${sensor.location}`,
      acknowledged: false,
      createdAt: new Date().toISOString(),
      simulated: true
    };
    db.alerts.unshift(alert);
    writeDB(db);

    io.emit('sensor:update', sensor);
    io.emit('alert:new', alert);
  }, 20000); // check every 20 seconds
}

module.exports = startSimulator;
