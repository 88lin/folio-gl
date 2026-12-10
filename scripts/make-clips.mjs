/**
 * Builds the hover clips from the cover stills — no footage, just ffmpeg.
 *
 *   node scripts/make-clips.mjs            # every project
 *   node scripts/make-clips.mjs tidewater  # just one
 *
 * Each clip is the cover with a soft light sweeping across it (the light only lifts
 * what is already in the picture, so the black room stays black) and a 2 % push-in.
 * Both move on a cosine, so the 6-second loop has no seam.
 *
 * Needs ffmpeg on PATH. Output: public/images/<slug>/cover.mp4 (1200×822, ~300 KB).
 */
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readdirSync } from 'node:fs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const FRAMES = 180 // 6 s at 30 fps
const MW = 300 // the light mask is built small and scaled up — a soft field needs no detail
const MH = 206
const SX2 = 2 * (0.17 * MW) ** 2
const SY2 = 2 * (0.34 * MH) ** 2

const only = process.argv[2]
const slugs = only
  ? [only]
  : readdirSync(`${ROOT}public/images`, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== 'about')
      .map((d) => d.name)

slugs.forEach((slug, i) => {
  // alternate the direction so neighbouring cards do not move in step
  const leftToRight = (only ? 0 : i) % 2 === 0
  const sweep = leftToRight
    ? '-0.35+1.7*(0.5-0.5*cos(2*PI*N/180))'
    : '1.35-1.7*(0.5-0.5*cos(2*PI*N/180))'
  // st/ld keeps the light's centre in one place; 153 = 0.6 of full scale
  const expr = `st(0,W*(${sweep}))*0+153*exp(-((X-ld(0))*(X-ld(0))/${SX2}+(Y-${MH / 2})*(Y-${MH / 2})/${SY2}))`
  const mask = `color=black:s=${MW}x${MH}:r=30,format=gray,geq=lum='${expr}'`
  const graph = [
    `[0:v]zoompan=z='1+0.02*sin(2*PI*on/${FRAMES})':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1200x822:fps=30,format=yuv420p,split[base][lit]`,
    `[1:v]scale=1200:822:flags=bicubic,format=yuv420p[m]`,
    `[lit][m]blend=c0_mode=multiply:c1_mode=normal:c2_mode=normal[lit2]`,
    `[base][lit2]blend=c0_mode=addition:c1_mode=normal:c2_mode=normal,format=yuv420p[v]`,
  ].join(';')

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-loop', '1', '-framerate', '30', '-t', '6', '-i', `${ROOT}public/images/${slug}/cover.webp`,
    '-f', 'lavfi', '-t', '6', '-i', mask,
    '-filter_complex', graph,
    '-map', '[v]',
    '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an',
    `${ROOT}public/images/${slug}/cover.mp4`,
  ], { stdio: 'inherit' })
  console.log(`${slug}  ${leftToRight ? '→' : '←'}`)
})
