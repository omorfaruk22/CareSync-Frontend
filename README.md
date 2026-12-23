# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform

**CareSync** is a modern, production-quality frontend for a full-stack,
role-based healthcare booking and telehealth management platform. It connects
patients with verified medical specialists, private clinics and diagnostic
centres while providing AI-driven health triage, secure payments and
role-specific workspaces for patients, specialists (operators) and admins.

- **Live deployment:** https://caresync-health.vercel.app
  - Vercel project: `caresync-health` (GitHub-connected, production
    deployment of `arena/f06d9992-caresync-frontend`, status **READY**).
  - Currently serving at **https://caresync-health-fawn.vercel.app** and
    https://caresync-health-omorfaruk22571-1586.vercel.app — the plain
    `caresync-health.vercel.app` alias is already claimed by another Vercel
    project, so it could not be attached. Once that claim is freed (or if
    you own the other account, remove it there), add it under
    **Project → Settings → Domains** and the assignment URL above becomes
    canonical.
- **Assignment:** Assignment-10_CAT_0001

---

## Key Features

### Public experience
- **Animated homepage** — hero search (specialty/city/condition), featured
  verified specialists, browse-by-department cards, 4-step workflow,
  trust metrics (clearly marked demo figures) and a testimonial slider.
- **Find Specialists catalog** — compound search, department filter,
  min/max consultation fee, location filter, sorting and **server-side
  pagination**, all synced to the URL.
- **Doctor details** — profile, verification badge, qualifications, clinic &
  location, ratings/reviews, date-based slot picker, in-person/online modes
  and a confirmation-dialog booking flow that initiates real payments.
- **Clinics & Departments** — department exploration plus partner clinics
  (backend-driven with offline demo fallback).
- **How It Works / About / Contact** — full workflow explanation, vision &
  mission, advisory team, clinical standards, contact form that opens a
  **support ticket**, hotlines and an interactive map.
- **AI Health Assistant** — conversational triage with department/specialist
  suggestions, an always-visible safety disclaimer, emergency detection and a
  clear path to recommended specialists. The AI key stays on the backend.
  Signed-in patients also get **30-minute cross-device chat history**
  (`GET/POST/DELETE /ai/history`): turns reload on login, expire on their
  server-side `expiresAt`, can be deleted on demand, and are display-only —
  they are never sent back to the model.
- **Responsive Navbar/Footer** — role-aware account menu, mobile sheet
  navigation, health disclaimer, social links (modern X logo) and theme toggle.

### Authentication
- Login & Register with **React Hook Form + Zod** validation
  (password ≥ 6 chars with upper + lowercase letters, role selection
  Patient or Doctor/Operator, optional profile image URL).
- **Google OAuth** button (Google Identity Services) that posts the ID
  token to the same-origin BFF, which forwards it to the backend's
  `/auth/google` for verification.
- Session persisted through an **httpOnly cookie** (no tokens in
  localStorage) with refresh-safe restore via `GET /auth/me`.

### Role-based dashboards
- **Patient** (`/dashboard/patient`) — upcoming/completed appointments with
  status badges (Pending, Confirmed, In-Progress, Completed, Cancelled),
  real-time cancellation through an application **dialog** (never
  `confirm()`), payment completion, payment history and **downloadable
  receipts**.
- **Specialist / Operator** (`/dashboard/operator`) — **My Doctor Profile**
  application tab (`POST /doctors`, duplicate → update via `PATCH /doctors/me`;
  admin verification unlocks slot publishing), schedule & slot
  management (create/edit/remove with overlap errors surfaced from the
  backend; doctor identity injected from the session), patients queue with
  medical history & symptom logs, attendance marking,
  Pending → In-Progress → Completed workflow, digital prescriptions with
  downloadable consultation notes, and analytics/earnings charts
  (Recharts backed by MongoDB aggregation endpoints).
- **Admin** (`/dashboard/admin`) — pending doctor applications with license
  document inspection, approve/reject, verification badge toggles,
  suspend/reactivate, user role management, global overview analytics,
  a searchable/filterable **transaction audit** for SSLCommerz/Stripe
  payments, and the **Support Tickets** queue (`GET /admin/tickets`,
  open → in-progress → closed via `PATCH /admin/tickets/:id`) fed by the
  public contact form.

### Payments
- Appointment payment initiation → **SSLCommerz redirect** (no Stripe in this build).
- `/payment/success`, `/payment/fail`, `/payment/cancel` callback pages.
  The success page **never trusts the redirect alone** — it asks
  `GET /payments/verify` to confirm the transaction with the backend first.
