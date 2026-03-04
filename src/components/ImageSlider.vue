<template>
  <div ref="wrapperRef" class="slider-wrapper">
    <!--
      Single canvas element — all rendering happens here via the 2D API.
      touch-action: none disables browser scroll interference on touch devices.
      role + aria-label make it discoverable to screen readers.
    -->
    <canvas
      ref="canvasRef"
      class="slider-canvas"
      role="img"
      aria-label="Image slider — drag left or right to navigate"
      :style="{ cursor: isDragging ? 'grabbing' : 'grab' }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useCanvasSlider } from '../composables/useCanvasSlider'

const props = defineProps<{
  images: string[]
}>()

const wrapperRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const { isDragging, afterResize, init, onResize, onPointerDown, onPointerMove, onPointerUp, onPointerCancel } =
  useCanvasSlider(canvasRef, props.images)

/**
 * Sync canvas pixel dimensions to the wrapper's CSS size, accounting for
 * devicePixelRatio so the canvas is sharp on retina / HiDPI displays.
 * The canvas element stays CSS-sized via 100%/100% styles; only the internal
 * pixel buffer is scaled up.
 */
function resizeCanvas() {
  const canvas = canvasRef.value
  const wrapper = wrapperRef.value
  if (!canvas || !wrapper) return

  const { width, height } = wrapper.getBoundingClientRect()

  // onResize updates the composable's cached dpr and returns it — the component
  // never reads window.devicePixelRatio directly, dpr is owned by the composable.
  const dpr = onResize(Math.round(width))

  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  afterResize()
}

let resizeObserver: ResizeObserver | null = null
let resizeRafId: number | null = null  // lifted to component scope so onUnmounted can cancel it

onMounted(async () => {
  resizeCanvas()
  await init()

  // Debounce resize callbacks with rAF — prevents the immediate ResizeObserver
  // fire on observe() from causing a redundant draw, and also coalesces rapid
  // resize events (e.g. window drag) into one redraw per frame.
  resizeObserver = new ResizeObserver(() => {
    if (resizeRafId !== null) cancelAnimationFrame(resizeRafId)
    resizeRafId = requestAnimationFrame(resizeCanvas)
  })
  if (wrapperRef.value) resizeObserver.observe(wrapperRef.value)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  if (resizeRafId !== null) cancelAnimationFrame(resizeRafId)
})
</script>

<style scoped>
.slider-wrapper {
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 12px;
}

.slider-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
}
</style>
