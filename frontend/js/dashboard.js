// Guard: bounce to login if no session
if (!Auth.isLoggedIn()) {
  window.location.href = 'login.html';
}

const user = Auth.getUser();
document.getElementById('user-chip').textContent = user ? `${user.name} · ${user.role}` : '';

document.getElementById('logout-btn').addEventListener('click', () => {
  Auth.clearSession();
  window.location.href = 'login.html';
});

const DEVICE_ICONS = {
  camera: 'CAM',
  motion: 'MOT',
  lock: 'LCK',
  contact: 'CNT',
  smoke: 'SMK'
};

let state = { system: null, devices: [], sensors: [], alerts: [] };

// ---------- Rendering ----------

function renderStatus() {
  const ring = document.getElementById('status-ring');
  const label = document.getElementById('ring-label');
  const sub = document.getElementById('ring-sub');
  const meta = document.getElementById('status-meta');
  const armAwayBtn = document.getElementById('arm-away-btn');
  const armHomeBtn = document.getElementById('arm-home-btn');
  const disarmBtn = document.getElementById('disarm-btn');

  if (!state.system) return;
  const { armed, mode, lastChangedBy, lastChangedAt } = state.system;

  ring.className = 'status-ring ' + (armed ? 'armed' : 'disarmed');
  label.textContent = armed ? `ARMED · ${mode.toUpperCase()}` : 'DISARMED';
  sub.textContent = armed ? 'monitoring active' : 'all clear';

  meta.textContent = lastChangedAt
    ? `Last change: ${lastChangedBy || 'system'} · ${new Date(lastChangedAt).toLocaleString()}`
    : 'No changes yet';

  armAwayBtn.disabled = armed && mode === 'away';
  armHomeBtn.disabled = armed && mode === 'home';
  disarmBtn.disabled = !armed;
}

function renderDevices() {
  const list = document.getElementById('device-list');
  if (!state.devices.length) {
    list.innerHTML = '<div class="empty-state">No devices found.</div>';
    return;
  }

  list.innerHTML = state.devices.map((d) => {
    const isLock = d.type === 'lock';
    const ledClass = d.status;
    return `
      <div class="device-row">
        <div class="device-info">
          <div class="device-icon mono">${DEVICE_ICONS[d.type] || 'DEV'}</div>
          <div>
            <div class="device-name">${escapeHtml(d.name)}</div>
            <div class="device-loc">${escapeHtml(d.location)}</div>
          </div>
        </div>
        <div class="status-pill">
          <span class="led ${ledClass}"></span>${d.status}
          ${isLock ? `<button class="mini-btn" data-toggle-lock="${d.id}" data-current="${d.status}">${d.status === 'locked' ? 'Unlock' : 'Lock'}</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-toggle-lock]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-toggle-lock');
      const current = btn.getAttribute('data-current');
      const next = current === 'locked' ? 'unlocked' : 'locked';
      try {
        await apiRequest(`/api/devices/${id}`, { method: 'PATCH', body: { status: next } });
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

function renderSensors() {
  const list = document.getElementById('sensor-list');
  if (!state.sensors.length) { list.innerHTML = ''; return; }

  list.innerHTML = state.sensors.map((s) => `
    <div class="sensor-row">
      <span>${escapeHtml(s.location)} <span class="dim">· ${s.type}</span></span>
      <span class="sensor-state ${s.state}">${s.state}</span>
    </div>
  `).join('');
}

function renderFeed() {
  const list = document.getElementById('feed-list');
  if (!state.alerts.length) {
    list.innerHTML = '<div class="empty-state">No activity yet.</div>';
    return;
  }

  list.innerHTML = state.alerts.slice(0, 40).map((a) => `
    <div class="feed-item ${a.severity} ${a.acknowledged ? 'acked' : ''}">
      <div class="feed-top">
        <span class="feed-msg">${escapeHtml(a.message)}</span>
        <span class="feed-time">${new Date(a.createdAt).toLocaleTimeString()}</span>
      </div>
      ${a.acknowledged
        ? `<div class="dim mono" style="font-size:10px;">acknowledged${a.acknowledgedBy ? ' · ' + escapeHtml(a.acknowledgedBy) : ''}</div>`
        : `<div class="feed-actions"><button class="mini-btn" data-ack="${a.id}">Acknowledge</button></div>`}
    </div>
  `).join('');

  list.querySelectorAll('[data-ack]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-ack');
      try {
        await apiRequest(`/api/alerts/${id}/acknowledge`, { method: 'POST' });
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Data loading ----------

async function loadAll() {
  try {
    const [devicesRes, sensors, alerts] = await Promise.all([
      apiRequest('/api/devices'),
      apiRequest('/api/sensors'),
      apiRequest('/api/alerts')
    ]);
    state.system = devicesRes.system;
    state.devices = devicesRes.devices;
    state.sensors = sensors;
    state.alerts = alerts;

    renderStatus();
    renderDevices();
    renderSensors();
    renderFeed();
  } catch (err) {
    if (err.message.includes('token')) {
      Auth.clearSession();
      window.location.href = 'login.html';
    } else {
      console.error(err);
    }
  }
}

// ---------- Arm / disarm controls ----------

document.getElementById('arm-away-btn').addEventListener('click', () => setArm('away'));
document.getElementById('arm-home-btn').addEventListener('click', () => setArm('home'));
document.getElementById('disarm-btn').addEventListener('click', disarm);

async function setArm(mode) {
  try {
    state.system = await apiRequest('/api/devices/system/arm', { method: 'POST', body: { mode } });
    renderStatus();
  } catch (err) {
    alert(err.message);
  }
}

async function disarm() {
  try {
    state.system = await apiRequest('/api/devices/system/disarm', { method: 'POST' });
    renderStatus();
  } catch (err) {
    alert(err.message);
  }
}

// ---------- Realtime via Socket.io ----------

function connectSocket() {
  const socket = io(API_BASE, { transports: ['websocket', 'polling'] });
  const dot = document.getElementById('conn-dot');
  const label = document.getElementById('conn-label');

  socket.on('connect', () => {
    dot.classList.add('live');
    label.textContent = 'live';
  });
  socket.on('disconnect', () => {
    dot.classList.remove('live');
    label.textContent = 'offline';
  });

  socket.on('system:update', (system) => {
    state.system = system;
    renderStatus();
  });

  socket.on('device:update', (device) => {
    const idx = state.devices.findIndex((d) => d.id === device.id);
    if (idx >= 0) state.devices[idx] = device;
    renderDevices();
  });

  socket.on('sensor:update', (sensor) => {
    const idx = state.sensors.findIndex((s) => s.id === sensor.id);
    if (idx >= 0) state.sensors[idx] = sensor;
    renderSensors();
  });

  socket.on('alert:new', (alert) => {
    state.alerts.unshift(alert);
    renderFeed();
  });

  socket.on('alert:update', (alert) => {
    const idx = state.alerts.findIndex((a) => a.id === alert.id);
    if (idx >= 0) state.alerts[idx] = alert;
    renderFeed();
  });
}

loadAll();
connectSocket();
