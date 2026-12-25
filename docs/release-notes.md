## PetForge v0.2.0-alpha

An offline sprite-sheet inspector and repair tool. Download the standalone HTML and open it in a desktop browser.

- Compare the original and edited animation at the same pose and scale.
- Review and apply small registration shifts for idle/waiting poses; intentionally animated rows are not auto-aligned.
- Nudge individual frames, undo/redo, and refuse moves that clip a visible pixel.
- Inspect v1/v2 transparent atlases and export a PNG, JSON report, or reviewed package.
- Open the included original clockwork-lamp example to see a real correction (20 px horizontal and vertical span to zero).

The release is gated by the core tests, native Canvas export checks and actual Chromium local-file checks at desktop and phone widths. Mobile-native browsers and installation into a pet client are not certified.

No upload or account required. MIT license. Original synthetic demo art; no third-party pet artwork is included.

See the source's README and verification notes for the exact workflow and limitations.
