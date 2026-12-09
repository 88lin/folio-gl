<script setup lang="ts">
/**
 * Word-by-word rise. Words wrapped in *asterisks* are set in the serif accent.
 * The full sentence is kept for screen readers; the animated words are aria-hidden.
 */
const props = withDefaults(defineProps<{
  text: string
  as?: string
  delay?: number
  stagger?: number
}>(), { as: 'span', delay: 0, stagger: 0.045 })

const el = ref<HTMLElement>()
const seen = useInView(el, 0.1)
const intro = useIntro()
const shown = computed(() => seen.value && intro.value)

const plain = computed(() => props.text.replace(/\*/g, ''))
const words = computed(() => props.text.split(/\s+/).filter(Boolean).map((w) => ({
  text: w.replace(/\*/g, ''),
  accent: w.includes('*'),
})))
</script>

<template>
  <component :is="as" ref="el" class="reveal" :class="{ 'is-in': shown }">
    <span class="sr-only">{{ plain }}</span>
    <span aria-hidden="true">
      <template v-for="(w, i) in words" :key="i">
        <span class="reveal__w"><span
          class="reveal__i"
          :class="{ 'serif-accent': w.accent }"
          :style="{ transitionDelay: `${(delay + i * stagger).toFixed(3)}s` }"
        >{{ w.text }}</span></span>{{ i !== words.length - 1 ? ' ' : '' }}
      </template>
    </span>
  </component>
</template>
