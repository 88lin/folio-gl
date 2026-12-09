<script setup lang="ts">
/** The owner's local time, e.g. "19:42". Rendered client-side only to avoid hydration drift. */
const site = useSite()
const time = ref('--:--')
let timer = 0

function update() {
  try {
    time.value = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: site.timezone }).format(new Date())
  } catch {
    time.value = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date())
  }
}

onMounted(() => {
  update()
  timer = window.setInterval(update, 15_000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <span class="tabular-nums">{{ time }}</span>
</template>
