# TaskFlow API

A production-ready REST API with JWT authentication, role-based access control, and a React frontend — built as an intern assignment for PrimeTrade.ai.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh tokens) |
| Validation | express-validator |
| Security | helmet, bcryptjs, rate-limiting, XSS sanitization |
| Documentation | Swagger / OpenAPI 3.0 |
| Frontend | React 18, React Router v6, Axios |
| Deployment | Docker + Docker Compose |
| Logging | Winston |

---

## Project Structure

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── app.js               # Express app entry point
│   │   ├── config/
│   │   │   ├── database.js      # MongoDB connection
│   │   │   └── swagger.js       # Swagger/OpenAPI config
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── taskController.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT protect + RBAC authorize
│   │   │   ├── validators.js    # express-validator chains
│   │   │   └── errorHandler.js  # Global error handling
│   │   ├── models/
│   │   │   ├── User.js          # User schema + password hashing
│   │   │   └── Task.js          # Task schema + indexes
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   └── tasks.js
│   │   └── utils/
│   │       ├── apiResponse.js   # Standardized response helpers
│   │       └── logger.js        # Winston logger
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Route definitions
│   │   ├── main.jsx             # React entry point
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Auth state + token management
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Tasks.jsx        # Full CRUD UI
│   │   │   └── AdminPanel.jsx   # User management (admin only)
│   │   ├── components/
│   │   │   └── Layout.jsx       # Sidebar + protected wrapper
│   │   └── utils/
│   │       └── api.js           # Axios instance + token refresh interceptor
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
└── docker-compose.yml
```

---

## Quick Start (Local)

### Prerequisites
- Node.js 18+
- MongoDB running locally (or use Docker)

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your secrets
npm install
npm run dev
```

API available at: `http://localhost:5000`
Swagger docs: `http://localhost:5000/api/v1/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend at: `http://localhost:3000`

---

## Docker Deployment

```bash
# Start everything (MongoDB + Backend + Frontend)
docker-compose up --build

# Stop
docker-compose down
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api/v1
- Swagger docs: http://localhost:5000/api/v1/docs

**Important:** Change JWT secrets in `docker-compose.yml` before production use.

---

## API Reference

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login + get tokens |
| POST | `/auth/refresh` | Public | Refresh access token |
| POST | `/auth/logout` | Private | Invalidate refresh token |
| GET | `/auth/me` | Private | Get current user |
| PATCH | `/auth/me` | Private | Update profile |

### Task Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/tasks` | Private | Get tasks (paginated, filtered) |
| POST | `/tasks` | Private | Create task |
| GET | `/tasks/:id` | Private | Get task by ID |
| PUT | `/tasks/:id` | Private | Update task |
| DELETE | `/tasks/:id` | Private | Delete task |
| GET | `/tasks/stats` | Private | Task statistics |

### Admin Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/tasks/admin/users` | Admin | List all users |
| PATCH | `/tasks/admin/users/:id/toggle` | Admin | Toggle user active status |

### Query Parameters (GET /tasks)
- `page` — Page number (default: 1)
- `limit` — Items per page (default: 10, max: 100)
- `status` — Filter: `todo`, `in-progress`, `done`
- `priority` — Filter: `low`, `medium`, `high`
- `search` — Search title/description
- `sortBy` — Sort field (default: `createdAt`)
- `order` — `asc` or `desc`

### Example: Register
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"Password123"}'
```

### Example: Create Task
```bash
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Authorization: Bearer <your_token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Fix login bug","priority":"high","status":"in-progress"}'
```

---

## Database Schema

### User
```
_id, name, email (unique), password (hashed), role (user|admin),
isActive, lastLogin, passwordChangedAt, refreshTokens[], timestamps
```

### Task
```
_id, title, description, status (todo|in-progress|done),
priority (low|medium|high), dueDate, tags[], owner (ref:User),
isArchived, timestamps
```

**Indexes:**
- `User`: `email` (unique), `role`
- `Task`: `(owner, status)`, `(owner, createdAt)`, `(owner, priority)`

---

## Security Features

- **Password hashing** — bcryptjs with salt rounds = 12
- **JWT access tokens** — 7 day expiry, signed with secret
- **JWT refresh tokens** — 30 day expiry, rotation on use, max 5 per user
- **Password change invalidation** — tokens issued before password change are rejected
- **Rate limiting** — 100 req/15min globally; 10 req/15min on auth endpoints
- **Helmet** — Sets secure HTTP headers
- **Input sanitization** — express-validator `.escape()` on user input
- **CORS** — Allowlist-based origin checking
- **RBAC** — Role-based middleware on every protected route
- **Request size limit** — 10kb body limit

---

## Scalability Notes

### Horizontal Scaling
- **Stateless JWT** — no server-side session storage; any instance can verify tokens
- **MongoDB Atlas** — easily scale to a replica set or sharded cluster
- **Docker** — containerized for Kubernetes or ECS deployment behind a load balancer

### Caching (recommended additions)
- **Redis** for caching frequent `GET /tasks/stats` queries
- **Redis** for rate limiting across multiple instances (replace in-memory store)

### Microservices Path
The modular structure supports splitting into:
- `auth-service` — handles registration, login, token management
- `task-service` — handles CRUD, owned by individual users
- `admin-service` — handles user management, analytics

Use an API Gateway (Kong, AWS API Gateway) to route between services.

### Logging & Observability
- Winston structured logs → forward to ELK stack or Datadog
- Morgan HTTP request logging
- Add distributed tracing (OpenTelemetry) for microservices

---

## Environment Variables

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/taskflow
JWT_SECRET=<min 32 char random string>
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=<min 32 char random string>
JWT_REFRESH_EXPIRES_IN=30d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
ALLOWED_ORIGINS=http://localhost:3000
```

---

## API Documentation

Interactive Swagger UI available at:
```
http://localhost:5000/api/v1/docs
```

OpenAPI JSON spec:
```
http://localhost:5000/api/v1/docs.json
```

---

## License

MIT
