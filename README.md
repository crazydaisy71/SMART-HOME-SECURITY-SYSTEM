# SentryNest — Smart Home Security System

A full-stack smart home security dashboard: arm/disarm the system, monitor cameras/sensors/locks, and watch live alerts stream in over WebSockets.

- **Backend:** Node.js, Express, Socket.io, JWT auth, bcrypt password hashing, JSON file storage (no external database required)
- **Frontend:** Plain HTML/CSS/JS (no build step) — login page + live dashboard, connects to the backend over REST + Socket.io

```
smart-home-security/
├── backend/
│   ├── server.js            # Express + Socket.io entry point
│   ├── simulator.js         # background job that fakes sensor activity when armed
│   ├── data/db.json         # seed data (users, devices, sensors, alerts)
│   ├── middleware/auth.js   # JWT verification
│   ├── routes/
│   │   ├── auth.js          # register / login
│   │   ├── devices.js       # list devices, arm/disarm, lock/unlock
│   │   ├── sensors.js       # list sensors, trigger/clear (demo)
│   │   └── alerts.js        # list + acknowledge alerts
│   ├── utils/db.js          # tiny JSON read/write helper
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html           # dashboard
    ├── login.html           # login / register
    ├── css/style.css
    └── js/
        ├── api.js           # fetch + auth helpers
        ├── login.js
        └── dashboard.js
```

## 1. Run it locally (VS Code)

**Prerequisites:** [Node.js](https://nodejs.org) 18+ installed.

1. Open the `smart-home-security` folder in VS Code.
2. Open a terminal (`` Ctrl+` ``) and set up the backend:

   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

3. Open `.env` and set a real `JWT_SECRET` (any long random string).
4. Start the backend:

   ```bash
   npm run dev      # auto-restarts on changes (nodemon)
   # or: npm start
   ```

   You should see `Smart Home Security backend running on port 5000`.

5. Open the frontend. The backend already serves it as static files, so the whole app is available at:

   ```
   http://localhost:5000/login.html
   ```

   (Alternatively, open `frontend/index.html` directly with the VS Code "Live Server" extension — `js/api.js` auto-detects and points at `http://localhost:5000`.)

6. **Demo login:** `admin@smarthome.local` / `admin123` — or register a new account from the login screen.

## 2. What you can do

- **Arm / Disarm** — "Arm Away", "Arm Home", or "Disarm" from the status panel.
- **Lock / Unlock** the front door from the Devices panel.
- **Live alerts** — when the system is armed, a background simulator randomly trips a sensor every so often and pushes a real-time alert over Socket.io. You can turn this off by setting `ENABLE_SIMULATOR=false` in `.env`.
- **Acknowledge alerts** from the activity feed.
- Everything updates live across any open browser tab via Socket.io — open the dashboard in two tabs to see it.

## 3. Push this to GitHub from VS Code

1. Create a new empty repository on GitHub (no README/license, so it doesn't conflict).
2. In VS Code's terminal, from the `smart-home-security` folder root:

   ```bash
   git init
   git add .
   git commit -m "Initial commit: Smart Home Security System"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

3. Or use VS Code's built-in **Source Control** panel (the icon in the left sidebar): click **Initialize Repository**, stage all changes, write a commit message, commit, then use **Publish Branch** to push straight to a new GitHub repo.

`.env` and `node_modules/` are already excluded via `.gitignore`, so secrets never get committed.

## 4. Deploying for real use

- **Backend:** any Node host works (Render, Railway, Fly.io, an EC2 box, etc.). Set `JWT_SECRET` and `CORS_ORIGIN` (your deployed frontend URL) as environment variables there.
- **Frontend:** since it's static files, you can host it separately (GitHub Pages, Netlify, Vercel) — just update `API_BASE` in `frontend/js/api.js` to point at your deployed backend URL, or simply keep serving it from the same Express server as shown above.
- **Database:** the JSON file storage in `backend/data/db.json` is meant for demos/learning. For production, swap `utils/db.js` for a real database (PostgreSQL, MongoDB, etc.) — the rest of the app doesn't need to change since all reads/writes go through that one file.
- **Hardware:** to wire this up to real sensors/cameras, replace the calls in `simulator.js` and the `POST /api/sensors/:id/trigger` endpoint with whatever your hardware (Raspberry Pi, Arduino, Z-Wave hub, RTSP camera stream, etc.) pushes to your server.

## Security notes

- Passwords are hashed with bcrypt; never store plaintext passwords.
- Change the default admin password / `JWT_SECRET` before deploying anywhere public.
- All `/api/devices`, `/api/sensors`, and `/api/alerts` routes require a valid JWT (`Authorization: Bearer <token>`).
