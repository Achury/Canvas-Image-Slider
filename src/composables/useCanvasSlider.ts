import { ref, type Ref } from 'vue';

/**
 * useCanvasSlider
 *
 * Composable that handles all rendering and drag logic for the canvas image slider.
 *
 * Rendering model
 * ───────────────
 * A continuous `scrollX` value (in pixels) drives everything:
 *   scrollX = 0        → first image fully visible
 *   scrollX = W        → second image fully visible
 *   scrollX = N * W    → (N+1)th image fully visible
 *
 * `idx` and `offset` are derived from `scrollX` on every draw — there is no
 * separate offset state that can go out of sync with scrollX.
 *
 * Each image is cover-scaled to fill its W×H slot exactly, then clipped to that
 * slot so it never bleeds into the adjacent one. A single full-canvas background
 * fill ensures there is no seam gap between adjacent slots.
 *
 * Drag behavior
 * ─────────────
 * Dragging maps pointer delta directly to scrollX — no snap, no spring-back.
 * The strip stops exactly where you release it.
 * scrollX is hard-clamped to [0, (imageCount - 1) * W].
 */
export function useCanvasSlider(
  canvasRef: Ref<HTMLCanvasElement | null>,
  imageSrcs: string[],
) {
  // Exposed to the template — drives the grab/grabbing cursor
  const isDragging = ref(false);

  // Internal state (plain variables — no reactivity needed)
  let loadedImages: HTMLImageElement[] = [];
  let isLoading = true;

  // Cached dpr — updated in onResize so we don't read window.devicePixelRatio every frame
  let dpr = window.devicePixelRatio || 1;

  // Drag tracking
  let startX = 0;
  let scrollX = 0;
  let dragStartScrollX = 0;

  // Image loading

  function loadImages(): Promise<void> {
    return new Promise((resolve) => {
      let loaded = 0;
      const images: HTMLImageElement[] = [];

      imageSrcs.forEach((src, i) => {
        const img = new Image();

        const onSettled = () => {
          loaded++;
          if (loaded === imageSrcs.length) {
            loadedImages = images;
            isLoading = false;
            resolve();
          }
        };

        img.onload = onSettled;
        img.onerror = onSettled;
        img.src = src;
        images[i] = img;
      });
    });
  }

  // Drawing

  // Shown while images are still loading.
  function drawLoadingState(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
  ) {
    // Background already filled by draw() before this is called
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Loading…', W / 2, H / 2);
  }

  /**
   * Draw one image cover-scaled into a W×H slot starting at slotX.
   * The clip prevents a cover-scaled image from bleeding into the adjacent slot.
   */
  function drawSlot(
    ctx: CanvasRenderingContext2D,
    W: number,
    H: number,
    imgIndex: number,
    slotX: number,
  ) {
    const img = loadedImages[imgIndex];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = slotX + (W - dw) / 2;
    const dy = (H - dh) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(slotX, 0, W, H);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  /** Main render function — called after every state change. */
  function draw() {
    const canvas = canvasRef.value;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Scale the context so all drawing commands use logical CSS pixels.
    // canvas.width/height are the physical pixel buffer (CSS size × dpr),
    // so dividing back gives us the logical dimensions to draw against.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = canvas.width / dpr;
    const H = canvas.height / dpr;

    // Derive both idx and offset from scrollX — single source of truth,
    // no separate state that can fall out of sync after a resize.
    const idx = Math.min(Math.floor(scrollX / W), imageSrcs.length - 1);
    const offset = Math.round(-(scrollX - idx * W));

    // One background fill covers the whole canvas — no per-slot fill needed
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, W, H);

    if (isLoading) {
      drawLoadingState(ctx, W, H);
      return;
    }

    // Current image, shifted by the drag offset
    drawSlot(ctx, W, H, idx, offset);

    // Next image visible when dragging left (offset is always ≤ 0)
    if (offset < 0 && idx < imageSrcs.length - 1) {
      drawSlot(ctx, W, H, idx + 1, offset + W);
    }
  }

  // Pointer event handlers

  function onPointerDown(e: PointerEvent) {
    isDragging.value = true;
    startX = e.clientX;
    dragStartScrollX = scrollX;
    // Capture so drag continues even if the pointer leaves the canvas
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (!isDragging.value) return;

    // Safety net: if the button was released outside the browser window,
    // pointerup may never have fired. Detect the missing release via e.buttons
    // and cancel the drag so the slider doesn't grab on re-entry.
    if (e.buttons === 0) {
      isDragging.value = false;
      return;
    }

    const canvas = canvasRef.value;
    if (!canvas) return;

    const W = canvas.width / dpr; // logical width — pointer coords are in CSS pixels
    const delta = e.clientX - startX;

    // Clamp scrollX to the valid range — hard stop at both ends
    scrollX = Math.max(
      0,
      Math.min(dragStartScrollX - delta, (imageSrcs.length - 1) * W),
    );

    draw();
  }

  function onPointerUp() {
    if (!isDragging.value) return;
    isDragging.value = false;
    // No draw() needed — the last onPointerMove already rendered the final position
  }

  // Handles cases where the browser forcibly cancels the pointer capture
  // (e.g. OS focus change, Alt+Tab) — same cleanup as a normal release.
  function onPointerCancel() {
    if (!isDragging.value) return;
    isDragging.value = false;
  }

  // Resize handling

  /**
   * Called by the component before the canvas pixel buffer is resized.
   * Reads the previous logical width directly from the canvas (no external
   * state needed), updates the cached dpr, then rescales scrollX proportionally
   * so the visible image position is preserved across resizes.
   *
   * Returns the updated dpr so the component can compute canvas pixel dimensions
   * without needing its own separate read of window.devicePixelRatio.
   */
  function onResize(newLogicalW: number): number {
    const canvas = canvasRef.value;
    // Read old logical width with the current dpr BEFORE updating it
    const oldLogicalW = canvas ? canvas.width / dpr : 0;

    dpr = window.devicePixelRatio || 1;

    if (oldLogicalW > 0 && Math.round(oldLogicalW) !== newLogicalW) {
      scrollX = (scrollX / oldLogicalW) * newLogicalW;
      scrollX = Math.max(
        0,
        Math.min(scrollX, (imageSrcs.length - 1) * newLogicalW),
      );
    }

    return dpr;
  }

  /** Called by the component after updating canvas dimensions — redraws with the new size. */
  function afterResize() {
    draw();
  }

  // Initialization
  async function init() {
    // resizeCanvas() in the component draws the loading state before calling init(),
    // so we just load and render the first frame once images are ready.
    await loadImages();
    draw();
  }

  return {
    isDragging,
    afterResize,
    init,
    onResize,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  };
}
