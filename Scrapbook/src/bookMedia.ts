import { useEffect, useState } from 'react'

let database: Promise<IDBDatabase> | undefined
function openMedia() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('scrapbook-media', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Close older Scrapbook tabs and try again.'))
  }).catch(error => { database = undefined; throw error })
  return database
}

export async function storeBookMedia(owner: string, file: Blob) {
  const id = crypto.randomUUID()
  const db = await openMedia()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('files', 'readwrite')
    transaction.objectStore('files').put(file, [owner, id])
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    transaction.onerror = () => reject(transaction.error)
  })
  return 'asset:' + id
}

export function useBookMedia(owner: string, source: string) {
  const [resolved, setResolved] = useState<{ owner: string; source: string; url: string }>()
  useEffect(() => {
    if (!source.startsWith('asset:') || !owner) return
    let active = true
    let url: string | undefined
    async function load() {
      try {
        const db = await openMedia()
        const file = await new Promise<Blob | undefined>((resolve, reject) => {
          const request = db.transaction('files').objectStore('files').get([owner, source.slice(6)])
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
        if (active && file) {
          url = URL.createObjectURL(file)
          setResolved({ owner, source, url })
        }
      } catch { /* Keep the page available if its media cannot be read. */ }
    }
    void load()
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [owner, source])
  return source.startsWith('asset:') ? resolved?.owner === owner && resolved.source === source ? resolved.url : undefined : source
}
