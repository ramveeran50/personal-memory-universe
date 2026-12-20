import { Dropdown } from './Dropdown'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Pause, Play, Plus, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MemoryPicker } from './Memories'
import { SafeImage } from './media'
import { RecapScene } from './RecapScene'
import { formatDate, uid, type Memory, type Profile, type SceneLayout, type Story, type StoryPreset, type StorySceneSettings } from './model'
import { Arrow, Dialog } from './ui'
import './story-player.css'

const layouts: Record<SceneLayout,string> = {
  cover: 'Gradient cover', spotlight: 'Photo spotlight', highlights: 'Memory highlights', world: 'My World', timeline: 'Timeline',
  quote: 'Quote', split: 'Split story', collage: 'Full-screen collage', closing: 'Closing scene', text: 'Text scene',
}
const sceneDuration = 6000
type Chapter = 'highlights' | 'world' | 'timeline' | 'quote'
interface Preset { name: string; description: string; sequence: SceneLayout[]; colors: string[]; chapters?: Chapter[] }
export const storyPresets: Record<StoryPreset,Preset> = {
  classic: { name: 'Photo Journal', description: 'An intimate sequence of full-photo and text scenes.', sequence: ['spotlight'], colors: [] },
  afterglow: { name: 'Afterglow', description: 'Bold gradient covers, big photos and a closing note.', sequence: ['spotlight','split','quote'], colors: ['#683b78','#84435c','#234c56','#6f412d'] },
  fieldnotes: { name: 'Field Notes', description: 'A dated timeline with split photographs and quotes.', sequence: ['split','quote','spotlight'], colors: ['#394e38','#564267','#61502d','#375e64'] },
  constellation: { name: 'Constellation', description: 'Overlapping prints, your interests and a highlight reel.', sequence: ['collage','highlights','text'], colors: ['#352b67','#59306c','#314469','#793950'] },
  neon: { name: 'Neon Universe', description: 'Electric gradients, an orbital cover and fast-cut highlights.', sequence: ['spotlight','collage','split'], colors: ['#17113c','#312173','#194567'], chapters: ['highlights','world'] },
  sunset: { name: 'Sunset Recap', description: 'A full-bleed golden-hour cover with a quiet closing quote.', sequence: ['spotlight','split'], colors: ['#8f3b4c','#a7514c','#653c61'], chapters: ['timeline','quote'] },
  midnight: { name: 'Midnight', description: 'An arched print, deep ink and space for reflection.', sequence: ['split','text','spotlight'], colors: ['#101927','#252845','#332838'], chapters: ['quote'] },
  annual: { name: 'My Year Wrapped', description: 'A big memory count with highlights and a dated recap.', sequence: ['highlights','spotlight','split'], colors: ['#294271','#5a2f76','#24515d'], chapters: ['highlights','timeline','world'] },
  diary: { name: 'Photo Diary', description: 'Stacked photographs and caption-led single-memory scenes.', sequence: ['split','spotlight'], colors: ['#635247','#5d4966','#355749'], chapters: ['timeline'] },
  timeline: { name: 'Memory Timeline', description: 'Date markers lead through the story in chronological order.', sequence: ['split','spotlight'], colors: ['#3d535b','#374a47','#534062'], chapters: ['timeline'] },
  dreamscape: { name: 'Dreamscape', description: 'Floating circular prints, soft gradients and lyrical scenes.', sequence: ['collage','text','spotlight'], colors: ['#65447a','#484477','#6e445b'], chapters: ['world','quote'] },
  minimal: { name: 'Minimal Journal', description: 'A type-led opening and a short sequence of clean photographs.', sequence: ['spotlight'], colors: ['#3d4038','#4a4a52'], chapters: [] },
  collage: { name: 'Collage Story', description: 'A tiled opening and playful arrangements of favourite prints.', sequence: ['collage','split','highlights'], colors: ['#683e46','#43513e','#3d526b'], chapters: ['highlights','world'] },
}
const chapterDetails = {
  highlights: ['$highlights','The moments that stayed'],
  world: ['$world','My world'],
  timeline: ['$opening','How it unfolded'],
  quote: ['$quote','Words to keep'],
} as const
const defaultChapters: Chapter[] = ['highlights','world','timeline','quote']
interface Scene { id: string; layout: SceneLayout; title: string; caption: string; color: string; custom?: boolean; memory?: Memory; entries: Memory[] }

