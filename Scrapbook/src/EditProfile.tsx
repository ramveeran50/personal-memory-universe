import { ArrowLeft, Camera, ImageUp, Link2, Save, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { displayNameError } from './accounts'
import { readMedia } from './Memories'
import { SafeImage } from './media'
import { type Profile, type Space } from './model'

const fields = [
  ['handle', 'Username'], ['tagline', 'Tagline'], ['location', 'Location'],
  ['obsession', 'Current interests'], ['reading', 'Currently reading'],
  ['listening', 'On repeat'], ['dream', 'Dream destination'],
] as const satisfies ReadonlyArray<readonly [keyof Profile, string]>

export function EditProfile({ space, save, close }: { space: Space; save: (next: Space) => boolean; close: () => void }) {
  const [portrait, setPortrait] = useState(space.profile?.portrait ?? '')
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  async function choosePhoto(file?: File) {
    if (!file || uploading) return
    if (!file.type.startsWith('image/') || file.size > 2_000_000) {
      setPhotoError('Choose an image under 2 MB.')
      return
    }
    setUploading(true)
    setPhotoError('')
    try {
      const src = await readMedia(file)
      const preview = new Image()
      preview.src = src
      await preview.decode()
      setPortrait(src)
    } catch { setPhotoError('That file could not be opened as an image.') }
    finally { setUploading(false) }
  }

  function usePhotoLink() {
    try {
      const url = new URL(link.trim())
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported link')
      setPortrait(url.href)
      setLink('')
      setPhotoError('')
    } catch { setPhotoError('Enter an HTTP or HTTPS image link.') }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploading) return
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    const invalidName = displayNameError(name)
    if (invalidName) { setError(invalidName); return }
    const profile = { ...space.profile, portrait }
    for (const [key] of fields) profile[key] = String(data.get(key) ?? '').trim()
    if (save({ ...space, name, bio: String(data.get('bio')).trim(), profile })) close()
    else setError('Your profile could not be saved. Your previous profile is preserved.')
  }

  return <main className="wrap workspace profile-page">
    <button type="button" className="profile-back" onClick={close}><ArrowLeft size={16} aria-hidden="true"/> My journal</button>
    <header className="profile-heading"><h1>Edit profile<em>.</em></h1><p>Update the photo, bio and details shown on your journal.</p></header>
    <form className="form profile-form" onSubmit={submit}>
      <section className="profile-panel profile-photo-panel" aria-labelledby="profile-photo-heading">
        <h2 id="profile-photo-heading">Profile photo</h2>
        <div className="profile-photo-preview">{portrait ? <SafeImage src={portrait} alt="Profile photo preview"/> : <Camera size={36} strokeWidth={1.4} aria-hidden="true"/>}</div>
        <input ref={fileInput} type="file" accept="image/*" hidden disabled={uploading} onChange={event => {
          void choosePhoto(event.currentTarget.files?.[0])
          event.currentTarget.value = ''
        }}/>
        <button type="button" className="profile-upload" data-dragging={dragging} disabled={uploading} onClick={() => fileInput.current?.click()}
          onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragging(true) } }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
          onDrop={event => { event.preventDefault(); setDragging(false); void choosePhoto(event.dataTransfer.files[0]) }}>
          <span className="profile-upload-icon"><ImageUp size={19} aria-hidden="true"/></span>
          <span><strong>{uploading ? 'Reading photo…' : portrait ? 'Change photo' : 'Upload photo'}</strong><small>Browse or drop an image · Up to 2 MB</small></span>
        </button>
        {portrait && <button type="button" className="profile-remove" disabled={uploading} onClick={() => { setPortrait(''); setPhotoError('') }}><Trash2 size={15} aria-hidden="true"/> Remove photo</button>}
        <details className="profile-photo-link">
          <summary><Link2 size={16} aria-hidden="true"/> Use an image link</summary>
          <label>Image URL<input type="text" inputMode="url" value={link} onChange={event => setLink(event.target.value)} placeholder="https://…" onKeyDown={event => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (!uploading && link.trim()) usePhotoLink()
          }}/></label>
          <button type="button" className="button outline" disabled={uploading || !link.trim()} onClick={usePhotoLink}>Use link</button>
        </details>
        {photoError && <p className="profile-error" role="alert">{photoError}</p>}
      </section>
      <section className="profile-panel profile-details-panel" aria-labelledby="profile-details-heading">
        <h2 id="profile-details-heading">Personal details</h2>
        <label>Display name<input name="name" defaultValue={space.name} maxLength={60} required autoComplete="name"/></label>
        <label>Short bio<textarea name="bio" defaultValue={space.bio} maxLength={400} rows={3}/></label>
        <div className="profile-fields">{fields.map(([key,label]) => <label key={key}>{label}<input name={key} defaultValue={space.profile?.[key] ?? ''} maxLength={100}/></label>)}</div>
        {error && <p className="profile-error" role="alert">{error}</p>}
        <div className="profile-actions">
          <button type="button" className="button outline" onClick={close}>Cancel</button>
          <button className="button primary" disabled={uploading}><Save size={16} aria-hidden="true"/> Save profile</button>
        </div>
      </section>
    </form>
  </main>
}

