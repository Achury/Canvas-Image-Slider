<template>
  <div class="app">
    <header class="app-header">
      <h1>Image Slider</h1>
      <p class="subtitle">Drag to navigate between images</p>
    </header>
    <main class="app-main">
      <ImageSlider :images="images" />
    </main>
  </div>
</template>

<script setup lang="ts">
import ImageSlider from './components/ImageSlider.vue'

const images = [
  '/images/Bob1.png',
  '/images/Bob2.png',
  '/images/Bob3.png',
  '/images/Bob4.png',
]
</script>

<style>
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
}

body {
  background: #0f0f0f;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

#app {
  height: 100%;
}
</style>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100%;
  padding: 32px 24px;
  gap: 24px;
}

.app-header {
  text-align: center;
}

.app-header h1 {
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.subtitle {
  margin-top: 6px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.9rem;
}

.app-main {
  width: 100%;
  max-width: 900px;
  height: clamp(300px, 55vh, 600px);
}
</style>
