# Unlock Paradise mobile performance audit

20–21 December 2026 · Android API 36 emulator · staging · TestFlight build 11

## Findings

- The revised Android loader served all 14 previously visited public renditions from disk after two force-stops. Public feed covers took a median **340 ms** from load start to display, down from **819 ms**. Private images remain in memory and transfer again after process death.
- Expired URLs and missing cover records caused different failures in Rivers. The delayed swipe replay passed after the changes. The content team still needs to link photos to 36 published destinations.
- Scrolling still drops frames on AC. In the signed APK the four-pass late-frame rate was **29.3%** near emulator boot and **10.5%** in a later run. See the [Android and iPhone checklist](./PHONE-CHECKLIST.md) before assessing phone performance.
- The web API already runs in Mumbai. The current iOS OTA matches TestFlight 0.1.0 (11). The carousel fix is in the new local Android APK and mobile source. Neither a new iOS OTA nor a public APK has been published as part of this audit.
- Verification included 100 mobile tests, 164 web integration tests, lint and type checks in both repositories, and the app's backend and discovery checks. The temporary instrumentation was removed. The signed release has no benchmark markers in its native code or JS bundle.

## What the measurements cover

The Android emulator ran at 1080 × 2400, 420 dpi, 60 Hz, with 2 GB of RAM. The screen flow was Map → Puerto Princesa City → Beaches → B.M Beach → full-screen gallery. The app retained its signed-in test account. The image measurements used a local release-mode diagnostic build. The separate Android frame checks used the signed carousel APK with no diagnostic hooks.

I gave Glide a fresh 250 MiB disk directory for the test. Force-stop killed the process and its memory cache between passes. The same disk directory survived each restart. This tested an empty **image** cache and preserved other app state, including the catalog. The first run therefore differs from a clean install.

The diagnostic build matched an image request to its on-screen event using a temporary identifier without the signing token. Glide provided the load source and an OkHttp network interceptor counted actual image requests, including redirect hops. Catalog requests and requests for short-lived access URLs are separate. Timings from the app's tap handler through Expo Image's `onDisplay` include the data, UI and callback delays after that handler. A physical screen refresh may follow the display callback.

## Image benchmark on Android

**Across the two forced restarts, the median time from image load start to display fell from 818.5 ms to 339.5 ms for public beach covers.** Each pair of runs sampled the same five public covers per launch. The separate time from a tap to the first cover was more variable. An image cache hit still requires decoding, layout and a frame to present the result.

### Image load start to display

I matched Expo Image's `onLoadStart` with `onDisplay` for the same rendition. Durations include work queued by the native loader and the JS callback. Each row pools two restarts per build. For an even sample size the median averages the middle pair.

| Image group | Displays per build | Before, median ms | After, median ms | After, range ms |
| --- | ---: | ---: | ---: | ---: |
| Public destination covers in the feed | 10 | 818.5 | 339.5 | 136–493 |
| Public B.M Beach detail photo | 2 | 993 | 149 | 131–167 |
| Same public photo in full screen | 2 | 729.5 | 527.5 | 191–864 |
| Area category images | 16 | 479.5 | 685.5 | 140–1,293 |
| Protected images across these screens | 8 | 1,247 | 1,401.5 | 478–3,182 |

### Tap to display

Each cell is a separate measurement in milliseconds. The two rightmost columns use B.M Beach's first image, even if an adjacent slide finished earlier. “First feed event” counts the first prepared image in the mounted list, which may be outside the visible viewport. Timings exclude deliberate pauses between gestures.

| Run | First category | All 8 categories | First feed event | B.M Beach card | Detail | Full screen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before, empty test cache | 1,829 | 2,280 | 1,530 | 1,530 | 2,297 | 1,008 |
| Before, restart 1 | 1,244 | 1,649 | 1,098 | 1,702 | 1,600 | 741 |
| Before, restart 2 | 1,217 | 1,630 | 787 | 787 | 1,903 | 805 |
| After, first visit | 1,284 | 1,702 | 811 | 811 | 3,120 | 605 |
| After, restart 1 | 2,252 | 2,653 | 1,474 | 1,612 | 885 | 988 |
| After, restart 2 | 2,596 | 3,083 | 1,155 | 1,263 | 917 | 249 |

