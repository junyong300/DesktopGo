# Screenshots

The root [`README.md`](../../README.md) currently renders the SVG placeholder images in this directory directly:

- `launchpad-main.svg`
- `search-panel.svg`
- `settings-overview.svg`

If these are later replaced with real screenshots, there are two approaches:

1. Keep the same file names and replace the SVG contents with real exported SVGs
2. Add PNG files, then change the `src` paths in the README to the corresponding PNGs

Recommendations:

- Prefer a consistent aspect ratio first, so the README layout does not jump
- Use a wide image for the main screen; use half-width images for the search and settings pages
- If animated demos are needed, add a `launchpad-demo.gif` as well
