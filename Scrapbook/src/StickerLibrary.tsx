import { Heart, Search } from 'lucide-react'
import { useState } from 'react'
import type { StickerPrefs } from './model'

const packs = [
  { title: 'Flowers & plants', names: ['Wildflower','Fern'], ink: '#607a4f', fill: '#e7b2bd', art: ['M48 83V38M48 65Q20 39 23 63Q34 76 48 65M48 59Q78 33 76 57Q63 67 48 59M48 30C17 31 26 5 48 22C72 4 81 32 48 30Z','M37 83Q62 55 63 12M59 37Q30 11 30 26Q34 43 59 37ZM53 54Q21 32 21 47Q27 62 53 54ZM44 71Q74 70 79 48Q55 48 44 71Z'] },
  { title: 'Stars & celestial objects', names: ['North star','Crescent'], ink: '#595280', fill: '#f4cf79', art: ['M48 6 57 36 87 48 57 57 48 90 38 57 8 48 37 37Z','M60 10A37 37 0 1 0 83 69Q35 72 60 10Z M74 17 77 26 86 29 77 32 74 41 71 32 62 29 71 26Z'] },
  { title: 'Hearts & emotions', names: ['Love note','Happy face'], ink: '#903e54', fill: '#f7a4ad', art: ['M48 80 16 49C-3 24 30 7 48 32C63 7 99 20 82 49Z','M48 10A38 38 0 1 0 48 86A38 38 0 0 0 48 10Z M33 38h1m28 0h1M30 54Q48 76 66 54'] },
  { title: 'Travel & adventure', names: ['Mountain badge','Airmail plane'], ink: '#356c6a', fill: '#a8d9c8', art: ['M8 75 43 16 62 47 72 32 90 75Z M29 40l14 10 12-15','M87 12 53 82 42 52 12 41Z M42 52 75 23'] },
  { title: 'Music & movies', names: ['Vinyl record','Cinema slate'], ink: '#423951', fill: '#c1aadc', art: ['M48 9A39 39 0 1 0 48 87A39 39 0 0 0 48 9ZM48 34A14 14 0 1 0 48 62A14 14 0 0 0 48 34Z M22 45Q23 28 41 22 M55 74Q74 68 75 53','M15 38H82V79H15Z M15 35 10 20 76 8 80 23Z M25 18l13 12m10-17 13 12M29 54h38m-38 12h21'] },
  { title: 'Vintage decorations', names: ['Library label','Wax seal'], ink: '#7b503b', fill: '#ead1a0', art: ['M7 32Q22 33 22 20H74Q74 33 89 32V65Q74 65 74 78H22Q22 65 7 65Z M28 44h40m-40 12h31','M48 10Q60 17 72 17L79 31 88 48 78 63 70 79 48 87 31 80 15 67 9 49 17 33 25 19Z M48 31 54 42 67 44 57 52 59 66 48 59 37 66 39 52 29 44 42 42Z'] },
  { title: 'Washi tape', names: ['Diagonal washi','Wavy washi'], ink: '#81576c', fill: '#f2c5bc', art: ['M7 32 89 30 86 42 91 52 87 65 6 66 10 55 5 46Z M13 60l26-26m-4 30 29-30m-5 30 24-24','M7 29H89L83 40 90 50 84 64H7L12 53 5 43Z M12 43Q19 32 27 43T43 43 59 43 75 43M14 55Q21 45 29 55T45 55 61 55 77 55'] },
  { title: 'Postage stamps', names: ['Desert post','Moon post'], ink: '#a65b52', fill: '#f3d8b3', art: ['M13 15H83V82H13Z M19 21H77V76H19Z M24 70 39 46 54 61 63 50 72 70Z M58 31a5 5 0 1 0 1 0','M13 15H83V82H13Z M19 21H77V76H19Z M55 31A19 19 0 1 0 66 60Q38 63 55 31Z'] },
  { title: 'Hand-drawn doodles', names: ['Looping arrow','Little sparkle'], ink: '#374d73', fill: 'none', art: ['M10 72C40 83 65 26 42 25C20 25 33 66 77 31M63 27l17 2-2 17','M48 8Q50 44 79 48Q52 50 48 88Q45 54 17 48Q43 44 48 8ZM15 16l9 8m54 44 9 8'] },
  { title: 'Cute illustrations', names: ['Sleepy cloud','Little mushroom'], ink: '#58677d', fill: '#d4e4ef', art: ['M24 73Q3 68 11 51Q16 41 29 43Q31 21 50 23Q67 24 72 45Q93 43 88 61Q85 74 24 73Z M32 58q5 7 10 0m12 0q5 7 10 0','M10 51Q14 15 48 14Q80 15 87 51Q50 66 10 51Z M39 58v18q8 11 19 0V58M29 37a5 5 0 1 0 1 0m25-13a6 6 0 1 0 1 0'] },
]
const stickers = packs.flatMap((pack, index) => pack.names.map((name, item) => ({
  id: 'sticker-' + index + '-' + item, name, category: pack.title, ink: pack.ink, fill: pack.fill, path: pack.art[item],
})))
const emptyPrefs: StickerPrefs = { favourites: [], recent: [] }
export const stickerTransfer = 'application/x-scrapbook-sticker'
export const isSticker = (id: string) => stickers.some(sticker => sticker.id === id)
export const stickerName = (id: string) => stickers.find(sticker => sticker.id === id)?.name ?? id

