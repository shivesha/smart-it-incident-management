# ResolveDesk — Smart IT Incident Management System (MERN Stack)

A complete, production-quality **Smart IT Incident Management System** built with the **MERN Stack** (MongoDB, Express.js, React.js, Node.js), Tailwind CSS, Recharts, JWT authentication, role-based access control, Multer file uploads, and Socket.IO real-time notifications.

Inspired by Jira Service Management, ServiceNow, and Linear, the platform manages the full IT incident lifecycle:

**Open → Assigned → In Progress → Resolved → Closed** *(with Reopened support)*

---

## Key Features

### 1. Authentication & Role-Based Authorization
- JWT-based authentication with `bcryptjs` password hashing (salt rounds: 10).
- Three dedicated roles with strict backend + frontend access control:
  - **Employee**: Self-registers publicly, reports incidents with attachments, tracks personal incidents, comments, and closes or reopens resolved incidents.
  - **IT Support Engineer**: Provisioned by Admin, views only assigned incidents, updates status (`In Progress`, `Resolved`), adds public comments and internal investigation notes, and records resolution notes.
  - **Administrator**: Full operational control — manages users & roles, creates engineer accounts, activates/deactivates accounts, assigns/reassigns incidents, monitors overdue SLAs, and inspects real-time analytics.
- Public registration strictly creates **Employee** accounts (role spoofing is blocked server-side).

### 2. Complete Incident Workflow & SLA Tracking
- Atomic unique incident IDs generated per year (e.g., `INC-2026-0001`).
- Automatic SLA due dates based on priority:
  - **Critical**: 4 hours
  - **High**: 8 hours
  - **Medium**: 24 hours
  - **Low**: 72 hours
- Complete **Incident History** audit trail with previous status, new status, actor, note, and timestamp.
- **Attachments**: Multi-file upload (up to 5 files, 5 MB each) supporting PNG, JPG, WEBP, GIF, PDF, TXT, LOG, CSV, DOC, and DOCX via Multer with strict extension & MIME validation.
- **Comments**: Public conversation thread between employees, engineers, and admins, plus **Internal Notes** restricted to engineers and administrators.

### 3. Real-Time Notifications (Socket.IO + MongoDB)
- Notifications persisted in MongoDB and pushed instantaneously via authenticated Socket.IO rooms for:
  - New incident created (notifies Admins)
  - Incident assigned / reassigned (notifies Engineer & Employee)
  - Status updated, resolved, reopened, or closed
  - New comments posted
- Header notification bell with live unread badge, dropdown preview, mark-as-read, and mark-all-read controls.

### 4. Interactive Analytics (Recharts + MongoDB Aggregations)
- Live dashboard KPIs scoped to each role.
- Admin charts:
  - Monthly Incident Trends (Created vs Resolved — last 6 months)
  - Incidents by Status (Donut chart)
  - Incidents by Priority (Bar chart)
  - Engineer Workload (Stacked bar chart)
  - Incidents by Category (Horizontal bar chart)
- Overdue SLA tracking table and engineer performance summary.

### 5. Security Controls
- `helmet` security headers & explicit CORS allow-list.
- Rate limiting on `/api` and stricter rate limiting on `/api/auth/login` & `/api/auth/register`.
- `express-validator` request validation on every write endpoint.
- Safe error handling (no stack traces in production; password hashes never serialized).
- Safe static serving for `/uploads` (`X-Content-Type-Options: nosniff` + download headers for risky types).
- Environment-based secrets — no hardcoded credentials or JWT secrets.

---

## Project Structure

```text
smart-it-incident-management/
├── backend/
│   ├── config/          # DB connection, JWT helper, Socket.IO setup
│   ├── controllers/     # auth, user, incident, comment, notification, analytics
│   ├── middleware/      # JWT protect/authorize, error handler, multer, validator
│   ├── models/          # User, Counter, Incident, Comment, Notification, IncidentHistory
│   ├── routes/          # Express REST API routers
│   ├── services/        # Notification persistence + Socket.IO emitter
│   ├── tests/           # End-to-end automated API integration tests
│   ├── uploads/         # Uploaded incident attachments (gitignored)
│   ├── utils/           # Constants, ApiError, asyncHandler, seed script
│   ├── app.js           # Express app factory
│   ├── server.js        # HTTP + Socket.IO entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/  # Badges, StatCard, Modal, Table, Charts, Bell, Pagination
│   │   ├── context/     # AuthContext, ToastContext, NotificationContext
│   │   ├── dashboards/  # EmployeeDashboard, EngineerDashboard, AdminDashboard
│   │   ├── hooks/       # useDebounce
│   │   ├── layouts/     # Responsive DashboardLayout (sidebar + top bar)
│   │   ├── pages/       # Login, Register, Incidents, Detail, Create, Users, Analytics, Profile
│   │   ├── services/    # Axios instance, Socket.IO client, API wrappers
│   │   ├── utils/       # Constants & formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 18.0.0`
- **npm** `>= 9.0.0`
- **MongoDB** (local MongoDB Community Server **or** free MongoDB Atlas cluster URI)

---

## Setup & Installation

### 1. Configure Environment Variables

Copy `.env.example` into `backend/.env` and `frontend/.env`.

**`backend/.env`:**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/smart-it-incident-management
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
MAX_FILE_SIZE_MB=5
UPLOAD_DIR=uploads
SEED_DEFAULT_PASSWORD=ChangeMe@123
```

**`frontend/.env`:**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> Generate a strong JWT secret quickly with:
> `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 2. Install Dependencies

