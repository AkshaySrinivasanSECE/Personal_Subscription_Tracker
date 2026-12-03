# Smart Subscription Tracker

A React/Vite application with an Express/Mongoose API. Authentication uses a signed JWT in an HttpOnly cookie. Each account has its own subscriptions and budget.

## Run locally

MongoDB must be running at `mongodb://127.0.0.1:27017/SmartSubscriptionTracker`. If the Windows service is stopped, run `Start-Service MongoDB` in an administrator PowerShell window.

Open two terminals:

```powershell
cd "K:\Personal Subscription Tracker\Personal Subscription Tracker\backend"
npm.cmd start
```

```powershell
cd "K:\Personal Subscription Tracker\Personal Subscription Tracker\frontend"
npm.cmd run dev -- --port 5173 --strictPort
```

Open http://localhost:5173. API health is at http://localhost:5000/api/health. Use localhost consistently with the configured CORS origin.

Dependencies are already installed. Node 24 loads the backend `.env` using its built-in environment loader. Keep secrets out of source control. For a fresh checkout, copy both `.env.example` files to `.env` and supply a random JWT secret of at least 32 characters.

## Features

- Dashboard with monthly equivalent spending, annual projection, category breakdown, upcoming-charge timeline, trial and price-change insights.
- Subscription cards with service badges, category colors, renewal countdowns and expandable price history.
- Search, category/cycle/status filters, trial filter, and sorting by renewal, monthly cost or name.
- Add/edit dialogs with service suggestions, validation, optional notes, trial end dates, status and reminder settings.
- Monthly budget saved to the signed-in account, with remaining/over-budget feedback. Zero removes the budget.
- Calendar with month navigation, today highlighting, daily totals, trial markers and a selected-day agenda.
- Reminder inbox in the header. Each active subscription has an optional 0–30-day notice window (default: three days).
- CSV export of all saved services, including paused/cancelled records. Text is quoted and formula prefixes are neutralized.
- Calendar export of projected active renewals for the next 365 days, with configured display alarms.
- Loading skeletons, helpful empty states, save confirmations and retryable errors.

## How calculations and reminders work

All amounts are INR. Monthly equivalent spending divides annual plan prices by 12 and includes the paid price of services currently on trial; it measures committed plan cost rather than bank transactions. Paused and cancelled services are excluded.

The billing date anchors recurring charges. A free trial ends on its first billing date. A January 31 monthly plan renews on February's last day, then March 31. Yearly leap-day plans return to February 29 in leap years.

Price history records the initial saved price and subsequent price/billing-cycle edits. Legacy records acquire an initial baseline when edited. History starts with data saved in this app and does not fetch prices from providers. The latest change is compared using monthly equivalent amounts.

Reminders are shown in-app while signed in, refresh every minute and when the window regains focus, and follow each service's notice window. Email, SMS and background push delivery are not configured. To receive alerts outside the app, import the `.ics` export into a calendar application that supports display alarms; that application controls alert delivery. Calendar exports are snapshots: re-export after changing a service, and use your calendar app's update/import controls to avoid retaining stale events.

All renewals are projections from the current saved plan, including calendar dates in the past; they are not proof of payment. Pausing, cancelling or deleting a tracker record does not change billing with the provider.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Application/database health |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Restore verified session |
| POST | `/api/auth/logout` | Clear session cookie |
| GET/POST | `/api/subscriptions` | List/create own records |
| PUT/DELETE | `/api/subscriptions/:id` | Update/remove own record |
| GET/PUT | `/api/preferences` | Read/save own monthly budget |

Subscription writes accept only validated fields. Price history and ownership are controlled by the server. Concurrent document saves use optimistic concurrency. All subscription and preference endpoints require authentication.

## Verification

```powershell
cd backend
npm.cmd test
```

```powershell
cd frontend
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Backend tests use real MongoDB, create uniquely named test accounts, and remove only their own test records. Tests cover authentication, validation, account isolation, trial/reminder persistence, price history and budgets. Frontend tests cover page/dialog/card rendering, recurrence edge cases, reminder windows, trial billing, monthly price comparisons and CSV/calendar export formats.

The existing mobile breakpoints were retained; this update focused on desktop product features and shared visual styling. Browser interaction/visual verification was unavailable in this session because browser access was unavailable and the native Chrome window was minimized. Automated checks do not replace a visual review of the running application.
