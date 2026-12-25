# Clockwork lamp · synthetic registration fixture

The six idle drawings are a calibration target. Frames 2 through 5 were offset on both axes; frame 7 (neutral) is empty, and the unused last cell contains one stray pixel. The rest of the sheet supplies test poses, not a finished character.

- `lamp-original.png`: input, 1536 × 2288 RGBA
- `lamp-aligned.png`: the four idle translations plus the two optional housekeeping edits
- `measurements.json`: coordinates, ranges and edit list
- `sample-pet.zip`: actual packaged output; not an installation test

“Frame 1” in the UI and edit record is column 0 in the technical repair-plan array. Row 0 is idle. All artwork here is original procedural geometry under this repository's MIT license. Drawings are in `src/fixture.js`; regenerate with `node tools/make-fixture.cjs` (optional development dependency: @napi-rs/canvas).
