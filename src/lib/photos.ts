// Progress photos stay on this device only (IndexedDB). They never go to the server.
export interface Photo { id: string; person: string; date: string; blob: Blob }
const DB = 'weighin-photos', STORE = 'photos'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('person', 'person') }
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error)
  })
}
const tx = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open()
  return new Promise<T>((res, rej) => { const q = f(db.transaction(STORE, mode).objectStore(STORE)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error) })
}
export const listPhotos = async (person: string) =>
  ((await tx<Photo[]>('readonly', s => s.index('person').getAll(person))) || []).sort((a, b) => a.date.localeCompare(b.date))
export const deletePhoto = (id: string) => tx('readwrite', s => s.delete(id))

/** Shrinks the picture to at most 1080 px so the device storage stays small. */
export async function addPhoto(person: string, date: string, file: File) {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/jpeg', .82))
  await tx('readwrite', s => s.put({ id: `${person}-${date}-${Date.now()}`, person, date, blob } satisfies Photo))
}
