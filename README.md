# Clinic scheduler

Room scheduling for a shared clinic: invited renters sign in with Google and book time slots.
Bookings are added to the clinic's Google Calendar and the manager is notified on Telegram.
Hebrew, English and Russian.

## Rules

| Rule | Behaviour |
|---|---|
| Length | At least 1 hour, then in 30-minute steps |
| Break | 10 minutes between different renters; the same renter may book back to back |
| Start times | Every 30 minutes, plus right after another renter's break (for example 11:10) |
| One-off bookings | Confirmed immediately, up to 90 days ahead |
| Recurring bookings | Weekly or every 2 weeks, 2-26 times; the slots are held until the manager decides |
| Cancellation | Renters: up to 24 hours before. A request still awaiting approval can be withdrawn any time. Manager: any time before it starts |
| Users | Created by an administrator only |
| Manager tools | Book on a renter's behalf, or block a time (no break needed around blocks). The manager's recurring entries need no approval |
| Privacy | Renters see when the room is taken, not by whom |
| Opening hours | Editable by the manager. Default: Sunday-Thursday 08:00-21:00, Friday 08:00-14:00 |

Booking rules live in `scheduling.js` (`RULES` holds the numbers).

## Run

```bash
npm install
cp .env.example .env    # fill it in, see SETUP.md
node --env-file=.env index.js
npm test
```

## Layout

| File | Contents |
|---|---|
| `scheduling.js` | Booking, cancellation and recurrence rules |
| `app.js` | HTTP routes, sessions, permissions |
| `google.js` | Google sign-in and Calendar |
| `notify.js` | Notification channels (Telegram) |
| `db.js`, `time.js` | SQLite schema, time zone conversion |
| `public/` | Web interface |

## Not built yet

- WhatsApp notifications: add a channel in `notify.js`.
- Prepayment with Bit or PayBox.
