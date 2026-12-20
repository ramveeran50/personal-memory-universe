import { Dropdown } from './Dropdown'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Dialog } from './ui'
import { useState } from 'react'
import { defaults, journalSections, type Layout, type Space } from './model'
import { gradients, patterns } from './theme'

const palettes = [
  ['Editorial', '#faf8f0', '#22251e', '#ddeb9b', 'aurora'],
  ['Golden hour', '#ffefdc', '#472c21', '#f3c988', 'solstice'],
  ['Tidal', '#eef5ee', '#173c38', '#c7e7d6', 'tide'],
  ['Blue hour', '#1c1b27', '#f7ecfc', '#dec7fa', 'ink'],
] as const

export function Customize({ space, save, close, editProfile }: { space: Space; save: (space: Space) => boolean; close: () => void; editProfile: () => void }) {
  const [tab,setTab] = useState<'appearance' | 'sections' | 'profile'>('appearance')
  const prefs = space.preferences
  const sections = journalSections(prefs)
  const update = (patch: Partial<typeof prefs>) => save({ ...space, preferences: { ...prefs, ...patch } })
  function move(index: number, step: number) {
    const reordered = [...sections]
    const next = index + step
    if (next >= 0 && next < reordered.length) {
      const [section] = reordered.splice(index, 1)
      reordered.splice(next, 0, section)
      update({ sections: reordered })
    }
  }
  return <Dialog title="Make it yours" onClose={close}>
    <div className="toolbar customize-tabs" aria-label="Customization views">{(['appearance','sections','profile'] as const).map(item => <button key={item} className={'button ' + (item === tab ? 'dark' : 'outline')} aria-pressed={item === tab} onClick={() => setTab(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
    <div className="form">
      {tab === 'profile' && <button className="button outline" onClick={editProfile}>Edit profile</button>}
      {tab === 'appearance' && <>
      <div className="palette-list">{palettes.map(([name,background,ink,accent,gradient]) => <button key={name} className="button outline" onClick={() => update({background,ink,accent,gradient})}><span style={{background: accent}}/>{name}</button>)}</div>
      <div className="color-fields">{(['background', 'ink', 'accent'] as const).map(key => <label key={key}>{key.charAt(0).toUpperCase() + key.slice(1)}<input type="color" value={prefs[key]} onChange={e => update({ [key]: e.target.value })}/></label>)}</div>
      <label>Typography<Dropdown aria-label="Typography" value={prefs.font} onValueChange={value => update({ font: value as typeof prefs.font })}><option value="serif">Editorial serif</option><option value="sans">Modern sans</option><option value="mono">Typewriter</option><option value="handwritten">Handwritten</option></Dropdown></label>
      <label>Body text<Dropdown aria-label="Body text" value={prefs.bodyStyle ?? 'standard'} onValueChange={value => update({bodyStyle: value as 'standard' | 'monospace'})}><option value="standard">Standard</option><option value="monospace">Monospace</option></Dropdown></label>
      <label>Atmospheric gradient<Dropdown aria-label="Atmospheric gradient" value={prefs.gradient ?? 'aurora'} onValueChange={value => update({gradient: value as keyof typeof gradients})}>{Object.keys(gradients).map(key => <option key={key} value={key}>{key[0].toUpperCase() + key.slice(1)}</option>)}</Dropdown></label>
      <label>Paper texture<Dropdown aria-label="Paper texture" value={prefs.pattern ?? 'plain'} onValueChange={value => update({pattern: value as typeof patterns[number]})}>{patterns.map(key => <option key={key}>{key}</option>)}</Dropdown></label>
      <label className="check"><input type="checkbox" checked={prefs.motion} onChange={e => update({ motion: e.target.checked })}/> Story animations</label>
      {prefs.motion && <label>Transition style<Dropdown aria-label="Transition style" value={prefs.motionLevel ?? 'gentle'} onValueChange={value => update({motionLevel: value as 'gentle' | 'expressive'})}><option value="gentle">Gentle</option><option value="expressive">Expressive</option></Dropdown></label>}
      <button className="button outline" onClick={() => update({ ...defaults, sections: prefs.sections, motion: prefs.motion })}>Reset appearance</button>
      </>}
      {tab === 'sections' && <>
      <div className="eyebrow">JOURNAL SECTIONS</div>
      {sections.map((section, index) => {
        const set = (patch: Partial<typeof section>) => update({ sections: sections.map((entry, i) => i === index ? { ...entry, ...patch } : entry) })
        return <div className="section-setting" key={section.name}>
          <label className="check"><input type="checkbox" checked={section.visible} onChange={e => set({ visible: e.target.checked })}/>{section.name}</label>
          <Dropdown aria-label={section.name + ' layout'} value={section.layout} onValueChange={value => set({ layout: value as Layout })}>{['editorial', 'gallery', 'collage', 'list', 'strip', 'spotlight'].map(layout => <option key={layout}>{layout}</option>)}</Dropdown>
          <button className="icon" aria-label={'Move ' + section.name + ' up'} disabled={index === 0} onClick={() => move(index,-1)}><ArrowUp size={16}/></button>
          <button className="icon" aria-label={'Move ' + section.name + ' down'} disabled={index === sections.length - 1} onClick={() => move(index,1)}><ArrowDown size={16}/></button>
        </div>
      })}
      </>}
      <button className="button primary" onClick={close}>Done</button>
    </div>
  </Dialog>
}


