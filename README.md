# TeamForge — Student Collaboration Platform

TeamForge is a complete, modern full-stack web application designed for university students to discover academic capstones, hackathon teams, and research initiatives, form complementary teams through explainable skill matching, manage Kanban sprint tasks, and track recruitment workflows.

---

## 1. Technology Stack

- **Frontend**: React 18, Vite, JavaScript, Tailwind CSS (v3.4), React Router (v6), Axios, Recharts, Lucide React icons
- **Backend**: Node.js, Express.js, RESTful APIs, JWT Authentication, bcryptjs, Zod request validation, morgan logging
- **Database**: PostgreSQL 17 (relational schema, transactional integrity, index optimization, zero MongoDB)
- **Tooling**: PostgreSQL 17 on Windows, pgAdmin 4, custom transaction-safe migration runner

---

## 2. Project Architecture & Directory Layout

```text
Team_Forge/
├── client/                               # Frontend application (React + Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/                   # Navbar, Footer, Modal, Badge, EmptyState, LoadingSpinner
│   │   │   └── cards/                    # ProjectCard, CandidateCard
│   │   ├── context/
│   │   │   └── AuthContext.jsx           # Global JWT session & user lifecycle
│   │   ├── layouts/
│   │   │   └── MainLayout.jsx            # Sticky navigation and modern footer layout
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx           # Public hero, value props, live preview
│   │   │   ├── LoginPage.jsx             # Sign in with one-click demo accounts
│   │   │   ├── RegisterPage.jsx          # Student registration with skill tags
│   │   │   ├── DashboardPage.jsx         # KPI metrics, Recharts sprint velocity, deadlines
│   │   │   ├── ProfilePage.jsx           # Student profile & technical skill manager
│   │   │   ├── ProjectsBrowsePage.jsx    # Project catalog with live search & filters
│   │   │   ├── ProjectDetailPage.jsx     # Overview, candidate discovery, application review
│   │   │   ├── ProjectFormPage.jsx       # Project creation & editing form
│   │   │   ├── MyProjectsPage.jsx        # Projects led & teams joined
│   │   │   ├── MyApplicationsPage.jsx    # Sent applications & incoming invitations
│   │   │   ├── RecommendationsPage.jsx   # Rule-based explainable skill-matching view
│   │   │   ├── ProjectKanbanPage.jsx     # 3-column Kanban board with task assignment
│   │   │   └── AdminDashboardPage.jsx    # Administrative moderation & campus analytics
│   │   ├── services/
│   │   │   └── api.js                    # Shared Axios client with JWT interceptor
│   │   ├── App.jsx                       # React Router configuration with guards
│   │   ├── main.jsx
│   │   └── index.css                     # Tailwind directives & design system tokens
│   ├── index.html
│   ├── vite.config.js                    # Vite configuration with /api backend proxy
│   ├── tailwind.config.js
│   └── package.json
├── server/                               # Backend application (Express + PostgreSQL)
│   ├── migrations/
│   │   └── 001_initial_schema.sql        # 10 normalized tables, constraints, indexes
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                     # pg.Pool connection and query helpers
│   │   ├── controllers/
│   │   │   ├── auth.controller.js        # Register, login, current-user
│   │   │   ├── user.controller.js        # Profile viewing & updating
│   │   │   ├── skill.controller.js       # Master skills & user skill CRUD
│   │   │   ├── project.controller.js     # Project CRUD, search, and pagination
│   │   │   ├── candidate.controller.js   # Candidate discovery ranked by match %
│   │   │   ├── recommendation.controller.js # Student project recommendations
│   │   │   ├── application.controller.js # Atomic application review with capacity lock
│   │   │   ├── invitation.controller.js  # Atomic team invitation workflow
│   │   │   ├── task.controller.js        # Kanban task CRUD with member validation
│   │   │   ├── team.controller.js        # Project member roster management
│   │   │   ├── notification.controller.js# Persistent user alerts & unread counts
│   │   │   ├── dashboard.controller.js   # Aggregated student KPI analytics
│   │   │   ├── admin.controller.js       # Administrative platform statistics & role moderation
│   │   │   └── health.controller.js      # PostgreSQL ping & server health
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js        # JWT token verification
│   │   │   ├── role.middleware.js        # Admin authorization guard
│   │   │   ├── validate.middleware.js    # Generic Zod validation wrapper
│   │   │   └── error.middleware.js       # Centralized error handler
│   │   ├── services/
│   │   │   └── matching.service.js       # Explainable skill matching engine
│   │   ├── validators/                   # Zod schemas for auth, projects, tasks
│   │   ├── routes/                       # Express REST API routes
│   │   ├── db/
│   │   │   ├── check.js                  # Diagnostic connection verification script
│   │   │   ├── migrate.js                # Migration runner script
│   │   │   └── seed.js                   # Development database seeder
│   │   ├── app.js
│   │   └── server.js                     # HTTP server listening on port 5000
│   ├── tests/
│   │   └── run-tests.js                  # Automated integration test runner
│   ├── .env.example
│   └── package.json
├── .gitignore
├── package.json                          # Monorepo root scripts
└── README.md
```