Both builds used the same cache directory. At the first visit on the revised build the eight category images were already cached, while the six direct public renditions were cold. Background prefetch ran normally. These are small emulator samples. The slow first detail image, category variation and private loads remain reasons to run the phone checks.

### Persistence and actual network traffic

I force-stopped `ph.unlockparadise.mobile` and verified distinct Android process IDs for each launch (12437 → 12728 → 12960 before, 13925 → 14203 → 14437 after). The trace counted network exchanges throughout each process, including prefetch. Repeated HTTP 200 responses counted as additional requests.

| Same images in every pass | Before first / restart 1 / restart 2 | After first / restart 1 / restart 2 |
| --- | ---: | ---: |
| 8 category images | 16 / 0 / 0 | 0 / 0 / 0 |
| 6 public destination renditions | 10 / 10 / 10 | 6 / 0 / 0 |
| 3 private destination renditions | 4 / 4 / 4 | 4 / 4 / 4 |

The initial 16 exchanges were eight redirects and eight successful image responses. On both revised restarts Glide identified all **14 distinct public images** as `DATA_DISK_CACHE` and the network interceptor saw zero image requests for those IDs. The same B.M Beach image also came from disk when expanded. The three signed files remained memory-only. One was loaded at two display sizes, for four remote transfers total per process. The trace also logged three batch URL lookups per pass and one unrelated image request. None were counted as public image transfers. The test covers Glide's app disk cache and does not guarantee retention after OS eviction or app data deletion.

## Carousel failures

I switched from Puerto Princesa City beaches to rivers on the signed-in emulator and tracked two different cases.

- **Unlinked photos.** Montible Bridge and Montible Bridge II had no linked images. The app invented a preview ID for each member listing and retried the resulting 404s. It now requests a preview only when the catalog provides a preview ID or a ready cover. Both cards showed an intentional empty-photo state without preview requests. I did not substitute another place's image.
- **Expired private URLs.** At Marbella River I swiped through photos 2, 3 and 4, waited longer than the 60-second signing lifetime and continued. The previous build sent three expired requests that returned HTTP 400 before recovery. The revised build budgets 45 seconds from request start and refreshes the batch on the next page change. The new signing call came 72.7 seconds after the first. Slides 5–7 loaded with six HTTP 200 responses, one memory hit and no expired request. Navigation and adjacent slide preloads account for the multiple requests.
- **Recovery.** Only validated public destination files can use the persistent cache. Signed links and limited private previews stay in memory. A missing private redirect is retried. During renewal the view can retain the last successfully displayed image for that same account and media ID. If recovery fails, a card offers a retry.

I repeated the Beaches → Rivers sequence on the final signed APK with diagnostics removed. I captured slides 2, 3 and 4, paused for at least 75 seconds, then captured slides 5, 6 and 7. Each page advanced without a visible failure or retry prompt. The app stayed in the same process with zero React Native or Android runtime errors in the sampled log.

The shared carousel implementation also serves other categories. This replay covers the two named categories. It cannot establish that every object in storage exists or that every device will behave identically.

## Scrolling and JavaScript

I performed four swipes per pass on the Puerto Princesa City beach feed. Android input moved from y=1960 to 805 over 585 ms, with a 720 ms pause between gestures. Reverse passes used y=850 to 2005. Android's frame and slow-operation counts come from `dumpsys gfxinfo` after a reset for each pass. They can overlap. The diagnostic run recorded card commits, UI events, Glide decodes and a 50 ms JavaScript timer. The laptop was connected to AC, with the build stopped.

| Diagnostic pass | Late frames | p50 / p95 frame (ms) | Slow UI / bitmap upload / draw | New cards / repeat commits | JS interval p95 / max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Forward | 76 / 194 | 36 / 77 | 57 / 10 / 73 | 4 / 5 | 103 / 133 |
| Back | 26 / 246 | 29 / 44 | 12 / 0 / 23 | 0 / 0 | 77 / 83 |
| Forward again | 56 / 223 | 29 / 57 | 37 / 2 / 52 | 5 / 5 | 85 / 129 |
| Back again | 26 / 253 | 27 / 48 | 14 / 1 / 22 | 0 / 0 | 75 / 85 |

