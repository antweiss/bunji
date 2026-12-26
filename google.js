// Google sign-in (all users) and the clinic's Google Calendar (connected once by the admin).
import { google } from 'googleapis';
import { existsSync, readFileSync } from 'fs';
import { settingsStore } from './db.js';
import { zonedToUtc } from './time.js';

const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

export function loadCredentials(env, file) {
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    return { client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET };
  }
  const json = env.GOOGLE_CREDENTIALS
    ? Buffer.from(env.GOOGLE_CREDENTIALS, 'base64').toString('utf8')
    : existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (!json) return null;
  const parsed = JSON.parse(json);
  return parsed.web || parsed.installed;
}

export function createGoogle({ db, credentials, baseUrl, calendarId = 'primary' }) {
  const settings = settingsStore(db);
  const redirectUri = `${baseUrl}/auth/google/callback`;
  const client = () => new google.auth.OAuth2(credentials.client_id, credentials.client_secret, redirectUri);

  const api = () => {
    const auth = client();
    auth.setCredentials({ refresh_token: settings.get('calendar_refresh_token') });
    return google.calendar({ version: 'v3', auth });
  };

  const eventTime = (value, timeZone) => value.dateTime
    ? Date.parse(value.dateTime)
    : zonedToUtc(value.date, '00:00', timeZone); // all-day event

  return {
    configured: Boolean(credentials),

    authUrl(state, purpose) {
      return client().generateAuthUrl(purpose === 'calendar'
        ? { state, access_type: 'offline', prompt: 'consent', scope: ['openid', 'email', CALENDAR_SCOPE] }
        : { state, prompt: 'select_account', scope: ['openid', 'email', 'profile'] });
    },

    async exchange(code) {
      const auth = client();
      const { tokens } = await auth.getToken(code);
      const ticket = await auth.verifyIdToken({ idToken: tokens.id_token, audience: credentials.client_id });
      const identity = ticket.getPayload();
      return {
        email: identity.email_verified ? identity.email.toLowerCase() : null,
        refreshToken: tokens.refresh_token,
        hasCalendarScope: Boolean(tokens.scope?.split(' ').includes(CALENDAR_SCOPE))
      };
    },

    calendar: {
      isConnected: () => Boolean(credentials && settings.get('calendar_refresh_token')),
      connect(refreshToken, email) {
        settings.set('calendar_refresh_token', refreshToken);
        settings.set('calendar_account', email);
      },
      disconnect() {
        settings.delete('calendar_refresh_token');
        settings.delete('calendar_account');
      },
      account: () => settings.get('calendar_account'),

      async listEvents(from, to) {
        const events = [];
        let pageToken;
        do {
          const { data } = await api().events.list({
            calendarId, pageToken, singleEvents: true, maxResults: 2500,
            timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString()
          });
          for (const e of data.items || []) {
            if (e.status === 'cancelled' || e.transparency === 'transparent') continue;
            events.push({ id: e.id, start: eventTime(e.start, data.timeZone), end: eventTime(e.end, data.timeZone) });
          }
          pageToken = data.nextPageToken;
        } while (pageToken);
        return events;
      },

      async insert({ id, summary, start, end, timeZone, attendee }) {
        const requestBody = {
          id, summary,
          start: { dateTime: new Date(start).toISOString(), timeZone },
          end: { dateTime: new Date(end).toISOString(), timeZone },
          attendees: [{ email: attendee }],
          guestsCanSeeOtherGuests: false
        };
        try {
          await api().events.insert({ calendarId, sendUpdates: 'all', requestBody });
        } catch (error) {
          if (error.code !== 409) throw error; // 409: already created by an earlier attempt
        }
        return id;
      },

      async remove(eventId) {
        try {
          await api().events.delete({ calendarId, eventId, sendUpdates: 'all' });
        } catch (error) {
          if (![404, 410].includes(error.code)) throw error;
        }
      }
    }
  };
}