---

## 3. Database Schema (Normalized PostgreSQL 17)

The database schema consists of 10 normalized tables with full referential integrity:

1. **`users`**: ID, name, email (unique), password_hash (bcrypt), role (`student` or `admin`), department, study_year, bio, github_url, linkedin_url, timestamps.
2. **`skills`**: Master table with unique skill names.
3. **`user_skills`**: Composite primary key `(user_id, skill_id)` mapping student competencies.
4. **`projects`**: ID, owner_id (FK to users), title, description, category (`Academic`, `Hackathon`, `Research`, `Internship`), required_team_size, status (`open`, `in_progress`, `completed`), repo_url, timestamps.
5. **`project_required_skills`**: Composite primary key `(project_id, skill_id)` defining project requirements.
6. **`project_members`**: Composite primary key `(project_id, user_id)`, member_role (`Project Lead`, `Teammate`, `Collaborator`), joined_at.
7. **`project_applications`**: ID, project_id, applicant_id, message, status (`pending`, `accepted`, `rejected`), unique constraint `(project_id, applicant_id)`.
8. **`project_invitations`**: ID, project_id, sender_id, recipient_id, message, status (`pending`, `accepted`, `rejected`), unique constraint `(project_id, recipient_id)`.
9. **`project_tasks`**: ID, project_id, assigned_to (FK users), created_by (FK users), title, description, priority (`Low`, `Medium`, `High`), status (`To Do`, `In Progress`, `Completed`), due_date, timestamps.
10. **`notifications`**: ID, user_id, type, title, message, link, is_read, created_at.

---

## 4. Explainable Skill-Matching Engine

TeamForge avoids black-box AI by implementing a transparent, deterministic matching formula:

$$\text{Match Percentage} = \left(\frac{\text{Matched Required Skills}}{\text{Total Unique Required Skills}}\right) \times 100$$

- **Case-Insensitive & Whitespace Normalized**: Skills like `" react "` and `"React"` match identically.
- **Explainable Breakdown**: Returns `matchedSkills` (with green checkmarks `✓`) and `missingSkills` (with outline tags `+`).
- **Tie-Breaker**: Ranked by `matchPercentage DESC`, then by `created_at DESC`.
- **Zero Division Protection**: Safely returns `0%` if a project requires zero skills.

---

## 5. Security & Concurrency Guardrails

- **Atomic Acceptance & Capacity Lock**: When an owner accepts an application or an invitee accepts an invitation, the operation runs in a PostgreSQL transaction:
  ```sql
  BEGIN;
  SELECT id, required_team_size, status FROM projects WHERE id = $1 FOR UPDATE;
  -- Verified current_team_size < required_team_size
  -- Inserts into project_members and updates application status atomically
  COMMIT;
  ```
- **Owner Application Prevention**: Project leads cannot submit applications to their own projects.
- **Duplicate Prevention**: Composite primary keys and unique constraints prevent duplicate applications, invitations, or memberships.
- **Zero Password Leakage**: `password_hash` is explicitly excluded from all SQL queries returning user profiles.
- **RBAC**: Administrative routes (`/api/admin/*`) are strictly guarded by `authenticate` and `requireRole('admin')`.

---

## 6. Pre-seeded Demo Accounts

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Student (Lead)** | `alex@teamforge.edu` | `Student@123` | CS 3rd Year, Full-Stack skills (React, Node, Postgres) |
| **Student (AI/Data)** | `priya@teamforge.edu` | `Student@123` | Data Science 2nd Year (Python, ML, Data Science) |
| **Student (UI/DevOps)**| `marcus@teamforge.edu`| `Student@123` | Software Eng 4th Year (React, TypeScript, Docker) |
| **Administrator** | `admin@teamforge.edu`| `Admin@123` | Faculty Lead & Academic Project Coordinator |

---

## 7. Setup & Run Instructions (Windows PowerShell)

### Step 1: Ensure Database Exists in PostgreSQL 17
```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres teamforge_db
```

### Step 2: Configure Environment Variables
Inside `server/.env`:
```ini
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=teamforge_db
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
JWT_SECRET=super_secret_teamforge_jwt_key_min32chars
CLIENT_URL=http://localhost:5173
```

### Step 3: Run Database Migrations & Seed Data
```powershell
# From project root:
npm run migrate
npm run seed
```

### Step 4: Run Automated Tests
```powershell
npm run test
```
*Output: `Test Results: 14 passed, 0 failed.`*

### Step 5: Start Development Servers
**Terminal 1 (Backend API on port 5000):**
```powershell
npm run dev:server
```

**Terminal 2 (React Vite Frontend on port 5173):**
```powershell
npm run dev:client
```

Open your browser to: **`http://localhost:5173/`**
