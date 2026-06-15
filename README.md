# CrashSketch

CrashSketch is a browser-based traffic accident sketching tool for quickly building clean scene diagrams. It supports roads, traffic participants, trajectories, signs, labels, and simple collision animation.

## Features

- Road templates: straight road, cross intersection, T-junction, roundabout, and curve.
- Road options: lane counts, dividers, side facilities, dirt-road surface, traffic lights, and yield signs.
- Traffic participants: cars, SUVs, trucks, buses, two-wheelers, pedestrians, and obstacles.
- Trajectory editing with forward and reverse driving modes.
- Basic animation playback and collision highlighting.
- Project export/import through local JSON files.
- PNG and SVG export from the editor.

## Development

The app lives in `app/` and is built with Vite, React, TypeScript, Konva, and Zustand.

```bash
cd app
npm install
npm run dev
```

Build for production:

```bash
cd app
npm run build
```

Preview a production build:

```bash
cd app
npm run preview
```

## GitHub Pages

This repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`.

On every push to `main`, the workflow:

1. Installs dependencies in `app/`.
2. Runs `npm run build`.
3. Publishes `app/dist` to GitHub Pages.

In the GitHub repository settings, enable Pages with `Source: GitHub Actions`.

Expected project URL:

```text
https://myczh-1.github.io/crash-sketch/
```
