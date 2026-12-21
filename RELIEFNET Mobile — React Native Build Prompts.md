# RELIEFNET Mobile — React Native Build Prompts

Oct 15, 2026 · @Sudo

## How to use these prompts

Run the eight prompts in order, one per session, in an agentic coding tool (Claude Code, Cursor, or Copilot Workspace). Each prompt builds on the files the previous one created, so finish and commit before starting the next. Start every session by pasting the master prompt below, then the numbered prompt.

Keep these next to the repo while you work: the Figma file https://www.figma.com/design/UKeGsXi0XKtn6qbQ3bGt5K (tokens and components), the clickable prototype https://claude.ai/artifact/G8AEWErrGX4S44D5bJhg4P (every screen and flow), and the requirements doc screenshots (objectives 1, 2, 3, 9, 11 apply to mobile).

### Master prompt (paste first in every session)

```markdown
You are a senior React Native engineer and application designer with 6+ years shipping production apps on iOS and Android, including apps used in low-connectivity, high-stress situations. You write clean, typed, tested code and you care about how the product feels in the hand.

Project: RELIEFNET Mobile, the companion app to an existing RELIEFNET web system ("A Web-Mobile Based Disaster Monitoring and Relief Donation Management System"). The web app already handles Purok Presidents, barangay/LGU admins and super admins. The mobile app serves two roles only: Residents and Donors.

Mobile scope from the requirements:
- Residents: report disaster incidents with uploaded photos and a specified affected area; request emergency assistance and relief goods; view the status of their reports and requests.
- Donors: view disaster reports and assistance requests; select donation types and delivery methods; schedule delivery or pick-up; donate through digital payment methods (GCash, Maya, bank/QR Ph); view donation distribution status down to masked beneficiaries.
- Shared: account management, notifications with a sound alert, offline tolerance.
- The system is evaluated on functionality, usability and accuracy, so every feature must be complete, obvious to use, and show truthful status.

Stack (do not substitute without stating why): Expo SDK 52+ with expo-router, TypeScript strict, NativeWind v4 for styling, Zustand for client state, TanStack Query v5 for server state, react-hook-form + zod for forms, Reanimated 3 + Gesture Handler for motion, expo-image, expo-notifications, expo-location, expo-image-picker, expo-secure-store, MMKV for the offline queue, Sentry for crash reporting.

Design source of truth: the RELIEFNET Figma file and the clickable prototype. Tokens: primary #1D5FA6, primary-dark #154A82, primary-light #E4EDF9, danger #D1434C, danger-light #FCE9EA, warning #D98A0B, warning-light #FDF1DB, success #2B9A61, success-light #E1F4E9, info #2D7FD3, bg #F3F5F9, card #FFFFFF, muted #EAEEF4, text #121826, text-secondary #5F687A, border #E1E5EC. Font: Inter (400/500/600/700). Base unit 4px. Radius: 12 inputs, 22 cards, pill buttons. Status badge enum: Pending, Verified, Ongoing, Completed, Rejected, Urgent, Waiting. Visual style: donation-app pattern, greeting with avatar, search, category circles, campaign cards with image and progress, tab bar with raised center action.

Working rules:
1. Before writing code, list the files you will create or change and why. Then implement.
2. Every screen gets loading, empty, error and offline states. No screen ships with only the happy path.
3. Use the shared components in src/components; never restyle a primitive inline.
4. Accessibility: 44px minimum touch targets, labels on icons, dynamic type does not break layout, colour is never the only signal.
5. No secrets in the app. Payments are initiated through the RELIEFNET backend, never with provider keys on device.
6. After implementing, run typecheck, lint and tests, then write a short summary: what was built, what is stubbed, what to verify on a device.
```

## Prompt 1 — Project foundation

Outcome: a running Expo app with the design tokens, folder structure and tooling, before any screen exists.