- **Decoding.** On the first forward pass, Glide decoded four 1080 × 1080 photos on source workers in 51, 52, 73 and 79 ms (rounded). The second forward pass served four of five photos from memory and decoded one more in 38 ms. Neither return pass decoded images. Worker times include scheduling, and they cannot be added together to estimate main-thread blocking.
- **Virtualization.** The vertical list renders three initially, up to three per batch, in a five-viewport window. The horizontal list starts with one item and keeps a three-viewport window. The feed settled at five mounted cards and peaked at ten of forty. Returning unmounted four and then five cards. The app did not mount the whole catalog.
- **Re-renders.** A post-commit effect on each PlaceCard counted nine and ten commits in the forward passes, including four and five new mounts. Neither return pass committed cards. The counts cover the cards themselves, not every child or native view.
- **JavaScript.** The nominal 50 ms timer actually ran at a median 67 ms when idle and p95 of 70 ms in the last four quiet samples. Seven intervals over 100 ms accompanied the first forward scroll and one the second. Neither reverse run had an interval over 100 ms. This is an event-loop delay proxy and cannot identify an individual slow function.
- **Remaining work.** Loading new cards adds image and JS work. The return path still missed frames with no new photo transfers, no decodes and no card commits. Slow UI and draw counts point to further render work or emulator contention. Prioritize a physical-device trace of the map under the sheet, offscreen compositing and card layout before changing image resolution or increasing list windows.

### Revised diagnostic build

I repeated the four passes after the carousel fix on AC. The first forward pass was an outlier and remains in the results.

| Pass | Late frames | p50 / p95 frame (ms) | Slow UI / bitmap upload / draw | New cards / repeat commits | JS interval p95 / max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Forward | 54 / 61 | 109 / 250 | 52 / 20 / 53 | 3 / 4 | 193 / 496 |
| Back | 29 / 257 | 28 / 46 | 21 / 1 / 28 | 0 / 0 | 78 / 88 |
| Forward again | 48 / 240 | 29 / 69 | 34 / 2 / 46 | 5 / 5 | 85 / 126 |
| Back again | 29 / 266 | 27 / 44 | 19 / 0 / 27 | 0 / 0 | 76 / 84 |

During the first pass, three large decodes took 176–398 ms and the JS timer recorded 24 intervals above 100 ms. On the second forward pass, three photos came from memory, two more decoded in 52–89 ms and one JS interval exceeded 100 ms. The same ten-card maximum and zero card commits on both returns held. This variation rules out a blanket smoothness claim.

### Signed APK on the charger

Windows reported AC before and after every pass. The original diagnostic run and both final signed runs used the same 2 GB Android emulator. The signed runs started after the emulator was restarted. I stopped and reopened the app at the start of each run. I reset the per-app graphics counters before each group of four gestures. Android Settings gives a rough reference for host load. Its layout and work differ from the destination feed.

| Run | Pass | Late frames | Late % | p50 / p95 frame (ms) | Slow UI / bitmap upload / draw |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | Forward | 68 / 125 | 54.40% | 44 / 117 | 58 / 17 / 64 |
| 1 | Back | 74 / 180 | 41.11% | 36 / 105 | 62 / 15 / 72 |
| 1 | Forward again | 61 / 221 | 27.60% | 34 / 61 | 45 / 2 / 58 |
| 1 | Back again | 27 / 258 | 10.47% | 27 / 46 | 12 / 1 / 24 |
| 1 | Android Settings | 19 / 227 | 8.37% | 26 / 40 | 7 / 0 / 18 |
| 2 | Forward | 47 / 241 | 19.50% | 29 / 53 | 28 / 4 / 42 |
| 2 | Back | 17 / 271 | 6.27% | 27 / 40 | 7 / 0 / 17 |
| 2 | Forward again | 24 / 264 | 9.09% | 29 / 48 | 13 / 1 / 21 |
| 2 | Back again | 21 / 266 | 7.89% | 27 / 40 | 11 / 0 / 18 |
| 2 | Android Settings | 10 / 229 | 4.37% | 23 / 32 | 1 / 0 / 9 |

Late frames persisted on AC. A lower count in a later pass can also reflect warm caches and changing host load. The earlier sample did not record power for every pass and I did not run an unplugged comparison on the final APK. These data cannot isolate a battery effect or predict frame rates on a physical phone.

