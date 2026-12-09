<script setup lang="ts">
const props = withDefaults(defineProps<{ strength?: number; as?: string }>(), { strength: 0.35, as: 'span' })
const el = ref<HTMLElement>()
useMagnetic(el, props.strength)
</script>

<template>
  <component :is="as" ref="el" class="inline-block will-change-transform">
    <slot />
  </component>
</template>
