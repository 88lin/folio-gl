/** True once the intro loader has finished (shared across the app, SSR-safe). */
export function useIntro() {
  return useState<boolean>('intro-done', () => false)
}