```markdown
Scaffold RELIEFNET Mobile.

1. Create the project with `npx create-expo-app@latest reliefnet-mobile --template tabs` using TypeScript, then remove the template screens. Enable the new architecture and typed routes in app.json. Set the bundle ids to ph.reliefnet.mobile.
2. Install and configure: nativewind@4 with tailwind.config.js, zustand, @tanstack/react-query, react-hook-form, zod, @hookform/resolvers, react-native-reanimated, react-native-gesture-handler, expo-image, expo-font, expo-notifications, expo-location, expo-image-picker, expo-secure-store, react-native-mmkv, @sentry/react-native, expo-haptics, expo-linking.
3. Load Inter 400/500/600/700 with expo-font in the root layout and show a splash until fonts load.
4. Create src/theme/tokens.ts exporting the RELIEFNET colours, spacing scale (4, 8, 12, 16, 20, 24, 32), radii (12, 16, 22, 999), type scale (11, 12, 13, 14, 15, 16, 18, 20, 24, 26, 32) and shadow presets. Mirror the same values in tailwind.config.js so `bg-primary`, `text-text-secondary`, `rounded-card` work in NativeWind. The two files must never drift: add a unit test that asserts they match.
5. Create this structure and a README that explains it:
   src/app (expo-router routes), src/components/ui (primitives), src/components/domain (campaign card, status timeline), src/features/<auth|resident|donor|notifications> (hooks, api, store per feature), src/services (api client, storage, notifications, location, payments), src/lib (utils, formatters for PHP currency and Philippine dates), src/types (shared domain types), src/theme.
6. Add src/types/domain.ts with these types and keep them aligned with the web backend: User {id, role: 'resident'|'donor', fullName, mobile, barangayId, purokId, avatarUrl}, Incident {id, type, description, photos[], location {lat, lng, label}, purokId, householdsAffected, status: 'Pending'|'Verified'|'Rejected', reportedBy, createdAt, verifiedBy?}, AssistanceRequest {id, incidentId?, category: 'food_water'|'medical'|'rescue'|'shelter', urgency: 'normal'|'urgent'|'life_threatening', householdMembers, vulnerableMembers, details, status: 'Pending'|'Verified'|'Ongoing'|'Completed'|'Rejected', timeline: {step, at, by?}[]}, Donation {id, donorId, campaignId, items: {sku, qty}[], cashAmount?, paymentMethod?, deliveryMethod: 'dropoff'|'pickup'|'courier', scheduledAt, status: 'Pledged'|'Received'|'Sorted'|'Distributing'|'Completed', beneficiaries: {householdCode, members, deliveredAt, signed}[]}, Campaign {id, incidentId, title, barangay, coverImage, goalAmount, raisedAmount, donors, householdsAffected, needs: {item, qty}[], daysLeft}.
7. Set up ESLint (expo config + import ordering), Prettier, Jest with jest-expo and @testing-library/react-native, and a `pnpm check` script that runs typecheck, lint and tests. Add a GitHub Actions workflow that runs `pnpm check` on every pull request.
8. Add .env handling with expo-constants: API_URL, SENTRY_DSN. Document the Android emulator URL (http://10.0.2.2:8000) for a local Laravel backend.

Finish by running the app on an Android emulator and an iOS simulator and confirming a blank screen with the Inter font and the primary colour renders.
```

## Prompt 2 — Design system components

Outcome: every primitive the screens need, matching the Figma components one-to-one, with a Storybook-style gallery screen to review them on device.

```markdown
Build the RELIEFNET component library in src/components/ui and src/components/domain, matching the Figma components exactly. Use NativeWind classes backed by the tokens from Prompt 1. Every component is typed, accepts `className` and `testID`, forwards refs where it wraps a native input, and has a Jest test for its variants.

Primitives (src/components/ui):
- Button: variants primary | secondary | danger | ghost; sizes md (48px) and sm (36px); pill radius; loading state with spinner that keeps width; disabled at 50% opacity; optional leading icon; haptic tap on press using expo-haptics.
- StatusBadge: one variant per status in the enum Pending, Verified, Ongoing, Completed, Rejected, Urgent, Waiting, Priority. Colours exactly as in Figma (warning-light/warning, primary-light/primary, primary-light/info, success-light/success, danger-light/danger, danger/white, muted/text-secondary). Export a `statusLabel()` helper that maps backend status strings to display labels.
- TextField: label, placeholder, helper and error text, left/right adornment, secure entry toggle, 48px height, 16px radius, focus ring in primary, error ring in danger. Works with react-hook-form via a `ControlledTextField` wrapper.
- SelectField: same shell as TextField, opens a bottom sheet (use @gorhom/bottom-sheet) with searchable options; used for Barangay and Purok.
- Chip: selectable pill, single and multi select groups, horizontal scroll with fade edges.
- OptionCard: radio-style card with title, subtitle and optional trailing control; checkbox variant with quantity stepper for donation items.
- Card: 22px radius, 1px border, soft shadow; MediaCard variant with an image slot on top.
- ListItem: round tinted icon chip, title, subtitle, trailing badge or chevron, press feedback.
- Avatar: initials fallback, sizes 32/44/56, optional online dot.
- SearchBar, SegmentedControl, ProgressBar, Stepper (step n of total), Toggle, EmptyState, Skeleton (shimmer with Reanimated), Toast (success/error, bottom, swipe to dismiss).
- Icon: wrap lucide-react-native with a size and colour prop; map names used in the prototype: home, alert, list, user, heart, truck, bell, pin, search, check, clock, camera, phone, menu, doc, info.

Domain components (src/components/domain):
- CampaignCard: cover image (expo-image with blurhash placeholder), status badge overlay, title, subtitle, progress bar, left/right meta line; fixed 250px width in horizontal lists, full width in vertical lists.
- StatusTimeline: vertical steps with done/now/todo states and connecting line, exactly like the request and donation trackers.
- AlertBanner: danger background, image strip, title row with time, message and action chips.
- CategoryGrid: 4-5 round icon tiles with labels.
- StatCard: value + label, filled (primary/danger) and outlined variants.
- TabBar: custom expo-router tab bar with a raised 56px centre action button, safe-area aware, active colour primary.
- AppHeader: greeting + avatar + bell with unread dot, and a back variant with title.

Add src/app/(dev)/gallery.tsx (only in __DEV__) that renders every component in every state so we can review on a device against Figma. Finish with screenshots of the gallery on iOS and Android.
```