The Android launcher reported a timeout on the first activity launch immediately after boot. The app continued to the map with all seven areas and the existing session. Subsequent force-stop starts reported 9.83 and 4.29 seconds in Android's `am start -W`. These numbers are activity startup times. They are separate from first-photo timings and do not measure the time until the map is fully interactive.

Across the four passes per run, the uninstrumented app recorded 230 late frames of 784 in run 1 (29.3%) and 109 of 1,042 in run 2 (10.5%). The useful comparison is on the same hardware with repeatable steps. A phone check remains open.

## Release checks

### Android

The verified signed APK is `ph.unlockparadise.mobile` version **0.1.0**, code **16**. I inspected the manifest with `aapt dump badging` and verified the v2 and v3 signatures with `apksigner verify --verbose --print-certs`. Beta 12, the public beta 16, the managed-areas QA build, the previous performance build and this APK have the same signer. The staging Digital Asset Links entry also matches it.

| SHA-256 | Value |
| --- | --- |
| Signing certificate | `5da0537f7e845833176020af9ef72ee417de51f0dbeb15d0a28cdaa3fdd53be8` |
| Signed carousel APK | `6adf852ff19168da14c239d07559fd4320d68d65c141a9e3b18ee98f3bed7c0e` |
| Previous performance APK | `72dbd8b82a6cf1f11a6df0401c2669444615b9b43ef6579399baa675f6fed326` |

The same-code install with `adb install -r` kept the test session. The emulator's installed base APK matched the signed file byte for byte. Code 16 is already in use. Reserve a higher unused code (at least 17) for the next store upload. This check covers the tested APK signing lineage. It does not establish compatibility with a build re-signed by a different store key.

### iOS

I checked the actual IPA from EAS build `fbf181ed-bc50-4166-a6e4-660f8e187c2c`. Its Info.plist identifies `ph.unlockparadise.ios` **0.1.0 (11)**. Expo.plist enables updates on `testflight` for the expected project. The embedded `EXUpdates.bundle/fingerprint` matches the [iOS update](https://expo.dev/accounts/ayerx/projects/unlock-paradise-mobile/updates/45922b71-c6b8-48c5-97c7-a50cc4300178).

| Item | Verified value |
| --- | --- |
| Runtime | `5042353f6ebb04fbff006ab8f3e3fa1e873dd618` |
| Update ID | `01a293a8-4981-7b77-b783-8e2ade22709c` |
| Group | `45922b71-c6b8-48c5-97c7-a50cc4300178` |

This check covers the previously published OTA. The new carousel patch has not been published to TestFlight. Expo returned HTTP 200 with this update ID for the IPA's channel, runtime and iOS platform. This establishes compatibility for build 11. No physical iPhone was connected to confirm its installed build, active bundle or actual receipt of this update.

## Staging API, measured separately

Vercel deployment metadata showed the December 17 deployment `dpl_6TBUadNPh5C9nE4XF8G3JdvGMeh8` in Northern Virginia (`iad1`). The December 20 staging deployment `dpl_BonRadEKBH36Ske3tzwaKU8JpCKk` was already running in Mumbai (`bom1`). The web configuration pins functions to Mumbai. All eight live responses in this recheck returned HTTP 200 with `x-vercel-id` beginning `hkg1::bom1`. The edge was Hong Kong and the function ran in Mumbai. No further move was necessary. See [Vercel regions](https://vercel.com/docs/regions).

The following are full HTTP response times in milliseconds measured with curl from the Windows host. The listing query used `area=puerto-princesa&category=beaches&limit=100`. The earlier samples are historical and are not controlled comparisons of identical deployments. The results include neither decoding nor mobile rendering.

| Endpoint | Earlier sample | First recheck | Three repeats | Repeat median |
| --- | ---: | ---: | --- | ---: |
| Map catalog | 1,680 | 765 | 387, 373, 392 | 387 |
| 40 beach listings | 1,330 | 702 | 532, 516, 493 | 516 |

The prior staging audit found 3,456 destination originals and 10,066 optimized variants in Supabase. It also identified 36 published listings without a linked photo after excluding a fixture. Those need content review. Caching cannot supply an absent source image.
