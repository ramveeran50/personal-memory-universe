import { useState } from 'react'
import { Arrow, Dialog } from './ui'
import { initialSpace, defaults, type Preferences, type Layout, type Section } from './model'
import { gradients, fonts, workspaceTheme } from './theme'
import { Journal } from './Journal'
import { photos } from './photos'

interface Preset { id: string; name: string; description: string; background: string; ink: string; accent: string; font: Preferences['font']; layout: Layout; gradient: NonNullable<Preferences['gradient']>; pattern: NonNullable<Preferences['pattern']>; first: Section; image?: string }
export const templates: Preset[] = [
  { id: 'editorial', name: 'Editorial Journal', description: 'Wide photographs, quiet margins and an airy lavender glow.', background: '#faf8f0', ink: '#22251e', accent: '#ddeb9b', font: 'serif', layout: 'editorial', image: photos.coast, gradient: 'aurora', pattern: 'plain', first: 'My Memories' },
  { id: 'vintage', name: 'Sunset Memories', description: 'Warm paper, linen texture and snapshots set at angles.', background: '#f2e2c9', ink: '#403022', accent: '#e9bb81', font: 'handwritten', layout: 'collage', image: photos.morning, gradient: 'ember', pattern: 'linen', first: 'My Scrapbooks' },
  { id: 'minimal', name: 'Minimal Photo Diary', description: 'Clean lines and a quiet photo grid.', background: '#f4f4f2', ink: '#272722', accent: '#d6ded9', font: 'sans', layout: 'gallery', image: photos.waves, gradient: 'paper', pattern: 'plain', first: 'My Memories' },
  { id: 'moodboard', name: 'Colourful Wrapped', description: 'Pastel tones, playful type and loosely placed images.', background: '#24134d', ink: '#fff3fc', accent: '#ffd1dc', font: 'sans', layout: 'spotlight', image: photos.desert, gradient: 'violet', pattern: 'dots', first: 'Favourite Things' },
  { id: 'cinematic', name: 'Midnight Universe', description: 'Deep colour, blue-hour light and full-width frames.', background: '#101536', ink: '#f3f0ff', accent: '#b8ecff', font: 'serif', layout: 'strip', image: photos.desert, gradient: 'cobalt', pattern: 'plain', first: 'My Stories' },
  { id: 'collage', name: 'Creative Scrapbook', description: 'Slanted photos and typewriter lettering on graph paper.', background: '#e9edff', ink: '#292d49', accent: '#f7d9ab', font: 'mono', layout: 'collage', image: photos.coast, gradient: 'tide', pattern: 'grid', first: 'My Collections' },
  { id: 'blank', name: 'Blank Canvas', description: 'Start with your introduction and memories, then choose your sections.', background: '#fffdf8', ink: '#242622', accent: '#ddeb9b', font: 'sans', layout: 'list', gradient: 'paper', pattern: 'plain', first: 'My Memories' },
]
export function TemplatePreview({ template }: { template: Preset }) {
  return <div className={'template-preview preview-look-' + template.id + ' pattern-' + template.pattern} style={{ ...workspaceTheme(toPreferences(template)), '--display': fonts[template.font], '--preview-glow': gradients[template.gradient] } as React.CSSProperties}>
    <div className="template-mini-type"><small>{template.first}</small><span>{template.name}</span></div>
    {template.image && <div className="template-mini-images"><img src={template.image} alt="" loading="lazy"/><img src={photos.waves} alt="" loading="lazy"/></div>}
  </div>
}
export function Templates({ choose, active }: { choose: (preferences: Preferences) => void; active?: string }) {
  const [preview,setPreview] = useState<Preset | null>(null)
  function apply(template: Preset) { choose(toPreferences(template)) }
  return <main className="wrap workspace">
    <div className="page-head"><span className="eyebrow">TEMPLATES</span><h1>Find your style<em>.</em></h1><p>Choose a layout for your journal, then make it your own.</p></div>
    <div className="template-grid">{templates.map(template => <article className="template" key={template.id}>
      <TemplatePreview template={template}/>
      <div className="template-copy"><h2>{template.name}</h2><p>{template.description}</p>{active === template.id && <p className="eyebrow">Current template</p>}<div className="toolbar"><button className="button outline" onClick={() => apply(template)}>Use template <Arrow/></button><button className="button ghost" onClick={() => setPreview(template)}>Preview</button></div></div>
    </article>)}</div>
    {preview && <Dialog title={preview.name} onClose={() => setPreview(null)}><div className="template-dialog-preview template-live" inert><Journal space={{ ...initialSpace(), preferences: toPreferences(preview) }} customize={() => {}} add={() => {}} openMemory={() => {}} openCollection={() => {}} openStory={() => {}} openPage={() => {}} go={() => {}}/></div><p>{preview.description}</p><p>First section · {preview.first}</p><button className="button primary" onClick={() => apply(preview)}>Use template <Arrow/></button></Dialog>}
  </main>
}
function toPreferences(template: Preset): Preferences {
  const sections = ['Introduction' as const, template.first, ...defaults.sections.map(section => section.name).filter(name => name !== template.first && name !== 'Introduction')]
  const intro: Layout = template.id === 'minimal' ? 'spotlight' : ['collage','vintage'].includes(template.id) ? 'collage' : template.id === 'blank' ? 'list' : 'editorial'
  return { background: template.background, ink: template.ink, accent: template.accent, font: template.font, motion: true, gradient: template.gradient, pattern: template.pattern, templateId: template.id,
    sections: sections.map((name,index) => ({ name, visible: template.id !== 'blank' || name === 'My Memories' || name === 'Introduction', layout: index === 0 ? intro : index === 1 ? template.layout : 'gallery' })) }
}
