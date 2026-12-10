import { useState, type FormEvent } from 'react'
import { getConf, setConf, testConf } from '../lib/store'
import { toast } from './ui'

/** Connect this device to the Cloudflare Worker (URL + PIN), or go back to device-only storage. */
export function SyncPanel({ onClose }: { onClose: () => void }) {
  const c = getConf()
  const [url, setUrl] = useState(c?.url ?? ''), [pin, setPin] = useState(c?.pin ?? ''), [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!url.trim()) { setConf(null); location.reload(); return }
    if (!/^https:\/\//.test(url.trim())) return toast('The Worker URL should start with https://', 'warn')
    setBusy(true)
    const r = await testConf({ url: url.trim(), pin })
    setBusy(false)
    if (r === 'pin') return toast('That PIN was not accepted.', 'warn')
    if (r === 'network') return toast('Could not reach that Worker. Check the URL and that it is deployed.', 'warn')
    setConf({ url: url.trim(), pin }); location.reload()
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl bg-card p-5 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <div className="sm:col-span-3">
        <h3 className="text-xl font-extrabold">Sync across devices</h3>
        <p className="text-mute">Paste your Cloudflare Worker URL and PIN (see the README). Leave the URL empty to keep data on this device only. Data already on this device is not copied up.</p>
      </div>
      <label className="lbl">Worker URL<input className="field" type="url" placeholder="https://weight-tracker-api.you.workers.dev" value={url} onChange={e => setUrl(e.target.value)} /></label>
      <label className="lbl">PIN<input className="field" type="password" autoComplete="current-password" value={pin} onChange={e => setPin(e.target.value)} /></label>
      <div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Save and connect'}</button><button type="button" className="btn" onClick={onClose}>Cancel</button></div>
    </form>
  )
}
