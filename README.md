# CertiTrack – Smart Certification Manager

A full-stack MERN web application for managing student certificates in colleges. Students upload certificates, faculty review and approve them, and admins manage the entire system.

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React.js + Tailwind CSS v4 + Redux Toolkit |
| **Backend** | Node.js + Express.js |
| **Database** | MongoDB + Mongoose |
| **Authentication** | JWT (access + refresh tokens) + bcrypt |
| **File Storage** | AWS S3 (SDK v3) |
| **Charts** | Recharts |

## 📁 Project Structure

```
CertiTrack/
├── backend/
│   ├── src/
│   │   ├── config/          # DB & S3 configuration
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/       # Auth, error, upload, validation
│   │   ├── models/           # Mongoose schemas
│   │   ├── routes/           # Express routes
│   │   ├── services/         # S3, token, activity services
│   │   ├── utils/            # Seed script
│   │   └── server.js         # Entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── layouts/          # Dashboard & Auth layouts
│   │   ├── pages/            # All page components
│   │   ├── services/         # Axios API instance
│   │   ├── store/            # Redux Toolkit store & slices
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── .env.example
└── README.md
```

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| **Student** | Register, upload certificates, view own certs, edit/delete, profile |
| **Faculty** | View all certs, filter, approve/reject, dashboard analytics |
| **Admin** | Full control: users, departments, courses, sections, certificates, export |

## 🛠️ Setup Instructions

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- AWS S3 bucket with credentials

### 1. Clone & Configure

```bash
# Copy environment variables
cp .env.example backend/.env

# Edit backend/.env with your values:
# - MONGODB_URI
# - JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
# - AWS credentials
# - ADMIN_EMAIL, ADMIN_PASSWORD
```

### 2. Backend Setup

```bash
cd backend
npm install
npm run seed    # Seeds departments, sections, courses, admin user
npm run dev     # Starts on port 5000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev     # Starts on port 5173
```

### 4. Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@certitrack.com | Admin@123456 |
| Faculty | faculty@certitrack.com | Faculty@123 |

## 🔐 API Endpoints

### Auth
- `POST /api/auth/register` – Student registration
- `POST /api/auth/login` – Login (all roles)
- `POST /api/auth/refresh` – Refresh access token
- `POST /api/auth/logout` – Logout
- `GET /api/auth/me` – Current user
- `PUT /api/auth/profile` – Update profile
- `PUT /api/auth/change-password` – Change password

### Certificates
- `POST /api/certificates` – Upload (Student)
- `GET /api/certificates` – List with filters & pagination
- `GET /api/certificates/:id` – Get details
- `PUT /api/certificates/:id` – Update (Owner/Admin)
- `DELETE /api/certificates/:id` – Delete (Owner/Admin)
- `PATCH /api/certificates/:id/status` – Approve/Reject (Faculty/Admin)

### Users (Admin only)
- `GET /api/users` – List users
- `POST /api/users` – Create user
- `PUT /api/users/:id` – Update user
- `DELETE /api/users/:id` – Delete user
- `PUT /api/users/:id/reset-password` – Reset password

### Dashboard
- `GET /api/dashboard/stats` – Admin/Faculty analytics
- `GET /api/dashboard/student-stats` – Student stats

### CRUD: Departments, Courses, Sections
- Standard REST endpoints at `/api/departments`, `/api/courses`, `/api/sections`

## ✨ Features

- **Authentication**: JWT with refresh tokens, cookie-based, persistent login
- **Role-based Access**: Protected routes and API middleware
- **File Upload**: Drag-and-drop UI, AWS S3 storage, PDF/image support
- **Certificate Workflow**: Pending → Approved / Rejected
- **Dashboard Analytics**: Charts, stats, top students, trends
- **Admin Panel**: User CRUD, department/course/section management
- **Dark/Light Mode**: System-aware with manual toggle
- **Responsive Design**: Mobile-first with sidebar layout
- **Search & Filter**: Debounced search, multi-field filtering
- **Pagination & Sorting**: Server-side
- **CSV Export**: Download certificate data
- **Activity Logging**: Track all user actions
- **Security**: Helmet, CORS, rate limiting, bcrypt hashing

## 📦 Deployment

### Backend (e.g., Railway, Render)
1. Set all environment variables from `.env.example`
2. Set `NODE_ENV=production`
3. Start command: `npm start`

### Frontend (e.g., Vercel, Netlify)
1. Set `VITE_API_URL` to your backend URL
2. Build: `npm run build`
3. Deploy `dist/` folder

## 📄 License

MIT