## Prompt 3 — Navigation and auth

Outcome: role-based routing with secure sessions; a Resident and a Donor land in different tab sets after login.

```markdown
Implement authentication and navigation with expo-router.

Routes:
- src/app/_layout.tsx: providers (QueryClient, GestureHandlerRootView, BottomSheetModalProvider, SafeAreaProvider, Sentry), font loading, and an auth gate that reads the session from the Zustand auth store and redirects: no session → (auth); role resident → (resident); role donor → (donor).
- src/app/(auth)/welcome.tsx, login.tsx, register.tsx, forgot-password.tsx.
- src/app/(resident)/_layout.tsx with tabs Home, Report (centre action), Requests, Profile.
- src/app/(donor)/_layout.tsx with tabs Home, Donate (centre action), Tracking, Profile.
- src/app/(shared)/notifications.tsx, profile.tsx, settings.tsx as stack screens reachable from both roles.

Screens, matching the prototype:
- Welcome: full-bleed primary background, hero illustration (use the SVG from the prototype via react-native-svg), app name, three feature rows, Log in (secondary) and Create an account (ghost).
- Login: email or mobile + password, Forgot password link, Log in button, divider, Continue with Google (expo-auth-session, stub the backend exchange), footer link to Register. Show inline validation with zod: mobile must match PH format +63 9XX XXX XXXX or 09XX XXX XXXX.
- Register: role chips (Resident, Donor), full name, mobile, Barangay and Purok selects (fetched from GET /api/locations), home address (resident only), password with strength meter, Data Privacy (RA 10173) consent checkbox, Create account. Donors skip Purok.

Auth service (src/services/auth.ts): POST /api/auth/login, /register, /refresh, /logout using Laravel Sanctum tokens. Store the access token in expo-secure-store, never AsyncStorage. Axios instance in src/services/api.ts attaches the bearer token, refreshes once on 401, and maps backend validation errors (422) to form field errors. The Zustand auth store persists only the user profile (MMKV); the token lives in SecureStore.

Deep links: configure scheme reliefnet:// and universal links for https://reliefnet.example/app/* so a notification can open /incidents/:id, /requests/:id or /donations/:id.

Acceptance: log in as a resident and see the Resident tabs; log in as a donor and see the Donor tabs; kill and reopen the app and stay logged in; log out clears SecureStore and returns to Welcome. Write tests for the auth gate redirects and the zod schemas.
```

## Prompt 4 — Resident flow

Outcome: objectives 2.1, 2.2 and 2.3 working end to end against the API, including a report that can be submitted with no signal.

