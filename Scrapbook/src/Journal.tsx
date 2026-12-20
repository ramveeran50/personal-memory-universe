import { BookOpen, Camera, Plus, Settings2 } from 'lucide-react'
import { workspaceTheme } from './theme'
import { SafeImage } from './media'
import { Arrow } from './ui'
import { journalSections, type Space, type Kind, type Memory, type Collection, type ScrapPage, type Story } from './model'
import { MemoryTile } from './Memories'
import { DraggableCardBody, DraggableCardContainer } from './DraggableCard'
import { useBookMedia } from './bookMedia'

function ScrapPageTile({ page, owner, open }: { page: ScrapPage; owner: string; open: () => void }) {
  const source = useBookMedia(owner, page.objects.find(object => object.type === 'photo')?.value ?? '')
  return <button className="journal-tile" onClick={open}>
    <div className="mini-paper" style={{ background: page.background }}>{source && <SafeImage src={source} alt=""/>}</div>
    <h3>{page.title}</h3><Arrow/>
  </button>
}

interface Props { space: Space; owner?: string; sample?: boolean; editProfile?: () => void; customize: () => void; add: (kind?: Kind) => void; openMemory: (id: string) => void; openCollection: (id: string) => void; openStory: (id: string) => void; openPage: (id: string) => void; go: (route: string) => void }
export function Journal({ space, owner = '', sample, editProfile, customize, add, openMemory, openCollection, openStory, openPage, go }: Props) {
  const preferences = space.preferences
  const sections = journalSections(preferences)
  const intro = sections.find(section => section.name === 'Introduction')
  const style = workspaceTheme(preferences)
  const profile = space.profile
  const pinned = space.memories.filter(item => item.pinned).slice(0, 6)
  const snapshot = [['Current obsession', profile?.obsession], ['Currently reading', profile?.reading], ['On repeat', profile?.listening], ['Dream destination', profile?.dream]].filter(([,value]) => value)
  const cover = space.memories.find(item => item.media && !item.video)
  function memories(items: Memory[], prints?: 'photos' | 'moodboard') {
    return items.map(item => {
      const tile = <MemoryTile key={item.id} entry={item} open={() => openMemory(item.id)}/>
      const isPrint = prints && !item.video && (item.media || prints === 'moodboard')
      return isPrint ? <DraggableCardBody className="memory-print-card" key={item.id}>{tile}</DraggableCardBody> : tile
    })
  }
  function collections(items: Collection[]) { return items.map(item => <button className="journal-tile collection-preview-tile" key={item.id} onClick={() => openCollection(item.id)}><div className="collection-preview-prints">{space.memories.filter(memory => item.memoryIds.includes(memory.id) && memory.media && !memory.video).slice(0,2).map(memory => <SafeImage key={memory.id} src={memory.media} alt=""/>)}<BookOpen size={23}/></div><h3>{item.title}</h3><span>{item.kind} · {item.memoryIds.length} entries</span><Arrow/></button>) }
  function stories(items: Story[]) { return items.map(item => <button className="journal-tile" key={item.id} onClick={() => openStory(item.id)}><h3>{item.title}</h3><span>{item.memoryIds.length} scenes</span><Arrow/></button>) }
  function pages(items: ScrapPage[]) { return items.map(item => <ScrapPageTile key={item.id} page={item} owner={owner} open={() => openPage(item.id)}/>) }
  const actions = {
    'My World': { items: memories(space.memories.filter(item => item.kind === 'Personal notes' || item.kind === 'Dreams & inspiration'), 'moodboard'), label: 'Add a note or inspiration', action: () => add('Personal notes') },
    'Favourite Things': { items: memories(space.memories.filter(item => ['Movies','Music','Books','Quotes','Favourite things'].includes(item.kind))), label: 'Add a favourite', action: () => add('Favourite things') },
    'My Memories': { items: memories([...space.memories].sort((first, second) => second.date.localeCompare(first.date)).slice(0, 6), 'photos'), label: 'Add a memory', action: () => add() },
    'My Stories': { items: stories(space.stories), label: 'Manage stories', action: () => go('stories') },
    'My Collections': { items: collections(space.collections), label: 'Manage collections', action: () => go('collections') },
    'My Scrapbooks': { items: pages(space.pages), label: 'Open scrapbook editor', action: () => go('scrapbooks') },
  }
  const introduction =
    <section className={'journal-hero intro-' + (intro?.layout ?? 'editorial') + ' journal-look-' + (preferences.templateId ?? 'editorial') + (preferences.gradient === 'paper' ? ' journal-flat' : '')} key="Introduction"><div className="journal-cover-copy"><span className="eyebrow"><span className="status-dot"/>{sample ? ' SAMPLE JOURNAL' : ' PERSONAL JOURNAL'}</span><h1>{space.name.trim() || 'My journal'}<em>.</em></h1>{profile?.tagline && <p className="profile-tagline">{profile.tagline}</p>}
    <p>{space.bio}</p>{(profile?.location || profile?.handle) && <p className="eyebrow profile-location">{[profile.handle,profile.location].filter(Boolean).join(' · ')}</p>}<div className="hero-actions"><button className="button primary" onClick={() => add()}><Plus size={17}/> Add a memory</button>{editProfile && <button className="button outline" onClick={editProfile}>Edit profile</button>}<button className="button outline" onClick={customize}><Settings2 size={16}/> Customize</button></div></div>
    {profile?.portrait ? <figure className="profile-portrait"><SafeImage alt={space.name + ' portrait'} src={profile.portrait}/></figure> : cover && <button className="journal-cover" onClick={() => openMemory(cover.id)}><SafeImage alt={cover.title} src={cover.media}/><span><Camera size={15}/> {cover.title} <Arrow/></span></button>}</section>
  return <main className="journal" style={style}><div className="wrap">
    {intro?.visible === false && <div className="journal-compact split"><h1>{space.name.trim() || 'My journal'}</h1><div className="toolbar"><button className="button primary" onClick={() => add()}><Plus size={16}/> Add a memory</button>{editProfile && <button className="button outline" onClick={editProfile}>Edit profile</button>}<button className="button outline" onClick={customize}><Settings2 size={16}/> Customize</button></div></div>}
    {sections.filter(section => section.visible).map(section => {
      if (section.name === 'Introduction') return introduction
      const item = actions[section.name]
      const isPrintSection = section.name === 'My World' || section.name === 'My Memories'
      const layout = 'tiles layout-' + section.layout
      return <section className={'journal-section section-' + section.name.toLowerCase().replaceAll(' ', '-')} key={section.name}><div className="section-head"><h2>{section.name}</h2><button className="button outline" onClick={item.action}>{item.label}<Arrow/></button></div>
        {section.name === 'My World' && snapshot.length > 0 && <DraggableCardContainer className="world-prints" enabled={preferences.motion}>
          <div className={'world-snapshot layout-' + section.layout}>{snapshot.map(([label,value]) => <DraggableCardBody key={label} className="world-print"><dl><dt>{label}</dt><dd>{value}</dd></dl></DraggableCardBody>)}</div>
        </DraggableCardContainer>}
        {section.name === 'My Memories' && pinned.length > 0 && <div className="pinned-block"><h3>Pinned memories</h3><DraggableCardContainer className="tiles layout-gallery print-grid" enabled={preferences.motion}>{memories(pinned, 'photos')}</DraggableCardContainer></div>}
        {item.items.length ? isPrintSection ? <DraggableCardContainer className={layout + ' print-grid'} enabled={preferences.motion}>{item.items}</DraggableCardContainer> : <div className={layout}>{item.items}</div> : <p className="empty">This section is empty.</p>}</section>
    })}
  </div></main>
}

