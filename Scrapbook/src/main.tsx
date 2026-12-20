import { Menu } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Auth, type AuthMode } from './Auth'
import { Customize } from './Customize'
import { EditProfile } from './EditProfile'
import { getAccount, journalKey, loadPersonalJournal, ownerOf, type Owner } from './accounts'
import { Journal } from './Journal'
import { Landing } from './Landing'
import { Collections, MemoryDetail, MemoryForm, MemoryTile } from './Memories'
import { initialSpace, read, sampleMemories, sampleStory, write, type Collection, type Kind, type Memory, type Preferences, type ScrapPage, type Space, type Story } from './model'
import { Books } from './Books'
import { Stories, StoryPlayer } from './Stories'
import { Templates } from './Templates'
import { Arrow, Brand } from './ui'
import './base.css'
import './workspace.css'
import './editor.css'
import './story.css'
import './universe.css'
import './redesign.css'
import './recap.css'
import './wrapped.css'
import './controls.css'
import './auth.css'
import './profile-playback.css'
import './books.css'
import './profile-collections.css'
import './draggable-card.css'
import { saveJournal } from './storage'
import { workspaceTheme } from './theme'

const sessionKey = 'scrapbook.session-account'
const routes = ['journal', 'collections', 'templates', 'scrapbooks', 'stories', 'profile']
const publicSample = { space: initialSpace(), issue: undefined }
const routeFromHash = () => window.location.hash.startsWith('#/') ? window.location.hash.slice(2) : ''
const bookRoute = (route: string) => route.startsWith('scrapbooks/book/') ? route.split('/').slice(0,3).join('/') : ''
const sameBook = (current: string, next: string) => !!bookRoute(current) && bookRoute(current) === bookRoute(next)
function put<T extends { id: string }>(items: T[], next: T) {
  return items.some(item => item.id === next.id) ? items.map(item => item.id === next.id ? next : item) : [...items, next]
}
function App() {
  const [owner, setOwner] = useState<Owner | null>(() => {
    try {
      const email = sessionStorage.getItem(sessionKey) ?? read<string | null>('account', null)
      const account = email ? getAccount(email) : undefined
      return account ? ownerOf(account) : null
    } catch { return null }
  })
  const email = owner?.email
  const [route, setRoute] = useState(routeFromHash)
  const [personal, setPersonal] = useState(() => owner ? loadPersonalJournal(owner) : null)
  const inDemo = route === 'demo' || route.startsWith('demo/')
  const usingDemo = inDemo || !email
  const storageKey = !usingDemo && owner ? journalKey(owner) : 'space.demo'
  const activeScope = useRef(storageKey)
  const sessionGeneration = useRef(0)
  const generation = sessionGeneration.current
  const { space, issue } = !usingDemo && personal ? personal : publicSample
  useEffect(() => { activeScope.current = storageKey }, [storageKey])
  const dirty = useRef(false)
  const canLeave = () => !dirty.current || window.confirm('Discard the unsaved scrapbook changes?')
  const feature = (next: string) => next
  const authReturn = useRef('')
  const authDestination = useRef('journal')
  const requiresLogin = !owner && routes.includes(route.split('/')[0])
  const auth: AuthMode | null = route === 'signup' ? 'signup' : route === 'login' || requiresLogin ? 'login' : null
  const [mobile, setMobile] = useState(false)
  const [customize, setCustomize] = useState(false)
  const [memoryId, setMemoryId] = useState<string | null>(null)
  const [sampleIndex, setSampleIndex] = useState<number | null>(null)
  const [memoryForm, setMemoryForm] = useState<{ entry?: Memory; kind?: Kind; collectionId?: string } | null>(null)
  const [storyId, setStoryId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [pageRoute, itemId, bookId, pageId] = route.split('/')
  const screen = inDemo ? 'demo' : routes.includes(pageRoute) ? pageRoute : ''
  useEffect(() => {
    if (!requiresLogin) return
    authReturn.current = ''
    authDestination.current = route
    window.history.replaceState(null, '', '#/login')
    setRoute('login')
  }, [requiresLogin, route])
  function go(next: string) {
    if (next === route) { setMobile(false); return }
    if (!canLeave()) return
    dirty.current = false
    setMobile(false)
    const hash = next ? '#/' + next : '#/'
    if (window.location.hash !== hash) window.location.hash = hash
    setRoute(next)
    if (!sameBook(route,next)) window.scrollTo(0,0)
  }
  useEffect(() => {
    function sync() {
      const next = routeFromHash()
      if (next === route) return
      if (!canLeave()) {
        window.history.replaceState(null, '', '#/' + route)
        return
      }
      dirty.current = false
      setRoute(next); setMobile(false)
      if (window.location.hash.startsWith('#/') && !sameBook(route,next)) window.scrollTo(0,0)
    }
    function unload(event: BeforeUnloadEvent) { if (dirty.current) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('hashchange',sync)
    window.addEventListener('beforeunload',unload)
    return () => { window.removeEventListener('hashchange',sync); window.removeEventListener('beforeunload',unload) }
  }, [route])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])
  function save(next: Space) {
    if (usingDemo || sessionGeneration.current !== generation || activeScope.current !== storageKey) return false
    if (issue) { setNotice(issue); return false }
    try { saveJournal(storageKey,next); setPersonal({ space: next }); return true }
    catch { setNotice('Your changes could not be saved. Browser storage may be full or unavailable.'); return false }
  }
  function openAuth(mode: AuthMode) {
    authReturn.current = route
    authDestination.current = 'journal'
    go(mode)
  }
  function clearPrivateViews() {
    setCustomize(false)
    setMemoryId(null)
    setSampleIndex(null)
    setMemoryForm(null)
    setStoryId(null)
    setNotice('')
  }
  function signIn(identity: Owner, remember: boolean) {
    if (!canLeave()) return
    const journal = loadPersonalJournal(identity)
    dirty.current = false
    if (remember) sessionStorage.removeItem(sessionKey)
    else sessionStorage.setItem(sessionKey, identity.email)
    write('account', remember ? identity.email : null)
    sessionGeneration.current += 1
    activeScope.current = journalKey(identity)
    clearPrivateViews()
    setOwner(identity)
    setPersonal(journal)
    go(authDestination.current)
    authDestination.current = 'journal'
  }
  function signOut() {
    if (!canLeave()) return
    dirty.current = false
    sessionStorage.removeItem(sessionKey)
    write('account',null)
    sessionGeneration.current += 1
    activeScope.current = 'space.demo'
    clearPrivateViews()
    setPersonal(null)
    setOwner(null)
    go('')
  }
  function apply(preferences: Preferences) {
    if (save({ ...space, preferences: { ...preferences, motion: space.preferences.motion, motionLevel: space.preferences.motionLevel } })) { go(feature('journal')); setNotice('Template applied to your journal.') }
  }
  const saveMemory = (next: Memory) => save({
    ...space,
    memories: put(space.memories, next),
    collections: space.collections.map(item => item.id === memoryForm?.collectionId
      ? { ...item, memoryIds: [...item.memoryIds, next.id] }
      : item),
  })
  function removeMemory(id: string) {
    if (save({ ...space,
      memories: space.memories.filter(item => item.id !== id),
      collections: space.collections.map(item => ({ ...item, memoryIds: item.memoryIds.filter(value => value !== id) })),
      stories: space.stories.map(item => {
        const sceneSettings = { ...item.sceneSettings }
        delete sceneSettings[id]
        return { ...item, memoryIds: item.memoryIds.filter(value => value !== id), sceneSettings }
      }),
    })) setMemoryId(null)
  }
  const saveCollection = (next: Collection) => save({ ...space, collections: put(space.collections,next) })
  const saveStory = (next: Story) => save({ ...space, stories: put(space.stories,next) })
  const savePage = (next: ScrapPage) => save({ ...space, pages: put(space.pages,next) })
  const addMemory = (kind?: Kind, collectionId?: string) => setMemoryForm({ kind, collectionId })
  const memory = sampleIndex !== null ? sampleMemories[sampleIndex] : usingDemo ? undefined : space.memories.find(entry => entry.id === memoryId)
  const story = storyId === 'landing' ? publicSample.space.stories[1] ?? sampleStory : usingDemo ? undefined : space.stories.find(entry => entry.id === storyId)
  const nav = owner && screen !== 'demo' ? [['My journal','journal'], ['Collections','collections'], ['Templates','templates'], ['Scrapbooks','scrapbooks'], ['Stories','stories']] : [['Sample journal','demo'], ['Templates','templates'], ['Scrapbooks','scrapbooks'], ['Stories','stories']]
  if (auth) return <Auth key={auth} mode={auth} setMode={go} close={() => go(authReturn.current)} demo={() => go('demo')} signedIn={signIn}/>
  return <div className={'app-shell ' + (screen ? 'workspace-shell pattern-' + (space.preferences.pattern ?? 'plain') : '')} style={screen ? workspaceTheme(space.preferences) : undefined}>
    <header className="header"><div className="header-inner wrap">
      <Brand onClick={() => go('')}/>
      <nav className={'nav' + (mobile ? ' open' : '')} aria-label="Main navigation">
        {!screen && <a href="#explore" onClick={() => setMobile(false)}>Explore</a>}
        {nav.map(([label,target]) => <a href={'#/' + target} key={target} aria-current={route === target || route.startsWith(target + '/') && target !== 'demo' ? 'page' : undefined} onClick={e => { e.preventDefault(); go(target) }}>{label}</a>)}
      </nav>
      <div className="nav-actions">{email ? <><button className="button ghost" onClick={signOut}>Log out</button>{!screen && <button className="button primary" onClick={() => go('journal')}>My journal <Arrow/></button>}</> : <><button className="button ghost" onClick={() => openAuth('login')}>Log in</button><button className="button primary" onClick={() => openAuth('signup')}>Sign up <Arrow/></button></>}</div>
      <button className="icon mobile-nav-toggle" aria-label="Toggle navigation" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Menu size={20}/></button>
    </div></header>
    {issue && screen && <p className="wrap storage-warning" role="alert">{issue}</p>}
    {inDemo && <main className="wrap workspace">
      <div className="page-head split"><div><span className="eyebrow">READ-ONLY SAMPLE JOURNAL</span><h1>Alex Morgan<em>.</em></h1><p>{publicSample.space.bio}</p></div><button className="button primary" onClick={() => setStoryId('landing')}>Play sample story <Arrow/></button></div>
      <div className="tiles">{sampleMemories.map((entry,index) => <MemoryTile key={entry.id} entry={entry} open={() => setSampleIndex(index)}/>)}</div>
    </main>}
    {!screen && <Landing start={() => email ? go('journal') : openAuth('signup')} demo={() => go('demo')} templates={() => go('templates')} story={() => setStoryId('landing')} openMemory={setSampleIndex}/>}
    {screen === 'journal' && owner && <Journal space={space} owner={owner.id} sample={inDemo} editProfile={() => go('profile')} customize={() => setCustomize(true)} add={addMemory} openMemory={setMemoryId} openCollection={id => go(feature('collections/' + id))} openStory={setStoryId} openPage={id => go(feature('scrapbooks/' + id))} go={next => go(feature(next))}/>}
    {screen === 'profile' && owner && <EditProfile key={storageKey} space={space} save={save} close={() => go('journal')}/>}
    {screen === 'templates' && <Templates choose={apply} active={space.preferences.templateId}/>}
    {screen === 'collections' && <Collections collections={space.collections} memories={space.memories} selected={itemId} select={id => go(feature(id ? 'collections/' + id : 'collections'))} save={saveCollection} openMemory={setMemoryId} add={addMemory} motion={space.preferences.motion} pin={entry => save({ ...space, memories: put(space.memories,{ ...entry, pinned: !entry.pinned }) })}/>}
    {screen === 'scrapbooks' && owner && <Books key={owner.id} owner={owner.id} space={space} selectedBook={itemId === 'book' ? bookId : undefined} selectedPage={itemId === 'book' ? pageId : itemId} go={go} save={save} savePage={savePage} canLeave={canLeave} onDirty={value => { dirty.current = value }}/>}
    {screen === 'stories' && <Stories stories={space.stories} memories={space.memories} save={saveStory} play={setStoryId} remove={id => save({ ...space, stories: space.stories.filter(item => item.id !== id) })}/>}
    <footer className="footer"><div className="wrap split"><Brand onClick={() => go('')}/><span>Photography from <a href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a></span></div></footer>
    {notice && <div className="toast" role="status">{notice}</div>}
    {!usingDemo && customize && <Customize space={space} save={save} close={() => setCustomize(false)} editProfile={() => { setCustomize(false); go('profile') }}/>}
    {memory && !memoryForm && <MemoryDetail entry={memory} close={() => { setMemoryId(null); setSampleIndex(null) }} edit={sampleIndex === null ? () => setMemoryForm({ entry: memory }) : undefined} pin={sampleIndex === null ? () => save({ ...space, memories: put(space.memories, { ...memory, pinned: !memory.pinned }) }) : undefined} remove={sampleIndex === null ? () => removeMemory(memory.id) : undefined}/>}
    {!usingDemo && memoryForm && <MemoryForm entry={memoryForm.entry} kind={memoryForm.kind} save={saveMemory} close={() => setMemoryForm(null)}/>}
    {story && <StoryPlayer key={story.id} story={story} memories={storyId === 'landing' ? sampleMemories : space.memories} profile={storyId === 'landing' ? publicSample.space.profile : space.profile} owner={storyId === 'landing' ? publicSample.space.name : space.name} animated={space.preferences.motion} motionLevel={space.preferences.motionLevel} close={() => setStoryId(null)}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)



