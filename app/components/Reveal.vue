<script setup lang="ts">
/** Fade + rise a block when it enters the viewport (after the intro). */
const props = withDefaults(defineProps<{ as?: string; delay?: number }>(), { as: 'div', delay: 0 })
const el = ref<HTMLElement>()
const seen = useInView(el, 0.12)
const intro = useIntro()
const shown = computed(() => seen.value && intro.value)
</script>

<template>
  <component :is="as" ref="el" class="fade" :class="{ 'is-in': shown }" :style="{ transitionDelay: `${props.delay}s` }">
    <slot />
  </component>
</template>
