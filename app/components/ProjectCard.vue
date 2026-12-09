<script setup lang="ts">
import type { Project } from '../../shared/types'
import { GL_CONFIG } from '~/gl/config'

const props = defineProps<{ project: Project; index: number; number: number }>()
const emit = defineEmits<{ open: [project: Project, el: HTMLElement] }>()

const frame = ref<HTMLElement>()
useGlPlane(frame, {
  src: props.project.cover.url,
  delay: 0.15 + Math.min(props.index, 6) * GL_CONFIG.reveal.stagger,
  lean: true,
  reflect: true,
  parallax: GL_CONFIG.card.parallax,
  group: 'rail',
})

const router = useRouter()
const href = computed(() => router.resolve(`/projects/${props.project.slug}`).href)
const num = computed(() => String(props.number).padStart(2, '0'))

function onClick(e: MouseEvent) {
  // keep cmd/ctrl/shift-click "open in new tab" working
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  if (frame.value) emit('open', props.project, frame.value)
}
</script>

<template>
  <article class="rail-card relative flex-none" :data-index="index">
    <div
      class="rail-card__meta mb-3 flex w-0 min-w-full items-center justify-between gap-4 label text-mute"
      :style="{ transitionDelay: `${0.55 + Math.min(index, 6) * 0.06}s` }"
    >
      <span class="flex items-center gap-2">
        <span class="rail-card__dot size-1.5 rounded-full bg-faint transition duration-500" aria-hidden="true" />
        {{ num }}
      </span>
      <span class="truncate font-sans text-small normal-case tracking-normal text-bone">{{ project.title }}</span>
      <span>{{ project.year }}</span>
    </div>
    <a
      :href="href"
      class="block"
      draggable="false"
      data-cursor="view"
      :aria-label="`${project.title} — ${project.excerpt}`"
      @click="onClick"
    >
      <div
        ref="frame"
        data-gl="card"
        class="relative w-full overflow-hidden rounded-[clamp(10px,1.1vw,18px)] md:h-[clamp(240px,44svh,560px)] md:w-auto"
        :style="{ aspectRatio: `${project.cover.width} / ${project.cover.height}` }"
      >
        <img
          :src="project.cover.url"
          :alt="project.cover.alt || project.title"
          :width="project.cover.width"
          :height="project.cover.height"
          class="gl-hide size-full object-cover"
          draggable="false"
          :loading="index < 4 ? 'eager' : 'lazy'"
          decoding="async"
        >
      </div>
    </a>
  </article>
</template>
