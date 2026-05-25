# 🩸 HemoFlow — Blood Bank Management System

A production-ready full-stack blood bank management system with real-time inventory tracking, donor management, request fulfillment, and cold-chain monitoring.

---

## Tech Stack

| Layer    | Technology |
|----------|-----------|
| Frontend | React 19, Vite, Tailwind CSS v4, Recharts, Axios |
| Backend  | Node.js, Express 5, better-sqlite3 |
| Database | SQLite (via better-sqlite3) |
| DevOps   | Docker, Docker Compose, Nginx |

---

## Features

- **Dashboard** — Live stock levels by blood type, critical shortage alerts, recent requests, storage temperature status
- **Donor Management** — Register, edit, delete donors with eligibility tracking (56-day wait period), CSV export
- **Inventory Control** — Blood bag tracking with auto-expiry detection, quarantine workflow, expiry warnings, CSV export
- **Blood Requests** — Log hospital requests with urgency levels (Normal/Urgent/Critical), smart fulfillment using oldest-first FIFO + compatibility matching, cancel requests, status filter
- **Temperature Monitor** — Cold-chain logging per storage unit, safe-range reference lines on chart, per-unit thresholds, CSV export
- **Toast Notifications** — Non-blocking feedback for all actions (replaces browser `alert()`)
- **Input Validation** — Server-side validation on all write endpoints (422 with details)
- **Security** — Security headers, CORS, rate limiting (write: 30 req/min, general: 200 req/min), JSON payload limit
- **Health Check** — `GET /api/health` for uptime monitoring and DB status

---

## Quick Start (Development)

### Prerequisites
- Node.js 20+
- npm

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
node index.js
# Server runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
# App runs on http://localhost:5173
```

---

## Production (Docker)

```bash
# From project root
docker-compose up --build -d

# App available at http://localhost
# API at http://localhost/api
```

To stop:
```bash
docker-compose down
```

SQLite database persists in a Docker named volume (`blood_data`).

---

## API Reference

### Health
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Server + DB health status |
| GET | `/api/stats` | Summary counts for dashboard |

### Donors
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/donors` | List donors (supports `?search=`, `?blood_type=`, `?page=`, `?limit=`) |
| GET | `/api/donors/:id` | Get single donor |
| POST | `/api/donors` | Register new donor |
| PUT | `/api/donors/:id` | Update donor |
| DELETE | `/api/donors/:id` | Delete donor (inventory entries unlinked, not deleted) |

### Inventory
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/inventory` | List inventory (supports `?status=`, `?blood_type=`, `?component_type=`, `?expiring_in_days=`) |
| POST | `/api/inventory` | Add blood bag |
| PATCH | `/api/inventory/:id/status` | Update status (`Available`, `Expired`, `Quarantine`) |

### Requests
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/requests` | List requests (supports `?status=`) |
| POST | `/api/requests` | Log new request |
| POST | `/api/requests/:id/fulfill` | Fulfill request (FIFO + compatibility matching) |
| PATCH | `/api/requests/:id/cancel` | Cancel pending request |

### Temperature
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/temperature` | Get logs (supports `?unit_id=`, `?limit=`) |
| POST | `/api/temperature` | Add temperature log |

---

## Project Structure

```
hemoflow/
├── backend/
│   ├── middleware/
│   │   ├── errorHandler.js    # Centralized error handler
│   │   ├── rateLimiter.js     # In-memory rate limiting
│   │   └── validate.js        # Input validation
│   ├── utils/
│   │   ├── eligibility.js     # Donor eligibility + expiry logic
│   │   └── matching.js        # Blood type compatibility matrix
│   ├── db.js                  # SQLite schema + connection
│   ├── index.js               # Express app + all routes
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   └── BloodBankContext.jsx  # Global state + Toast system
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── DonorManagement.jsx
│   │   │   ├── InventoryControl.jsx
│   │   │   ├── BloodRequests.jsx
│   │   │   └── TemperatureMonitor.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── nginx.conf
│   ├── .env.example
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## Blood Type Compatibility Matrix

Fulfillment uses the standard ABO/Rh compatibility matrix. O- is the universal donor; AB+ is the universal recipient. The system automatically selects the oldest compatible bags first (FIFO) to minimize waste.

---

## Environment Variables

### Backend (`.env`)
| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Server port |
| `NODE_ENV` | `development` | Environment |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | CORS allowed origin |

### Frontend (`.env`)
| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:5000/api` | Backend API URL |
