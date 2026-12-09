<script setup lang="ts">
import type { Block } from '../../shared/types'

const props = defineProps<{ blocks: Block[] }>()

/** "01", "02"… for text blocks only. */
const numbers = computed(() => {
  let n = 0
  return props.blocks.map((b) => (b.type === 'text' ? String(++n).padStart(2, '0') : ''))
})
</script>

<template>
  <div class="space-y-24 md:space-y-40">
    <template v-for="(b, i) in blocks" :key="i">
      <!-- text: numbered heading + lead paragraph -->
      <section v-if="b.type === 'text'" class="page-x grid fluid-gap md:grid-cols-12">
        <Reveal class="md:col-span-3">
          <p class="label text-mute">({{ numbers[i] }}) {{ b.heading }}</p>
        </Reveal>
        <Reveal class="md:col-span-7 md:col-start-5" :delay="0.08">
          <p class="text-lead tracking-tight text-bone/90">{{ b.body }}</p>
        </Reveal>
      </section>

      <!-- image: full / pair / offset -->
      <section v-else-if="b.type === 'image'" class="page-x">
        <GlImage
          v-if="b.layout === 'full' && b.images[0]"
          :media="b.images[0]"
          ratio="16 / 9"
          :parallax="0.06"
          class="w-full rounded-[clamp(12px,1.4vw,22px)]"
        />
        <div v-else-if="b.layout === 'pair'" class="grid fluid-gap md:grid-cols-12">
          <GlImage
            v-if="b.images[0]"
            :media="b.images[0]"
            :parallax="0.05"
            class="rounded-[clamp(12px,1.4vw,22px)] md:col-span-5 md:col-start-2"
          />
          <GlImage
            v-if="b.images[1]"
            :media="b.images[1]"
            :parallax="0.05"
            class="rounded-[clamp(12px,1.4vw,22px)] md:col-span-5 md:col-start-8 md:mt-[18vw]"
          />
        </div>
        <figure v-else-if="b.images[0]" class="grid fluid-gap md:grid-cols-12">
          <GlImage
            :media="b.images[0]"
            :parallax="0.05"
            class="rounded-[clamp(12px,1.4vw,22px)] md:col-span-8 md:col-start-5"
          />
          <figcaption v-if="b.caption" class="label text-mute md:col-span-3 md:col-start-1 md:row-start-1 md:self-end">
            {{ b.caption }}
          </figcaption>
        </figure>
      </section>

      <!-- stats -->
      <section v-else-if="b.type === 'stats'" class="page-x">
        <div class="grid fluid-gap border-t border-line pt-8 sm:grid-cols-3">
          <Reveal v-for="(s, k) in b.items" :key="k" :delay="k * 0.08">
            <p class="text-display tracking-tighter tabular-nums">{{ s.value }}</p>
            <p class="mt-3 flex items-center gap-2 label text-mute">
              <span class="size-1.5 rounded-full" :style="{ background: 'var(--accent, var(--color-ember))' }" aria-hidden="true" />
              {{ s.label }}
            </p>
          </Reveal>
        </div>
      </section>

      <!-- quote -->
      <section v-else-if="b.type === 'quote'" class="page-x grid md:grid-cols-12">
        <blockquote class="md:col-span-8 md:col-start-3">
          <p class="serif-accent text-title leading-[1.1]">
            <RevealText :text="`“${b.text}”`" :stagger="0.025" />
          </p>
          <Reveal :delay="0.3">
            <footer class="mt-8 label text-mute">— {{ b.author }}</footer>
          </Reveal>
        </blockquote>
      </section>
    </template>
  </div>
</template>