function buildScenes(story: Story, memories: Memory[]): Scene[] {
  const byId = new Map(memories.map(entry => [entry.id,entry]))
  const entries = story.memoryIds.flatMap(id => { const result = byId.get(id); return result ? [result] : [] })
  if (story.preset === 'timeline') entries.sort((a,b) => a.date.localeCompare(b.date))
  const preset = storyPresets[story.preset ?? 'classic'] ?? storyPresets.classic
  const wrapped = preset !== storyPresets.classic
  const scenes: Scene[] = []
  function add(id: string, layout: SceneLayout, title: string, caption: string, memory?: Memory) {
    const settings = story.sceneSettings?.[id]
    scenes.push({ id, layout: settings?.layout ?? layout, title, caption: settings?.caption ?? caption,
      custom: !!settings?.color, color: settings?.color || (preset.colors.length ? preset.colors[scenes.length % preset.colors.length] : story.color), memory, entries })
  }
  if (wrapped) add('$cover','cover',story.title, story.subtitle ?? '')
  if (wrapped) {
    const quote = entries.find(entry => entry.kind === 'Quotes' && entry.text) ?? entries.find(entry => entry.text)
    for (const chapter of preset.chapters ?? defaultChapters) {
      const [id,title] = chapterDetails[chapter]
      add(id, chapter, title, chapter === 'quote' ? quote?.text || story.subtitle || story.title : '', chapter === 'quote' ? quote : undefined)
    }
  }
  entries.forEach((memory,index) => {
    const suggested = preset.sequence[index % preset.sequence.length]
    const layout = memory.kind === 'Quotes' ? 'quote' : (!memory.media && ['spotlight','split'].includes(suggested)) ? 'text' : suggested
    add(memory.id,layout,memory.title,memory.text,memory)
  })
  if (wrapped) add('$closing','closing','Until next time.',story.closing || 'A few moments, kept close.')
  return scenes
}

