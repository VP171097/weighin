// Light / dark / follow-the-phone. Stored per device.
export type Theme = 'system' | 'light' | 'dark'
const KEY = 'wlt-theme'
export const getTheme = (): Theme => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch { return 'system' } }
export function applyTheme(t: Theme = getTheme()) {
  const r = document.documentElement
  r.style.colorScheme = t === 'system' ? '' : t
  if (t === 'system') delete r.dataset.theme; else r.dataset.theme = t
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d1015' : '#0a5cff')
}
export function setTheme(t: Theme) { try { localStorage.setItem(KEY, t) } catch { /* private mode */ } applyTheme(t) }
