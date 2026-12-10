<script setup lang="ts">
import type { Project } from '../../shared/types'
import { GL_CONFIG } from '~/gl/config'

const props = defineProps<{ project: Project; index: number }>()
const emit = defineEmits<{ open: [project: Project, el: HTMLElement, label: HTMLElement | null] }>()

const el = ref<HTMLElement>()
const label = ref<HTMLElement>()
const focus = computed(() => props.project.focus ?? { x: 0.5, y: 0.5 })
useGlPlane(el, () => ({
  src: props.project.cover.url,
  video: props.project.cover.video,
  focus: focus.value,
  tone: props.project.accent,
  delay: 0.1 + Math.min(props.index, 6) * GL_CONFIG.reveal.stagger,
  lean: true,
  parallax: GL_CONFIG.card.parallax,
  group: 'rail',
  label: label.value ?? null,
  revealOnEnter: false,
}))

const router = useRouter()
const href = computed(() => router.resolve(`/projects/${props.project.slug}`).href)
const ratio = computed(() => (props.project.cardRatio ?? props.project.cover.width / Math.max(1, props.project.cover.height)).toFixed(4))

function onClick(e: MouseEvent) {
  // keep cmd/ctrl/shift-click "open in new tab" working
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  if (el.value) emit('open', props.project, el.value, label.value ?? null)
}
</script>

<template>
  <a
    ref="el"
    :href="href"
    class="card"
    data-gl="card"
    data-cursor="View"
    draggable="false"
    :style="{ '--ar': ratio }"
    @click="onClick"
  >
    <img
      :src="project.cover.url"
      :alt="project.cover.alt || project.title"
      :width="project.cover.width"
      :height="project.cover.height"
      class="gl-hide card__img"
      :style="{ objectPosition: `${focus.x * 100}% ${focus.y * 100}%` }"
      draggable="false"
      :loading="index < 4 ? 'eager' : 'lazy'"
      decoding="async"
    >
    <span ref="label" class="card__label">{{ project.title }}</span>
  </a>
</template>
