<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const site = useSite()
const is404 = computed(() => props.error.statusCode === 404)
useHead({ title: `${props.error.statusCode} — ${site.name}` })

function home() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <main class="err">
    <p class="t-label mute">{{ site.name }} — {{ site.role }}</p>
    <div>
      <p class="t-label mute num">{{ error.statusCode }}</p>
      <h1 class="err__title t-display">
        {{ is404 ? 'This page drifted out of the light.' : 'Something went dark.' }}
      </h1>
    </div>
    <div>
      <button type="button" class="btn t-label" @click="home">← Back to the work</button>
    </div>
  </main>
</template>
