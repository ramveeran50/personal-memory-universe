import { BookOpen, ChevronLeft, ChevronRight, Copy, Plus, Settings2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { storeBookMedia, useBookMedia } from './bookMedia'
import { Dropdown } from './Dropdown'
import { SafeImage } from './media'
import { uid, type ScrapBook, type ScrapPage, type Space } from './model'
import { PagePreview, ScrapbookEditor } from './Scrapbooks'
import { Dialog } from './ui'

const looseLeafId = 'loose-leaf'
const newBook = (): ScrapBook => ({ id: uid(), title: 'Untitled scrapbook', color: '#314e48', style: 'linen', pageIds: [] })
const newPage = (): ScrapPage => ({ id: uid(), title: 'Untitled page', background: '#f1e5c7', objects: [] })
function listBooks(space: Space) {
  const books = space.books ?? []
  const assigned = new Set(books.flatMap(book => book.pageIds))
  const pageIds = space.pages.filter(page => !assigned.has(page.id)).map(page => page.id)
  if (!pageIds.length) return books
  const archive = books.find(book => book.id === looseLeafId)
  if (archive) return books.map(book => book === archive ? { ...book, pageIds: [...book.pageIds, ...pageIds] } : book)
  return [{ id: looseLeafId, title: 'My first scrapbook', color: '#314e48', style: 'linen' as const, pageIds }, ...books]
}
function bookPath(book: string, page?: string) {
  return 'scrapbooks/book/' + book + (page ? '/' + page : '')
}
function Cover({ book, owner }: { book: ScrapBook; owner: string }) {
  const image = useBookMedia(owner, book.cover ?? '')
  return <div className={'book-cover cover-' + book.style} style={{ '--cover-colour': book.color } as React.CSSProperties}>
    {image && <SafeImage src={image} alt=""/>}
    <span>{book.title}</span>
  </div>
}
type Props = {
  owner: string
  space: Space
  selectedBook?: string
  selectedPage?: string
  go: (route: string) => void
  save: (space: Space) => boolean
  savePage: (page: ScrapPage) => boolean
  canLeave: () => boolean
  onDirty: (dirty: boolean) => void
}
export function Books({ owner, space, selectedBook, selectedPage, go, save, savePage, canLeave, onDirty }: Props) {
  const [coverDraft, setCoverDraft] = useState<ScrapBook>()
  const [coverIssue, setCoverIssue] = useState('')
  const [uploading, setUploading] = useState(false)
  const coverRequest = useRef(0)
  const books = listBooks(space)
  const book = books.find(item => selectedBook ? item.id === selectedBook : selectedPage && item.pageIds.includes(selectedPage))
  const pages = book?.pageIds.flatMap(id => space.pages.filter(page => page.id === id)) ?? []
  const page = pages.find(item => item.id === selectedPage) ?? pages[0]
  const index = page ? pages.indexOf(page) : -1
  const right = index % 2 === 1
  const facing = pages[index + (right ? -1 : 1)]
  function putBook(value: ScrapBook, nextPages = space.pages) {
    const nextBooks = books.some(item => item.id === value.id) ? books.map(item => item.id === value.id ? value : item) : [...books, value]
    return save({ ...space, books: nextBooks, pages: nextPages })
  }
  function openCover(value: ScrapBook) {
    coverRequest.current += 1
    setCoverDraft(value)
    setCoverIssue('')
    setUploading(false)
  }
  function closeCover() {
    coverRequest.current += 1
    setCoverDraft(undefined)
  }
  async function uploadCover(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 8_000_000) { setCoverIssue('Choose an image under 8 MB.'); return }
    const request = ++coverRequest.current
    setUploading(true)
    setCoverIssue('')
    try {
      const cover = await storeBookMedia(owner,file)
      if (coverRequest.current === request) setCoverDraft(current => current && { ...current, cover })
    } catch {
      if (coverRequest.current === request) setCoverIssue('The cover could not be saved to browser storage.')
    } finally {
      if (coverRequest.current === request) setUploading(false)
    }
  }
  function addPage(duplicate?: ScrapPage) {
    if (!book || !canLeave()) return
    const next = duplicate ? { ...duplicate, id: uid(), title: (duplicate.title + ' copy').slice(0,90), objects: duplicate.objects.map(item => ({ ...item, id: uid() })) } : newPage()
    const ids = [...book.pageIds]
    ids.splice(duplicate ? ids.indexOf(duplicate.id) + 1 : ids.length, 0, next.id)
    if (putBook({ ...book, pageIds: ids }, [...space.pages,next])) { onDirty(false); go(bookPath(book.id,next.id)) }
  }
  function removePage() {
    if (!book || !page) return
    const ids = book.pageIds.filter(id => id !== page.id)
    if (putBook({ ...book, pageIds: ids }, space.pages.filter(item => item.id !== page.id))) {
      onDirty(false)
      go(bookPath(book.id,ids[Math.min(index,ids.length - 1)]))
    }
  }
  function movePage(step: number) {
    if (!book || !page || !pages[index + step] || !selectedPage && !canLeave()) return
    const ids = [...book.pageIds]
    const from = ids.indexOf(page.id)
    const to = ids.indexOf(pages[index + step].id)
    ids[from] = ids[to]
    ids[to] = page.id
    if (putBook({ ...book, pageIds: ids }) && !selectedPage) { onDirty(false); go(bookPath(book.id,page.id)) }
  }
  function turn(target: number) {
    const next = pages[target]
    if (book && next) go(bookPath(book.id,next.id))
  }
  return <main className="wrap workspace">
    {book ? <>
      <button className="text-button" onClick={() => go('scrapbooks')}>← All scrapbooks</button>
      <div className="page-head split book-heading"><div><span className="eyebrow">SCRAPBOOK EDITOR</span><h1>{book.title}<em>.</em></h1></div><div className="toolbar"><button className="button outline" onClick={() => openCover(book)}><Settings2 size={17}/> Cover settings</button><button className="button primary" onClick={() => addPage()}><Plus size={17}/> Add page</button></div></div>
      {!!pages.length && <div className="book-controls">
        <div className="split"><div className="toolbar"><button className="icon" aria-label="Previous page" disabled={index <= 0} onClick={() => turn(index - 1)}><ChevronLeft size={20}/></button><span aria-live="polite">Page {index + 1} of {pages.length}</span><button className="icon" aria-label="Next page" disabled={index >= pages.length - 1} onClick={() => turn(index + 1)}><ChevronRight size={20}/></button></div>
        <div className="toolbar"><button className="button outline" disabled={index <= 0} onClick={() => movePage(-1)}>Move earlier</button><button className="button outline" disabled={index >= pages.length - 1} onClick={() => movePage(1)}>Move later</button><button className="button outline" onClick={() => addPage(page)}><Copy size={15}/> Duplicate page</button></div></div>
        <div className="book-thumbnails" aria-label="Book pages">{pages.map((item,i) => <button className="book-thumb" key={item.id} aria-current={item === page ? 'page' : undefined} aria-label={'Page ' + (i + 1) + ', ' + item.title} onClick={() => turn(i)}><PagePreview page={item} owner={owner}/><span>{i + 1}. {item.title}</span></button>)}</div>
      </div>}
      {page ? <ScrapbookEditor key={page.id} page={page} owner={owner} facing={facing} right={right} memories={space.memories} save={savePage} remove={removePage} onDirty={onDirty} stickers={space.stickers} saveStickers={stickers => save({ ...space, stickers })}/> :
        <div className="empty"><p>This scrapbook is empty.</p><button className="button primary" onClick={() => addPage()}>Add the first page</button></div>}
    </> : <>
      <div className="page-head split"><div><span className="eyebrow">YOUR JOURNAL</span><h1>Scrapbooks<em>.</em></h1><p>Collect the pages you want to keep together.</p></div><button className="button primary" onClick={() => openCover(newBook())}><Plus size={17}/> New scrapbook</button></div>
      {books.length ? <div className="book-shelf">{books.map(item => <button className="shelf-item" key={item.id} onClick={() => go(bookPath(item.id,item.pageIds[0]))}><Cover book={item} owner={owner}/><span><BookOpen size={15}/> {item.pageIds.length} {item.pageIds.length === 1 ? 'page' : 'pages'}</span></button>)}</div> : <p className="empty">Create a scrapbook to start making pages.</p>}
    </>}
    {coverDraft && <Dialog title={books.some(item => item.id === coverDraft.id) ? 'Cover settings' : 'New scrapbook'} onClose={closeCover}>
      <form className="form cover-form" onSubmit={e => {
        e.preventDefault()
        const next = { ...coverDraft, title: coverDraft.title.trim() || 'Untitled scrapbook' }
        if (books.some(item => item.id === next.id)) { if (putBook(next)) closeCover(); return }
        const first = newPage()
        if (putBook({ ...next, pageIds: [first.id] }, [...space.pages,first])) { closeCover(); go(bookPath(next.id,first.id)) }
      }}>
        <Cover book={coverDraft} owner={owner}/>
        <label>Book title<input value={coverDraft.title} maxLength={90} onChange={e => setCoverDraft({ ...coverDraft, title: e.target.value })}/></label>
        <label>Cover colour<input type="color" value={coverDraft.color} onChange={e => setCoverDraft({ ...coverDraft, color: e.target.value })}/></label>
        <label>Cover style<Dropdown aria-label="Cover style" value={coverDraft.style} onValueChange={value => setCoverDraft({ ...coverDraft, style: value as ScrapBook['style'] })}><option value="linen">Linen</option><option value="glow">Gradient</option><option value="paper">Paper</option></Dropdown></label>
        <label>Cover image<input type="file" accept="image/*" onChange={e => { void uploadCover(e.target.files?.[0]); e.target.value = '' }}/></label>
        {coverDraft.cover && <button type="button" className="text-button" onClick={() => { coverRequest.current += 1; setUploading(false); setCoverDraft({ ...coverDraft, cover: undefined }) }}>Remove cover image</button>}
        {coverIssue && <p role="alert">{coverIssue}</p>}
        <button className="button primary" type="submit" disabled={uploading}>{uploading ? 'Uploading…' : book ? 'Save cover' : 'Create scrapbook'}</button>
      </form>
    </Dialog>}
  </main>
}
