---
title: Requirements — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: requirements
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/3             # PR link
updated: 2026-12-11
related: [user-flow.md, api-spec.md, ui-ux-spec.md, docs/diagrams/02-check-arrivals.sequence.html, docs/diagrams/05-vehicle-freshness.lifecycle.html]
---

# Requirements — Arrivals at a stop

## 1. Background
Vientiane BRT passengers do not know when the next bus will reach their stop, so they wait without
information or drive instead. There is no public GPS feed for BRT buses. This feature is the core of the
MVP: a passenger opens the web app and sees when the next buses arrive at their stop, from live rider data
when it exists and from the timetable (headways) otherwise.

Sources: scope document `docs/ขอบเขตงาน แพลตฟอร์มติดตามรถ BRT เวียงจันทน์.md` (goals, UX principles,
performance table) and technical spec `docs/สเปกเทคนิค ติดตามรถ BRT เวียงจันทน์ (MVP 2 สัปดาห์).md`
(screens, API, ETA steps 5–6), agreed in chat with the developer on 2026-12-11.
Terms follow `CONTEXT.md`.

## 2. Goals / Non-goals
- Goal: a first-time passenger finds when the next bus reaches their stop within 30 seconds, without
  signing up, installing or help.
- Goal: every stop of every BRT route shows arrivals from day one, at least from the timetable.
- Goal: the passenger can always tell whether an arrival is live, from a recent report, or from the schedule.
- Goal: live arrivals are within 3 minutes of the real arrival (measured after launch, scope metric).
- Non-goal: ride mode, location sharing and the "bus just passed this stop" report (feature `ride`, ARR-D-01).
- Non-goal: push notifications when a bus is near (post-MVP).
- Non-goal: admin pages, GTFS upload and alert authoring (feature `admin`). This feature only shows alerts.
- Non-goal: trip planning with transfers between lines, fares, non-BRT buses. (Finding the one direct
  line to a destination stop is in scope: ARR-REQ-18, ARR-D-11.)

## 3. Users & entry points
- **Passenger**, no account and no login, on a phone browser (Chrome on Android, Safari on iPhone) or the
  installed PWA; sometimes on desktop.
- Entry points: opening the app URL or the installed PWA icon (home, `/`); a shared or saved stop link
  (`/stop/:id`); a route link (`/route/:id`).

## 4. Functional requirements
Priority: **Must** = done before G4 · **Should** = may be deferred only with a recorded `ARR-D-NN`
decision · **Could** = done if time allows.

| ID | Requirement | Priority |
|---|---|---|
| ARR-REQ-01 | Open without sign-up; home shows a stop immediately | Must |
| ARR-REQ-02 | Home answers "when is the next bus" | Must |
| ARR-REQ-03 | Stop page shows the next 3 arrivals per direction | Must |
| ARR-REQ-04 | Every arrival shows where its data comes from | Must |
| ARR-REQ-05 | Schedule arrivals and service hours | Must |
| ARR-REQ-06 | Arrivals update without reloading | Must |
| ARR-REQ-07 | Find a stop near me or from a list | Must |
| ARR-REQ-08 | Route diagram with live buses | Must |
| ARR-REQ-09 | Works with a weak or lost connection | Must |
| ARR-REQ-10 | Lao and English | Must |
| ARR-REQ-11 | Errors tell the passenger what to do | Must |
| ARR-REQ-12 | Installable as an app | Must |
| ARR-REQ-13 | Saved stops | Should |
| ARR-REQ-14 | Service alerts on stop and route pages | Should |
| ARR-REQ-15 | Home is a live map of all buses and stops | Must |
| ARR-REQ-16 | Tap a stop on the map to see its information | Must |
| ARR-REQ-17 | Tap a bus on the map to see where it goes next | Should |
| ARR-REQ-18 | "Where to?" tells which bus to take to a destination stop | Must |

