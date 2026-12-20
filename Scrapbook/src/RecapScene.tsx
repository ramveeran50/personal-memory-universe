import { Aperture, ArrowUpRight, Sparkles } from 'lucide-react'
import { SafeImage } from './media'
import { formatDate, type Memory, type Profile, type SceneLayout, type StoryPreset } from './model'

type Scene = { layout: SceneLayout; title: string; caption: string; entries: Memory[]; memory?: Memory; color: string; custom?: boolean }
export function RecapScene({ scene, profile, owner, preset }: { scene: Scene; profile?: Profile; owner?: string; preset: StoryPreset }) {
  const photos = scene.entries.filter(entry => entry.media && !entry.video)
  const photo = scene.memory?.media && !scene.memory.video ? scene.memory : photos[0]
  const video = scene.memory?.video && scene.memory.media
  const interests = [['Current obsession',profile?.obsession],['Currently reading',profile?.reading],['On repeat',profile?.listening],['Dream destination',profile?.dream]].filter(([,value]) => value)
  const layout = scene.layout
  const intro = layout === 'cover' || layout === 'closing'
  const label = layout === 'highlights' ? 'Memory highlights' : layout === 'timeline' ? 'Timeline' : layout === 'world' ? 'My world' : layout === 'quote' ? 'Quote' : layout === 'closing' ? 'Closing note' : layout === 'cover' ? 'Personal recap' : scene.memory?.kind
  function prints(limit: number) {
    return <div className="recap-prints">{photos.slice(0,limit).map(entry => <figure key={entry.id}><SafeImage src={entry.media} alt={entry.title}/><figcaption>{entry.title}</figcaption></figure>)}</div>
  }
  return <div className={'recap-scene-content recap-layout-' + layout + (scene.custom ? ' recap-custom-colour' : '')} style={scene.custom ? { '--recap-color': scene.color } as React.CSSProperties : undefined}>
    <div className="recap-shapes" aria-hidden="true"><i/><i/><i/></div>
    {label && <div className="recap-scene-meta"><span>{label}</span></div>}
    {intro && <div className="recap-emblem" aria-hidden="true">{layout === 'cover' ? <Aperture/> : <Sparkles/>}</div>}
    <div className="recap-main-copy">
      {intro && owner && <p className="recap-owner">{owner}</p>}
      {layout === 'quote' ? <><h3 className="recap-quote-heading">{scene.title}</h3><blockquote>“{scene.caption || scene.title}”{scene.memory?.attribution && <cite>{scene.memory.attribution}</cite>}</blockquote></> : <><h3>{scene.title}</h3>{scene.caption && <p>{scene.caption}</p>}</>}
    </div>
    {video && layout !== 'quote' && <video className="recap-video" src={video} controls playsInline/>}
    {(layout === 'highlights' || layout === 'collage') && (photos.length ? prints(4) : <ul className="recap-interest-list">{scene.entries.slice(0,5).map(entry => <li key={entry.id}>{entry.title}</li>)}</ul>)}
    {layout === 'world' && <div className="recap-world-contents">
      {profile?.portrait ? <SafeImage className="recap-world-portrait" src={profile.portrait} alt={owner || 'Journal portrait'}/> : photos.length > 0 && prints(2)}
      <dl>{(interests.length ? interests : [...new Set(scene.entries.map(entry => entry.kind))].map(kind => ['From the journal',kind])).map(([name,value]) => <div key={String(name) + String(value)}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    </div>}
    {layout === 'timeline' && <ol className="recap-date-list">{[...scene.entries].sort((a,b) => a.date.localeCompare(b.date)).map(entry => <li key={entry.id}><time dateTime={entry.date}>{formatDate(entry.date)}</time>{entry.media && !entry.video && <SafeImage src={entry.media} alt=""/>}<span>{entry.title}</span><ArrowUpRight aria-hidden="true" size={16}/></li>)}</ol>}
    {photo && !video && (layout === 'split' || layout === 'spotlight' || (layout === 'cover' && preset === 'fieldnotes')) && <figure className="recap-single"><SafeImage src={photo.media} alt={photo.title}/><figcaption>{photo.title}</figcaption></figure>}
    {layout === 'cover' && ['constellation','diary','dreamscape','collage'].includes(preset) && photos.length > 0 && prints(preset === 'collage' ? 4 : 3)}
    {layout === 'cover' && photo && ['neon','sunset','midnight'].includes(preset) && <figure className="recap-cover-image"><SafeImage src={photo.media} alt={photo.title}/></figure>}
    {layout === 'cover' && preset === 'annual' && <div className="recap-cover-number"><strong>{scene.entries.length}</strong><span>{scene.entries.length === 1 ? 'memory kept' : 'memories kept'}</span></div>}
    {layout === 'cover' && preset === 'timeline' && <ol className="recap-cover-dates">{scene.entries.slice(0,4).map(entry => <li key={entry.id}><time dateTime={entry.date}>{formatDate(entry.date)}</time><span>{entry.title}</span></li>)}</ol>}
    {layout === 'closing' && photo && <figure className="recap-finale-photo"><SafeImage src={photo.media} alt={photo.title}/></figure>}
  </div>
}

