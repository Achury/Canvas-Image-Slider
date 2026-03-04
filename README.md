# Publitas Code Challenge – Canvas Image Slider

A canvas-based drag-to-navigate image slider built with **Vue 3**, **TypeScript**, and the raw **Canvas 2D API** (no canvas libraries).

## Demo

Open `dist/index.html` from a static file server:

```bash
npx serve dist/

```

Then visit `http://localhost:3000`.

## Browser support

Tested and working on **Chrome**, **Firefox**, and **Safari** (latest versions).

## Features

- **Drag to navigate** – drag left/right to scroll through images
- **Free drag** – the strip follows your pointer exactly; stops where you release it
- **Cover scaling** – each image fills its slot edge-to-edge, cropped to fit
- **HiDPI / retina** – `devicePixelRatio` scaling keeps the canvas sharp on all displays
- **Responsive** – `ResizeObserver` keeps the canvas sized to its container
- **Pointer API** – works with mouse and touch via `setPointerCapture`

## Stack

| Technology              | Why                                                       |
| ----------------------- | --------------------------------------------------------- |
| Vue 3 + Composition API | Reactive state, clean separation of concerns              |
| TypeScript              | Full type safety                                          |
| Vite                    | Fast dev server and build                                 |
| Raw Canvas 2D API       | No dependencies; demonstrates direct rendering competence |

## Project Structure

```
src/
├── main.ts                          # App entry point
├── App.vue                          # Root layout, image list
├── components/
│   └── ImageSlider.vue              # Canvas element, ResizeObserver, pointer events
└── composables/
    └── useCanvasSlider.ts           # All rendering and drag logic

public/
└── images/
    ├── Bob1.png
    ├── Bob2.png
    ├── Bob3.png
    └── Bob4.png

dist/                                # Pre-built static bundle
```

## Local Development

Requires **Node.js 20.19+ or 22.12+**.

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Interaction

| Action                     | Result                                          |
| -------------------------- | ----------------------------------------------- |
| Drag left                  | Images scroll left, revealing the next one      |
| Drag right                 | Images scroll right, revealing the previous one |
| Release                    | Strip stops exactly where you left it           |
| Drag past last/first image | Hard stop — no overscroll                       |
