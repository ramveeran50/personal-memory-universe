import { Dropdown } from './Dropdown'
import { useRef, useState, type FormEvent } from 'react'
import { BookOpen, Camera, Clapperboard, Compass, Heart, Music2, NotebookPen, Plus, Quote, Sparkles, Pin, Search, X } from 'lucide-react'
import { SafeImage } from './media'
import { DraggableCardBody, DraggableCardContainer } from './DraggableCard'
import { Arrow, Dialog } from './ui'
import { formatDate, kinds, today, uid, type Collection, type Kind, type Memory } from './model'

const fields = [
  ['subtitle','Subtitle'], ['category','Personal category'], ['creator','Author, artist or director'], ['location','Location'],
  ['year','Year'], ['rating','Rating or note'], ['duration','Duration'], ['attribution','Quote attribution'], ['exif','Camera details'],
] as const
const categoryFields: Partial<Record<Kind, string[]>> = {
  Movies: ['creator','year','rating','duration'], Music: ['creator','year','rating','duration'], Books: ['creator','year','rating'],
  Quotes: ['attribution'], Travel: ['location','exif'], 'Photos & videos': ['location','exif','duration'],
}
const icons = [Camera, Clapperboard, Music2, BookOpen, Quote, Compass, NotebookPen, Heart, Sparkles]
export function readMedia(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
export function MemoryTile({ entry, open }: { entry: Memory; open: () => void }) {
  const Icon = icons[kinds.indexOf(entry.kind)] ?? NotebookPen
  return <button className={'memory-tile kind-' + kinds.indexOf(entry.kind)} onClick={open}>
    {entry.media ? <div className="memory-image">{entry.video ? <video src={entry.media} muted preload="metadata" aria-label={entry.title}/> : <SafeImage src={entry.media} alt="" loading="lazy"/>}</div> : <div className="memory-art" style={entry.accent ? { background: `linear-gradient(145deg, ${entry.accent}, #201b2b)`, color: '#fff' } : undefined}><Icon size={30} strokeWidth={1.3}/>{entry.kind === 'Quotes' ? <q>{entry.text}</q> : ['Books','Music','Movies'].includes(entry.kind) && <><strong>{entry.title}</strong><small>{entry.creator || entry.year}</small></>}</div>}
    <div className="tile-copy"><span className="eyebrow">{entry.pinned && <Pin size={12}/>} {(entry.category || entry.kind).toUpperCase()}</span><h3>{entry.title}</h3><Arrow/></div>
  </button>
}
export function MemoryForm({ entry, kind, close, save }: { entry?: Memory; kind?: Kind; close: () => void; save: (entry: Memory) => boolean }) {
  const [status, setStatus] = useState('')
  const [working, setWorking] = useState(false)
  const [category, setCategory] = useState(entry?.kind ?? kind ?? kinds[0])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const title = String(data.get('title')).trim()
    if (!title) return setStatus('Enter a title for this memory.')
    setWorking(true); setStatus('')
    try {
      const file = data.get('file')
      const url = String(data.get('url')).trim()
      const picked = file instanceof File && file.size > 0
      if (picked && !/^image\/|^video\//.test(file.type)) return setStatus('Choose an image or video file.')
      if (picked && file.size > 2_000_000) return setStatus('Choose a file under 2 MB or use a media link.')
      if (url && !/^https?:\/\//i.test(url)) return setStatus('Enter an HTTP or HTTPS media link.')
      const clear = data.has('clear')
      const media = picked ? await readMedia(file) : url || (clear ? undefined : entry?.media)
      const video = picked ? file.type.startsWith('video/') : url ? data.has('video') : !clear && entry?.video
      const metadata = Object.fromEntries(fields.map(([key]) => [key, String(data.get(key) ?? entry?.[key] ?? '').trim() || undefined]))
      const tags = [...new Set(String(data.get('tags') ?? '').split(',').map(tag => tag.trim()).filter(Boolean))]
      if (save({ ...metadata, tags, pinned: data.has('pinned'), accent: String(data.get('accent') || '') || undefined, id: entry?.id ?? uid(), title, text: String(data.get('text')).trim(), date: String(data.get('date')), kind: data.get('kind') as Kind, media, video })) close()
      else setStatus('Browser storage is full or unavailable. Try a smaller file or a media link.')
    } catch { setStatus('The file could not be read.') } finally { setWorking(false) }
  }
  return <Dialog title={entry ? 'Edit memory' : 'Keep a memory'} onClose={close}><form className="form" onSubmit={submit}>
    <label>Title<input name="title" required maxLength={100} defaultValue={entry?.title}/></label>
    <label>Category<Dropdown aria-label="Category" name="kind" value={category} onValueChange={value => setCategory(value as Kind)}>{kinds.map(kind => <option key={kind}>{kind}</option>)}</Dropdown></label>
    <label>Date<input type="date" name="date" required defaultValue={entry?.date ?? today()}/></label>
    <label>What do you want to remember?<textarea name="text" maxLength={3000} defaultValue={entry?.text}/></label>
    <label>Photo or video (up to 2 MB)<input type="file" name="file" accept="image/*,video/*"/></label>
    <label>Direct media link<input type="url" name="url" placeholder="https://…" /></label>
    <label className="check"><input type="checkbox" name="video"/> The media link is a video</label>
    {entry?.media && <label className="check"><input type="checkbox" name="clear"/> Remove current media</label>}
    <details className="details"><summary>Tags and memory details</summary><div className="form">
      <label>Tags, separated by commas<input name="tags" maxLength={240} defaultValue={entry?.tags?.join(', ')}/></label>
      {fields.filter(([key]) => ['subtitle','category'].includes(key) || categoryFields[category]?.includes(key) || entry?.[key]).map(([key,label]) => <label key={key}>{label}<input name={key} maxLength={120} defaultValue={entry?.[key]}/></label>)}
      <label>Artwork colour<Dropdown aria-label="Artwork colour" name="accent" defaultValue={entry?.accent ?? ''}><option value="">Category default</option><option value="#6f325e">Mulberry</option><option value="#375776">Blue hour</option><option value="#3d6051">Cypress</option><option value="#974b35">Terracotta</option></Dropdown></label>
    </div></details>
    <label className="check"><input type="checkbox" name="pinned" defaultChecked={entry?.pinned}/> Pin this memory</label>
    {status && <p role="alert" className="error">{status}</p>}
    <button className="button primary" disabled={working}>{working ? 'Saving…' : 'Save memory'} <Arrow /></button>
  </form></Dialog>
}
export function MemoryDetail({ entry, close, edit, pin, remove }: { entry: Memory; close: () => void; edit?: () => void; pin?: () => void; remove?: () => void }) {
  return <Dialog title={entry.title} onClose={close}><p className="eyebrow">{entry.kind} · {formatDate(entry.date)}</p>{entry.media && (entry.video ? <video className="detail-media" src={entry.media} controls playsInline/> : <SafeImage className="detail-media" src={entry.media} alt={entry.title}/>)}
    {entry.text && <p className="preserve">{entry.text}</p>}
    {entry.subtitle && <p>{entry.subtitle}</p>}
    <dl className="memory-meta">{fields.filter(([key]) => key !== 'subtitle' && entry[key]).map(([key,label]) => <div className="split" key={key}><dt>{label}</dt><dd>{entry[key]}</dd></div>)}</dl>
    {!!entry.tags?.length && <ul className="tag-list">{entry.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
    <div className="toolbar">
      {edit && <button className="button outline" onClick={edit}>Edit memory <Arrow/></button>}
      {pin && <button className="button outline" aria-pressed={!!entry.pinned} onClick={pin}><Pin size={15}/> {entry.pinned ? 'Unpin' : 'Pin memory'}</button>}
      {remove && <button className="button outline" onClick={() => { if (window.confirm('Delete this memory from your journal, collections and stories?')) remove() }}>Delete memory</button>}
    </div>
  </Dialog>
}
export function MemoryPicker({ memories, selected, onChange }: { memories: Memory[]; selected: string[]; onChange: (ids: string[]) => void }) {
  return <fieldset className="memory-picker"><legend>Memories</legend>{memories.length ? memories.map(entry => <label className="check" key={entry.id}><input type="checkbox" checked={selected.includes(entry.id)} onChange={e => onChange(e.target.checked ? [...selected, entry.id] : selected.filter(id => id !== entry.id))}/>{entry.title}</label>) : <p className="quiet">Add a memory to your journal first.</p>}</fieldset>
}
export function Collections({ collections, memories, selected, select, save, openMemory, add, pin, motion }: { collections: Collection[]; memories: Memory[]; selected?: string; select: (id?: string) => void; save: (collection: Collection) => boolean; openMemory: (id: string) => void; add: (kind?: Kind, collectionId?: string) => void; pin: (entry: Memory) => void; motion: boolean }) {
  const [edit, setEdit] = useState<'new' | 'edit' | null>(null)
  const [ids, setIds] = useState<string[]>([])
  const [filter, setFilter] = useState<Kind | 'All memories'>('All memories')
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const [pinned, setPinned] = useState(false)
  const [sort, setSort] = useState('collection')
  const [personalCategory, setPersonalCategory] = useState('')
  const personalCategories = [...new Set(memories.flatMap(item => item.category ? [item.category] : []))]
  const current = collections.find(collection => collection.id === selected)
  const entries = current ? current.memoryIds.flatMap(id => memories.filter(entry => entry.id === id)) : memories.filter(entry => filter === 'All memories' || filter === entry.kind)
  const queryText = query.trim().toLocaleLowerCase()
  const visible = entries.filter(item => (!pinned || item.pinned) && (!personalCategory || item.category === personalCategory) &&
    [item.title, item.text, item.kind, item.category, item.creator, item.location, item.attribution, item.subtitle, ...item.tags ?? []].join(' ').toLocaleLowerCase().includes(queryText))
  if (sort !== 'collection') visible.sort((first, second) => sort === 'title' ? first.title.localeCompare(second.title) : sort === 'oldest' ? first.date.localeCompare(second.date) : second.date.localeCompare(first.date))
  const view = current?.kind ?? filter
  const photoGallery = view === 'All memories' || view === 'Travel' || view === 'Photos & videos'
  const narrowed = !!(queryText || pinned || personalCategory || !current && filter !== 'All memories')
  function clearFilters() {
    setQuery('')
    setPinned(false)
    setPersonalCategory('')
    setFilter('All memories')
  }
  return <main className="wrap workspace">
    <div className="page-head split"><div><span className="eyebrow">YOUR JOURNAL</span><h1>Collections<em>.</em></h1><p>Gather the memories and favourites that belong together.</p></div><button className="button primary" onClick={() => { setIds([]); setEdit('new') }}><Plus size={17}/> New collection</button></div>
    <div className="collection-nav" aria-label="Collections"><button className={'button ' + (!current ? 'dark' : 'outline')} aria-current={!current ? 'page' : undefined} onClick={() => select()}>All memories</button>{collections.map(item => <button key={item.id} className={'button ' + (current?.id === item.id ? 'dark' : 'outline')} aria-current={current?.id === item.id ? 'page' : undefined} onClick={() => select(item.id)}>{item.title}</button>)}</div>
    <section className="memory-workbench" aria-labelledby="memory-library-heading">
      <div className="memory-workbench-head"><h2 id="memory-library-heading">{current?.title ?? 'All memories'}</h2><div className="toolbar">{current && <button className="button outline" onClick={() => { setIds(current.memoryIds); setEdit('edit') }}>Edit collection</button>}<button className="button primary" onClick={() => add(current?.kind ?? (filter === 'All memories' ? undefined : filter), current?.id)}><Plus size={16} aria-hidden="true"/> Add memory</button></div></div>
      <div className="collection-filters">
        <div className="memory-filter-search"><label className="memory-filter-caption" htmlFor="memory-search">Search</label>
          <div className="memory-search-box"><Search size={19} aria-hidden="true"/><input ref={search} id="memory-search" type="search" aria-label="Search memories" placeholder="Find a memory, place or tag" value={query} onChange={e => setQuery(e.target.value)}/>
            {query && <button className="memory-search-clear" type="button" aria-label="Clear search" onClick={() => { setQuery(''); search.current?.focus() }}><X size={16} aria-hidden="true"/></button>}
          </div>
        </div>
        {!current && <div className="memory-filter-control"><span className="memory-filter-caption">Type</span><Dropdown aria-label="Filter memories" value={filter} onValueChange={value => setFilter(value as typeof filter)}><option value="All memories">All types</option>{kinds.map(kind => <option key={kind}>{kind}</option>)}</Dropdown></div>}
        {!!personalCategories.length && <div className="memory-filter-control"><span className="memory-filter-caption">Category</span><Dropdown aria-label="Personal category" value={personalCategory} onValueChange={setPersonalCategory}><option value="">All categories</option>{personalCategories.map(item => <option key={item}>{item}</option>)}</Dropdown></div>}
        <div className="memory-filter-control"><span className="memory-filter-caption">Sort by</span><Dropdown aria-label="Sort memories" value={sort} onValueChange={setSort}><option value="collection">Saved order</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title</option></Dropdown></div>
        <button type="button" className="memory-pin-filter" aria-pressed={pinned} onClick={() => setPinned(!pinned)}><Pin size={16} fill={pinned ? 'currentColor' : 'none'} aria-hidden="true"/> Pinned only</button>
      </div>
      <div className="memory-workbench-foot"><span role="status">{visible.length} {visible.length === 1 ? 'memory' : 'memories'}{narrowed ? ' found' : ''}</span>{narrowed && <button className="text-button" onClick={clearFilters}>Clear filters</button>}</div>
    </section>
    {visible.length ? <DraggableCardContainer className={'tiles collection-layout collection-' + kinds.indexOf(view as Kind) + (photoGallery ? ' print-grid' : '')} enabled={motion}>
      {visible.map(entry => {
        const contents = <><MemoryTile entry={entry} open={() => openMemory(entry.id)}/><button className="entry-pin icon" aria-label={(entry.pinned ? 'Unpin ' : 'Pin ') + entry.title} aria-pressed={!!entry.pinned} onClick={() => pin(entry)}><Pin size={15} fill={entry.pinned ? 'currentColor' : 'none'}/></button></>
        return photoGallery && entry.media && !entry.video
          ? <DraggableCardBody className="collection-entry memory-print-card" key={entry.id}>{contents}</DraggableCardBody>
          : <div className="collection-entry" key={entry.id}>{contents}</div>
      })}
    </DraggableCardContainer> : <p className="empty">{narrowed ? 'No memories match these filters.' : 'No memories in this view yet.'}</p>}
    {edit && <Dialog title={edit === 'edit' ? 'Edit collection' : 'New collection'} onClose={() => setEdit(null)}><form className="form" onSubmit={e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const title = String(data.get('title')).trim()
      if (!title) { (e.currentTarget.elements.namedItem('title') as HTMLInputElement).reportValidity(); return }
      const id = edit === 'edit' && current ? current.id : uid()
      if (save({ id, title, kind: data.get('kind') as Kind, memoryIds: ids })) { select(id); setEdit(null) }
    }}>
      <label>Title<input name="title" required pattern=".*\S.*" defaultValue={edit === 'edit' ? current?.title : ''} maxLength={100}/></label><label>Collection type<Dropdown aria-label="Collection type" name="kind" defaultValue={edit === 'edit' ? current?.kind : undefined}>{kinds.map(kind => <option key={kind}>{kind}</option>)}</Dropdown></label>
      <MemoryPicker memories={memories} selected={ids} onChange={setIds}/>
      <button className="button primary">Save collection <Arrow/></button>
    </form></Dialog>}
  </main>
}

