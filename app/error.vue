<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const site = useSite()
const is404 = computed(() => props.error.statusCode === 404)
useHead({ title: `${props.error.statusCode} — ${site.name}` })
</script>

<template>
  <main class="flex min-h-svh flex-col justify-between bg-ink page-x py-8 text-bone">
    <p class="label text-mute">{{ site.name }} — {{ site.role }}</p>
    <div>
      <p class="label text-ember">({{ error.statusCode }})</p>
      <h1 class="mt-6 max-w-[14ch] text-display tracking-tighter">
        {{ is404 ? 'This page drifted out of the light.' : 'Something went dark.' }}
      </h1>
      <p v-if="!is404 && error.statusMessage" class="mt-6 text-mute">{{ error.statusMessage }}</p>
    </div>
    <div>
      <button
        class="label inline-flex items-center gap-2 rounded-full bg-bone px-5 py-3 text-ink transition-colors duration-500 hover:bg-ember"
        @click="clearError({ redirect: '/' })"
      >← Back to the work</button>
    </div>
  </main>
</template>
