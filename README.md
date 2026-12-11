# UTSAV

UTSAV is an event publishing and registration platform. Organizers can build an
event page, configure ticket categories and registration forms, publish a
shareable event URL, and manage attendees from a dashboard.

## Features

- Organizer accounts and an authenticated dashboard
- Event creation and editing, including ticket categories and seat limits
- A no-code page builder with editable sections, themes, and image uploads
- Configurable registration forms and public event pages
- Registration codes, attendee management, and CSV export
- Platform administration for organizations and events
- Optional registration confirmation emails through Resend

## Tech stack

- React 19, TypeScript, and TanStack Start/Router
- Vite and Tailwind CSS 4
- Radix UI and shadcn-style components
- Supabase for authentication, Postgres data, and image storage
- React Hook Form and Zod for forms and validation
- Bun for package management and project scripts

## Getting started

### Requirements

- [Node.js and npm](https://nodejs.org/) to install Bun, and a connected
  Supabase project with the app's schema and storage configuration

Install Bun globally with npm, then verify the installation:

```sh
npm install -g bun
bun --version
```

Install dependencies and start the development server:

```sh
bun install
bun run dev
```

The app is served locally by Vite. Add the required Supabase settings to a
local `.env` file before using authenticated or database-backed features:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
```

The browser client also accepts `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` for build-time client configuration. Keep the
service-role key on the server only; never use a service-role key in browser
code or commit any `.env` file or secret.

Registration confirmation emails are optional. To enable them, configure
`RESEND_API_KEY`; `RESEND_FROM` can optionally override the sender address.
Without a Resend API key, registrations still work and confirmation emails are
skipped.

The database schema and project secrets are managed with the connected
Supabase/Lovable Cloud project. Use that project's database-management
workflow when making schema changes.

## Project scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the local development server |
| `bun run build` | Create a production build |
| `bun run preview` | Preview the production build locally |
| `bun run test` | Run the Vitest test suite |
| `bun run test:watch` | Run tests in watch mode |
| `bun run lint` | Run ESLint |

## How registrations work

Public event pages are available at `/event/:slug`. Both public pages and
dashboard previews use the shared `EventPageRenderer`. A submitted registration
goes through the `register_for_event` Supabase RPC, which validates the form
and checks seat availability atomically. Do not write registrations directly
from the client.

Event images are uploaded to the private Supabase `media` bucket and referenced
using signed URLs. Admin permissions are based on the `admin` role in
`user_roles`; organization membership is not an admin grant. Authenticated
dashboard data is read through the browser Supabase client under row-level
security (RLS).

## Repository layout

```text
src/
  components/utsav/  Event builder, forms, registration, and shared UI
  integrations/      Supabase clients, authentication, and middleware
  lib/               Validation, uploads, CSV, and server functions
  routes/            TanStack file-based routes
drizzle/             Database schema and checked-in migration history
supabase/            Supabase project configuration
```

The main routes are `/`, `/login`, `/signup`, `/dashboard`, `/admin`, and
`/event/:slug`. Routes under the authenticated dashboard require a signed-in
user.
# event-platform
