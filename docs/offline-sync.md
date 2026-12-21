# Mobile, web backend and offline sync

Both apps use the Laravel application in `../disasterRelief`. The mobile client
calls `/api/v1`; it never connects directly to the database. Reports, assistance
requests and goods donation pledges become the same records officials manage
in the web application, with the same authorization and validation rules.

## Installed APK and deployed backend

The deployed backend is `https://releafnet.sksuccs.com`. Set `API_URL` to this
origin, without `/api/v1`. Its health endpoint is
`https://releafnet.sksuccs.com/api/v1/health`.

An installed APK embeds its API URL at build time. Updating the website or this
computer's `.env` does not update an already installed APK. Rebuild the APK with
the deployed URL and install the update. The GitHub Actions `API_URL` repository
variable is configured to this deployed origin.

The offline banner means the app cannot reach a healthy ReliefNet backend; it
can appear even with Wi-Fi connected if an older APK points to a private LAN IP.
Changing backends requires signing in again because sessions, cached data, and
pending uploads are kept separate for each backend. Do not uninstall the old app
or clear its data if it contains unsent reports.

## Local development on a physical phone

For local development only, set `.env` to `API_URL=http://<your-PC-LAN-IP>:8001`.
The local Laravel service must listen on all interfaces:

```powershell
# From disasterRelief
php artisan serve --host=0.0.0.0 --port=8001
```

Connect the phone to the same Wi-Fi and restart Expo after changing API_URL.
The phone should be able to open `http://<your-PC-LAN-IP>:8001/api/v1/health` and
see `status: ok` and `database: connected`. If the computer's IP changes, update
API_URL. A deployed app must use the deployed backend's HTTPS origin instead.
Storage and saved sessions are separated by backend origin; changing it requires
signing in to that backend again. Existing records remain in the same database.

## Offline behavior

- Sign in online once. The saved profile and SecureStore session permit reopening
  the installed app offline. First-time login and registration require the backend.
- Previously loaded screens use a persistent MMKV query cache for up to seven days.
  Data never loaded on the phone cannot be fetched without a connection.
- Resident form drafts and donation drafts persist locally. Incident photos are
  kept in the documents directory so queued uploads survive restarts.
- Submit an incident, assistance request or goods pledge offline to save it in
  the persistent outbox. Goods pledges use previously loaded campaigns/slots;
  expired slots or closed campaigns may need correction when the server validates.
- Reconnect triggers an immediate sync; a foreground timer retries pending work
  every 15 seconds with exponential backoff. Reopening/foregrounding the app also
  resumes sync. Force-closed apps sync when reopened; continuous background
  execution is not guaranteed by the operating system.
- Connectivity checks the backend health URL, so a Wi-Fi connection with an
  unreachable backend keeps work waiting instead of claiming it was uploaded.
- Items leave the outbox only after API success. Temporary network/5xx/429 failures
  retry. Invalid submissions stay visible with the server error. Expired sessions
  keep queued records until the owner signs in again.
- The saved clientRef is reused during retries; Laravel returns the existing record
  for that owner/reference. Repeated offline taps reuse the queued item too.
- Only the signed-in owner's records sync. An account change stops the batch and
  the request interceptor refuses uploads belonging to another owner. Query caches
  use an owner-specific buster and are cleared on login/logout.
- Cash payments require an online connection and are never automatically charged
  by the offline queue. Their donation draft stays saved for the user to resume.

## Verify

1. Load Home, Requests or Tracking online, then disconnect the phone.
2. Reopen the installed app. Cached records should appear with the offline banner.
3. Submit a report/request or a goods pledge. Confirm it says waiting to send.
4. Close/reopen offline. The waiting item and attached incident photos must remain.
5. Reconnect to Wi-Fi with the backend running. Confirm syncing completes, then
   check the same record in the web app. A retry must not create a second record.
6. Repeat while the backend is stopped, then restart it: saved data must remain
   waiting and upload after the health check succeeds.
7. Switch accounts with a queued item: it must stay on the original owner's queue.