export function StickerArt({ id }: { id: string }) {
  const sticker = stickers.find(item => item.id === id)
  if (!sticker) return <>{id}</>
  return <svg viewBox="0 0 96 96" aria-hidden="true"><path d={sticker.path} fill={sticker.fill} fillRule="evenodd" stroke={sticker.ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

export function StickerLibrary({ prefs = emptyPrefs, save, add }: { prefs?: StickerPrefs; save: (prefs: StickerPrefs) => boolean; add: (id: string) => void }) {
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState<string>()
  const filtered = tab === 'Recent' ? prefs.recent.flatMap(id => stickers.filter(s => s.id === id)) : stickers.filter(s => tab === 'All' || tab === s.category || tab === 'Favourites' && prefs.favourites.includes(s.id))
  const shown = filtered.filter(s => (s.name + ' ' + s.category).toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="sticker-library" aria-label="Sticker library">
    <div className="split"><h2>Sticker library</h2><label className="sticker-search"><Search size={15}/><input aria-label="Search stickers" placeholder="Search stickers" value={query} onChange={e => setQuery(e.target.value)}/></label></div>
    <div className="sticker-categories" aria-label="Sticker categories">{['All','Recent','Favourites', ...packs.map(pack => pack.title)].map(category => <button type="button" className="button outline" key={category} aria-pressed={tab === category} onClick={() => setTab(category)}>{category}</button>)}</div>
    {preview && <div className="sticker-preview"><StickerArt id={preview}/><strong>{stickerName(preview)}</strong><button className="button primary" onClick={() => add(preview)}>Place sticker</button><button className="text-button" onClick={() => setPreview(undefined)}>Close preview</button></div>}
    <div className="sticker-grid">{shown.map(sticker => {
      const saved = prefs.favourites.includes(sticker.id)
      return <div className="sticker-tile" key={sticker.id}>
        <button className="sticker-place" draggable onDragStart={e => { e.dataTransfer.setData(stickerTransfer, sticker.id); e.dataTransfer.effectAllowed = 'copy' }} onClick={() => add(sticker.id)} aria-label={'Add ' + sticker.name}><StickerArt id={sticker.id}/><span>{sticker.name}</span></button>
        <div className="split"><button className="text-button" onClick={() => setPreview(sticker.id)} aria-label={'Preview ' + sticker.name}>Preview</button><button className="icon" aria-pressed={saved} aria-label={'Favourite ' + sticker.name} onClick={() => save({ ...prefs, favourites: saved ? prefs.favourites.filter(id => id !== sticker.id) : [...prefs.favourites, sticker.id] })}><Heart size={16} fill={saved ? 'currentColor' : 'none'}/></button></div>
      </div>
    })}</div>
    {!shown.length && <p className="quiet">No stickers here yet.</p>}
  </section>
}