- Payment History and paid-appointment views offer a **printable PDF
  invoice** (jsPDF) alongside the HTML receipt; the invoice prints the
  backend-verified status verbatim — unpaid or failed transactions are
  never shown as paid.

### Quality bar
- No Lorem Ipsum, no `alert()` / `confirm()` / `prompt()` — Sonner toasts +
  Radix dialogs everywhere.
- Loading skeletons, empty states, error states with retry on every data view.
- Page-specific metadata & descriptions, Next.js Image-ready config,
  accessible labels and keyboard-friendly interactions.
- Dark/light **theme toggle** with persistent preference (optional feature).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui design system |
| Icons | Lucide React |
| Animation | Framer Motion |
| Forms | React Hook Form + Zod |
| Server state | TanStack Query |
| Toasts | Sonner |
| Charts | Recharts |
| Theme | next-themes |
| Auth | httpOnly-cookie session + role-based route protection (Next.js Proxy) |

---

## Local Installation & Setup

```bash
# 1. Clone the repository
git clone <your-repo-url> caresync-frontend
cd caresync-frontend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
#    → edit .env.local with your backend URL, ImgBB key and Google client id

# 4. Start the dev server (make sure the backend is running on the URL below)
npm run dev
```

Open http://localhost:3000

### Production build

```bash
npm run build   # type-check + production bundle
npm start       # serve the production build
npm run lint    # ESLint
```

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | ✅ | Backend base URL, e.g. `http://localhost:5000/api` (used server-side by the BFF and during SSR) |
| `NEXT_PUBLIC_IMGBB_API_KEY` | for avatar upload | Public ImgBB key used only for image uploads |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | for Google sign-in | Public Google OAuth web-client id (GIS); button disables itself when empty |

> Never expose private secrets (JWT secret, payment gateway store password,
> AI provider key, database URI) in `NEXT_PUBLIC_*` variables — they belong
> to the backend environment.

---

## Backend Integration Architecture

The browser **never talks to the backend directly** and never handles a
JWT. Next.js route handlers act as a same-origin BFF:

```
browser ── httpOnly cookie ──▶ /api/* route handlers ── Bearer JWT ──▶ backend
```

- `app/api/auth/{login,register,google,logout,me}` — exchange credentials
  with the backend, store its stateless JWT as the `caresync_session`
  httpOnly cookie and return only the user profile to the browser.
- `app/api/[...path]` — forwards every other API call with the cookie
  converted to an `Authorization: Bearer` header. When the backend is
  unreachable the proxy answers with `x-caresync-network-error: 1`, which
  the API client surfaces as a network error so the labelled offline demo
  states and "backend not running" messaging engage.
- `lib/mappers.ts` + `services/*` translate the backend's wire format
  (Mongo documents, `Pending`/`In-Progress` statuses, `{ doctors,
  pagination }` lists) into the assignment's domain model, and implement
  client-side filtering/pagination where the backend returns capped plain
  arrays.

Run the backend (`CareSync-Backend`, port 5000) next to this app for a
fully live experience; without it the public catalog falls back to clearly
labelled demo data and authenticated actions show explicit errors.

---

## Test Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@caresync.com` | `Admin@1234` |
| Doctor / Operator | _to be documented after the account is created on the deployed backend_ | — |
| Patient | _to be documented after the account is created on the deployed backend_ | — |

The admin credentials above are assignment-provided **test credentials**, not
production secrets. Specialist and patient test accounts will be documented
here once they have actually been created against the live backend (register
through the UI as **Patient** or **Doctor / Operator**).

---

## Backend API Contract (integration layer)