export function Stories({ stories, memories, save, play, remove }: { stories: Story[]; memories: Memory[]; save: (story: Story) => boolean; play: (id: string) => void; remove: (id: string) => boolean }) {
  const [edit, setEdit] = useState<Story | 'new' | null>(null)
  const [selected,setSelected] = useState<string[]>([])
  const [preset,setPreset] = useState<StoryPreset>('classic')
  const [settings,setSettings] = useState<Record<string, StorySceneSettings>>({})
  const [error,setError] = useState('')
  function open(story: Story | 'new') {
    setSelected(story === 'new' ? [] : story.memoryIds.filter(id => memories.some(memory => memory.id === id)))
    setPreset(story === 'new' ? 'classic' : story.preset ?? 'classic')
    setSettings(story === 'new' ? {} : story.sceneSettings ?? {})
    setError(''); setEdit(story)
  }
  function reorder(index: number, step: number) {
    const next = [...selected]
    const [id] = next.splice(index,1)
    next.splice(index + step,0,id)
    setSelected(next)
  }
  function update(id: string, patch: StorySceneSettings) { setSettings(old => ({ ...old, [id]: { ...old[id], ...patch } })) }
  const previous = edit && edit !== 'new' ? edit : undefined
  return <main className="wrap workspace"><div className="page-head split"><div><span className="eyebrow">YOUR JOURNAL</span><h1>Memory stories<em>.</em></h1><p>Turn a few moments into a full-screen recap you can make your own.</p></div><button className="button primary" onClick={() => open('new')}><Plus size={17}/> New story</button></div>
    <section className="recap-shelf" aria-label="Story templates">{Object.entries(storyPresets).filter(([id]) => id !== 'classic').map(([id,item]) => <button className={'recap-preset recap-' + id} key={id} onClick={() => { open('new'); setPreset(id as StoryPreset) }}><Sparkles size={16}/><strong>{item.name}</strong><span>{item.description}</span><Arrow/></button>)}</section>
    {stories.length ? <div className="tiles">{stories.map(story => {
      const cover = story.memoryIds.map(id => memories.find(item => item.id === id)).find(item => item?.media && !item.video)
      const count = buildScenes(story,memories).length
      return <article className={'story-card recap-' + (story.preset ?? 'classic')} key={story.id} style={{ backgroundColor: story.color }}>
        {cover && <SafeImage src={cover.media} alt=""/>}<div className="story-card-inner"><span className="eyebrow">{count} SCENES</span><h2>{story.title}</h2><div className="toolbar"><button className="button light" onClick={() => play(story.id)} disabled={!count}><Play size={15}/> Play</button><button className="button story-edit" onClick={() => open(story)}>Edit</button><button className="button story-edit" aria-label={'Delete ' + story.title} onClick={() => { if (window.confirm('Delete this story?')) remove(story.id) }}>Delete</button></div></div>
      </article>
    })}</div> : <p className="empty">Create a story from the memories in your journal.</p>}
    {edit && <Dialog title={edit === 'new' ? 'Create a story' : 'Edit story'} onClose={() => setEdit(null)}><form className="form" onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const title = String(data.get('title')).trim()
      if (!title || !selected.length) { setError(!title ? 'Enter a story title.' : 'Choose at least one memory.'); return }
      if (save({ id: previous?.id ?? uid(), title, color: String(data.get('color')), memoryIds: selected, preset, sceneSettings: settings, subtitle: String(data.get('subtitle') ?? '').trim(), closing: String(data.get('closing') ?? '').trim() })) setEdit(null)
    }}>
      <label>Story title<input name="title" required maxLength={100} defaultValue={previous?.title}/></label>
      <label>Story template<Dropdown aria-label="Story template" value={preset} onValueChange={value => setPreset(value as StoryPreset)}>{Object.entries(storyPresets).map(([id,item]) => <option key={id} value={id}>{item.name}</option>)}</Dropdown></label>
      <p className="quiet">{storyPresets[preset].description}</p>
      {preset !== 'classic' && <><label>Opening line<input name="subtitle" maxLength={180} defaultValue={previous?.subtitle}/></label><label>Closing message<textarea name="closing" maxLength={400} defaultValue={previous?.closing}/></label></>}
      <label>Default scene colour<input type="color" name="color" defaultValue={previous?.color ?? '#222f26'}/></label>
      <MemoryPicker memories={memories} selected={selected} onChange={setSelected}/>
      {!!selected.length && <div><span className="eyebrow">SCENE ORDER</span><ol className="scene-order">{selected.map((id,index) => <li key={id}>
        <div className="split"><span>{memories.find(memory => memory.id === id)?.title}</span><div className="toolbar">
          <button type="button" aria-label={'Move scene ' + (index + 1) + ' earlier'} className="icon" disabled={index === 0} onClick={() => reorder(index,-1)}>↑</button>
          <button type="button" aria-label={'Move scene ' + (index + 1) + ' later'} className="icon" disabled={index === selected.length - 1} onClick={() => reorder(index,1)}>↓</button>
        </div></div>
        <SceneFields id={id} settings={settings[id]} update={update}/>
      </li>)}</ol></div>}
      {preset !== 'classic' && <><SceneFields label="Cover styling" id="$cover" settings={settings.$cover} update={update}/>{(storyPresets[preset].chapters ?? defaultChapters).map(chapter => {
        const [id] = chapterDetails[chapter]
        return <SceneFields key={id} label={layouts[chapter] + ' styling'} id={id} settings={settings[id]} update={update}/>
      })}<SceneFields label="Closing styling" id="$closing" settings={settings.$closing} update={update}/></>}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary">Save story <Arrow/></button>
    </form></Dialog>}
  </main>
}
function SceneFields({ id, label = 'Scene styling', settings, update }: { id: string; label?: string; settings?: StorySceneSettings; update: (id: string, patch: StorySceneSettings) => void }) {
  return <details className="details scene-settings"><summary>{label}</summary><div className="form">
    <label>Scene layout<Dropdown aria-label="Scene layout" value={settings?.layout ?? ''} onValueChange={value => update(id,{ layout: value ? value as SceneLayout : undefined })}><option value="">Template default</option>{Object.entries(layouts).map(([value,name]) => <option value={value} key={value}>{name}</option>)}</Dropdown></label>
    <div className="toolbar"><label>Scene colour<input type="color" value={settings?.color ?? '#673b77'} onChange={e => update(id,{color: e.target.value})}/></label>{settings?.color && <button type="button" className="button ghost" onClick={() => update(id,{color: undefined})}>Reset colour</button>}</div>
    <label>Caption override<textarea value={settings?.caption ?? ''} onChange={e => update(id,{caption: e.target.value || undefined})} maxLength={400}/></label>
  </div></details>
}

