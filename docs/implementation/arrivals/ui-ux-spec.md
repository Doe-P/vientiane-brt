---
title: UI/UX Specification — Arrivals at a stop
feature: arrivals
key: ARR
doc_type: ui-ux-spec
status: Approved            # Draft | In Review | Approved | Superseded
owner: Claude Code
approver: Doe-P
approved_in: https://github.com/Doe-P/vientiane-brt/pull/2             # PR link
updated: 2026-12-11
related: [requirements.md, user-flow.md, api-spec.md]
---

# UI/UX Specification — Arrivals at a stop

## Design source
- **Design tool:** FigCraft, file `arrivals`, committed at
  [`design/arrivals.figcraft`](design/arrivals.figcraft) (ARR-D-14).
  - Page **"v2 — map first"** is the approved Home, on mobile and desktop (ARR-D-09, ARR-D-15). See
    [v2 — map first](#v2--map-first).
  - Pages **"Arrivals — screens"** (mobile) and **"Arrivals — desktop"** are v1. Their Stop, Route,
    picker and error frames still apply. Their list-based Home frames and the whole v1 desktop page are
    superseded by v2 (reference only).
  - Page **"Foundations"** has the `Badge` and `Button` components, icons, colour tokens and text styles.
  - Frames are named `Screen / state`.
- **Format:** designs live in FigCraft only (ARR-D-07). No PNG/JPG exports.
- **Viewports:**
  - Mobile, under 768 px: 390 × 844 frames (v2 page, plus the v1 Stop/Route/state frames).
  - Tablet, 768–1023 px: the mobile layout in a centred column, max width 560 px, on `color/bg`.
  - Desktop, 1024 px and up: the v2 left panel + map, 1440 × 900 frames (ARR-D-15).
- **Prototype:** both pages are clickable prototypes. See [Prototype](#prototype).
- **Font:** Noto Sans Lao (Lao and Latin), weights Regular 400 / SemiBold 600 / Bold 700. Loaded as a web font.
  Approved for the theme (ARR-D-13).
- **Placeholders:** stop names, their order, times and the alert text in the frames are examples only.
  Real stops come with ARR-Q-01. The route colour is a placeholder for `routes.color`.
- **Ready for dev:** approved at G1 ([PR #1](https://github.com/Doe-P/vientiane-brt/pull/1)). This covers
  the v2 frames and the v1 Stop, Stop picker, Route and state frames. The v1 Home and v1 desktop frames are
  superseded. If a design changes later, this spec goes back to In Review.

## Screens
Page files are under `apps/web/src/` (ADR-0004); component paths are in architecture.md §2. Components
named below are the design components.

| Screen | Route (URL) | Page file (`apps/web`) | Design (frame id) | Reused components | Needs sign-in | REQ |
|---|---|---|---|---|---|---|
| Home | `/` | `pages/HomePage.tsx` | 2385, 2448, 2525, 2586, 2680, 2719, 2793, 2867 | Badge, Button, Top bar, Stop card, Stop row, Banner | No | ARR-REQ-01, 02, 07, 12, 13 |
| Stop picker (full-screen sheet over Home, no own URL) | `/` (overlay) | `features/arrivals/StopPicker.tsx` | 2949, 3011, 3045 | Search field, Stop row, Button | No | ARR-REQ-07/AC-4 |
| Stop | `/stop/:id` | `pages/StopPage.tsx` | 3075, 3109, 3211, 3316, 3428, 3456, 3486, 3512, 3622, 3746, 3848 | Badge, Button, Top bar, Direction card, Arrival row, Banner, Message card | No | ARR-REQ-03 … 06, 09, 11, 13, 14 |
| Route | `/route/:id` | `pages/RoutePage.tsx` | 3873, 3934 | Top bar, Tabs, Direction toggle, Badge | No | ARR-REQ-08 |
| Desktop: Home and Stop (split view) | `/`, `/stop/:id` | same pages, wide layout | 3995, 4069, 4250, 4441, 4630 | Badge, Button, Top bar (wide, search in the bar), Side panel, Direction card, Banner, Dialog | No | ARR-REQ-01 … 07, 09, 13, 14 |
| Desktop: Route | `/route/:id` | same page, wide layout | 4941 | Side panel, Direction toggle, Badge, Map | No | ARR-REQ-08 |

Shared pieces on every screen:
- **Top bar** (56 px): app name or back + title on the left, the language switch `ລາວ | EN` in the top right
  corner (ARR-REQ-10/AC-2).
- **Bottom actions**: the main action of each screen sits in a bar at the bottom, 52 px buttons
  (ARR NFR: main actions in the lower half, ≥ 48 px).
- **Route chip** (`ສາຍ 1`): opens the route page (user flow, returning visit step 2).

## States per screen
Frame ids from FigCraft. A blank cell means the state does not apply to that screen.

| Screen | initial | loading | success | failure | empty | offline / slow | REQ |
|---|---|---|---|---|---|---|---|
| Home | 2385 `Home / first visit`; 2448 `Home / location reason`; 2586 `Home / nearby` | 2680 `Home / loading (3G)` | 2719 `Home / stop selected`; 2793 `… (English)`; 2867 `Home / install prompt` | 2525 `Home / location denied` | | 2680 (3G); offline uses the Stop offline pattern | ARR-REQ-01/AC-1…4, ARR-REQ-02/AC-1…2, ARR-REQ-07/AC-1…3, ARR-REQ-09/AC-3, ARR-REQ-10, ARR-REQ-12/AC-2, ARR-REQ-13/AC-1 |
| Stop picker | 2949 `Stop picker / list` | | 3011 `Stop picker / search` | | 3045 `Stop picker / no results` (ARR-Q-10) | list is cached (ARR-REQ-09/AC-1) | ARR-REQ-07/AC-4 |
| Stop | 3109 `Stop / arrivals` | 3075 `Stop / loading (3G)` | 3109; 3746 `Stop / saved`; 3211 `Stop / data older than 2 min`; 3512 `Stop / service alert`; 3622 `… alert open` | 3428 `Stop / could not load`; 3848 `Stop / not found` | 3456 `Stop / outside service hours`; 3486 `Stop / no route serves it` | 3316 `Stop / offline`; 3075 (3G) | ARR-REQ-03/AC-1…3, ARR-REQ-04, ARR-REQ-05/AC-1…2, ARR-REQ-06/AC-2, ARR-REQ-09/AC-2…3, ARR-REQ-11/AC-1…3, ARR-REQ-13/AC-1, ARR-REQ-14/AC-1 |
| Route | 3873 `Route / diagram` | | 3873; 3934 `Route / map` | | | diagram from the device offline (no vehicles) | ARR-REQ-08/AC-1…4, ARR-REQ-09/AC-1 |
| Desktop: Home / Stop | 3995 `Desktop / first visit` | as mobile (skeleton in the right pane) | 4069 `Desktop / stop selected`; 4441 `Desktop / service alert`; 4630 `… alert open (dialog)` | as mobile, in the right pane | | 4250 `Desktop / offline` | ARR-REQ-01/AC-3, ARR-REQ-02, ARR-REQ-03, ARR-REQ-07/AC-4, ARR-REQ-09/AC-2, ARR-REQ-14/AC-1 |
| Desktop: Route | | | 4941 `Desktop / route` | | | as mobile | ARR-REQ-08/AC-1…4 |

### Behaviour notes per state
- **Home / first visit:** title, search and the stop list grouped by route; "Find stops near me" at the
  bottom. No location request until the button is tapped (ARR-REQ-01/AC-3).
- **Home / location reason:** a bottom sheet with the one-line reason, then "Continue" opens the browser
  prompt. "Not now" closes the sheet (ARR-Q-10).
- **Home / nearby:** the nearest stop is selected and its arrivals card is on top. Below it are the 5 nearest
  stops with walking distance, nearest first and highlighted (ARR-REQ-07/AC-2, ARR-REQ-01/AC-4).
- **Home / location denied:** a warning banner replaces the title, and the list stays usable. The
  "Find stops near me" button is hidden, because the browser will not ask again (ARR-REQ-07/AC-3).
- **Home / stop selected:** the stop card (tap → `/stop/:id`) shows the next bus per direction. The minutes
  value uses `display` (56 px), the largest text on screen (ARR-REQ-02/AC-1). "Arriving" on Home also uses
  `display`, so it stays the largest text. "My stops" is below it. (v1 frames show a next-bus time per row;
  ARR-D-17 drops it, so names only),
  and "Change stop" is at the bottom (opens the Stop picker).
- **Home / install prompt:** shown only after arrivals were on screen once (ARR-REQ-12/AC-2). It uses
  `beforeinstallprompt` on Chrome Android. On Safari iPhone the card's action opens short "Share → Add to
  Home Screen" instructions (copy in ARR-Q-10).
- **Stop / arrivals:** one card per direction, with headsign, route chip and up to 3 arrival rows. Each row
  has the time text on the left and the source badge on the right. "Updated hh:mm" is at the top with a
  green dot. "Save stop" is at the bottom and turns to "Saved" (filled star) after the tap. Tapping
  "Saved" again removes the stop from "My stops" (ARR-REQ-13/AC-1, AC-2). The "Saved" look is frame 3746:
  the same button with `arrivals.stop.saved` and the filled star icon.
- **Arrival row text** (ARR-D-12):
  - live or report under 1 minute: `ກຳລັງມາຮອດ` / "Arriving" (ARR-REQ-03/AC-2)
  - live or report: `{min}–{max} ນາທີ`
  - first schedule slot: `ພາຍໃນ {headway} ນາທີ` / "Within {headway} min"
  - later schedule slots: `{min}–{max} ນາທີ`
  - a direction card with schedule slots shows `ຕາມຕາຕະລາງ — ທຸກໆ ~{n} ນາທີ` **once**, under the headsign
    (ARR-REQ-05/AC-1, ARR-D-12)
  - schedule slots never show a clock time (ARR-D-02)
- **Stop / data older than 2 min:** "Updated" becomes a warning pill ("· may be delayed"). It appears only
  after 2 minutes without new data (ARR-REQ-06/AC-2).
- **Stop / offline:** a dark "No signal" banner. Every row is a schedule slot built on the device from cached
  headways (ARR-REQ-09/AC-2, ARR-D-05).
- **Stop / could not load:** shown only when nothing is cached. Otherwise the last data stays on screen with
  its "Updated" time. "Try again" is the primary bottom action (ARR-REQ-11/AC-1).
- **Stop / outside service hours:** a message card with the service start time (ARR-REQ-05/AC-2, ARR-Q-04).
- **Stop / no route serves it:** message plus "See all stops" (ARR-REQ-11/AC-3).
- **Stop / not found:** for an unknown `/stop/:id` or `/route/:id`. It shows the app top bar (no back), the
  message, and "See all stops" as the primary action (ARR-REQ-11/AC-2).
- **Stop / service alert (open):** a red banner with the alert title above the arrivals. A tap opens a
  bottom sheet with the full text and "Close" (ARR-REQ-14/AC-1).
- **Route / diagram:** route chip and name, tabs Diagram | Map, and the direction toggle showing the current
  headsign with "Switch direction". The vertical line has stop dots and names (tap → stop page). Live and
  report vehicles appear as round markers in the source colour, placed between stops, each with its badge.
  Schedule slots are never drawn (ARR-REQ-08/AC-1, AC-2, AC-4).
- **Route / map:** MapLibre + OpenFreeMap tiles in a rounded panel. It shows the route shape in the route
  colour, the same stops and vehicles, and the attribution bottom right (ARR-REQ-08/AC-3). The art in the
  frame is a placeholder for the real map.
- **Live updates:** values change in place with no animation or toast (ARR-REQ-06/AC-1).

### Desktop v1 (superseded by v2, ARR-D-15; kept for reference)
- **Top bar** (64 px): the brand on the left (link to `/`), stop search in the middle (440 px wide), and the
  language switch on the right.
- **Home and Stop share one split view.** The left panel (400 px) holds "Find stops near me", "My stops" and
  the stop list grouped by route. On `/stop/:id` the current stop is highlighted.
- **Right pane:** stop name (32 px), route chip, "Updated", and "Save stop" in the header. The two direction
  cards sit side by side, followed by a route strip with "View diagram and map".
- **`/` with no stop chosen** (first visit): the right pane shows the question, a short hint and
  "Find stops near me". No location prompt appears before that tap (ARR-REQ-01/AC-3).
- **Bottom bar:** there is none on desktop. Its actions move into the left panel and the stop header.
- **Sheets become dialogs:** the location reason, the alert text and the stop picker open as a centred
  dialog (520 px). The stop picker is not needed because the list is always visible.
- **Route page:** the diagram is in the left panel (440 px) and the map fills the rest. There are no
  Diagram/Map tabs on desktop. The map has zoom buttons and the OpenFreeMap attribution.
- **Minutes size:** the largest text on desktop is the 32 px stop name. ARR-REQ-02/AC-1 applies to the mobile
  Home. On desktop the arrival times keep the `h` style inside the cards (ARR-Q-13).

## Prototype
Both FigCraft pages are wired as prototypes. To play one in FigCraft, open the page and use **Present**
(Alt+Cmd+Enter), then pick a flow.

| Page | Device | Flows (start frame) |
|---|---|---|
| Arrivals — screens | iPhone 14 (390 × 844) | 1 First visit (2385) · 2 Returning visit (2719) · 3 Slow network (2680) · 4 Location denied (2525) · 5 Service alert (3512) · 6 Offline (3316) · 7 Data delayed (3211) · 8 Could not load (3428) · 9 Outside service hours (3456) · 10 No route serves stop (3486) · 11 Not found (3848) |
| Arrivals — desktop | Custom 1440 × 900 | D1 First visit (3995) · D2 Stop selected (4069) · D3 Offline (4250) · D4 Service alert (4441) |

What is wired (209 interactions):
- **Taps:** every stop row, stop card and "My stops" row opens the stop page. Route chips and
  "View diagram and map" open the route page. Diagram stop names and map stops open the stop page.
- **Buttons:** "Find stops near me", then "Continue", goes to Nearby. "Change stop" opens the picker. Search
  goes to the search results, then a result opens the stop. "Save stop" and "Saved" toggle. "Try again"
  goes through Loading to Arrivals. The alert banner opens the alert sheet or dialog. "Close", or a tap
  outside the sheet, closes it. "See all stops" opens the picker. Tabs switch Diagram and Map. Back uses the
  prototype's Back action. `ລາວ | EN` switches Home between the Lao and English frames.
- **Timed:** the two loading frames go on to their loaded frame after 1.5 s.
- **Transitions:** new pages push in from the right, and back pushes out to the right. State changes,
  sheets and desktop changes dissolve (180 ms).
- **Not wired:**
  - "Switch direction": the other direction is not drawn.
  - The real browser location prompt: "Continue" goes straight to Nearby. The denied path is its own flow.
  - Language switching on screens other than Home.

## v2 — map first
Proposed on 2026-12-11 after the developer asked for a design that needs less learning (ARR-D-09…11,
ARR-REQ-15…18). It replaces the v1 Home. The v1 Stop page becomes the expanded sheet, and the v1 Route page
and error states stay. FigCraft page **"v2 — map first"**.

| Screen / state | Route | Frame id | REQ |
|---|---|---|---|
| Home map — first visit (no location, no last stop) | `/` | 6132 | ARR-REQ-15/AC-1…4, ARR-REQ-01/AC-3 |
| Home map — nearest stop (location on or returning) | `/` | 6227 | ARR-REQ-15/AC-4, ARR-REQ-02/AC-1 |
| Stop tapped on the map | `/` | 6356 | ARR-REQ-16/AC-1, AC-3 |
| Stop info — sheet expanded | `/stop/:id` | 6464 | ARR-REQ-16/AC-2, ARR-REQ-03, ARR-REQ-14 |
| Bus tapped on the map | `/` | 6592 | ARR-REQ-17/AC-1 |
| Where to? — search | `/` (overlay) | 6701 | ARR-REQ-18/AC-1, AC-5 |
| Where to? — direct line found | `/` (overlay) | 7206 | ARR-REQ-18/AC-2, AC-3 |
| Where to? — no direct line | `/` (overlay) | 6828 | ARR-REQ-18/AC-4 |
| Home map — offline | `/` | 6877 | ARR-REQ-15/AC-6, ARR-REQ-09 |
| Desktop — map + nearest stop | `/`, `/stop/:id` | 6973 | ARR-REQ-15, 16 (ARR-Q-17) |
| Desktop — Where to? direct line | `/` | 7125 | ARR-REQ-18 (ARR-Q-17) |

Still used from v1:
- Stop states: loading, stale, could not load, outside hours, no route, alert open, not found.
- The stop picker (the "See all stops" list).
- Route diagram and map.

### How it reduces learning
- **Nothing to choose first.** Buses and the next arrival at every stop are visible on open. A first-time
  user can tap the stop they recognise.
- **One gesture.** Tap a stop or a bus and the sheet answers. There is no separate screen to learn.
- **The colours explain themselves.** A legend at the top shows the same three badges used everywhere
  (Live / Recent report / Schedule).
- **Answers in the passenger's words.** "Where to?" ends in three plain steps. The board step shows a dark
  "bus sign" with the line chip and "To Talat Sao", so passengers match what they see on the bus front.
- **No tutorial screen** (ARR-REQ-01/AC-1). The first-visit sheet carries the only hint, and it disappears
  once a stop is selected.

### Map layout (mobile)
- **Map:** full screen (MapLibre + OpenFreeMap), with the line in its route colour.
- **Stops:** white dots. The selected stop is a larger primary dot.
- **Stop labels:** a white pill with a source-colour dot, the name, and the soonest arrival. Labels are
  hidden at low zoom when they would overlap, and the selected stop's label always shows.
- **Buses:** 28 px round markers in the source colour with a bus glyph. A tapped bus gets a halo.
- **"You are here":** a blue dot with an accuracy halo.
- **Floating top:**
  - the "Where to?" field (48 px), which is the main entry
  - the language switch
  - the legend of the three badges, on Home only
  - the locate-me button (48 px)
- **Bottom sheet:** three heights.
  - peek: first-visit hint, or the selected stop with the next bus per direction
  - half: stop or bus details
  - full: same as `/stop/:id`

  Dragging moves between heights. Close returns to the nearest or last-used stop.
- **"Where to?":** the map greys the rest of the line, draws the ride part thicker in the route colour, and
  dots the walk from "you" to the start stop. The labels show only the start and the destination.
- **Offline:** no tiles. The cached line and stops show on a plain grey background with the dark
  "No signal" banner. Labels and the sheet show schedule times only.

### Desktop (v2)
- **Left panel (420 px):** brand, language, the "Where to?" field, the selected stop (next bus per direction,
  then the following arrivals), and "Updated".
- **Map:** fills the rest. The legend is on the map's top left.
- **"Where to?" result:** the panel shows From, the next bus, the total, and the three steps as cards. The
  map highlights the ride.

### Saved stops and walking time (v2)
- **"My stops"** (ARR-REQ-13, ARR-D-17): starred chips with the stop name, in the Home sheet below "See all
  times", and in the desktop panel. Tapping a chip selects that stop on the map. No arrival times are shown
  on the chips. First-time users have no chips.
- **Walking time** (ARR-D-16): straight-line distance × 1.3 ÷ 80 m/min, rounded up, shown as
  `ຍ່າງ ~{min} ນາທີ · {m} ມ.`.

### Data the v2 design uses (added to api-spec.md, ARR-Q-14/15 answered)
- **Map labels and bus taps (ARR-Q-14):** `GET /patterns/:id/arrivals` and its `pattern_arrivals`
  message give the stop labels. `vehicles[].next_stops[]` gives the bus sheet.
- **"Where to?" (ARR-Q-15, ARR-Q-16):** ride minutes come from `stops[].typical_s` in `GET /patterns/:id`.
  Walking minutes are computed on the device (ARR-D-16).
  The search itself runs on the device from the cached `GET /patterns/:id` stop lists: a destination is
  reachable when one pattern has the start stop before it.

### v2 prototype flows
Present on page "v2 — map first" (device: none, frames at their own size):

| Flow | Start |
|---|---|
| V2-1 First visit (map) | 6132 |
| V2-2 Returning: nearest stop | 6227 |
| V2-3 Where to? | 6701 |
| V2-4 Offline | 6877 |
| V2-D Desktop map | 6973 |

What is wired (153 interactions):
- Stops and their labels open the stop sheet, and buses open the bus sheet.
- "See all times" and next-stop rows open the expanded stop.
- "Where to?" opens search, a result opens the direct line or no-direct state, and clear returns to the map.
- Locate-me and close go to the nearest stop.

Links into v1 frames (picker, route diagram, alert) jump to the other page. If FigCraft does not follow
links across pages, play those parts from the v1 flows.

## Page titles and shared links
Title per route. This is a client-only SPA: link previews (Open Graph) come only from the static `index.html` unless the project adds them.

| Route | Title | Notes |
|---|---|---|
| `/` | `BRT ວຽງຈັນ` / `Vientiane BRT` | |
| `/stop/:id` | `{stop name} — BRT ວຽງຈັນ` | Shared stop links preview as the app name only (static `index.html`) |
| `/route/:id` | `{route name} — BRT ວຽງຈັນ` | |
| not found | `ບໍ່ພົບປ້າຍນີ້ — BRT ວຽງຈັນ` | |

## Design values → existing theme
There is no theme tokens file yet (`TODO(doe-init): theme tokens file`). The values below are
**approved as the theme** (ARR-D-13) and are created in the theme file at the scaffold. In FigCraft they
are variables in collection "Proposed tokens" (page Foundations).

| Design value | Used for | Token (proposed) |
|---|---|---|
| `#F4F6F8` | page background | `color/bg` |
| `#FFFFFF` | cards, top and bottom bars | `color/surface` |
| `#DDE2E8` | card borders, dividers | `color/border` |
| `#111827` | main text | `color/text` |
| `#4B5563` | secondary text | `color/muted` |
| `#0A5CA8` / `#E3EEF9` / `#FFFFFF` | primary button, links, selected row, text on primary | `color/primary`, `color/primary-soft`, `color/on-primary` |
| `#047857` / `#D9F5EA` | "Live" badge, live marker, "Updated" dot | `color/live`, `color/live-soft` |
| `#9A4A00` / `#FDEFD6` | "Recent report" badge and marker | `color/report`, `color/report-soft` |
| `#4B5563` / `#E8EBEF` | "Schedule" badge, skeletons | `color/schedule`, `color/schedule-soft` |
| `#8A5300` / `#FFF4D6` | stale "Updated" pill, location-off banner | `color/warning`, `color/warning-soft` |
| `#B42318` / `#FDECEA` | service alert banner, load error icon | `color/danger`, `color/danger-soft` |
| `#1F2937` | "No signal" banner | `color/offline` |
| `#0A5CA8` | route line, route chip (placeholder for `routes.color`) | `color/route-1` |
| 56/64 Bold | home minutes | `text/display` |
| 22/32 Bold | stop name, message titles | `text/title` |
| 18/28 SemiBold | top bar title, arrival time | `text/h` |
| 16/24 Regular, SemiBold | body, list names, buttons | `text/body`, `text/body-strong` |
| 14/20 Regular, SemiBold | secondary lines, chips, banners | `text/small`, `text/small-strong` |
| 13/18 SemiBold | badges | `text/badge` |
| 4 · 8 · 12 · 16 · 24 px | gaps and padding (screen padding 16) | `space/1 … space/6` |
| 6 · 12 · 16 · 20 · 999 px | chip, button, card, sheet, pill radii | `radius/sm … radius/full` |

Contrast (WCAG AA, computed for the values above): every text colour on its own background is ≥ 4.5 : 1.
The lowest is the "Live" badge text on `color/live-soft`, 4.75 : 1. White on `color/primary` is 6.75 : 1.

## Validation & messages
There are no form fields. The stop search filters on the device as the user types: it matches Lao and English
names, ignores case and Lao tone marks, and shows the "no results" state when nothing matches. API error
codes map to messages as follows (`api-spec.md`):

| Field | Rule (matches api-spec.md) | Message key |
|---|---|---|
| `GET /stops/:id`, `/stops/:id/arrivals` → 404 `NOT_FOUND` | unknown stop id | `arrivals.stop.notFound.title`, `arrivals.stop.notFound.body` |
| `/route/:id` whose id is not in `GET /routes`, or `GET /patterns/:id` → 404 `NOT_FOUND` | unknown route id | same as above |
| any arrivals request → 500 or network error, nothing cached | — | `arrivals.error.load.title`, `arrivals.error.load.body`, `arrivals.common.retry` |
| `directions` empty | — | `arrivals.stop.noRoute` |
| `in_service = false` | — | `arrivals.service.closed.title`, `arrivals.service.closed.body` |
| geolocation denied or unavailable | — | `arrivals.location.off` |

## Copy (translations)
Lao is the default. **The Lao text needs a native speaker's review (ARR-Q-09).** Placeholders are in
`{braces}`. Stop names and headsigns come from the API (`name_lo` / `name_en`, `headsign_lo` / `headsign_en`),
not from these files. The translation file path is set at G2 (`TODO(doe-init): translation files path`).

| Key | Lao (default) | English |
|---|---|---|
| `arrivals.app.name` | BRT ວຽງຈັນ | Vientiane BRT |
| `arrivals.lang.lo` | ລາວ | ລາວ |
| `arrivals.lang.en` | EN | EN |
| `arrivals.home.firstVisit.title` | ລົດ BRT ຄັນຕໍ່ໄປມາຮອດຕອນໃດ? | When does the next BRT bus come? |
| `arrivals.home.firstVisit.subtitle` | ເລືອກປ້າຍຂອງທ່ານ | Choose your stop |
| `arrivals.home.findNearMe` | ຊອກຫາປ້າຍໃກ້ຂ້ອຍ | Find stops near me |
| `arrivals.home.changeStop` | ປ່ຽນປ້າຍ | Change stop |
| `arrivals.home.myStops` | ປ້າຍຂອງຂ້ອຍ | My stops |
| `arrivals.home.nearby.title` | ປ້າຍໃກ້ທ່ານ | Stops near you |
| `arrivals.home.nearby.nearest` | ໃກ້ທີ່ສຸດ | Nearest |
| `arrivals.home.nextBus` | ລົດຄັນຕໍ່ໄປ | Next bus |
| `arrivals.distance.m` | {m} ມ. | {m} m |
| `arrivals.location.reason.title` | ໃຊ້ຕຳແໜ່ງຂອງທ່ານບໍ? | Use your location? |
| `arrivals.location.reason.body` | ເພື່ອສະແດງປ້າຍທີ່ໃກ້ທ່ານທີ່ສຸດ | To show the stops closest to you |
| `arrivals.location.reason.continue` | ສືບຕໍ່ | Continue |
| `arrivals.location.off` | ປິດການລະບຸຕຳແໜ່ງຢູ່ — ເລືອກປ້າຍຈາກລາຍການລຸ່ມນີ້ | Location is off — pick your stop from the list below |
| `arrivals.common.notNow` | ບໍ່ແມ່ນຕອນນີ້ | Not now |
| `arrivals.common.retry` | ລອງໃໝ່ | Try again |
| `arrivals.common.close` | ປິດ | Close |
| `arrivals.common.loading` | ກຳລັງໂຫຼດ… | Loading… |
| `arrivals.common.back` | ກັບຄືນ | Back |
| `arrivals.stops.title` | ເລືອກປ້າຍ | Choose a stop |
| `arrivals.stops.search.placeholder` | ຄົ້ນຫາປ້າຍ (ລາວ ຫຼື English) | Search stops (Lao or English) |
| `arrivals.stops.noResults` | ບໍ່ພົບປ້າຍທີ່ກົງກັບ “{q}” | No stop matches “{q}” |
| `arrivals.stops.noResults.hint` | ລອງພິມຊື່ອື່ນ ຫຼື ເບິ່ງລາຍການທັງໝົດ | Try another name or browse the full list |
| `arrivals.route.name` | ສາຍ {n} | Line {n} |
| `arrivals.headsign` | ໄປ {name} | To {name} |
| `arrivals.eta.range` | {min}–{max} ນາທີ | {min}–{max} min |
| `arrivals.eta.within` | ພາຍໃນ {max} ນາທີ | Within {max} min |
| `arrivals.eta.arriving` | ກຳລັງມາຮອດ | Arriving |
| `arrivals.eta.unit` | ນາທີ | min |
| `arrivals.source.live` | ສົດ | Live |
| `arrivals.source.report` | ລາຍງານລ່າສຸດ | Recent report |
| `arrivals.source.schedule` | ຕາມຕາຕະລາງ | Schedule |
| `arrivals.schedule.every` | ຕາມຕາຕະລາງ — ທຸກໆ ~{n} ນາທີ | Schedule — every ~{n} min |
| `arrivals.updated` | ອັບເດດ {time} | Updated {time} |
| `arrivals.updated.stale` | ອັບເດດ {time} · ຂໍ້ມູນອາດຊ້າ | Updated {time} · may be delayed |
| `arrivals.offline.banner` | ບໍ່ມີສັນຍານ — ສະແດງເວລາຕາມຕາຕະລາງ | No signal — showing schedule times |
| `arrivals.error.load.title` | ໂຫຼດເວລາລົດບໍ່ໄດ້ | Arrivals could not load |
| `arrivals.error.load.body` | ກວດເບິ່ງອິນເຕີເນັດ ແລ້ວລອງໃໝ່ | Check your connection and try again |
| `arrivals.service.closed.title` | ຕອນນີ້ບໍ່ມີລົດແລ່ນ | No buses running now |
| `arrivals.service.closed.body` | ເລີ່ມໃຫ້ບໍລິການ {time} | Service starts at {time} |
| `arrivals.stop.noRoute` | ຕອນນີ້ບໍ່ມີສາຍ BRT ຜ່ານປ້າຍນີ້ | No BRT route serves this stop at the moment |
| `arrivals.stop.notFound.title` | ບໍ່ພົບປ້າຍນີ້ | Stop not found |
| `arrivals.stop.notFound.body` | ລິ້ງນີ້ອາດຜິດ ຫຼື ປ້າຍຖືກຍ້າຍແລ້ວ | This link may be wrong, or the stop has moved |
| `arrivals.route.notFound.title` | ບໍ່ພົບສາຍນີ້ | Route not found |
| `arrivals.route.notFound.body` | ລິ້ງນີ້ອາດຜິດ ລອງເລືອກປ້າຍຈາກລາຍການ | This link may be wrong. Pick a stop from the list |
| `arrivals.stop.seeAll` | ເບິ່ງປ້າຍທັງໝົດ | See all stops |
| `arrivals.stop.save` | ບັນທຶກປ້າຍ | Save stop |
| `arrivals.stop.saved` | ບັນທຶກແລ້ວ | Saved |
| `arrivals.alert.label` | ປະກາດ | Notice |
| `arrivals.route.tab.diagram` | ແຜນຜັງ | Diagram |
| `arrivals.route.tab.map` | ແຜນທີ່ | Map |
| `arrivals.route.switchDirection` | ປ່ຽນທິດ | Switch direction |
| `arrivals.install.title` | ເພີ່ມໃສ່ໜ້າຈໍຫຼັກ | Add to home screen |
| `arrivals.install.body` | ເປີດໄດ້ໄວຂຶ້ນ ແລະ ໃຊ້ໄດ້ເຖິງບໍ່ມີເນັດ | Opens faster and works without internet |
| `arrivals.install.action` | ຕິດຕັ້ງ | Install |
| `arrivals.desktop.empty.body` | ເລືອກປ້າຍຈາກລາຍການ ຫຼື ຊອກຫາປ້າຍໃກ້ທ່ານ | Pick a stop from the list or find stops near you |
| `arrivals.whereTo.placeholder` | ໄປໃສ? ຄົ້ນຫາປ້າຍປາຍທາງ | Where to? Search a destination stop |
| `arrivals.map.hint.title` | ແຕະປ້າຍເທິງແຜນທີ່ ເພື່ອເບິ່ງເວລາລົດ | Tap a stop on the map to see bus times |
| `arrivals.map.hint.body` | ຫຼື ໃຫ້ພວກເຮົາຊອກຫາປ້າຍທີ່ໃກ້ທ່ານທີ່ສຸດ | Or let us find the stop closest to you |
| `arrivals.map.legend` | ສີບອກທີ່ມາຂອງເວລາ | Colours show where times come from |
| `arrivals.map.myLocation` | ຕຳແໜ່ງຂອງຂ້ອຍ | My location |
| `arrivals.map.allLines` | ເບິ່ງແຜນທີ່ສາຍທັງໝົດ | View all lines |
| `arrivals.chip.every` | ທຸກໆ ~{n} ນາທີ | every ~{n} min |
| `arrivals.walk` | ຍ່າງ ~{min} ນາທີ · {m} ມ. | ~{min} min walk · {m} m |
| `arrivals.sheet.more` | ເບິ່ງເວລາທັງໝົດ | See all times |
| `arrivals.vehicle.age` | ຂໍ້ມູນຈາກຜູ້ໂດຍສານ {s} ວິນາທີກ່ອນ | From riders {s} s ago |
| `arrivals.vehicle.nextStops` | ປ້າຍຕໍ່ໄປຂອງລົດຄັນນີ້ | Next stops of this bus |
| `arrivals.trip.from` | ຈາກ | From |
| `arrivals.trip.fromNearest` | ປ້າຍໃກ້ຂ້ອຍ · {stop} | Stop near me · {stop} |
| `arrivals.trip.change` | ປ່ຽນ | Change |
| `arrivals.trip.total` | ລວມ ~{min} ນາທີ | About {min} min in total |
| `arrivals.trip.step.walk` | ຍ່າງໄປປ້າຍ {stop} | Walk to {stop} |
| `arrivals.trip.step.board` | ຂຶ້ນລົດ {route} ທີ່ມີປ້າຍໜ້າລົດ “{headsign}” | Board {route} showing “{headsign}” |
| `arrivals.trip.step.alight` | ລົງທີ່ {stop} | Get off at {stop} |
| `arrivals.trip.ride` | {n} ປ້າຍ · ~{min} ນາທີ | {n} stops · ~{min} min |
| `arrivals.trip.destinations` | ປ້າຍປາຍທາງ | Destination stops |
| `arrivals.trip.noDirect.title` | ບໍ່ມີລົດ BRT ສາຍດຽວໄປເຖິງ {stop} | No single BRT line goes to {stop} |
| `arrivals.trip.noDirect.body` | ແອັບຍັງບໍ່ແນະນຳການປ່ຽນສາຍ. ເບິ່ງແຜນທີ່ສາຍທັງໝົດເພື່ອວາງແຜນເອງ. | The app does not plan transfers yet. Check the line map to plan your trip. |
| `arrivals.route.view` | ເບິ່ງແຜນຜັງ ແລະ ແຜນທີ່ | View diagram and map |

## Accessibility notes
- **Map (v2):**
  - The map is never the only way in. "See all stops" opens the list, and every stop and bus on the map is
    also reachable as a list item. Labels and markers are buttons with names, e.g. "Nong Bone stop, next
    bus 3 to 5 minutes, live".
  - Bus markers move without animation when reduced motion is on.
  - The sheet's drag handle also works with tap and keyboard (Enter cycles peek, half and full).
- **Touch targets:** buttons 52 px high, list rows ≥ 56 px, the back button has a 48 × 48 hit area, tabs and
  the direction toggle 48 px. The language switch segments are drawn 28 px high but need a 48 px hit area
  in code.
- **Badges:** each one combines colour, an icon and a word (ARR-REQ-04/AC-4). Screen readers read the word.
  The icon is decorative (`aria-hidden`).
- **Arrival rows:** each row is read as one sentence, e.g. "To Talat Sao, 6 to 9 minutes, recent report".
  The range dash is spoken as "to".
- **Live updates:** the arrivals list is a polite live region (`aria-live="polite"`), and only changed
  minutes are announced. Banners (offline, alert) use `role="status"`.
- **Focus:** after navigation, focus goes to the page title (stop name or route name). When a sheet opens
  (location reason, alert, stop picker), focus moves into it and stays there. Esc or "Close" returns focus to
  the control that opened it.
- **Keyboard order:** top bar (back, language) → banners → content top to bottom → bottom actions.
- **Icon-only controls:** they have labels, for example back = `arrivals.common.back` and the search clear
  button = "Clear".
- **Text size:** layouts use auto layout with wrapping text. Lao must fit at 200 % text size, and long names
  wrap instead of truncating (ARR NFR).
- **Contrast:** WCAG AA, see the tokens table above. Colour is never the only signal (badges, stale pill with
  an icon and a word).
- **Motion:** no animation is needed. If the code adds any, it respects `prefers-reduced-motion`.

## Changelog
- 2026-12-11 — Draft created from FigCraft design (23 frames); In Review
- 2026-12-11 — Clickable prototype (15 flows), desktop split-view layout (6 frames), "Stop / saved" frame; frame ids renumbered
- 2026-12-11 — v2 map-first proposal: 9 mobile + 2 desktop frames, 5 flows, "Where to?" direct-line finder, new copy keys
- 2026-12-11 — G1 answers applied: schedule note once per card, "My stops" chips, "~" walking time, file moved to `design/`; Approved at G1 (PR #1)
- 2026-12-11 — G2: page files filled (ADR-0004); `arrivals.route.notFound.*` copy keys added (api-mapping.md); back to In Review
- 2026-12-11 — Approved at G2 (PR #2)


