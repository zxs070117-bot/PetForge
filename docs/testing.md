# Verification · 0.2.0-alpha

**Completed on Linux:** 34 Node tests passed. The integrated UI harness executed the four actual scripts embedded in the generated HTML and used a native Canvas implementation for input and output. A separate Python/Pillow check opened the resulting images and ZIPs.

| Check | Observed result |
|---|---|
| Synthetic lamp, before/after | X span 20 → 0 px; lower-edge span 20 → 0 px. Each corrected idle frame equals the independently drawn pristine pose, byte for byte. |
| Non-destructive edits | Source remains unchanged. Manual nudge, undo, redo, branch truncation, clipping including alpha=1, stale plans, atomic imports and undo memory limit covered. |
| Automated alignment | Restricted to idle or waiting; ≤12 px per axis. Motion and gaze rows are not auto-aligned. |
| Entry point | Open, switch English/Chinese, sample playback, select frames, review and apply a plan, undo/redo, edit report, ZIP gate and sparse blank atlas exercised. |
| Import | A real PNG was decoded; six numbered individual poses were imported; occupied-row replacement and unsaved changes were guarded. Independent frame layout preserves horizontal travel when present. |
| Files exported | Native Canvas encoded original and edited PNGs. Python independently decoded both (1536×2288 RGBA), found exactly 6 changed cells, verified both ZIPs' CRCs and confirmed the packed pixel data equals the working PNG. |
| Demo | GIF has six positions at 250 ms each, looping. MP4 is H.264, 920×560, 144 frames at 24 fps, 6 s, no audio. Both panels read the same-index pose from the two exported PNG sheets with a fixed crop. This is not a browser screenshot. |

**Not verified here:** actual Chromium, Safari, Firefox, iOS file preview, Android download behavior, native client installation or screen-reader usability. A local Chromium binary was unavailable, the official browser download was blocked, and a separate local headless display could not start. The DOM/Canvas harness checks interactions and output, not CSS rendering. The interface includes a mobile-width layout and reduced-motion handling; those are implementation details, not device certification.

## Reproduce

Core requires only Node plus Python for the offline build. Optional development checks use additional packages; the distributed HTML does not.

```sh
node --test tests/*.test.js
python3 build.py
npm install --no-save @napi-rs/canvas
node tests/ui-smoke.cjs ./test-output
python3 -m pip install Pillow
python3 tests/check-export.py ./test-output
```

Regenerate the original test sheets and demo: `node tools/make-fixture.cjs`, then `python3 tools/motion-demo.py` (Pillow and FFmpeg). To audit actual browser layout on a machine with Chromium: install `playwright` and its Chromium binary, then run `node tools/browser-check.cjs ./browser-shots`. This optional script is provided for acceptance testing; no screenshots from it are claimed in this release.
