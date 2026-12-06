# Car dealership website

A showroom website for a used-car dealership, with customer accounts and a staff admin panel.

**Stack:** Next.js 16 (App Router, server actions) · React 19 · TypeScript · Prisma 6 · Tailwind CSS 4 · Vitest
**Database:** SQLite for local development, Postgres for production (one-line switch)

---

## Quick start

```bash
npm install
cp .env.example .env          # then set AUTH_SECRET (see the comment in the file)
npm run setup                 # creates the database and loads demo data
npm run dev                   # http://localhost:3000
```

Demo logins created by `npm run setup` / `npm run db:seed` (**development only**):

| Where | Email | Password | Role |
|---|---|---|---|
| `/admin/login` | admin@example.com | admin12345 | Admin |
| `/admin/login` | sales@example.com | sales12345 | Sales |
| `/admin/login` | editor@example.com | editor12345 | Editor |
| `/login` | emma@example.com | customer123 | Customer |

Car photos in the demo data are generated placeholders. Replace them from the admin panel.

---

## What's included

### Public website
- **Home**: hero with quick search, promotions, featured stock, browse by body type, sell-your-car call to action.
- **Cars for sale** (`/cars`): grid of cars showing photo, price, mileage, fuel, gearbox and doors. Filters for keyword, make → model, budget, year, mileage, fuel, gearbox, body type, doors and **features** (sat nav, heated seats…), with sorting and pagination. Filters are plain links/forms, so searches can be bookmarked and shared.
- **Car page** (`/cars/[id]`): full photo gallery (swipe, thumbnails, full-screen lightbox), video, spec table, **history** (owners, keys, MOT, service history and a service-record timeline, accident history) and feature list.
- **Booking**: signed-in customers book a **viewing** or **test drive**. They pick a date and then a free time slot. Slots come from the opening hours, and times already booked for that car are hidden. They can also send a **question** about the car. Reserved cars accept questions only.
- **Sell your car** (`/sell`): signed-in customers submit reg, specs, history, photos (resized in the browser before upload) and their asking price. **Only admins can see these.**
- **My account** (`/account`): upcoming appointments (with cancel), the status of cars they've offered (including the dealership's offer), enquiry history, profile and password.
- **Contact** (`/contact`): contact form (no account needed, with spam honeypot and rate limit), opening hours and map link.
- **Promotions** (`/promotions/[slug]`): landing pages managed in the admin panel.

### Admin panel (`/admin`)
Works on phones and tablets: collapsible menu, a bottom tab bar, and big call/text/WhatsApp buttons on leads.

| Area | What it does |
|---|---|
| **Dashboard** | Available stock and its value, reserved cars, new leads, today's and upcoming appointments, sales this month, new sell requests, a 12-month sales chart, recent leads. Each person only sees the cards their role allows. |
| **Inventory** | Add/edit/delete vehicles with structured specs, history, features, photos (reorder, set cover, delete) and video (YouTube/Vimeo link or upload). One-tap **Available / Pending / Sold** toggle. Search, filters, CSV export. |
| **Leads** | Viewings, test drives, enquiries and contact messages in one inbox. Status **New / In contact / Closed**, assign to a salesperson, filter by status, type, assignee or upcoming appointments, plus a **call/message log**. CSV export. |
| **Cars offered to us** | Sell-my-car submissions with photos. Set status, record an offer (the customer sees it in their account), keep a follow-up log, and contact the seller in one tap. **Admins only.** |
| **Sales** | Record a sale (marks the car Sold and closes the lead). Sales history with sale ID, vehicle, buyer, price, date and salesperson. Search, date range, totals and CSV export. |
| **Customers** | Registered customers with their contact details and activity counts. |
| **Website content** | Homepage text, plus promotions/landing pages with banner image, schedule and button. |
| **Staff & roles** | Create staff accounts, change roles, reset passwords, deactivate (signs them out immediately). |
| **Settings** | Dealership name, phone, email, address, map link, opening hours (which drive the booking slots) and email/SMS alert settings, with a test button. |

---

## Customer accounts vs staff accounts

The two kinds of login are deliberately separate:

