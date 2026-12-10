<script setup lang="ts">
import type { Media } from '../../shared/types'

/** Any image drawn by WebGL. Without WebGL it is a plain <img>. */
const props = withDefaults(defineProps<{
  media: Media
  /** CSS aspect-ratio override, e.g. "16 / 9". Defaults to the image's own ratio. */
  ratio?: string
  /** Receive the plane that is flying in from the previous page. */
  adopt?: boolean
  /** Image travel inside its frame while scrolling (0 = off). */
  parallax?: number
  /** Where the subject sits in the image (0..1) — keeps it in frame when the frame crops. */
  focus?: { x: number; y: number }
  /** Colour the page's cursor light takes on while this image is hovered. */
  tone?: string
  eager?: boolean
}>(), { ratio: undefined, adopt: false, parallax: 0.035, focus: undefined, tone: undefined, eager: false })

const el = ref<HTMLElement>()
useGlPlane(el, () => ({
  src: props.media.url,
  video: props.media.video,
  focus: props.focus,
  tone: props.tone,
  adopt: props.adopt,
  parallax: props.parallax,
}))
defineExpose({ el })
</script>

<template>
  <div
    ref="el"
    data-gl="image"
    class="relative overflow-hidden"
    :style="{ aspectRatio: ratio ?? `${media.width} / ${media.height}` }"
  >
    <img
      :src="media.url"
      :alt="media.alt || ''"
      :width="media.width"
      :height="media.height"
      class="gl-hide size-full object-cover"
      :style="focus ? { objectPosition: `${focus.x * 100}% ${focus.y * 100}%` } : undefined"
      draggable="false"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
    >
  </div>
</template>
