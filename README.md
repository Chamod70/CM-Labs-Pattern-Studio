# CM Labs — Seamless Pattern Studio

![CM Labs — Digital Product Studio](./public/cm-banner.png)

A modern, fast, browser-based **Seamless Pattern Studio** web tool built by **CM Labs** to create 100% tileable seamless patterns from **SVG** and **PNG** motif assets.

## Features

- **Two Creation Workflows**
  - **Automatic Mode** — Algorithmic seamless tiling across 15 layout rules (`Free Scatter`, `Neat Grid`, `Brick 1/2`, `Stair Brick 1/3 & 1/4`, `Zigzag Brick`, `Side Wave`, `Honeycomb`, `Half-Drop`, `Stair Drop 1/3 & 1/4`, `Zigzag Drop`, `Wave`, `Diamond`, `Box Mirror`).
  - **Manual Mode** — Free drag-and-drop placement, scaling, rotation, flipping, duplication, and nudging with live toroidal edge wrapping.
- **SVG & PNG Motif Support**
  - Multi-file drag-and-drop upload for `.svg` (vector) and `.png` (transparent raster) assets.
  - **Automatic Multi-Motif SVG Pack Splitter** with configurable `Merge Tolerance` (0%–100%) and `Merge Small Fragments into Nearest Motif`.
  - Built-in **CM Labs 5-Motif Starter Pack**.
- **True Toroidal Modulo Edge Wrapping**
  - Coordinates wrap mathematically across opposite tile edges and corners (`((x % w) + w) % w`) with zero cut lines.
- **Canvas & Background Studio**
  - Physical dimensions in `mm` with DPI (`72 / 150 / 300`) pixel mapping.
  - Solid background color picker, hex input, transparent alpha checkerboard toggle, and **20-Swatch Random Palette Generator**.
  - Repeating **Background Motif Layer** (`Tech Grid`, `Wavy Lines`, `Polka Dots`, `Diagonal Strokes`, `Sparkle Stars`, or custom uploaded SVG/PNG).
- **Color Tuning & Export**
  - Studio theme presets, Hue Shift, Saturation, Brightness, Opacity, and SVG tinting.
  - Export **Single Seamless Tile** or **Tiled Preview Sheet** (`2×2`, `3×3`, `4×4`) in **PNG** (`1×`–`4×`, alpha supported) or **SVG**.
- **Offline Standalone Option**
  - Includes `CM-Labs-Pattern-Studio.html` for instant zero-build, offline usage directly in the browser.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

This repository is pre-configured with `vercel.json` for zero-config deployment on Vercel:

1. Import `Chamod70/CM-Labs-Pattern-Studio` in [Vercel](https://vercel.com/new).
2. Vercel automatically detects **Vite**, runs `npm run build`, and serves `dist/`.