| | Customers | Staff |
|---|---|---|
| Sign up | Public, at `/signup` | No public sign-up. An admin creates the account in **Staff & roles** |
| Sign in | `/login` | `/admin/login` |
| Database table | `Customer` | `Staff` (with a `role`) |
| Session cookie | `dealer_customer` (30 days) | `dealer_staff` (12 hours) |

Session tokens are signed JWTs with a different audience for each kind of account, so a customer token is rejected by the admin panel even if someone copies it across. Staff sessions are re-checked against the database on every request, so deactivating someone or changing their role takes effect immediately. Changing a password signs out the account's other sessions.

### Roles & permissions

All rules live in [`src/lib/permissions.ts`](src/lib/permissions.ts). Every admin page, server action and CSV export checks them.

| Permission | Admin | Sales | Editor |
|---|:-:|:-:|:-:|
| Dashboard, view inventory | ✓ | ✓ | ✓ |
| Change vehicle price & status | ✓ | ✓ | ✓ |
| Add/edit listings, photos, video | ✓ | | ✓ |
| Delete vehicles | ✓ | | |
| Leads, customers | ✓ | ✓ | |
| Sales (record, view, export) | ✓ | ✓ | |
| Delete sales | ✓ | | |
| Cars offered to us (sell requests) | ✓ | | |
| Website content (homepage, promotions) | ✓ | | ✓ |
| Settings, staff & roles | ✓ | | |

---

## Project structure

```
prisma/
  schema.prisma          data model (commented)
  seed.ts                demo data
scripts/create-admin.ts  create the owner's admin login on a fresh database
src/
  actions/               server actions (all writes happen here)
    auth.ts, site.ts     customer sign-up/login, bookings, contact, sell-my-car
    admin/*.ts           inventory, leads, sales, sell requests, content, settings, users
  app/
    (site)/              public website
    admin/login/         staff sign in
    admin/(panel)/       admin panel (every page calls requireStaff(permission))
    media/[...key]/      serves uploads (sell-my-car photos are admin-only)
    api/vehicles/[id]/slots/  free booking times for a date
  components/            UI: form helpers, image picker, site and admin pieces
  lib/                   auth, permissions, validation (zod), filters, hours/slots, storage, notifications
tests/                   unit tests (npm test)
```

---

## Scripts

| Command | |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests (permissions, booking slots, filters, validation, CSV) |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript |
| `npm run setup` | Create the database and load demo data |
| `npm run db:push` | Apply schema changes to the database |
| `npm run db:seed` | Wipe and reload demo data |
| `npm run create-admin -- --email … --name "…" --password "…"` | Create/reset an admin login |

---

## Going live checklist

1. **Node.js 22 LTS or newer.** Node 20 is end-of-life. Tailwind is pinned to 4.2.2 because this machine runs Node 20.17; on Node 22+ you can unpin it.
2. **Database → Postgres.** In `prisma/schema.prisma` set `provider = "postgresql"`, point `DATABASE_URL` at your database (Supabase, Neon, Railway…), then run `npx prisma migrate dev --name init` to create migrations. Search is already case-insensitive on Postgres.
3. **Secrets.** Set a new random `AUTH_SECRET` (the app refuses to start without one of 32+ characters) and `SITE_URL`.
4. **Real accounts.** Don't run the seed in production. Create the owner's login with `npm run create-admin`, then add other staff from **Staff & roles**.
5. **File storage.** Uploads go to `UPLOAD_DIR` on local disk. That's fine on a VPS or Railway/Render with a persistent volume. On serverless hosts (Vercel) the disk isn't persistent, so swap `saveUpload`/`deleteUpload` in `src/lib/storage.ts` and the `/media` route for S3, Cloudflare R2 or Supabase Storage. Nothing else touches the disk.
6. **Alerts.** Add SMTP details (any provider: Gmail/Workspace, Postmark, SendGrid…) and optionally Twilio for SMS in `.env`, then use **Settings → Send a test alert**. Until then, alerts are printed to the server log.
7. **Dealership details.** Update name, phone, address, opening hours and homepage text in **Settings** and **Website content**. Re-theme by changing the `--color-brand-*` values in `src/app/globals.css`.
8. **Rate limiting** is in-memory (fine for one server). Use Redis/Upstash if you run several instances.