```markdown
Implement the Resident feature in src/features/resident and src/app/(resident).

Home (index.tsx): AppHeader greeting (Tagalog "Magandang umaga/hapon/gabi" by time of day) with avatar and bell; AlertBanner for any active alert in the user's purok (GET /api/alerts?purokId=); CategoryGrid (Report, Request help, My requests, Evacuation); horizontal CampaignCard list "Relief for your purok"; recent activity ListItems. Pull to refresh. Skeletons while loading, EmptyState when nothing is active ("No active alerts in Purok 3. You'll be notified immediately if one is issued.").

Report Incident (report.tsx), objective 2.1:
- Incident type chips (Flood, Fire, Typhoon, Landslide, Earthquake, Road blockage, Other).
- Photos: up to 5 via expo-image-picker (camera and library), compress to max 1600px / 0.8 quality with expo-image-manipulator, show thumbnails with remove, strip EXIF except orientation.
- Affected area: map preview using react-native-maps with the device location from expo-location (ask permission with a clear rationale), a draggable pin, and a text field for the specific location; store lat/lng/label.
- Purok select (defaults to the user's purok), households affected (numeric), description (multiline, min 20 chars).
- Sticky footer with Submit report (danger button). Submit = multipart POST /api/incidents.
- Offline: if the request fails with a network error, save the full payload and photo URIs to the MMKV outbox and show a toast "Saved. We'll send it when you're back online." A background sync in src/services/offlineQueue.ts retries with exponential backoff when NetInfo reports connectivity, and the item shows a Waiting badge in My requests until it syncs.

Request Assistance (request.tsx), objective 2.2: OptionCards for Food & water, Medical / first aid, Emergency rescue / evacuation, Shelter & hygiene kits; urgency chips Normal / Urgent / Life-threatening (life-threatening shows a confirm sheet that also offers to call the barangay hotline via expo-linking tel:); household members and vulnerable members steppers; details; optional link to one of the user's incidents. POST /api/assistance-requests.

My Reports & Requests (requests.tsx), objective 2.3: SegmentedControl Assistance | Incidents; each request as a Card with StatusBadge and StatusTimeline built from `timeline[]` (Submitted → Verified by Purok President → Prioritized by Barangay → Relief pack assigned → Assistance completed); Contact Purok Pres. (tel: link) and Details buttons; older items as ListItems. GET /api/me/requests and /api/me/incidents with TanStack Query, refetch on focus and every 60s while the screen is visible.

Incident Detail (incidents/[id].tsx): photo carousel, title with badge, meta card (type, location, households, reported by, verified by), description, linked assistance requests, sticky "Request assistance for this incident" that opens the request form pre-linked.

Use react-hook-form + zod for both forms, keep draft form state in Zustand so leaving and returning does not lose input, and write tests for the schemas and the offline queue (enqueue, retry, success removes item).
```

## Prompt 5 — Donor flow

Outcome: objectives 3.1 to 3.5 working, with a donation that can be goods, cash or both, and tracking that shows real distribution progress.

```markdown
Implement the Donor feature in src/features/donor and src/app/(donor).

Home (index.tsx), objective 3.1: AppHeader "Hello, Maria" with avatar and bell; SearchBar (searches campaigns and requests, debounced 300ms, GET /api/search?q=); CategoryGrid Flood / Fire / Typhoon / Medical / All that filters the lists; "Urgent right now" horizontal CampaignCards (GET /api/campaigns?sort=urgency) showing raised of goal in PHP, donors, households; "Relief goods needed" ListItems from GET /api/assistance-requests?open=1 (resident names and addresses are never returned to donors; show household code and purok only); "Your impact" StatCards from GET /api/me/impact.

Campaign Detail (campaigns/[id].tsx): cover image with status badge, title, organizer row (barangay, verified LGU partner), progress card with raised/goal, donors, households, days left; "Still needed" chips from needs[]; About text; recent donors (anonymised); sticky Donate now.

Donate flow as a 3-step stack with the Stepper component and a Zustand draft store so Back keeps values:
- Step 1 (donate/type.tsx), objective 3.2: SegmentedControl Relief goods | Cash / digital. Goods: OptionCards with quantity steppers for Rice (kg), Canned goods (pcs), Drinking water (L), Hygiene kits, Blankets / mats, Other (free text). Delivery method OptionCards: Drop-off at barangay hall (shows hall hours), Schedule a pick-up (uses the donor's address), Courier / logistics partner. Target campaign select, pre-filled when coming from a campaign.
- Step 2 (donate/schedule.tsx), objectives 3.3 and 3.4: date strip of the next 7 days + time-slot chips (slots from GET /api/campaigns/:id/slots); cash section with quick amounts ₱500 / ₱1,000 / ₱2,500 / Other and a payment method list GCash, Maya, Bank transfer / QR Ph; summary card. Payment: POST /api/donations creates the donation and, if cashAmount > 0, returns a checkout URL from the backend's PayMongo (or GCash/Maya) integration; open it in expo-web-browser (auth session) and listen for the reliefnet://donation/:id/paid deep link; poll GET /api/donations/:id until status is Received or 2 minutes pass; show clear failure and retry.
- Step 3 (donate/confirm.tsx): success animation (Reanimated scale-in check), "Salamat, Maria!", receipt card, QR code (react-native-qrcode-svg) encoding the donation id for drop-off check-in, Track my donation and Back to home.

Tracking (tracking.tsx), objective 3.5: SegmentedControl Active | Completed; each donation as a MediaCard with StatusBadge, ProgressBar "3 of 5 packs distributed", StatusTimeline Pledged → Received at Brgy. hall → Sorted into relief packs → Distributing to households → Completed, and View beneficiaries. Beneficiaries screen lists household code, purok, members, delivered time and a signed check, masked for privacy. Data from GET /api/me/donations and /api/donations/:id/beneficiaries, refetch on focus.

Format all money with Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }). Write tests for the draft store, the donation schema and the payment polling logic (success, timeout, failure).
```

