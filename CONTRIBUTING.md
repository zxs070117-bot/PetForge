# Contributing

For a bad diagnosis, include the version, the row and frame number, what the artwork should do, and the measured positions. A tiny synthetic PNG is better than a copyrighted character sheet. Do not post artwork you cannot redistribute.

Change files in `src/`, run `node --test tests/*.test.js`, and rebuild with `python3 build.py`. If an edit changes geometry, include a test with at least one near-transparent edge pixel or a motion row that should not be flattened. If the UI changes, exercise the single-file build, not just the template.
