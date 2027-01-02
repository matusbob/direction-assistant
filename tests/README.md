# Tests of the web app

Browser tests (Playwright with Chromium) of `smerasistentv3.html`. The map services are replaced by real answers
recorded with `record_fixtures.sh` (`fixtures/`: Valhalla routes Lesná 6 → G. Bethlena 30 and Čerešňová 11 → Lesná 6 in Nové Zámky and
Nedbalova → Hodžovo námestie in Bratislava, in Slovak and English, each kind of route, and what the router knows about each path), so the tests don't depend on the internet. GPS and compass are simulated.

- `test_plan_routes.js` - planned walking routes: all three kinds listed (and "same route as"), a kind that failed,
  saving a route to Saved routes, notes on its points, navigating it there and back, a recorded route back,
  and the screen reader moved to (and following) the current point. `node tests/test_plan_routes.js [R4]` runs one test.
- `test_v45.js` - version 45: the six kinds of route in Bratislava (traffic lights, a gate, bollards; and an answer
  without node data), distance at each point, walking direction and a missed point when off the route, turn confirmation
  on/off, distance every 5 s, Recalculate the route (planned, failed, recorded), which saved point you're at and the
  nearest stairs/entrance/platform, and the new settings.
- `test_v46.js` - version 46: the countdown before each point ("10 m", "5 m", "now") walked at 1 m/s: where each cue
  comes, other choices of distances, "now" 3 m before, GPS passing beside the point, the setting off (as before),
  a planned route, and the settings. (The older suites run with the countdown off, to keep testing what they test.)
- `test_v47.js` - version 47: marking a crossing (compass direction while walking across, GPS length, too-short
  ends), crossing it there and back, starting far away, What's nearby, and the crossings of a planned route.
- `test_crossing_safety.js` - crossing safety, each situation with the voice on and off: pointing right at once,
  walking straight with compass noise (no warning), turning guidance, a small drift over the limit said and vibrated
  within 0.5 s, under the limit silent, a second drift right after coming back, a lasting drift repeated every 2 s,
  change of side, a big drift, obstacle mode not delaying, "direction right" every 3 m, and the start-of-route advice.
- `test_compass.js` - how the compass is read with Start / Stop, with iPhone-like compass events, voice on and off:
  a compass that starts 3 s late, no compass at all, an old direction from the last run, the compass stopping and
  coming back, back from a locked screen, the direction as an average of noisy readings, an uncalibrated compass,
  holding the phone differently, Set Direction without fresh readings, the plain case, a new drift 1 s after coming
  back, and a lasting drift repeated every 3 s while under the limit stays silent.
- `test_swing.js` - "Ignore the hand swinging", voice on and off: off by default (a swinging hand warned about, as
  before); with 0.5 / 1 / 2 s, swinging at several speeds up to 30 degrees is never a drift, a real drift is said after
  the chosen time, also while the hand still swings a little; on crossings only with "Also on crossings"; settings.
- `test_v49.js` - version 49: the distance of each short piece in joined instructions (off by default: as before;
  on: in the list, during navigation and said aloud; English; remembered).
- `test_v50.js` - version 50: the intersection at a crossing (on, off, default off, street service unreachable),
  your marked crossing used on a recorded route (and one beside the route not used; setting off), reporting to
  OpenStreetMap (what is sent, not confirmed, prompt cancelled, empty "another mistake", sending failed), settings.
- `test_android.js` - version 51: the web app inside the Android app, with a stand-in for the app's bridge: the straight
  line started in the app's service with the web settings, its status and messages, Set direction, Stop (also from the
  notification), reopening while it guides, locking the phone, voice, vibration, GPX saving, Back, the screen kept on
  for routes with the app 1.2; with the app 1.3 (A6) route navigation guided by the app's GPS and compass, beeps
  through the app, Stop in the notification, location refused; and in a browser (no bridge) nothing changes.
