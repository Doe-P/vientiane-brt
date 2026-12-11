# Vientiane BRT Tracker — Domain glossary

PWA that shows Vientiane BRT passengers where buses are and when they arrive, from the timetable plus locations shared by riders (no on-bus GPS). This file names domain terms and the words to avoid.
Use these terms in code, docs and UI copy. Each entry says what a term **is**; how a flow behaves
lives in the feature docs under `docs/implementation/<feature>/` (linked per section).

Format: **Term** — definition. _Avoid_: words not to use for it.

Status: draft from the scope and technical spec in `docs/` (2026-12-11). No feature folders exist yet;
add the "Behaviour notes" link to each section when its feature folder is created.
UI copy is Lao (default) and English; the words in the Lao/English UI column are the plain words the UI
shows passengers. Code and docs use the term itself.

## Network and timetable

Behaviour notes: TODO — feature folder not created yet. Diagram: `docs/diagrams/06-database.erd.html`.

**BRT**:
The Vientiane Bus Rapid Transit service: electric buses in dedicated lanes, run by the operators. Only BRT
lines are in scope; ordinary city buses and feeder buses are not.
_Avoid_: bus (alone, when it could mean a city bus), metro

**Operator**:
A company that runs BRT buses (Vientiane Capital State Bus Enterprise, Phet Aloun). The project has no
data feed from them.
_Avoid_: agency (except inside GTFS files), owner

**Route**:
One BRT line as passengers know it (for example Line 1 Dongdok – Talat Sao). Has both directions.
_Avoid_: line in code (use route), path

**Direction**:
One of the two ways along a route, `0` or `1`, shown to passengers by its headsign.
_Avoid_: inbound / outbound, up / down

**Headsign**:
The destination text shown for a direction, for example "to Talat Sao".
_Avoid_: destination name, terminal name

**Pattern**:
One route in one direction: the ordered list of stops and the shape the bus drives. Every position,
ETA and segment time belongs to a pattern.
_Avoid_: trip, variant, route (when one direction is meant)

**Stop**:
A place where passengers board, with one coordinate per platform. Stops on opposite sides of the road
are separate stops.
_Avoid_: station (in code; the UI may say station), halt, platform

**Shape**:
The line geometry a pattern follows on the map (PostGIS LineString).
_Avoid_: polyline, track

**Distance along route (`dist_m`)**:
Metres from the start of a pattern's shape to a point on it. All positions are stored this way instead
of coordinates.
_Avoid_: offset, progress, km marker

**Segment**:
The part of a pattern between one stop and the next stop.
_Avoid_: leg, section, hop

**Segment time**:
How long buses take to drive a segment, stored as median and 90th percentile per hour band and day type,
learned nightly from pings.
_Avoid_: travel time (alone), duration

**Hour band** / **Day type**:
The hour of day and the kind of day (`weekday` / `weekend`) a segment time applies to.
_Avoid_: time slot, period

**Headway**:
The planned time between two buses of the same pattern during a time window (for example every 6 minutes
06:00–09:00). The timetable has headways only, no per-trip departure times.
_Avoid_: frequency in code (use headway), interval, schedule (when headway is meant)

**GTFS**:
The standard file format for the network and timetable. Imported by the admin; also published at
`/api/v1/gtfs.zip`. Never shown to passengers.
_Avoid_: feed (alone), timetable file

**Service hours**:
06:00–22:00, when BRT buses run and the BRT lanes are exclusive.
_Avoid_: opening hours, operating time

## Vehicles, positions and arrivals

Behaviour notes: docs/implementation/arrivals/README.md. Diagrams: `docs/diagrams/04-eta-pipeline.dataflow.html`, `05-vehicle-freshness.lifecycle.html`.

**Vehicle**:
A bus the system believes is on a pattern, inferred from riders or reports. Not linked to a real bus
number or plate.
_Avoid_: bus id, fleet unit, car

**Source**:
Where a vehicle's or arrival's data comes from: `live`, `report` or `schedule`. Shown to passengers as a
badge.
_Avoid_: confidence, accuracy, quality

**Live**:
Source of a vehicle with rider pings at most 60 s old. UI: "Live".
_Avoid_: real-time, GPS, tracked

**Report**:
Source of a vehicle placed by a passed-stop report, or live data 60–300 s old being projected forward.
UI: "Recent report".
_Avoid_: estimate (reserved for schedule), stale

**Schedule slot**:
A placeholder arrival filled from the headway when no live or report vehicle covers it. Never drawn on the
route map. UI: "Schedule — every ~X min".
_Avoid_: virtual bus, ghost bus, scheduled vehicle

**Arrival**:
One expected bus at a stop for one direction: an ETA range and a source. A stop shows the next three per
direction.
_Avoid_: departure, prediction (alone)

**ETA range**:
The earliest and latest expected arrival time (`eta_min_s`–`eta_max_s`), shown as minutes. Always a range,
never one exact time.
_Avoid_: exact time, countdown (except in ride mode)

**Map matching**:
Placing a ping on a pattern's shape to get its distance along route and whether it is on the route.
_Avoid_: snapping, geocoding

**On route**:
A ping that lies within the allowed distance of a pattern's shape.
_Avoid_: valid ping, inside

**Rider detection**:
Deciding that a ride session is on a moving BRT bus: enough on-route pings, moving forward, above the
walking speed limit.
_Avoid_: trip detection, boarding check

## Riders and reports

Behaviour notes: TODO — feature folder not created yet. Diagram: `docs/diagrams/03-ride-mode.sequence.html`.

**Passenger**:
Anyone using the app to check buses. No account, no login.
_Avoid_: user (in UI copy), customer, member

**Rider**:
A passenger in ride mode on a bus, sharing location.
_Avoid_: driver, tracker, volunteer

**Ride mode**:
The screen a passenger opens on the bus ("I'm on the bus"): next stop, countdown to their alighting stop,
and location sharing while it is open. UI: "On the bus" / "Travelling".
_Avoid_: tracking mode, trip mode, navigation

**Ride session**:
One ride mode use from start to end, with a random id that changes every trip. Ends when the rider taps
End or after 3 minutes off route.
_Avoid_: trip, journey (in code), user session

**Ping**:
One location sample sent during a ride session: time, coordinate, accuracy, speed. Raw pings are deleted
after 30 days.
_Avoid_: GPS point, location update, beacon

**Passed-stop report**:
A passenger tapping "The bus just passed this stop", with their position. Accepted only near the stop and
when it does not contradict live data.
_Avoid_: check-in, crowd report, vote

**Device hash**:
A daily-changing hash of a random local id, used only to rate-limit reports. Never stored with rides or
pings.
_Avoid_: device id, user id, fingerprint

**Alighting stop**:
The stop where a rider plans to get off, used for the countdown and the near-stop alert.
_Avoid_: destination, exit stop

## Admin

Behaviour notes: TODO — feature folder not created yet.

**Admin**:
The single person who manages the system through `/admin` with one password.
_Avoid_: operator (that is the bus company), moderator

**Alert**:
A service notice in Lao and English, for one route or all routes, with a start and end time (detour,
service stop).
_Avoid_: notification, push, announcement (in code)
