# Unlock Paradise physical phone checklist

Use the [mobile audit](./MOBILE-PERFORMANCE-AUDIT.md) as the baseline. The carousel replay requires an app containing the new fix. The previously published iOS update predates it.

Run this on at least one Android phone and one iPhone. Record device, OS, build, update ID if visible, screen refresh rate, battery saver, thermal state, network and account tier. Test once on Wi-Fi and once on mobile data. Keep test accounts separate from customer accounts. Exclude passwords, tokens and private URLs from traces.

## Android

- [ ] Install the signed APK over the previous beta with the same application ID. Use `adb install -r` on a test device when the version code is unchanged. Verify the app opens and keeps the signed-in account, itinerary and Bucketlist.
- [ ] Confirm the installed package, version and signer. Compare the pulled base APK with `apksigner verify --print-certs`. A mismatch or a required uninstall fails this check.
- [ ] On a separate clean test profile, run the image sequence below. Use Settings → Apps → Unlock Paradise → Force stop or `adb shell am force-stop ph.unlockparadise.mobile`. Verify the process exited. Reopen from the icon.
- [ ] Use Perfetto FrameTimeline or reset `adb shell dumpsys gfxinfo ph.unlockparadise.mobile reset` before each feed pass and collect `dumpsys gfxinfo ph.unlockparadise.mobile framestats` after it. Compare with a pass on a warm feed and watch for slow uploads and missed frames.
- [ ] Tap an HTTPS place link from Messages. Check it opens in the app. Also check browser fallback on a device without the app.

## iPhone

- [ ] Confirm the installed version and build in TestFlight. On build 11, launch online, allow the update to download, swipe the app away in the app switcher, reopen and check the active update in diagnostic logs. Record any rollback or unexpected bundle.
- [ ] Run the same image sequence on the same account tier. Use the app switcher to terminate the process between runs. Keep the installation and cache intact.
- [ ] Use Instruments on a matching profileable Release build for Animation Hitches, Time Profiler and Network. Check main-thread decoding, memory growth, repeat asset transfers and any long blank cards. Recheck the visible behavior in TestFlight.
- [ ] Tap free and Explorer+ HTTPS links from Messages or Notes. Confirm free content opens for guests and paid content respects account access. Verify the domain association on a fresh installation too.

## Same sequence on both phones

1. **First visit.** From Map, tap Puerto Princesa City → Beaches. Time tap to first real category photo, first beach cover and first gallery photo. Count placeholders separately. Open B.M Beach, expand the gallery and swipe forward and back.
2. **Carousel.** Switch Beaches → Rivers. Swipe Marbella River through photos 2, 3 and 4. Wait 75 seconds, then continue to 7. Confirm the correct photos appear, try fast reverse swipes and check two other categories. Check the empty state on Montible Bridge until photos are linked.
3. **Repeat visit.** Force-close and relaunch twice. Visit the same images in the same order. Match each public asset by rendition and record disk hits, redirects, response codes and bytes. Count signing calls and protected photos separately. Use image-loader logs or authorized test network traces. A faster second load alone does not prove a cache hit.
4. **Scrolling.** With 40 results, swipe four times down, four back, then forward again. Record frame time p50/p95, missed frames at the device's actual refresh rate, and any white gaps, accidental taps or stalls. Repeat three times without screen recording or profiling to check for measurement overhead.
5. **Recovery.** Switch Wi-Fi to cellular, background and resume, then go offline briefly in the gallery and reconnect. Try another photo and a new destination. Check recovery without a forced restart, a repeated login or a stuck account check.
6. **Access changes.** Sign out of the test member account and re-enter as a guest. Confirm no protected originals remain visible. Sign in with a different tier, then check that previews and allowed images load correctly.
7. **Record outcomes.** Capture first and repeated timings separately, any failed photo ID, any reproducible jank and the time of each occurrence. Recheck degraded behavior with a known-good photo and compare against the previous release on the same phone.