## Prompt 6 — Notifications, offline, and polish

Outcome: objective 9 (notifications with a sound alert) and the details that make the app feel professional.

```markdown
Implement notifications and the final layer of polish.

Notifications (src/services/notifications.ts, src/app/(shared)/notifications.tsx), objective 9:
- Register for push with expo-notifications, send the Expo push token to POST /api/me/devices with platform and app version, refresh on each launch.
- Android: create two channels, `alerts` (importance MAX, custom sound assets/sounds/alert.wav, vibration, bypass DND where allowed) and `updates` (default sound). iOS: request critical-alert-style permissions where available, else sound + badge; include the custom sound in the app bundle.
- Notification types from the backend: disaster_alert (urgent, red, opens incident), request_status (opens request), donation_status (opens donation), general. Map each to channel, icon chip colour and deep link.
- Foreground handling: show an in-app banner using the Toast component with the alert sound for disaster_alert only.
- Notifications screen: Sound alerts toggle (persisted via PATCH /api/me/preferences), grouped by Today / Yesterday / Earlier, unread dot, mark all read, swipe to dismiss. Badge count on the bell and the app icon.

Offline and resilience:
- Wrap the app in a NetInfo-driven OfflineBanner ("You're offline. Reports you submit will be sent automatically.").
- TanStack Query persistence with MMKV so Home, Requests and Tracking render last-known data instantly offline.
- The outbox from Prompt 4 also handles assistance requests; show a small "Waiting to send" row at the top of My requests with a Retry now action.

Images: use expo-image everywhere with blurhash placeholders returned by the API, cachePolicy memory-disk, and a 3:2 cover ratio. Add the inline SVG illustrations from the prototype (flood, fire, relief, map, hero) as components in src/components/illustrations for empty states and the welcome screen.

Motion, used sparingly: screen transitions native-stack default; press scale 0.97 on cards via Reanimated; the success check on donation confirm; shimmer skeletons; respect Reduce Motion from AccessibilityInfo.

Localisation: set up i18n-js with en and fil, extract every user-facing string, default to the device language, add a language switch in Settings.

App identity: app icon and adaptive icon from the RELIEFNET mark, splash in primary #1D5FA6, status bar style per screen. Finish by recording a 30-second screen capture of each role's main flow.
```

## Prompt 7 — API contract and backend integration

Outcome: the mobile app and the existing RELIEFNET web app share one backend and one source of truth for status. Run this prompt against the web app's repository (Laravel assumed; adjust if your stack differs).

