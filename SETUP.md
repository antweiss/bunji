# Setup

## 1. Google Cloud

1. In the [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Calendar API**.
2. Configure the OAuth consent screen and **publish the app** ("In production"). While it is in "Testing",
   only listed test users can sign in and the calendar connection expires after 7 days. Google may show an
   "unverified app" warning when you connect the calendar.
3. Create an **OAuth client ID** of type **Web application** with this redirect URI:
   `<BASE_URL>/auth/google/callback` (for example `http://localhost:3000/auth/google/callback`).
4. Put the client ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
   A `credentials.json` file or a base64 `GOOGLE_CREDENTIALS` variable also works.

## 2. Telegram

1. Create a bot with [@BotFather](https://t.me/botfather) and set `TELEGRAM_BOT_TOKEN`.
2. Start the app, send `/start` to the bot, and set `TELEGRAM_ADMIN_CHAT_ID` to the number it replies with. Restart.

Anyone in the admin chat can approve requests, so use a private chat with the bot.

Renters can receive their own updates: they send `/start` to the bot and you enter their chat ID in their user record.

## 3. Variables

See `.env.example`. `ADMIN_EMAILS` (comma separated) are always administrators. Without it nobody can manage the app.
`BASE_URL` must be the public address, with `https://` in production.

## 4. First run

1. Open `BASE_URL` and sign in with an `ADMIN_EMAILS` account.
2. **Manage → Connect calendar.** The app writes each booking there and invites the renter, so it appears in their
   calendar too. It never reads the calendar. To keep bookings out of your own calendar, create a separate one
   in Google Calendar and set `CALENDAR_ID` to its ID.
3. Check the opening hours and add your renters.

Cancel bookings in the app, not in Google Calendar: changes made in the calendar do not reach the app.
To block the room yourself, book the time in the app.

## Hosting (Railway or Docker)

The database holds your users and bookings, so it **must** be on persistent storage.

- Railway: add a volume mounted at `/data`.
  The image already sets `DATABASE_PATH=/data/clinic.db`. The app will not start on Railway unless the
  database is on a volume.
- Docker: `docker run -v clinic-data:/data --env-file .env -p 3000:3000 <image>`

Run a single instance, and back up the database file regularly.

## Upgrading from the previous version

This version replaces the public booking page. Old appointments are not migrated, the password login and
`config.json` are gone, and the Google redirect URI has changed (see step 1).
