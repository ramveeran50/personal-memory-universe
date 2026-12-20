import { Dropdown } from './Dropdown'
import { ArrowDown, ArrowUp, Copy, ImagePlus, Save, Sticker, Trash2, Type } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { SafeImage } from './media'
import { photos } from './photos'
import { gradients } from './theme'
import { storeBookMedia, useBookMedia } from './bookMedia'
import { isSticker, StickerArt, StickerLibrary, stickerName, stickerTransfer } from './StickerLibrary'
import { uid, type Memory, type PageObject, type ScrapPage, type StickerPrefs } from './model'

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))
const papers = ['plain','dots','grid','lined','linen','cork','aurora','ink'] as const
const sourcePhotos = [{title:'Big Sur', media:photos.coast}, {title:'The coast', media:photos.waves}, {title:'Slow morning', media:photos.morning}, {title:'Desert dusk', media:photos.desert}]
function canvasStyle(page: ScrapPage) {
  return { backgroundColor: page.paper === 'ink' ? '#202832' : page.background, backgroundImage: page.paper === 'aurora' ? gradients.aurora : page.paper === 'ink' ? gradients.ink : undefined }
}
function objectStyle(item: PageObject) {
  return { left: item.x + '%', top: item.y + '%', width: item.size + '%', transform: 'rotate(' + item.rotation + 'deg)',
    opacity: item.opacity ?? 1, '--object-color': item.color,
    fontSize: item.type === 'sticker' ? item.size * .65 + 'cqw' : ['note','text','stamp'].includes(item.type) ? 'max(9px, ' + item.size * .12 + 'cqw)' : undefined } as React.CSSProperties
}
function objectClass(item: PageObject) {
  return 'canvas-object object-' + item.type + ' frame-' + (item.frame ?? 'polaroid') + ' object-font-' + (item.font ?? 'journal')
}
function LayerContent({ item, owner, controls = false }: { item: PageObject; owner: string; controls?: boolean }) {
  const src = useBookMedia(owner, item.type === 'photo' || item.type === 'video' ? item.value : '')
  if (item.type === 'photo' || item.type === 'video') return <>
    {src ? item.type === 'video' ? <video src={src} controls={controls} preload="metadata" muted={!controls} playsInline/> : <SafeImage draggable={false} src={src} alt=""/> : <span className="quiet">Media unavailable</span>}
    {!!item.caption && <span className="object-caption">{item.caption}</span>}
  </>
  if (item.type === 'sticker') return <StickerArt id={item.value}/>
  if (item.type === 'shape') return <i className={'layer-shape shape-' + item.value}/>
  return <>{item.value}</>
}
export function PagePreview({ page, owner }: { page: ScrapPage; owner: string }) {
  return <div className={'canvas book-preview paper-' + (page.paper ?? 'dots')} style={canvasStyle(page)} aria-hidden="true">
    {page.objects.map(item => <div key={item.id} className={objectClass(item)} style={objectStyle(item)}><LayerContent item={item} owner={owner}/></div>)}
  </div>
}
export function ScrapbookEditor({ page, owner, facing, right, memories, save, remove, onDirty, stickers, saveStickers }: { page: ScrapPage; owner: string; facing?: ScrapPage; right: boolean; memories: Memory[]; save: (page: ScrapPage) => boolean; remove: () => void; onDirty: (dirty: boolean) => void; stickers?: StickerPrefs; saveStickers: (prefs: StickerPrefs) => boolean }) {
  const [draft, setDraft] = useState<ScrapPage>(page)
  const [selectedId, select] = useState('')
  const [status, setStatus] = useState('')
  const [dirty, setDirty] = useState(false)
  const [library,setLibrary] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showStickers, setShowStickers] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const drag = useRef<{ id: string; x: number; y: number; startX: number; startY: number; width: number; height: number } | null>(null)
  const current = draft.objects.find(item => item.id === selectedId)
  const index = draft.objects.findIndex(item => item.id === selectedId)
  function change(patch: Partial<ScrapPage>) {
    setDraft(old => ({ ...old, ...patch })); setDirty(true); onDirty(true); setStatus('')
  }
  function patchObject(id: string, patch: Partial<PageObject>) {
    setDraft(old => ({ ...old, objects: old.objects.map(item => item.id === id ? { ...item, ...patch } : item) })); setDirty(true); onDirty(true); setStatus('')
  }
  function add(type: PageObject['type'], value: string, position?: { x: number; y: number }) {
    const id = uid()
    const shift = draft.objects.length % 8 * 4
    const object = { id, type, value, x: position?.x ?? 12 + shift, y: position?.y ?? 13 + shift, size: type === 'sticker' || type === 'stamp' ? 16 : type === 'tape' ? 27 : 35, rotation: type === 'note' || type === 'tape' ? -4 : 0 }
    setDraft(old => ({ ...old, objects: [...old.objects, object] })); setDirty(true); onDirty(true); setStatus(''); select(id)
  }
  function addSticker(id: string, position?: { x: number; y: number }) {
    if (!isSticker(id)) return
    add('sticker', id, position)
    saveStickers({ favourites: stickers?.favourites ?? [], recent: [id, ...(stickers?.recent ?? []).filter(value => value !== id)].slice(0, 20) })
  }
  async function addMedia(file?: File) {
    if (!file) return
    const video = file.type.startsWith('video/')
    if (!video && !file.type.startsWith('image/')) return setStatus('Choose an image or video file.')
    if (file.size > (video ? 24_000_000 : 8_000_000)) return setStatus(video ? 'Choose a video under 24 MB.' : 'Choose a photo under 8 MB.')
    setUploading(true)
    const pageNode = canvas.current
    try {
      const source = await storeBookMedia(owner, file)
      if (pageNode?.isConnected) add(video ? 'video' : 'photo', source)
    } catch { setStatus('The file could not be saved to browser storage.') } finally { setUploading(false) }
  }
  function start(event: PointerEvent<HTMLButtonElement>, item: PageObject) {
    const rect = canvas.current?.getBoundingClientRect()
    if (!rect || event.button !== 0) return
    select(item.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: item.id, x: item.x, y: item.y, startX: event.clientX, startY: event.clientY, width: rect.width, height: rect.height }
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const d = drag.current
    if (!d) return
    const x = event.clientX - d.startX
    const y = event.clientY - d.startY
    if (x || y) patchObject(d.id, { x: clamp(d.x + x / d.width * 100, 90), y: clamp(d.y + y / d.height * 100, 90) })
  }
  function keyMove(event: KeyboardEvent, item: PageObject) {
    const step = event.shiftKey ? 5 : 1
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!delta) return
    event.preventDefault()
    patchObject(item.id, { x: clamp(item.x + delta[0], 90), y: clamp(item.y + delta[1], 90) })
  }
  function layer(step: number) {
    const objects = [...draft.objects]
    const item = objects[index]
    if (!item || index + step < 0 || index + step >= objects.length) return
    objects.splice(index, 1)
    objects.splice(index + step, 0, item)
    change({ objects })
  }
  function duplicate() {
    if (!current) return
    const duplicate = { ...current,id:uid(), x:clamp(current.x + 4,90), y:clamp(current.y + 4,90) }
    change({ objects: [...draft.objects,duplicate] })
    select(duplicate.id)
  }
  function persist() {
    const updated = { ...draft, title: draft.title.trim() || 'Untitled page' }
    if (!save(updated)) { setStatus('Browser storage is full or unavailable. Remove a large photo and try again.'); return false }
    setDraft(updated); setDirty(false); onDirty(false); setStatus('Page saved.'); return true
  }
  return <section className="book-editor" aria-label="Scrapbook editor">
    <div className="split editor-title"><label className="field">Page title<input value={draft.title} maxLength={90} onChange={e => change({ title: e.target.value })}/></label><button className="button primary" onClick={persist}><Save size={17}/> Save page</button></div>
    <div className="editor-toolbar toolbar"><button className="button outline" onClick={() => upload.current?.click()} disabled={uploading}><ImagePlus size={17}/> Add photo or video</button><input ref={upload} hidden type="file" accept="image/*,video/*" onChange={e => { void addMedia(e.target.files?.[0]); e.target.value = '' }}/><button className="button outline" onClick={() => add('note', 'Write a little note…')}><Type size={17}/> Add note</button><button className="button outline" aria-expanded={showStickers} onClick={() => setShowStickers(!showStickers)}><Sticker size={17}/> Stickers</button></div>
    <div className="editor-extras toolbar">
      <button className="button outline" onClick={() => setLibrary(!library)} aria-expanded={library}>Photo library</button>
      <button className="button outline" onClick={() => add('text','A small headline')}>Add text</button>
      <button className="button outline" onClick={() => add('tape','')}>Add tape</button>
      <button className="button outline" onClick={() => add('stamp','AIR MAIL')}>Add stamp</button>
      <Dropdown aria-label="Add shape" value="" onValueChange={value => { if (value) add('shape',value) }}><option value="">Add shape</option><option value="circle">Circle</option><option value="arch">Arch</option><option value="diamond">Diamond</option></Dropdown>
    </div>
    {library && <div className="editor-library">{[...memories.filter(item => item.media), ...sourcePhotos.map(item => ({ ...item, video: false }))].map((item,i) => <button className="journal-tile" key={i} onClick={() => { add(item.video ? 'video' : 'photo',item.media!); setLibrary(false) }}>{item.video ? <video src={item.media} muted playsInline preload="metadata"/> : <SafeImage src={item.media} alt=""/>}<span>{item.title}</span></button>)}</div>}
    {showStickers && <StickerLibrary prefs={stickers} save={saveStickers} add={addSticker}/>}
    <div className="editor-grid">
      <div className={'book-spread' + (right ? ' active-right' : '')}>
      <div className={'canvas book-active paper-' + (draft.paper ?? 'dots')} ref={canvas} style={canvasStyle(draft)} aria-label="Scrapbook page" onClick={() => select('')} onDragOver={e => { if (e.dataTransfer.types.includes(stickerTransfer)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } }} onDrop={e => {
        const id = e.dataTransfer.getData(stickerTransfer)
        if (!id) return
        e.preventDefault()
        const rect = e.currentTarget.getBoundingClientRect()
        addSticker(id, { x: clamp((e.clientX - rect.left) / rect.width * 100 - 8, 84), y: clamp((e.clientY - rect.top) / rect.height * 100 - 8, 84) })
      }}>
        {!draft.objects.length && <p className="canvas-guide">Add a photo, note, or sticker to begin.</p>}
        {draft.objects.map(item => <button type="button" key={item.id} aria-label={item.type === 'photo' || item.type === 'video' ? item.caption || (item.type === 'photo' ? 'Photo layer' : 'Video layer') : stickerName(item.value) || item.type} aria-pressed={selectedId === item.id} className={objectClass(item) + (selectedId === item.id ? ' selected' : '')}
          style={objectStyle(item)}
          onClick={e => { e.stopPropagation(); select(item.id) }} onPointerDown={e => start(e, item)} onPointerMove={move} onLostPointerCapture={() => { drag.current = null }} onKeyDown={e => keyMove(e,item)}>
          <LayerContent item={item} owner={owner}/>
        </button>)}
      </div>
      {facing ? <PagePreview page={facing} owner={owner}/> : <div aria-hidden="true" className="canvas book-preview book-endpaper"/>}
      </div>
      <aside className="editor-inspector"><h2>Page tools</h2><label className="field">Background<input type="color" value={draft.background} onChange={e => change({ background: e.target.value })}/></label>
        <label className="field page-paper">Paper<Dropdown aria-label="Paper" value={draft.paper ?? 'dots'} onValueChange={value => change({paper:value as ScrapPage['paper']})}>{papers.map(paper => <option key={paper}>{paper}</option>)}</Dropdown></label>
        <label className="field page-paper">Page description<input value={draft.description ?? ''} maxLength={160} onChange={e => change({description:e.target.value})}/></label>
        {draft.objects.length > 0 && <label className="field page-paper">Select layer<Dropdown aria-label="Select layer" value={selectedId} onValueChange={value => select(value)}><option value="">No layer selected</option>{draft.objects.map((item,i) => <option key={item.id} value={item.id}>{i + 1} · {item.caption || item.type}</option>)}</Dropdown></label>}
        {current ? <div className="form">
          {['note','text','stamp'].includes(current.type) && <label>{current.type === 'note' ? 'Note' : 'Text'}<textarea value={current.value} maxLength={250} onChange={e => patchObject(current.id,{ value: e.target.value })}/></label>}
          {current.type === 'photo' && <><label>Caption<input value={current.caption ?? ''} maxLength={120} onChange={e => patchObject(current.id,{caption:e.target.value})}/></label><label>Frame<Dropdown aria-label="Frame" value={current.frame ?? 'polaroid'} onValueChange={value => patchObject(current.id,{frame:value as PageObject['frame']})}><option>polaroid</option><option>clean</option><option>bordered</option></Dropdown></label></>}
          {current.type === 'video' && <div className="inspector-video"><LayerContent item={current} owner={owner} controls/></div>}
          {current.type !== 'photo' && <label>Layer colour<input type="color" value={current.color ?? (current.type === 'note' ? '#fff9dc' : current.type === 'tape' ? '#d2b57c' : '#744a25')} onChange={e => patchObject(current.id,{color:e.target.value})}/></label>}
          {['note','text','stamp'].includes(current.type) && <label>Lettering<Dropdown aria-label="Lettering" value={current.font ?? 'journal'} onValueChange={value => patchObject(current.id,{font:value as PageObject['font']})}><option>journal</option><option>editorial</option><option>mono</option></Dropdown></label>}
          <label>Opacity · {Math.round((current.opacity ?? 1) * 100)}%<input type="range" min={15} max={100} value={Math.round((current.opacity ?? 1)*100)} onChange={e => patchObject(current.id,{opacity:Number(e.target.value)/100})}/></label>
          <label>Size · {current.size}%<input type="range" min={8} max={80} value={current.size} onChange={e => patchObject(current.id,{ size: Number(e.target.value) })}/></label>
          <label>Rotation · {current.rotation}°<input type="range" min={-180} max={180} value={current.rotation} onChange={e => patchObject(current.id,{ rotation: Number(e.target.value) })}/></label>
          <div className="toolbar"><button className="icon" aria-label="Send layer backward" disabled={index === 0} onClick={() => layer(-1)}><ArrowDown size={17}/></button><button className="icon" aria-label="Bring layer forward" disabled={index === draft.objects.length - 1} onClick={() => layer(1)}><ArrowUp size={17}/></button><button className="icon" aria-label="Duplicate layer" onClick={duplicate}><Copy size={17}/></button><button className="icon" aria-label="Remove layer" onClick={() => { change({ objects: draft.objects.filter(item => item.id !== current.id) }); select('') }}><Trash2 size={17}/></button></div>
        </div> : <p className="quiet">Select a layer to resize, rotate, or reorder it. Drag layers or move them with the arrow keys.</p>}
        <button className="text-button delete-page" onClick={() => { if (window.confirm('Delete this scrapbook page?')) remove() }}>Delete page</button>
      </aside>
    </div>
    <p role="status" className="editor-status">{status || (dirty ? 'Unsaved changes' : '')}</p>
  </section>
}