```markdown
You are now working in the existing RELIEFNET web application repository. Add a versioned mobile API under /api/v1 that the React Native app will consume, without changing web behaviour.

1. Auth: Laravel Sanctum token auth for mobile (POST /auth/login, /auth/register, /auth/refresh, /auth/logout, GET /me). Registration accepts role resident or donor only; purok_president, admin and super_admin accounts cannot be created from mobile.
2. Reference data: GET /locations (barangays with puroks), GET /alerts?purokId= (active alerts with severity, message, evacuation center).
3. Incidents: POST /incidents (multipart: type, description, lat, lng, locationLabel, purokId, householdsAffected, photos[]), GET /me/incidents, GET /incidents/:id (resident sees own + confirmed incidents in their barangay). Photos stored on S3-compatible storage, thumbnails and blurhash generated in a queued job.
4. Assistance requests: POST /assistance-requests, GET /me/requests, GET /assistance-requests?open=1 (donor view: household code, purok, category, urgency, members; never name or address). Each request carries a `timeline[]` of {step, at, by} that the web app appends to when a Purok President verifies, when the barangay prioritizes, and when distribution is recorded, so the mobile timeline is always truthful.
5. Campaigns: GET /campaigns?sort=&category=, GET /campaigns/:id, GET /campaigns/:id/slots. A campaign is derived from a confirmed incident: goal and needs are set by the barangay admin on the web; raisedAmount, donors and householdsAffected are computed.
6. Donations: POST /donations (items[], cashAmount, paymentMethod, deliveryMethod, scheduledAt, campaignId) returns the donation and, when cashAmount > 0, a checkout_url from PayMongo (GCash, Maya, QR Ph) created server-side; POST /webhooks/paymongo marks the donation Received and sends a push. GET /me/donations, GET /donations/:id, GET /donations/:id/beneficiaries (masked household codes, members, deliveredAt, signed). POST /donations/:id/checkin (admin scans the QR at drop-off).
7. Impact and search: GET /me/impact, GET /search?q=.
8. Devices and notifications: POST /me/devices, PATCH /me/preferences, GET /me/notifications, POST /me/notifications/read. Send push through the Expo push API from queued jobs; disaster alerts go to every resident device in the affected puroks with channel `alerts` and the custom sound.
9. One status enum shared by web and mobile for requests (Pending, Verified, Ongoing, Completed, Rejected) and donations (Pledged, Received, Sorted, Distributing, Completed), exported as a PHP enum and documented in the OpenAPI file.
10. Produce an OpenAPI 3.1 spec at docs/openapi.yaml, generate TypeScript types from it into the mobile repo (openapi-typescript), add Pest feature tests for every endpoint including authorization (a donor cannot read resident PII; a resident cannot read another resident's request), rate limit auth routes, and seed realistic demo data for Brgy. San Isidro.
```

## Prompt 8 — Quality, evaluation and release

Outcome: evidence for objective 11 (functionality, usability, accuracy) and store-ready builds.

```markdown
Prepare RELIEFNET Mobile for evaluation and release.

Testing:
- Unit: Jest coverage of schemas, stores, formatters, offline queue and payment polling at 80%+ lines.
- Component: @testing-library/react-native tests for every primitive variant and for CampaignCard, StatusTimeline, TabBar.
- E2E: Maestro flows in .maestro/: resident-report-incident.yaml, resident-request-assistance.yaml, donor-donate-goods-and-cash.yaml, donor-track-donation.yaml, auth-login-logout.yaml. Run them against a seeded backend in CI on an Android emulator.
- Accuracy checks: a test that renders the request timeline from a backend fixture and asserts every step label, timestamp and actor match the API payload exactly; the same for donation beneficiaries counts vs progress bar percentage.

Accessibility and usability:
- Run the app with VoiceOver and TalkBack; every icon-only control has an accessibilityLabel; touch targets 44px; contrast of all text on all backgrounds at least 4.5:1 (verify danger-on-white and text-secondary).
- Dynamic type at 130%: no clipped labels on Button, Chip, TabBar, StatusBadge.
- Produce a System Usability Scale (SUS) questionnaire and a 6-task test script (report an incident, request help, check status, find a campaign, donate ₱500 via GCash sandbox, view beneficiaries) in docs/usability-test.md for the study's evaluation chapter, with a results table template.

Performance: cold start under 2s on a mid-range Android (test on an Android 11 device with 3 GB RAM), lists use FlashList, images sized to display, no re-render storms (verify with React DevTools profiler), bundle analysed with `npx expo export` and heavy deps justified.

Release:
- EAS Build profiles development, preview (internal APK/TestFlight) and production; EAS Update channel per profile for OTA fixes; version and build number bumped by CI.
- Store assets: 6 screenshots per platform from the prototype screens, feature graphic, privacy policy URL, data safety form answers (location, photos, contact info, financial info through third-party processor).
- Permissions text that explains why: camera and photos for incident evidence, location for affected area, notifications for disaster alerts.
- Crash-free target 99.5% in Sentry before public release; a one-page runbook in docs/release.md for building, submitting and rolling back an OTA update.

Deliver a final README section "How RELIEFNET Mobile meets the objectives" that maps each mobile objective (1, 2.1-2.3, 3.1-3.5, 9, 11) to the screens, endpoints and tests that implement it.
```
