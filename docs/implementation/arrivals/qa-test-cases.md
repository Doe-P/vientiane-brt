---
title: QA Test Cases — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: qa-test-cases
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/3             # PR link
qa_agreed: 2026-12-11, chat (relayed by Doe-P)               # <date>, <channel> - QA agreement relayed by the developer
shared_sheet: Markdown snapshot sent by the developer (made 2026-12-11 from commit cb9c1a2)            # Google Sheet link (or CSV), commit it was made from
updated: 2026-12-11
related: [testing-strategy.md, requirements.md, ui-ux-spec.md]
---

# QA Test Cases — Arrivals at a stop

Common setup:
- Unless a case says otherwise, run against **local** with Line 1 fixture data
  (`bun run import:gtfs apps/api/fixtures/gtfs-line1`), in service hours (06:00–22:00 Vientiane time).
- Use Lao, and clear site data first.
- "Auto" cases are covered by the named unit test; QA checks only that the test exists and passes in CI.

| ID | Covers | Title | Preconditions | Steps | Expected | Type | Env | Platform |
|---|---|---|---|---|---|---|---|---|
| ARR-TC-01 | ARR-REQ-01/AC-1 | First visit has no sign-up or tutorial | Fresh browser profile (no site data) | 1. Open the app URL | Map + sheet appear; no sign-up, login or tutorial screen at any point | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-02 | ARR-REQ-01/AC-2 | Last-used stop opens without asking for location | Stop S04 opened before; location never allowed | 1. Close the tab 2. Open the app again | Sheet shows S04 arrivals; no location prompt | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-03 | ARR-REQ-01/AC-3 | First visit offers nearby + list, no location prompt | Fresh profile | 1. Open the app 2. Wait 10 s without tapping | Sheet shows "Find stops near me" and "See all stops"; browser never asked for location | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-04 | ARR-REQ-01/AC-4 | Allowed location selects the nearest stop | Location allowed earlier; no last-used stop (clear localStorage key `arrivals.lastStop`) | 1. Open the app near a Line 1 stop (or with a mocked location in DevTools Sensors) | Nearest stop selected, "Change stop" shown; with a last-used stop set, the last-used stop wins | Manual | local | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-05 | ARR-REQ-02/AC-1 | Next bus per direction, minutes largest | A stop selected on Home | 1. Look at the sheet | One block per direction with headsign; the minutes value is the largest text on screen | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-06 | ARR-REQ-02/AC-2 | One tap to the full stop page | A stop selected on Home | 1. Tap "See all times" | Stop page opens with the full arrivals list; URL is /stop/:id | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-07 | ARR-REQ-03/AC-1 | Up to 3 arrivals per direction with ranges | Open /stop/S04 in service hours | 1. Read each direction card | At most 3 rows per direction, each "x–y min" (or Within / Arriving), headsign on the card | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-08 | ARR-REQ-03/AC-2 | "Arriving" under 1 minute | — | Covered by the unit test (eta_min_s < 60 with live/report) | Row reads "Arriving" / ກຳລັງມາຮອດ, never "0 min" | Auto | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-09 | ARR-REQ-03/AC-3 | Last update time visible | Stop page open | 1. Read the line under the cards 2. Wait 10 s | "Updated hh:mm" shown and moves forward as data refreshes | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-10 | ARR-REQ-04/AC-1 | Live badge | — | Unit test renders source=live | "Live" badge (green, dot icon, word) | Auto | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-11 | ARR-REQ-04/AC-2 | Recent report badge | — | Unit test renders source=report | "Recent report" badge (orange, flag icon, word) | Auto | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-12 | ARR-REQ-04/AC-3 | Schedule badge on schedule rows | No riders sharing (feature ride not shipped) | 1. Open any stop page | Every row has the "Schedule" badge (grey, clock icon, word) | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-13 | ARR-REQ-04/AC-4 | Badges readable without colour | Stop page open | 1. Turn on greyscale (Android: Accessibility → Colour correction; macOS: Display filters) | Each badge is still told apart by its icon and word | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-14 | ARR-REQ-05/AC-1 | Schedule slots and once-per-card note | In service hours, no live data | 1. Open a stop page | First row "Within X min", next rows "min–max min"; "Schedule — every ~X min" once under each headsign; no clock time | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-15 | ARR-REQ-05/AC-2 | Outside service hours | Device clock set to 22:30 (or local API started with a fake clock) | 1. Open a stop page | "No buses running" with the service start time from the data; no arrival rows | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-16 | ARR-REQ-05/AC-3 | Vehicle replaces a slot, no duplicate bus | — | Unit tests in mergeArrivals and the arrivals route test with an injected live vehicle | Live arrival takes the slot it ends before; later slots keep their positions | Auto | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-17 | ARR-REQ-06/AC-1 | Screen updates within 5 s | Stop page open; local API started with `DEV_FAKE_VEHICLES=L1-0` | 1. Open the stop ahead of the fake bus 2. Watch the page | A Live row appears within 5 s without reload | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-18 | ARR-REQ-06/AC-2 | Socket drop falls back to 20 s polling | Stop page open | 1. Stop the API's WebSocket (DevTools → Network → block `/ws`) 2. Watch Network for 1 min | GET /stops/:id/arrivals every 20 s; no message until data is older than 2 min, then the stale pill | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-19 | ARR-REQ-06/AC-3 | Refresh on return to the tab | Stop page open | 1. Switch to another app for 1 min 2. Come back | Arrivals refetch at once ("Updated" time jumps) | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-20 | ARR-REQ-07/AC-1 | Reason shown before the permission prompt | Fresh profile | 1. Tap "Find stops near me" | One-line reason screen appears before the browser prompt | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-21 | ARR-REQ-07/AC-2 | 5 nearest stops with walking distance | Location allowed | 1. Tap "Find stops near me" | 5 stops, nearest first, each "~N min · M m" | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-22 | ARR-REQ-07/AC-3 | Location denied keeps the list usable | Location blocked for the site | 1. Tap "Find stops near me" | "Location is off" message; stop list still opens and works | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-23 | ARR-REQ-07/AC-4 | Stop list grouped and searchable | — | 1. Open "See all stops" 2. Type part of a Lao name 3. Type part of an English name | Grouped by route in route order; both searches filter; no-results state for nonsense text | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-24 | ARR-REQ-08/AC-1 | Vertical diagram with direction toggle | — | 1. Open /route/L1-0 2. Tap the direction toggle | Stops of one direction top to bottom; toggle shows the other direction | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-25 | ARR-REQ-08/AC-2 | Live buses on the diagram, no schedule buses | Local API with `DEV_FAKE_VEHICLES=L1-0` | 1. Open /route/L1-0 | The fake bus is drawn between the right stops with its badge; with no vehicles, no bus is drawn | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-26 | ARR-REQ-08/AC-3 | Map tab | — | 1. Open /route/L1-0 2. Tap "Map" | Shape, stops and the same vehicles on a map | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-27 | ARR-REQ-08/AC-4 | Tap a stop opens its page | Route page open | 1. Tap a stop on the diagram 2. Back 3. Tap a stop on the map | Each tap opens that /stop/:id | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-28 | ARR-REQ-09/AC-1 | Opens offline after one online visit | Visited Home and a route page online once | 1. Turn on airplane mode 2. Reload the app | Home map lines, stops and the route diagram load | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-29 | ARR-REQ-09/AC-2 | Offline banner and device-built slots | As above, offline | 1. Open a stop | "No signal — showing schedule times" banner; schedule rows present | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-30 | ARR-REQ-09/AC-3 | Slow 3G never blank | DevTools → Network → Slow 3G, cache cleared | 1. Open /stop/S04 | Stop name and loading state appear before arrivals; page never blank | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-31 | ARR-REQ-10/AC-1 | Lao by default | Fresh profile, browser language English | 1. Open the app | All text in Lao | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-32 | ARR-REQ-10/AC-2 | Switch to English and keep it | — | 1. Tap EN 2. Visit stop and route pages 3. Reload | All text, stop names, headsigns in English; still English after reload | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-33 | ARR-REQ-10/AC-3 | No technical words | — | 1. Walk every screen in both languages | No "ETA", "GTFS", "pattern" anywhere | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-34 | ARR-REQ-11/AC-1 | Load error with Try again | Stop never opened before; API stopped | 1. Open /stop/S04 | "Couldn't load bus times" + "Try again"; after starting the API, Try again loads | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-35 | ARR-REQ-11/AC-2 | Unknown stop or route id | — | 1. Open /stop/NOPE 2. Open /route/NOPE | Not-found page with a link to the stop list, each | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-36 | ARR-REQ-11/AC-3 | Stop with no serving route | Fixture stop S99 with no pattern | 1. Open /stop/S99 | "No BRT route serves this stop at the moment" | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-37 | ARR-REQ-12/AC-1 | Install to home screen | Production URL (HTTPS) | 1. Android Chrome: Install app 2. iPhone Safari: Share → Add to Home Screen 3. Open from the icon | Full screen, app name and icon | Manual | production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-38 | ARR-REQ-12/AC-2 | No install prompt before arrivals | Fresh profile | 1. Open the app 2. Before any arrivals show, look for the install card | Install card appears only after arrivals were shown once | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-39 | ARR-REQ-13/AC-1 | Save a stop | — | 1. On a stop page tap "Save stop" 2. Go Home | Stop chip under "My stops"; nothing sent to the server (Network tab) | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-40 | ARR-REQ-13/AC-2 | Remove a saved stop | A saved stop | 1. Open it 2. Tap "Saved" 3. Go Home | Chip gone | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-41 | ARR-REQ-14/AC-1 | Alert banner and full text | Insert an active alert for L1 in the local DB | 1. Open a Line 1 stop and the route page 2. Tap the banner | Banner with title in the current language; tap opens the body | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-42 | ARR-REQ-14/AC-2 | Ended alert disappears | Alert with ends_at in 2 min | 1. Keep the stop page open 3 min | Banner gone after the next refresh | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-43 | ARR-REQ-15/AC-1 | Map shows lines, stops, buses | Local API with `DEV_FAKE_VEHICLES=L1-0` | 1. Open Home | Line 1 in its colour, every stop, the fake bus at its position; no stop chosen first | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-44 | ARR-REQ-15/AC-2 | Stop labels | Local API with `DEV_FAKE_VEHICLES=L1-0` | 1. Look at the labels ahead of the fake bus | The next stop shows "x–y min" in live colour; other stops "every ~X min" in grey; no schedule bus icons | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-45 | ARR-REQ-15/AC-3 | Legend | — | 1. Open Home | Legend with Live / Recent report / Schedule badges | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-46 | ARR-REQ-15/AC-4 | Selected stop in the sheet, else hint | Run once with a last-used stop, once fresh | 1. Open Home | With a stop: next bus per direction, minutes largest. Fresh: hint, "Find stops near me", "See all stops" | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-47 | ARR-REQ-15/AC-5 | Buses and labels move live | Local API with `DEV_FAKE_VEHICLES=L1-0` | 1. Watch Home for 30 s | Bus and labels update without reload | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-48 | ARR-REQ-15/AC-6 | Offline map | Visited online once; airplane mode | 1. Open Home | Line and stops on a plain background, "No signal" banner, schedule labels | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-49 | ARR-REQ-16/AC-1 | Tap a stop on the map | Location allowed | 1. Tap a stop circle 2. Tap another stop's label | Stop highlighted; sheet shows name, lines, walking distance, next bus per direction | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |
| ARR-TC-50 | ARR-REQ-16/AC-2 | Expand to full stop info | Stop tapped | 1. Drag the sheet up (mobile) / tap "See all times" | Full stop details incl. alerts and Save stop; URL /stop/:id | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-51 | ARR-REQ-16/AC-3 | Close returns the previous selection | Last-used stop S04; tapped S07 | 1. Tap close | Sheet shows S04 again | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-52 | ARR-REQ-17/AC-1 | Tap a bus | Local API with `DEV_FAKE_VEHICLES=L1-0` | 1. Tap the bus | Sheet: line, headsign, badge with "N s ago", next stops with ranges | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-53 | ARR-REQ-17/AC-2 | Schedule slots not tappable | — | Unit test: no vehicle features for schedule | No bus marker exists for schedule slots | Auto | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-54 | ARR-REQ-18/AC-1 | Search destinations | — | 1. Tap "Where to?" 2. Type a Lao then an English name | Matching stops listed with their line | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-55 | ARR-REQ-18/AC-2 | Direct-line result | Location allowed near S02; destination S08 on L1-0 | 1. Pick S08 | Three steps (walk ~min, board line with headsign sign + next bus badge, get off after N stops, ride ~min) and a total | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-56 | ARR-REQ-18/AC-3 | Map highlights ride and walk | Result shown | 1. Look at the map | Ride part of the line highlighted; walk to start shown | Manual | local, production | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-57 | ARR-REQ-18/AC-4 | No direct line | Start and destination on no common pattern (fixture stop S99) | 1. Pick S99 | "No single BRT line goes there" + map of all lines; no transfer suggested | Manual | local | All (mobile + desktop Chrome 1440 px) |
| ARR-TC-58 | ARR-REQ-18/AC-5 | Location off | Location blocked | 1. Open "Where to?" | Start reads "Choose a stop" until one is picked | Manual | local, production | Mobile (Chrome Android ~375 px, Safari iOS) |

## Changelog
- 2026-12-11 — Draft created; In Review (G3)
- 2026-12-11 — Markdown snapshot made for QA review (commit cb9c1a2)
- 2026-12-11 — Approved at G3 (PR #3), QA agreed