function SceneContent({ scene, profile }: { scene: Scene; profile?: Profile }) {
  const memory=scene.memory
  const photos=scene.entries.filter(item => item.media && !item.video)
  const photo=memory?.media && !memory.video ? memory : photos[0]
  const layout=scene.layout
  const video=memory?.media && memory.video
  const photoScene=photo && !video && (layout === 'spotlight' || layout === 'split')
  const isCollage=layout === 'collage' && photos.length > 0
  return <>
    {video && <video className="scene-video" src={memory.media} controls playsInline/>}
    {photoScene && <SafeImage className="scene-photo" src={photo.media} alt={photo.title}/>}
    {isCollage && <div className="scene-collage">{photos.slice(0,4).map(item => <figure key={item.id}><SafeImage src={item.media} alt={item.title}/></figure>)}</div>}
    <div className="scene-copy">
      <h3>{scene.title}</h3>
      {layout === 'quote' && scene.caption ? <blockquote>{scene.caption}{memory?.attribution && <cite>{memory.attribution}</cite>}</blockquote> : scene.caption && <p>{scene.caption}</p>}
      {layout === 'world' && <dl className="scene-world">{[['Currently reading',profile?.reading],['On repeat',profile?.listening],['Current obsession',profile?.obsession],['Dream destination',profile?.dream]].filter(([,value]) => value).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      {layout === 'world' && ![profile?.reading,profile?.listening,profile?.obsession,profile?.dream].some(Boolean) && <div className="scene-highlight-list">{[...new Set(scene.entries.map(item => item.kind))].slice(0,5).map(kind => <span key={kind}>{kind}</span>)}</div>}
      {layout === 'timeline' && <ol className="scene-timeline-list">{[...scene.entries].sort((a,b) => a.date.localeCompare(b.date)).map(item => <li key={item.id}><time dateTime={item.date}>{formatDate(item.date)}</time><span>{item.title}</span></li>)}</ol>}
      {layout === 'highlights' && <div className="scene-highlight-list">{scene.entries.slice(0,5).map(item => <span key={item.id}>{item.title}</span>)}</div>}
    </div>
  </>
}

export function StoryPlayer({ story, memories, profile, owner, animated, motionLevel, close }: { story: Story; memories: Memory[]; profile?: Profile; owner?: string; animated: boolean; motionLevel?: 'gentle' | 'expressive'; close: () => void }) {
  const scenes = buildScenes(story, memories)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [playingVideo, setPlayingVideo] = useState<string>()
  const elapsed = useRef(0)
  const activeProgress = useRef<HTMLSpanElement>(null)
  const touchStart = useRef<{ id: number; x: number; y: number } | null>(null)
  const reduced = useReducedMotion()
  const scene = scenes[index]
  const sceneId = scene?.id
  const animate = animated && !reduced
  const last = scenes.length - 1
  const clamp = useCallback((target: number) => Math.max(0, Math.min(last, target)), [last])
  const move = useCallback((target: number) => {
    setIndex(clamp(target))
  }, [clamp])

  useEffect(() => {
    elapsed.current = 0
    activeProgress.current?.style.setProperty('--scene-progress', '0')
  }, [index])

  useEffect(() => {
    if (!playing || !sceneId || playingVideo === sceneId) return
    let previous: number | null = null
    let pendingFrame = 0
    function tick(now: number) {
      if (previous !== null) elapsed.current = Math.min(sceneDuration, elapsed.current + now - previous)
      previous = now
      activeProgress.current?.style.setProperty('--scene-progress', String(elapsed.current / sceneDuration))
      if (elapsed.current < sceneDuration) pendingFrame = requestAnimationFrame(tick)
      else if (index < last) move(index + 1)
      else setPlaying(false)
    }
    function sync() {
      cancelAnimationFrame(pendingFrame)
      previous = null
      if (!document.hidden) pendingFrame = requestAnimationFrame(tick)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(pendingFrame)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [playing, playingVideo, sceneId, index, last, move])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.target instanceof HTMLVideoElement || !['ArrowLeft','ArrowRight'].includes(event.key)) return
      event.preventDefault()
      setIndex(current => clamp(current + (event.key === 'ArrowRight' ? 1 : -1)))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [clamp])

  const preset = story.preset ?? 'classic'
  const finished = !playing && index === last && elapsed.current >= sceneDuration
  return <div className={'story-modal story-deck player-' + preset} data-preset={preset}><Dialog title={story.title} onClose={close}>
    {scene ? <>
      <div className="story-progress" role="group" aria-label={'Scene ' + (index + 1) + ' of ' + scenes.length}>
        {scenes.map((item,i) => <button type="button" className={i < index ? 'filled' : undefined} aria-label={'Go to scene ' + (i + 1)} aria-current={i === index ? 'step' : undefined} key={item.id} onClick={() => move(i)}>
          {i === index && <span ref={activeProgress} className="story-progress-active" aria-hidden="true"/>}
        </button>)}
      </div>
      <div className="story-stage" onPointerDown={event => {
        if (event.pointerType !== 'touch' || !(event.target instanceof Element) || event.target.closest('video, button')) return
        touchStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      }} onPointerCancel={() => { touchStart.current = null }} onPointerUp={event => {
        const start = touchStart.current
        touchStart.current = null
        if (start?.id !== event.pointerId) return
        const distance = event.clientX - start.x
        if (Math.abs(distance) > 45 && Math.abs(distance) > Math.abs(event.clientY - start.y) * 1.5) move(index + (distance < 0 ? 1 : -1))
      }}>
        <AnimatePresence mode="wait" initial={false}><motion.div className={'story-scene scene-' + scene.layout} style={{backgroundColor:scene.color}} key={scene.id}
          onPlay={event => { if (event.target instanceof HTMLVideoElement) setPlayingVideo(scene.id) }}
          onPause={event => { if (event.target instanceof HTMLVideoElement) setPlayingVideo(current => current === scene.id ? undefined : current) }}
          onEnded={event => { if (event.target instanceof HTMLVideoElement) setPlayingVideo(current => current === scene.id ? undefined : current) }}
          initial={animate ? { opacity: 0, y: motionLevel === 'expressive' ? 16 : 6 } : false} animate={{opacity:1,y:0}} exit={{opacity:animate ? 0 : 1}} transition={{duration:animate ? .2 : 0}}>
          {preset === 'classic' ? <SceneContent scene={scene} profile={profile}/> : <RecapScene scene={scene} profile={profile} owner={owner} preset={preset}/>}
        </motion.div></AnimatePresence>
      </div>
      <div className="story-controls"><button className="button outline" disabled={!index} onClick={() => move(index - 1)}><ArrowLeft size={16}/> Previous</button>
        <div className="story-controls-center">
          <button type="button" className="icon story-autoplay" aria-label={playing ? 'Pause autoplay' : finished ? 'Replay story' : 'Resume autoplay'} onClick={() => {
            if (finished) {
              if (last > 0) move(0)
              else elapsed.current = 0
            }
            setPlaying(!playing)
          }}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button>
          <span className="story-position" role="status" aria-label={'Scene ' + (index + 1) + ' of ' + scenes.length}>{index + 1} / {scenes.length}</span>
        </div>
        {index === last ? <button className="button primary" onClick={close}>Finish</button> : <button className="button primary" onClick={() => move(index + 1)}>Next <ArrowRight size={16}/></button>}
      </div>
    </> : <p>This story has no available scenes. Edit it to add memories.</p>}
  </Dialog></div>
}


