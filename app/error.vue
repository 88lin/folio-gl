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
  <main class="fixed inset-0 z-50 flex flex-col justify-between overflow-auto bg-ink gutter py-8 text-paper">
    <p class="label text-mute">{{ site.name }} — {{ site.role }}</p>
    <div>
      <p class="label text-accent">{{ error.statusCode }}</p>
      <h1 class="mt-6 max-w-[14ch] text-display tracking-[-0.045em]">
        {{ is404 ? 'This page drifted out of the light.' : 'Something went dark.' }}
      </h1>
    </div>
    <div>
      <button type="button" class="label rounded-full bg-paper px-5 py-3 text-ink transition-colors hover:bg-accent" @click="home">
        ← Back to the work
      </button>
    </div>
  </main>
</template>