```bash
# Backend
cd smart-it-incident-management/backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Seed Realistic Demo Data (Optional)

Ensure MongoDB is running and `backend/.env` is configured, then run:

```bash
cd smart-it-incident-management/backend
npm run seed
```

#### Seeded Accounts (default password: `ChangeMe@123`, override via `SEED_DEFAULT_PASSWORD`)

| Role | Email | Name |
| --- | --- | --- |
| Administrator | `admin@resolvedesk.local` | Priya Nair |
| IT Support Engineer | `arjun.engineer@resolvedesk.local` | Arjun Mehta |
| IT Support Engineer | `elena.engineer@resolvedesk.local` | Elena Rostova |
| IT Support Engineer | `marcus.engineer@resolvedesk.local` | Marcus Chen |
| Employee | `ananya.employee@resolvedesk.local` | Ananya Sharma |
| Employee | `david.employee@resolvedesk.local` | David Brooks |
| Employee | `sofia.employee@resolvedesk.local` | Sofia Patel |

### 4. Start the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd smart-it-incident-management/backend
npm run dev
```

**Terminal 2 — Frontend UI (`http://localhost:5173`):**
```bash
cd smart-it-incident-management/frontend
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## REST API Reference

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new **Employee** account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `PATCH` | `/api/auth/profile` | Authenticated | Update own name, department, title, phone |
| `PATCH` | `/api/auth/password` | Authenticated | Change own password |

### Users (Admin Only)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Admin | List users with role/status/search filters & workload stats |
| `GET` | `/api/users/:id` | Admin | Fetch single user with ticket statistics |
| `POST` | `/api/users` | Admin | Create engineer, employee, or admin account |
| `PATCH` | `/api/users/:id` | Admin | Update user details, role, or active status |

### Incidents
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/incidents` | Employee, Admin | Create incident (`multipart/form-data`, up to 5 files) |
| `GET` | `/api/incidents` | Authenticated | Role-scoped list with search, filters, overdue & pagination |
| `GET` | `/api/incidents/:id` | Role-scoped | Incident details (accepts `_id` or `INC-YYYY-NNNN`), comments & history |
| `PATCH` | `/api/incidents/:id` | Role-scoped | Edit details (Employee while Open, Admin, or Engineer notes) |
| `PATCH` | `/api/incidents/:id/assign` | Admin | Assign or reassign an active IT Support Engineer |
| `PATCH` | `/api/incidents/:id/status` | Role-scoped | Enforce workflow transitions & role permissions |
| `POST` | `/api/incidents/:id/attachments` | Role-scoped | Upload additional attachments |

### Comments
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/incidents/:id/comments` | Role-scoped | Fetch comments (internal notes hidden from employees) |
| `POST` | `/api/incidents/:id/comments` | Role-scoped | Add public comment or internal note (Engineer/Admin) |

### Notifications
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Authenticated | Fetch user notifications & `unreadCount` |
| `PATCH` | `/api/notifications/:id/read` | Owner | Mark a notification as read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications as read |

### Analytics & Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/analytics/dashboard` | Authenticated | Role-aware dashboard KPIs, Recharts datasets & overdue tickets |
| `GET` | `/api/health` | Public | API and MongoDB connection health status |

---

## Testing

### Unit & API-Layer Tests (No MongoDB required)
```bash
cd smart-it-incident-management/backend
npm test
```

Verifies constants, JWT signing/verification, bcrypt password hashing & schema validation on all 5 Mongoose models, SLA `dueDate`/`isOverdue` logic, RBAC middleware, security & rate-limit headers, `express-validator` errors, 404 handling, 401 auth enforcement, and Multer 2.x upload configuration.

### Full MongoDB Integration Tests (Requires running MongoDB)
```bash
cd smart-it-incident-management/backend
TEST_MONGO_URI="mongodb://127.0.0.1:27017/resolvedesk_test" npm run test:integration
```

Exercises the full live database workflow:
- Health endpoint & MongoDB connection
- Public registration enforcing `employee` role (privilege-escalation protection)
- Login validation & JWT protection
- Admin user provisioning (creating engineers) & deactivation blocking login
- Multipart incident creation with attachment upload & unique `INC-YYYY-NNNN` generation
- Admin & Engineer notification creation and mark-as-read
- Strict RBAC isolation across employees, unassigned engineers, and admins
- Public comments vs internal notes visibility
- Full lifecycle transitions: `Open → Assigned → In Progress → Resolved → Reopened → Resolved → Closed`
- Complete `IncidentHistory` preservation & live analytics aggregations

### Frontend Production Build Check
```bash
cd smart-it-incident-management/frontend
npm run build
```

---

## Deployment Checklist

1. Set `NODE_ENV=production`, a strong random `JWT_SECRET`, and a managed MongoDB URI (e.g., MongoDB Atlas) in backend hosting environment variables (Render, Railway, AWS, etc.).
2. Set `CLIENT_URL` to your deployed frontend origin (comma-separated if multiple).
3. Configure `VITE_API_URL` and `VITE_SOCKET_URL` on your frontend host (Vercel, Netlify, etc.) pointing to the deployed backend URL.
4. For persistent file uploads across stateless container restarts, consider swapping Multer disk storage with cloud object storage (AWS S3 or Cloudinary).
