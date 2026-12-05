# Cozy Corner

## WDD430 – Web Full-Stack Development

**Live Production App:** [https://cozy-corner-ruby.vercel.app](https://cozy-corner-ruby.vercel.app)  
**GitHub Repository:** [https://github.com/aromerosud/cozy-corner](https://github.com/aromerosud/cozy-corner)

### Project Overview

Cozy Corner is a customizable student dashboard designed to help students organize their academic activities and build supportive study habits in one calm workspace.

Students can sign up for a private account, manage their recurring class schedules (with overlap warnings), track academic assignments and due dates, organize both class-linked notes and independent quick notes, and use an optional break timer on the wellness page.

### Team Members

- Jelina Alexandrine Concha
- Nelson Georges
- Nephi Ulimuke-Ebegim Asha
- Arturo Romero Rodriguez

### Implemented Features

- **User Authentication (Auth.js v5):** Sign-up (`/signup`), sign-in (`/login`), protected `/dashboard/*` routes via Next.js `proxy.ts`, hashed passwords, and sign-out.
- **Dashboard Overview (`/dashboard`):** Personalized welcome banner, live assignments summary, live notes summary and counts, empty states, and quick navigation.
- **Class Schedule Management (`/dashboard/classes`):** Full CRUD for recurring classes with meeting days, start/end times, location, color, weekly schedule view, and overlap conflict indicators.
- **Assignment Tracking (`/dashboard/assignments`):** Full CRUD for assignments with optional class links, due dates (plus support for undated tasks), completion toggles, and filtering.
- **Dual Notes System (`/dashboard/notes`):** Full CRUD for class-linked notes and independent quick notes with type/class filtering and inline delete confirmation.
- **Wellness Tools (`/dashboard/wellness`):** Optional, non-punitive Break Timer with preset and custom break lengths, pause/resume/complete/cancel controls, and accessible live status updates.

### Technology Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components)
- **UI Library:** React 19
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4
- **Authentication:** Auth.js v5 (`next-auth@beta`, Credentials provider, JWT sessions)
- **Database & ORM:** PostgreSQL (Neon) with Drizzle ORM & Drizzle Kit
- **Validation:** Zod
- **Code Quality:** ESLint and Prettier
- **Hosting:** Vercel

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- A PostgreSQL database (such as [Neon](https://neon.tech))

### Local Installation & Setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/aromerosud/cozy-corner.git
cd cozy-corner
npm install
```

2. Create a `.env.local` file in the project root (never commit secrets):

```env
DATABASE_URL="postgresql://<user>:<password>@<host>/<dbname>?sslmode=require"
AUTH_SECRET="<generate-with-npx-auth-secret>"
```

3. Apply database migrations:

```bash
npm run db:migrate
```

4. Start the local development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Unauthenticated visitors are redirected to `/login`, where you can sign in or navigate to `/signup` to create a new student workspace.

## Deployment (Vercel)

Cozy Corner is deployed on [Vercel](https://vercel.com) directly from the `main` branch:

1. Import the GitHub repository (`aromerosud/cozy-corner`) into Vercel.
2. Configure the required environment variables under **Project Settings → Environment Variables** for both **Production** and **Preview**:
   - `DATABASE_URL` — Neon PostgreSQL connection string
   - `AUTH_SECRET` — Auth.js v5 signing secret
3. Push or merge pull requests into `main` to trigger automatic production builds and deployments (`npm run build`). Preview deployments are generated automatically for every pull request.

## Database and Migrations

Cozy Corner uses PostgreSQL (Neon) and Drizzle ORM:

- `src/db/schema/`: Drizzle schemas (`users`, `classes`, `assignments`, `notes`, `dashboard_preferences`).
- `src/db/index.ts`: Centralized database connection (`getDb()`).
- `drizzle/`: Generated SQL migration files.
- `drizzle.config.ts`: Drizzle Kit configuration.

| Command               | Description                                                      |
| --------------------- | ---------------------------------------------------------------- |
| `npm run db:generate` | Generates SQL migrations from Drizzle schemas.                   |
| `npm run db:migrate`  | Applies pending migrations to PostgreSQL.                        |
| `npm run db:studio`   | Opens Drizzle Studio to inspect database records.                |
| `npm run lint`        | Runs ESLint across the codebase.                                 |
| `npm run format`      | Formats files with Prettier.                                     |
| `npm run build`       | Builds the production Next.js bundle and runs TypeScript checks. |

## API Route Documentation

All student data endpoints under `/api/v1/` verify the authenticated session (`auth()`) and enforce record ownership (`userId`) on the server.

| Method                   | Endpoint                             | Auth     | Description                                                                                                                      |
| ------------------------ | ------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET`                    | `/api/v1/health`                     | Public   | Health check endpoint returning `{ status: "ok" }`.                                                                              |
| `POST`                   | `/api/v1/auth/signup`                | Public   | Registers a new student account (`displayName`, `email`, `password`), hashes the password, and rejects duplicate emails (`409`). |
| `GET`, `POST`            | `/api/v1/auth/[...nextauth]`         | Public   | Auth.js v5 session, CSRF, credentials sign-in, and sign-out handlers.                                                            |
| `GET`, `POST`            | `/api/v1/classes`                    | Required | Lists the signed-in student's classes or creates a validated class schedule entry (`201`).                                       |
| `GET`, `PATCH`, `DELETE` | `/api/v1/classes/[classId]`          | Required | Reads, updates, or deletes an owned class. Returns `409 Conflict` when linked records exist.                                     |
| `GET`, `POST`            | `/api/v1/assignments`                | Required | Lists the signed-in student's assignments or creates a new assignment with optional `classId` and `dueDate` (`201`).             |
| `GET`, `PATCH`, `DELETE` | `/api/v1/assignments/[assignmentId]` | Required | Reads, updates (including completion status), or deletes an owned assignment.                                                    |
| `GET`, `POST`            | `/api/v1/notes`                      | Required | Lists owned notes (supports `?kind=class\|quick` and `?classId=<uuid>`) or creates a class note / quick note (`201`).            |
| `GET`, `PATCH`, `DELETE` | `/api/v1/notes/[noteId]`             | Required | Reads, updates, or deletes an owned note while enforcing class/quick note integrity rules.                                       |

## Known Issues & Opportunities for Improvement

- **Responsive Design & Accessibility Enhancements (Issue #12):** Further improvements to responsive layouts, accessibility, and keyboard navigation are planned to provide an even better user experience across devices and input methods.
- **Optional Hydration Features (Issue #9):** Configurable hydration reminders and check-ins are planned as an additional wellness feature to encourage healthy study habits.
- **Optional Study Session Tracking (Issue #8):** Database-backed study session tracking and streaks are planned as a future enhancement to help students monitor their study consistency.
- **Branding & Metadata Polish:** Adding a custom favicon and Open Graph image is a planned improvement to strengthen the application's visual identity in browser tabs and link previews.

## Project Documentation

- [Feature Specification](spec.md)
- [Application Architecture](docs/architecture.md)
- [Data Model](docs/data-model.md)

## Product Demo

**Live Application:** https://cozy-corner-ruby.vercel.app

Cozy Corner provides a centralized workspace for students to manage their classes, assignments, and notes while supporting healthy study habits. Explore the dashboard, manage academic activities, and use the wellness break timer.
