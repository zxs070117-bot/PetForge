# 0.2.0-alpha

- Start with an actual six-frame registration fault instead of a still comparison. The included fixture, corrected atlas and six-second clip come from the same pixels.
- Inspect both states on the same clock. Select a frame, move it by a whole-pixel step, undo a row import or redo a repair. The open file remains the baseline for all comparisons.
- Preview explicit offsets before applying row alignment. Only idle and waiting are eligible; the edit record includes original and edited anchor positions.
- Preserve horizontal travel when importing separate equal-canvas frames. Reject duplicate filenames to avoid ambiguous playback order.
- Recheck alpha only for modified cells, replay previews using cached canvases, and leave the full contact sheet collapsed until it is needed.
- Chinese labels now cover the actual error list, too. The browser bundle still has no runtime network or package dependencies.

No deployment, third-party artwork, character generation or automatic installation is part of this release.