### ARR-REQ-01 — Open without sign-up; home shows a stop immediately
- AC-1: Given a first visit, When the home page opens, Then no sign-up, login or tutorial screen is shown
  before arrivals or the stop picker.
- AC-2: Given the passenger used a stop before, When the home page opens, Then that stop's arrivals are
  shown without asking for location.
- AC-3: Given a first visit, When the home page opens, Then it shows a "Find stops near me" action and the
  stop list (ARR-REQ-07); location is not requested until the passenger taps that action.
- AC-4: Given location was allowed earlier in this browser and there is no last-used stop, When the home
  page opens, Then the nearest stop is selected automatically and a "Change stop" action is shown. A
  last-used stop (AC-2) always wins over the nearest stop.

### ARR-REQ-02 — Home answers "when is the next bus"
- AC-1: Given a stop is selected on home, When arrivals load, Then the next bus of each direction is shown
  with its headsign, and the minutes value is the largest text on the screen.
- AC-2: Given a stop is selected on home, When the passenger taps the stop, Then the stop page opens
  (one tap to the full arrivals list).

### ARR-REQ-03 — Stop page shows the next 3 arrivals per direction
- AC-1: Given a stop served by a pattern, When the stop page opens, Then it lists up to 3 arrivals for each
  direction, each with an ETA range in minutes (for example "4–6 min") and the headsign.
- AC-2: Given an arrival whose earliest ETA is under 1 minute, When it is shown, Then it reads "Arriving"
  instead of "0 min".
- AC-3: Given the page is open, When data is shown, Then the time of the last update is visible
  (for example "Updated 10:42").

### ARR-REQ-04 — Every arrival shows where its data comes from
- AC-1: Given an arrival with source `live`, When shown, Then it carries the "Live" badge.
- AC-2: Given an arrival with source `report`, When shown, Then it carries the "Recent report" badge.
- AC-3: Given an arrival with source `schedule`, When shown, Then it carries the "Schedule" badge.
- AC-4: Each badge combines a colour, an icon and a word, so it is understood without colour.

### ARR-REQ-05 — Schedule arrivals and service hours
- AC-1: Given no live or report vehicle covers an arrival slot, When the stop is shown, Then the slot shows
  its range ("Within X min" for the first slot, "min–max min" after it) with the Schedule badge, and the
  direction card says "Schedule — every ~X min" once, using the headway of the current time window; never
  one exact time (ARR-D-02, ARR-D-12).
- AC-2: Given the time is outside service hours (before 06:00 or after 22:00), When a stop is shown, Then
  it says no buses are running and when service starts (ARR-Q-04).
- AC-3: Given a live or report vehicle reaches the stop before the first schedule slot, When arrivals are
  built, Then the vehicle replaces that slot (no duplicate bus).

### ARR-REQ-06 — Arrivals update without reloading
- AC-1: Given a stop page or home is open, When the server has new arrivals for that stop, Then the screen
  updates within 5 seconds without a reload.
- AC-2: Given the live connection drops, When the page stays open, Then it refreshes arrivals every
  20 seconds until the live connection is back, with no message unless data is older than 2 minutes.
- AC-3: Given the page goes to the background and comes back, When it becomes visible, Then arrivals are
  refreshed immediately.

### ARR-REQ-07 — Find a stop near me or from a list
- AC-1: Given the passenger taps "Find stops near me", When the browser asks for permission, Then a
  one-line reason is shown first ("To show the stops closest to you").
- AC-2: Given location is allowed, When the position is known, Then the 5 nearest stops are listed with
  walking distance, nearest first.
- AC-3: Given location is denied or unavailable, When the passenger tapped "Find stops near me", Then a
  message says location is off and the stop list stays usable.
- AC-4: Given the stop list, When the passenger opens it, Then stops are grouped by route in route order
  and can be searched by Lao or English name.

### ARR-REQ-08 — Route diagram with live buses
- AC-1: Given a route page, When it opens, Then it shows a vertical diagram of the stops of one direction
  with a toggle for the other direction.
