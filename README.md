# PetForge

**Fix the one frame that jumps.** PetForge is a small offline tool for checking and adjusting completed pet sprite sheets. It does not draw characters. You can open the HTML directly; no account, upload, installation or build step is needed.

[中文说明](README.zh-CN.md) · [Open the offline file](PetForge.html) · [Downloadable demo clip](docs/PetForge-motion.mp4)

![Six frames of a test lamp: the original shakes; the corrected copy stays planted while its lamp flashes.](docs/PetForge-motion.gif)

**Try it:** download `PetForge.html` and open it in a desktop browser. The six-frame lamp is already running: original on the left, repaired copy on the right. Tap **Undo** to put the four misplaced poses back, **Show proposed edits** to read their shifts, then **Apply to working copy**. The horizontal and vertical spans go from 20 pixels to zero. Watch the lamp on top: its pulse survives. It is an original synthetic test target, not someone's pet.

## Use your own art

1. Open a transparent 1536 × 1872 (v1) or 1536 × 2288 (v2) PNG/WebP sheet. It opens *without* applying any edits.
2. Pick a row. Both windows use the same frame index and reference lines. A frame number stops playback. Nudge by 1, 4 or 8 pixels; use the arrows with the frame strip focused. A move that would clip even a faint nontransparent pixel is refused.
3. For *idle* and *waiting*, the tool can **suggest** moving small outliers to the row median. Read the specific offsets before applying. Leave deliberate bobs and squash/stretch alone. The tool never automatically aligns running, jumping, waving or gaze rows.
4. Download the edited PNG or a JSON record. ZIP export includes `<id>/pet.json` and `<id>/spritesheet.png`; it requires no blocking errors and your visual review. It does not install the pet for you.

**Need to fill an empty row?** Supply a strip with transparent gutters, or separate equal-canvas frames with numbered filenames. Individual files preserve horizontal travel as well as vertical lift; strips with unknown frame origins are centered horizontally. Replacing an occupied row is opt-in and undoable. Creating a blank sheet starts a v2 project.

## What the measurements mean

- A row's **X span** is the range of its visible bounding-box centers. **Y span** is the range of the bottom edges. The foreground threshold is alpha > 16/255. A single tail wag can change a box: these numbers aren't ground truth about your character's feet.
- Optional row alignment requires a Y span over 10 px or an X span over 16 px. Each suggested shift is at most 12 px on either axis, leaving at least 2 px margin. Empty/sparse frames and motion rows are skipped. Manual edits work on individual nonempty poses regardless of the alignment threshold.
- Empty required frames, occupied unused cells and apparent clipping are flagged. A missing neutral slot can copy the first idle drawing **if you choose to**. The app cannot reconstruct a lost pose, verify a gaze direction or guarantee that a particular client version will install a package.
- The source image on disk is untouched. Undo stores changed cells only, with a 24 MiB budget; old operations eventually fall off the stack. Reopen the original to restart. All edits are in memory until downloaded. Browser image decoding/export may normalize invisible RGB; this is not a byte-identical PNG editor.

## Source and checks

```sh
node --test tests/*.test.js
python3 build.py
```

`src/core.js` handles pixels and ZIPs; `src/studio.js` owns the working copy and undo; `src/fixture.js` draws the independent lamp target. To inspect the exact before/after sheets, open [examples/lamp](examples/lamp). [Verification](docs/testing.md) describes what was run and what still needs a real device. [Changes in 0.2](CHANGELOG.md).

MIT. Not affiliated with a pet platform.
