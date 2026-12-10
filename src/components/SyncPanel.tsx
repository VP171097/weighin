import { useState, type FormEvent } from 'react'
import { cleanUrl, getConf, setConf, testConf } from '../lib/store'

/** Connect this device to the Cloudflare Worker (URL + PIN), or go back to device-only storage. */
export function SyncPanel({ onClose }: { onClose: () => void }) {
  const c = getConf()
  const [url, setUrl] = useState(c?.url ?? ''), [pin, setPin] = useState(c?.pin ?? ''), [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('')
    const u = cleanUrl(url), p = pin.trim()
    if (!u) { setConf(null); location.reload(); return }
    if (!p) return setErr('Enter the PIN you set with "wrangler secret put PIN".')
    setUrl(u); setBusy(true)
    const r = await testConf({ url: u, pin: p })
    setBusy(false)
    if (r.ok) { setConf({ url: u, pin: p }); location.reload(); return }
    if (r.why === 'pin') return setErr('The Worker answered, but it did not accept that PIN. Check capital letters and that it matches the one you set in wrangler.')
    if (r.why === 'http') return setErr(`The Worker answered with error ${r.status}. Check the URL is exactly ${'https://weight-tracker-api.<you>.workers.dev'} with nothing after it.`)
    setErr(`Could not reach ${u}. Open ${u}/api/state in this browser: you should see {"error":"wrong pin"}. If you see a security or connection error, wait a few minutes and try again.`)
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-card p-5 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <div className="sm:col-span-3">
        <h3 className="text-xl font-extrabold">Sync across devices</h3>
        <p className="text-mute">Paste your Cloudflare Worker URL and PIN (see the README). Leave the URL empty to keep data on this device only. Data already on this device is not copied up.</p>
      </div>
      <label className="lbl">Worker URL<input className="field" type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://weight-tracker-api.you.workers.dev" value={url} onChange={e => setUrl(e.target.value)} /></label>
      <label className="lbl">PIN<input className="field" type="password" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" value={pin} onChange={e => setPin(e.target.value)} /></label>
      {err && <p role="alert" className="rounded-xl bg-warn/15 px-3 py-2 text-[14px] font-semibold text-warn sm:col-span-3">{err}</p>}
      <div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Save and connect'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
    </form>
  )
}