- AC-2: Given live or report vehicles on that pattern, When the diagram is shown, Then each is drawn at its
  position between stops with its source badge; schedule slots are never drawn (CONTEXT: Schedule slot).
- AC-3: Given the route page, When the passenger opens the "Map" tab, Then a map shows the route shape,
  stops and the same vehicles.
- AC-4: Given the passenger taps a stop on the diagram or map, When tapped, Then that stop page opens.

### ARR-REQ-09 — Works with a weak or lost connection
- AC-1: Given the app was opened once online, When it opens offline, Then routes, stops and the route
  diagram load from the device.
- AC-2: Given the device is offline, When a stop is shown, Then a banner reads "No signal — showing
  schedule times" and arrivals show schedule slots built on the device from the cached headways
  (`GET /patterns/:id` → `headways`). (ARR-D-05).
- AC-3: Given the connection is slow (3G), When home opens, Then the stop name and a loading state appear
  before arrivals arrive; the page never stays blank.

### ARR-REQ-10 — Lao and English
- AC-1: Given a first visit, When the app opens, Then all text is in Lao.
- AC-2: Given the language switch in the top corner, When the passenger picks English, Then all text,
  stop names and headsigns switch to English and the choice is kept on the next visit.
- AC-3: No screen shows technical words such as ETA, GTFS or pattern.

### ARR-REQ-11 — Errors tell the passenger what to do
- AC-1: Given arrivals fail to load and no cached data exists, When the stop page is shown, Then it says the
  arrivals could not load and offers "Try again".
- AC-2: Given a stop or route link with an unknown id, When it opens, Then a "Stop not found" page links to
  the stop list.
- AC-3: Given a stop with no pattern serving it right now, When shown, Then it says no BRT route serves this
  stop at the moment.

### ARR-REQ-12 — Installable as an app
- AC-1: Given Chrome on Android or Safari on iPhone, When the passenger adds the app to the home screen,
  Then it opens full screen with the app name and icon.
- AC-2: The install prompt is never shown before the passenger has seen arrivals once.

### ARR-REQ-13 — Saved stops
- AC-1: Given a stop page, When the passenger taps "Save stop", Then the stop appears in "My stops" on home,
  stored on this device only (no account).
- AC-2: Given saved stops, When the passenger removes one, Then it disappears from "My stops".

### ARR-REQ-14 — Service alerts on stop and route pages
- AC-1: Given an active alert for a route (or for all routes), When a stop or route page of that route is
  shown, Then a banner shows the alert title in the current language and opens the full text on tap.
- AC-2: Given an alert has ended, When pages refresh, Then its banner is gone.

### ARR-REQ-15 — Home is a live map of all buses and stops
Added 2026-12-11 (ARR-D-09). It changes how Home looks, not ARR-REQ-01/02: the answer to "when is the next
bus" is in the bottom sheet over the map.
- AC-1: Given Home opens, When the map loads, Then it shows every BRT line in its colour, every stop, and
  every live or report bus at its position, without the passenger choosing a stop.
- AC-2: Given a stop on the map, When it is shown, Then a label next to it gives its name and the soonest
  arrival there. A live or report arrival shows as "3–5 min" in its source colour; a schedule-only stop shows
  "every ~8 min" in grey. Schedule slots are never drawn as buses (ARR-D-10).
- AC-3: Given the map, When it is shown, Then a legend explains the three source colours with the same
  badges as the arrival rows (ARR-REQ-04).
- AC-4: Given a last-used stop or allowed location, When Home opens, Then that stop (or the nearest one) is
  selected and the sheet shows its next bus per direction, minutes as the largest text (ARR-REQ-02/AC-1).
  Otherwise the sheet shows "Tap a stop on the map to see bus times", "Find stops near me" and
  "See all stops" (ARR-REQ-01/AC-3, ARR-REQ-07/AC-4).
- AC-5: Given bus positions change, When new data arrives, Then the buses and labels move without a
  reload (ARR-REQ-06/AC-1).