- `test_v53.js` - version 53: off the route and at the destination (another way home), a route that comes back the
  same way not cut short, recalculated by itself (own route, planned route; setting off and remembered), tapping a point
  of the route list asks first.
- `test_v54.js` - version 54: naming a recorded route by its streets (the names offered, saved with its streets, your
  own name filled in, closing the list, no internet, setting off), the point labels unchanged; another way towards the
  destination (no warning, "going another way"), away from it (warning, long vibrations), the turn vibrations left and
  right at 10 m, 5 m and now, setting off.
- `test_v55.js` - version 55: stations and places with a made-up station (three tracks, a side and an island platform,
  stairs, a lift): a new place, filled in from the map, your own point with a note, where am I here, notes on tracks,
  the train stopping on each track in both directions and which side to get off (the track announced, a guess from GPS,
  unsure between two tracks) with the platform's number, your own side by the compass, no direction of travel, export
  and import, deleting; the shared stations and routes (downloaded, replaced, no internet, nothing yet), a route shared
  as a file with its notes and imported again.
- `test_v56.js` - version 56: a station of the map near you made a place (and not offered again), none nearby, a
- `test_v57.js` - version 57, on the real route Čerešňová 11 -> Lesná 6 (fixtures `cer_*`): plan a route to a saved point, the shortest first, a short jog as one instruction (with and without the piece's distance), the whole walk with the length, time and side at the start and what comes next at each point, both settings off and remembered, "Turn around" when walking the opposite way, "you turned right" only after walking the new way, back along a planned route to where it started or to your saved point there, walking on the sidewalk 5 m beside a route line in the middle of the street without drift warnings (and with the setting off as before), the distance to the next instruction at the top and at the current point updated with every fix (off: as before).
- `test_v58.js` - version 58: a platform numbered with `loc_ref` ("Ste na nástupišti 3."), a platform without a number named by your own platform point, your own point before the map's in "Ste pri", a search result made of several names with the searched one first (also without accents), the record of the last navigation (route, fixes, compass, what was said; downloaded as a file; only the last 3; off: none; a recalculated route goes on in the same record), the Settings button that shows or hides the settings (hidden at first, remembered), planning with an imprecise position (60 m) says so first, a precise one (5 m) doesn't, planning waits for a precise fix and plans from it, and not from a position of a few seconds ago, your own number for the platform you stand on (kept when filled in from the map again), the stairs on this platform and the other numbered platforms in where am I, the arrivals and departures page of the station on meskanievlakov.info by its name (or the list of stations), a newer published version loaded by itself once (served over http, the language of the phone at first, data kept), the headings (Navigation, Settings and its parts). The other suites seed `settingsOpen: true`.
- `test_v59.js` - version 59: walking 15 m west and 12 m east of a planned route's line past its silent way points, the distance to the next instruction only goes down, steadily, and the distances said too (fails on v58: 108, 108, 109, then 89); the voice off at first and remembered once turned on, the page's language (lang) for the screen reader; Saved routes and What's nearby during a navigation, another destination asking to end the current one first; a place saved from the search under My places, without a date; the first start asks once about the app's own voice (OK: on, Cancel: off, remembered, not asked again); meters at first, degrees remembered once chosen. The other suites seed `unit: 'degrees'` (the old default). The other suites seed `voiceMode: 'drift'` (the old default).
- `test_v60.js` - version 60: walking past the destination 15 m beside it, with and without the countdown: "Blížite sa k cieľu" once and "Minuli ste cieľ ... je vľavo vzadu" once, not also "Nie ste na trase". The corner wording and "Cieľ je vľavo, asi 15 m od chodníka" are checked in `test_v57.js` W1-W3.
- `test_v61.js` - version 61: the sound beacon (high in the middle facing the point, from the left/right by side, deep behind, faster within 20 m, off by default, on during a navigation), Explore intersections (the nearest one said at once with its ways out clockwise from ahead and the crossing with lights; a sidewalk line and a driveway are not intersections; again after turning; no data), a route point's options (your note said there and kept in the saved route, go to the point, places around it) and your own platform point 9 m off the platform (kind Nástupište or Iné) naming it. `test_v53.js` Q5 now checks that tapping a point opens its options and does not change the target.
- `test_v62.js` - versions 62 and 63: a note is always said at its point; also a chosen distance before it when set ("Za 20 m: Roh. Odbočte pri bytovke." once, then at the point again): for one point by its options (no question after a new note) or Early in Edit route, or for every note by the setting (off by default); and a crossing that starts with a turn ("Odbočte vľavo a prejdite cez priechod pre chodcov cez ulicu S. H. Vajanského", with the `bet` fixtures: Lesná 6 -> G. Bethlena 32/30 as the router describes it in December 2026).
- `test_v64.js` - version 64: the first metres of a route ("Dobrý smer" every 5 m for 30 m; walking the wrong way "Pozor, vzďaľujete sa. Bod je vpredu" after 5 m, before the general off-route message; off), how much is left (thirds, halfway, "Do cieľa ešte 2 pokyny", "Toto je posledný pokyn pred cieľom"; off by default), "Potom už stále rovno až do cieľa" after the last turn and "Celá trasa je stále rovno" at the start, and the plan list (turns in each item, the cursor on the shortest or the kind chosen). `test_plan_routes.js` R1/R1b and `test_v45.js` P1 read the merged items.
- `test_v65.js` - version 65: the names given to points last (presets and your own) at the top of the name list (newest first; off: as before), and in Saved routes the places and routes used or saved most recently at the top of their part (off: the order saved). `test_regression.js` seeds both off.
- `test_v66.js` - version 66: connections by bus (a made-up Transitous answer: the list, the same bus from two sources once, the connection with its stops), the trip (at the stop already: boarding; the timetabled countdown "približne o 30 sekúnd"; the ride by GPS: 20/50/75/90/95 %, the next stops, "Pripravte sa vystúpiť" once, "Vystúpte"; Where am I on the trip; I got off: done), no connection / no answer, ending the trip.
- `test_v68.js`: my stop for a saved place (the stops around it, one per name), staying on a tram that turns at its last stop and goes on to my stop, connections to my stop itself when none gets there, extra time for changes, "prepare to get off" minutes before arriving, my own saved route for the walk from my stop.
- `test_v69.js`: the page's order and headings (the app heading with Start and Set Direction, Navigation with Saved routes and Right now, Quick actions in groups, Nearby, Settings), the status not a heading, every settings section a collapsible heading, remembered.
- `test_reader.js`: the text reader with a drawn page as the camera: guidance, pictures and text, upside down, the line count, taking the photo by itself, reading Slovak on the phone, a page in parts and cut-off first letters put together, Gemini (mocked), reading aloud, settings, English, offline after the first use. Serves the app folder on a local port.
- `compare_routers.py` - not a test: compares the walking routes of Valhalla, OSRM (foot) and BRouter on the author's real walks (`python3 tests/compare_routers.py [cer nz vaj stan rich saf]`).
  station by its name (address service, then the map, several to choose, none), the station building and its entrance
  from the map, where am I in the hall and on a platform, your link and the ŽSR train position opened.
- `record_fixtures.sh` - records the routing answers again (`bash tests/record_fixtures.sh`).
- `test_regression.js` - the same walks (recorded route there and back, planned route, straight-line walking with drifts)
  in the published version (`origin/main`) and in this one, in Slovak and English: announcements, speech and
  vibrations must be the same (intended changes are listed in the test). `OLD=file.html` compares against another file,
  `SCEN=planned,straight` runs only some of the walks.

Playwright is taken from `PLAYWRIGHT` (default `/opt/node22/lib/node_modules/playwright`), Chromium from `CHROMIUM`
(default `/opt/pw-browsers/chromium`).