The frontend talks to a centralized API client (`lib/api-client.ts`) with
service modules under `services/`. Expected endpoints:

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /users/me`, `GET /auth/google` (BFF maps the httpOnly session cookie ↔ Bearer; logout clears the cookie — the backend has no logout route) |
| Doctors | `GET /doctors` (strict query: search, department, minFee, maxFee, location, sort, page, limit), `GET /doctors/featured`, `GET /doctors/:id`, `POST /doctors` (Operator application), `PATCH /doctors/me` |
| Catalog | `GET /departments`, `GET /clinics` |
| Slots | `GET /slots/available?doctor=…`, `GET /slots/me`, `POST /slots`, `PATCH /slots/:id`, `DELETE /slots/:id` |
| Appointments | `POST /appointments` (`{slotId, doctorId}`), `GET /appointments/me`, `POST /appointments/:id/cancel`, `GET /appointments/queue`, `PATCH /appointments/:id/progress`, `PATCH /appointments/:id/history-consent` |
| Prescriptions | `POST /prescriptions`, `GET /prescriptions/mine` |
| Payments | `POST /payments/initialize` → `{ transactionId, gatewayUrl }`, `GET /payments/mine` (gateway 303-verifies into Confirmed+Paid; never trusted from the redirect alone) |
| Records | `POST /records/symptoms`, `GET /records/patients/:id/history` (Operator, consent + status window) |
| Analytics | `GET /analytics/operator`, `GET /analytics/admin` |
| Admin | `GET /admin/doctor-applications`, `PATCH /doctors/:id/verification`, `PATCH /users/:id`, `GET /users`, `GET /payments`, `GET /admin/tickets`, `PATCH /admin/tickets/:id` |
| AI | `POST /ai/triage` → `{ guidance, emergency, departments, specialists, disclaimer }`; `GET /ai/history`, `POST /ai/history` (idempotent `turnId`, 30-min TTL), `DELETE /ai/history` — patient-only, display-only |
| Reviews | `GET /reviews/doctor/:id` |
| Contact | `POST /contact` → `{ id }` |
| Profile | `PATCH /users/me` (`{ name, bio, phone, avatar }`) |

**Response envelope:** `{ success, message?, data, meta? }` for success and
`{ success: false, message, details? }` for errors.

**Offline behaviour:** when the API is *unreachable* (network failure), public
catalog sections fall back to clearly-marked **demo data** with a visible
"Demo data" badge. When the API responds — even with an error — real states
are shown instead, so nothing is ever silently faked.

### Required backend endpoints — not implemented yet (Saved Specialists)

The **Saved Specialists** feature is live in the UI, but the backend has **no
wishlist API yet**. Until it ships, saves are kept **on this device only**
(`localStorage`) and the dashboard labels that honestly — nothing is
presented as server-synced, and no permanent saving is simulated. The
frontend is built against the following contract (patient JWT), so only the
data layer in `lib/wishlist.ts` needs replacing when the backend lands:

| Method | Endpoint | Body / response | Notes |
| --- | --- | --- | --- |
| `GET` | `/wishlist` | → `{ specialistIds: string[] }` | Signed-in patient; empty list when nothing saved |
| `POST` | `/wishlist` | `{ doctorId }` → `201 { specialistIds }` | Idempotent — saving the same specialist twice keeps one entry |
| `DELETE` | `/wishlist/:doctorId` | → `204` | Idempotent — unsaving an unknown id still returns `204` |

UI entry points: heart/save buttons on specialist cards and profile pages,
plus the patient dashboard's **Saved Specialists** tab (empty / loading /
error states, auth-protected).

---

## Project Structure

```
app/                    # App Router pages (site, dashboard, payment, auth)
components/
  shared/               # Logo, badges, states, pagination…
  layout/               # Navbar, footer, theme toggle
  home/ doctors/ departments/ contact/ profile/
  auth/ dashboard/ ai-assistant/ payments/
  ui/                   # shadcn/ui primitives
constants/ hooks/ lib/  # design constants, hooks, API client
providers/ schemas/ services/ types/
proxy.ts                # optimistic route protection (Next.js 16)
```

---

## Deployment

The frontend is configured for **Vercel**:

1. Import the repository in Vercel (project `caresync-health` is already
   linked to `omorfaruk22/CareSync-Frontend`).
2. Set `NEXT_PUBLIC_API_URL` to the deployed backend URL
   (e.g. `https://your-backend.onrender.com/api`).
   Until it is set, the frontend falls back to `http://localhost:5000/api`,
   public listings render the clearly labelled offline demo data, and
   auth/booking/payment/AI calls surface clear error toasts.
3. Set `NEXT_PUBLIC_IMGBB_API_KEY` (profile avatar upload stays disabled
   with a labelled message until provided).
4. Deploy — the backend must allow the frontend origin in CORS and set its
   session cookie with `SameSite=None; Secure` for cross-site domains.
5. Production domain: attach `caresync-health.vercel.app` under
   **Project → Settings → Domains** once the name is free (see the note in
   the Live deployment line above).

---

## License

Built for Assignment-10_CAT_0001. All rights reserved © CareSync.