- AC-6: Given the device is offline, When Home opens, Then the line and stops still show from cached data on
  a plain background, with the "No signal" banner and schedule labels (ARR-REQ-09).

### ARR-REQ-16 — Tap a stop on the map to see its information
- AC-1: Given the map, When the passenger taps a stop or its label, Then the stop is highlighted and the
  sheet shows its name, lines, walking distance (when location is on), and the next bus per direction.
- AC-2: Given that sheet, When the passenger drags it up or taps "See all times", Then it expands to the full
  stop information (ARR-REQ-03, ARR-REQ-14, Save stop); the URL becomes `/stop/:id`.
- AC-3: Given the sheet, When the passenger taps close, Then the previous selection (nearest or last-used
  stop) returns.

### ARR-REQ-17 — Tap a bus on the map to see where it goes next
- AC-1: Given a live or report bus on the map, When tapped, Then the sheet shows its line, headsign, source
  badge with the age of the data, and its next stops with an ETA range each.
- AC-2: Schedule slots cannot be tapped because they are not drawn.

### ARR-REQ-18 — "Where to?" tells which bus to take to a destination stop
Added 2026-12-11 (ARR-D-11). Direct lines only, no transfers.
- AC-1: Given Home, When the passenger taps "Where to?" and types, Then matching stops (Lao or English name)
  are listed with their line.
- AC-2: Given a destination stop and a start (the nearest stop by default, or a chosen stop), When a single
  pattern serves the start before the destination, Then the app shows three steps: walk to the start stop
  (distance, minutes), board the line whose bus sign shows the headsign (with a picture of the sign and the
  next bus ETA and badge), get off at the destination (number of stops, ride minutes), plus a total.
- AC-3: Given that result, When it is shown, Then the map highlights the ride part of the line and the walk to
  the start stop.
- AC-4: Given no single pattern connects them, When searched, Then it says no single BRT line goes there and
  offers the map of all lines; it never suggests a transfer.
- AC-5: Given location is off, When "Where to?" opens, Then the start is "Choose a stop" until one is picked.

## 5. Non-functional requirements
- Localization: all copy in Lao (default) and English; Lao text must fit at 200% browser text size.
- Environments affected: local, production
- Platforms affected: Web (mobile and desktop browsers), installable PWA; Chrome and Safari, latest 2
  versions, on Android and iOS; tested on at least one older iPhone.
- Performance: home usable within 3 s on 4G and shows its first content on 3G; new arrival data on screen
  within 5 s of reaching the server.
- Usability: 90% of first-time testers find the next bus at their stop within 30 s unaided (scope test);
  main actions in the lower half of the screen, at least 48 px high; WCAG AA contrast.
- Security: no authentication (public read-only data). No personal data is stored; the last-used stop,
  saved stops and language live in the browser only. Location (ARR-REQ-07) is used once in the browser for
  the nearby query and is not stored on the server.
- Feature flag / kill switch: none.
- Offline / timeout / unknown-result behaviour: ARR-REQ-09 and ARR-REQ-11; read-only, so there is no
  unknown-result case.

## 6. Dependencies & constraints
- API: [api-spec.md](api-spec.md) (`/routes`, `/patterns/:id`, `/stops`, `/stops/nearby`,
  `/stops/:id/arrivals`, `/patterns/:id/vehicles`, `/alerts`, WebSocket `/ws`).
- Data: GTFS for every BRT route with real stop coordinates (ARR-Q-01, ARR-Q-02) and segment times from the
  day-2 field trip (technical spec).
- Live vehicles come from feature `ride` (ride mode and reports). Until it ships, every arrival is a schedule
  slot; this feature must work fully in that state.
- Alerts are written in feature `admin`.
- Device permission: location, only for ARR-REQ-07.
- UI design in FigCraft (ARR-D-07; [ui-ux-spec.md](ui-ux-spec.md)).

## 7. Decisions
Feature scope and behaviour only. A technical decision that departs from `docs/project/` is an ADR.

| ID | Decision | Rationale | Decided by | Date |
|---|---|---|---|---|
| ARR-D-01 | Ride mode, location sharing and the "bus just passed this stop" button are a separate feature (`ride`); the stop page gets the button there | Keeps G1 small; arrivals must work with schedule data alone | Developer (chat) | 2026-12-11 |
| ARR-D-02 | Schedule slots are shown as "every ~X min" with a range from now to one headway, never as an exact time | The timetable has headways only, no per-trip times | Developer (chat) | 2026-12-11 |
| ARR-D-03 | No accounts: last-used stop, saved stops and language are stored on the device | Scope: open and use immediately | Developer (scope) | 2026-12-10 |
| ARR-D-04 | Badge words: "Live", "Recent report", "Schedule" (Lao equivalents in the UI/UX spec) | Glossary `CONTEXT.md` → Source | Developer (chat) | 2026-12-11 |
| ARR-D-05 | Offline, the web builds schedule slots itself from the cached `headways` of `GET /patterns/:id` (answers ARR-Q-03) | Passengers still get a useful answer with no signal | Developer (chat) | 2026-12-11 |
| ARR-D-06 | The stop page does not show the "I'm on the bus" entry until feature `ride` ships (answers ARR-Q-05) | No dead buttons in the MVP UI | Developer (chat) | 2026-12-11 |
| ARR-D-07 | G1 screens are designed in FigCraft (file `arrivals`). Earlier the same day the HTML fallback in `design/` was chosen while FigCraft was not connected; updated 2026-12-11 once the MCP worked (answers ARR-Q-06) | The developer asked to continue the UI/UX spec in FigCraft | Developer (chat) | 2026-12-11 |
| ARR-D-09 | Home becomes a full-screen live map with a bottom sheet; the sheet keeps the "next bus" answer (ARR-REQ-15). The v1 list Home is superseded | Passengers see buses without choosing a stop; fewer steps for first-time users | Developer (chat) | 2026-12-11 |
| ARR-D-10 | With no live data the map shows stop labels with "every ~X min", never estimated bus positions | No fake buses; keeps the Schedule slot rule in `CONTEXT.md` | Developer (chat) | 2026-12-11 |
| ARR-D-11 | "Where to?" covers direct lines only (one pattern, no transfers) | Fits the MVP; transfers need a planner | Developer (chat) | 2026-12-11 |
| ARR-D-12 | Arrival row text: "Arriving" under 1 min; live/report "min–max min"; first schedule slot "Within X min", later slots "min–max min"; a direction card with schedule slots shows "Schedule — every ~X min" once, under the headsign | Same information as before without repeating it on every row | Developer (chat, ARR-Q-12) | 2026-12-11 |
| ARR-D-13 | The proposed colours, text styles, spacing, radii and the Noto Sans Lao font in ui-ux-spec.md become the theme created at the scaffold | Checked for WCAG AA; free font covering Lao and Latin | Developer (chat, ARR-Q-08) | 2026-12-11 |
| ARR-D-14 | The FigCraft file is committed at `docs/implementation/arrivals/design/arrivals.figcraft` (one per feature) | Implementer and reviewers open the design from the repo | Developer (chat, ARR-Q-11) | 2026-12-11 |
| ARR-D-15 | Desktop (≥ 1024 px) uses the v2 layout: left panel + map. The v1 split list view is superseded | Same model as mobile v2; learn once | Developer (chat, ARR-Q-13, ARR-Q-17) | 2026-12-11 |
| ARR-D-16 | Walking time = straight-line distance × 1.3 ÷ 80 m/min, shown as "~N min" | No routing service needed; works on the device | Developer (chat, ARR-Q-16) | 2026-12-11 |
| ARR-D-17 | "My stops" shows saved stop names only (chips in the Home sheet and the desktop panel); keep the "Not now", no-results and install-card additions | No extra subscriptions; the map already shows times | Developer (chat, ARR-Q-10) | 2026-12-11 |
| ARR-D-18 | The MVP serves Line 1 only. Line 2 and the Talat Sao – Chao Anouvong segment come later as data, with no code change | Line 2 stop list unknown | Developer (chat, ARR-Q-02) | 2026-12-11 |
| ARR-D-19 | Service hours ("no buses running", "service starts at") come only from the `headways` data; 06:00–22:00 are the initial values in the import | Real times can change without a code change | Developer (chat, ARR-Q-04) | 2026-12-11 |
| ARR-D-20 | The monorepo scaffold is task ARR-T-01 of this feature; the first migration is ARR-T-03 | One feature branch, one G4 | Developer (chat, ARR-Q-18) | 2026-12-11 |
| ARR-D-21 | Network data is loaded with `bun run import:gtfs <folder>` (GTFS + `segment_times.csv`); feature `admin` reuses the importer | Data before the admin UI exists | Developer (chat, ARR-Q-19) | 2026-12-11 |

## 8. Open questions
`Blocks` = the earliest gate that cannot be approved while the question is unanswered (G1 / G2 / G3 / —).

| ID | Question | For (Developer / Backend / Product) | Blocks | Asked (date, channel) | Answer (date, channel) |
|---|---|---|---|---|---|
| ARR-Q-01 | Real stop coordinates and Lao names are still placeholders (field survey, spec day 2). Who collects them and when? | Developer | G4 | 2026-12-11, this doc | |
| ARR-Q-02 | Does the MVP include Line 2 (Setthathirat Rd) and the Talat Sao – Chao Anouvong segment, whose stop lists are unknown? | Developer | G3 | 2026-12-11, this doc || 2026-12-11, chat: Line 1 only in the MVP; Line 2 added later as data (ARR-D-18) |
| ARR-Q-03 | Offline: should the browser compute schedule slots itself from cached headways (proposed), or show only "No signal" without arrivals? | Developer | G1 | 2026-12-11, this doc | 2026-12-11, chat: compute on the device (ARR-D-05) |
| ARR-Q-04 | Are first and last departures exactly 06:00 and 22:00 at both termini, or should "service starts at" use other times? | Developer | G3 | 2026-12-11, this doc || 2026-12-11, chat: service hours come from the headways data, 06:00–22:00 as initial values (ARR-D-19) |
| ARR-Q-05 | Should the stop page also show the alighting countdown entry ("I'm on the bus") now, disabled until feature `ride` ships, or hide it? | Developer | G1 | 2026-12-11, this doc | 2026-12-11, chat: hide it (ARR-D-06) |
| ARR-Q-06 | FigCraft is not connected in the current Claude Code session. Install the FigCraft MCP, or approve the HTML design fallback for G1? | Developer | G1 | 2026-12-11, chat | 2026-12-11, chat: HTML fallback first, then FigCraft once connected (ARR-D-07) |
| ARR-Q-07 | Error response body shape (`{ error: { code, message } }` proposed in api-spec.md) is a project-wide convention still marked TODO in `docs/project/`. Accept it here and record it as an ADR at G2? | Developer | G2 | 2026-12-11, this doc || 2026-12-11, chat: yes, project-wide, ADR-0003 |
| ARR-Q-08 | There is no theme tokens file or app font yet. Accept the proposed colours, text styles, spacing and Noto Sans Lao in ui-ux-spec.md (FigCraft collection "Proposed tokens") as the theme for the scaffold? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: accepted (ARR-D-13) |
| ARR-Q-09 | Who reviews the Lao UI copy (ui-ux-spec.md → Copy) as a native speaker, and before which gate? | Developer | G4 | 2026-12-11, ui-ux-spec.md | |
| ARR-Q-10 | The design adds things no requirement asks for: "Not now" on the location sheet, the stop search "no results" state, the install card (with iPhone "Add to Home Screen" instructions), and the next-bus time on each "My stops" row (needs arrivals for every saved stop; the WebSocket allows 10 subscriptions per connection). Keep them? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: keep "Not now", no-results and install card; "My stops" shows names only, no ETAs (ARR-D-17) |
| ARR-Q-11 | Where should the FigCraft file live: commit `design/arrivals.figcraft` (binary zip) to the repo, or keep it outside git? | Developer | G1 | 2026-12-11, chat || 2026-12-11, chat: commit it at `docs/implementation/arrivals/design/arrivals.figcraft` (ARR-D-14) |
| ARR-Q-12 | Approve the arrival row text proposed in ui-ux-spec.md → "Arrival row text": "Arriving" under 1 min, live/report "min–max min", first schedule slot "Within X min", later slots "min–max min", every schedule row also reads "Schedule — every ~X min"? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: accepted, with the schedule note shown once per direction card (ARR-D-12) |
| ARR-Q-13 | Approve the desktop layout in ui-ux-spec.md → "Desktop": split view (stop list left, stop right) for `/` and `/stop/:id`, diagram and map side by side on `/route/:id`, dialogs instead of sheets. On desktop the stop name (32 px) is the largest text, not the minutes. Is that acceptable for ARR-REQ-02/AC-1, or should the minutes grow on desktop too? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: superseded by the v2 desktop (ARR-Q-17, ARR-D-15) |
| ARR-Q-14 | Map labels need the soonest arrival at every stop, and a tapped bus needs ETAs to its next stops. The API gives arrivals per stop only (WebSocket limit 10). Add `GET /patterns/:id/arrivals` (next arrival per stop along the pattern, also pushed as `pattern:<id>`) and `next_stops[]` on vehicles to api-spec.md? | Backend | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: yes, added to api-spec.md |
| ARR-Q-15 | "Where to?" needs ride minutes between two stops. Expose typical segment times (e.g. `typical_s` per stop in `GET /patterns/:id`, cached for offline)? | Backend | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: yes, `typical_s` added to api-spec.md |
| ARR-Q-16 | Walking minutes in "Where to?" and the stop sheet: straight-line distance × walking speed (proposed, 80 m/min), or no walking time at all? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: approximate, straight line × 1.3 ÷ 80 m/min, shown with "~" (ARR-D-16) |
| ARR-Q-17 | ARR-Q-13 (desktop) now applies to the v2 map-first desktop (left panel + map). Approve that instead of the v1 split list view? | Developer | G1 | 2026-12-11, ui-ux-spec.md || 2026-12-11, chat: yes, v2 desktop (left panel + map) (ARR-D-15) |
| ARR-Q-18 | Which task owns the first migration (PostGIS extension and the 7 network tables of the ERD) — an arrivals task, or a separate project scaffold issue? Proposed: the scaffold issue creates the empty apps; an arrivals task adds the migration (architecture.md §4) | Developer | G3 | 2026-12-11, architecture.md || 2026-12-11, chat: ARR-T-01 scaffold in this feature, migration in ARR-T-03 (ARR-D-20) |
| ARR-Q-19 | How does data get into the tables before feature `admin` has GTFS upload? Proposed: `apps/api/scripts/import-gtfs.ts` loads a GTFS folder plus `segment_times.csv` (run by the developer); `admin` reuses it later | Developer | G3 | 2026-12-11, architecture.md || 2026-12-11, chat: GTFS import script (ARR-D-21) |

## Changelog
- 2026-12-11 — Draft created; map-first additions ARR-REQ-15..18; G1 answers ARR-D-12..17; Approved at G1 (PR #1)
- 2026-12-11 — ARR-Q-07 answered (ADR-0003); ARR-Q-18, ARR-Q-19 added at G2; back to In Review
- 2026-12-11 — Approved at G2 (PR #2)
- 2026-12-11 — ARR-Q-02, 04, 18, 19 answered (ARR-D-18..21) at G3; back to In Review
- 2026-12-11 — Approved at G3 (PR #3)
