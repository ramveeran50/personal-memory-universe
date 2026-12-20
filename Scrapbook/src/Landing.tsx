import { useState } from 'react'
import { templates as journalTemplates, TemplatePreview } from './Templates'
import { ArrowDown, Bookmark, Camera, Compass, Play, Sparkles } from 'lucide-react'
import { Arrow, Reveal } from './ui'
import { photos } from './photos'
import { DraggableCardBody, DraggableCardContainer } from './DraggableCard'

const entries = [
  { title: 'The long way home', category: 'TRAVEL', date: 'JUN 14', image: photos.coast, alt: 'Pacific Coast Highway winding over a coastal canyon', icon: Compass, color: '#e6edbd' },
  { title: 'A slow Sunday', category: 'LITTLE MOMENTS', date: 'MAY 26', image: photos.morning, alt: 'An open book, coffee and a candle on a wooden table', icon: Camera, color: '#f5d9c6' },
  { title: 'Somewhere in the desert', category: 'PHOTO DIARY', date: 'APR 08', image: photos.desert, alt: 'A lone Joshua tree under clouds at dusk', icon: Bookmark, color: '#e7dff0' },
]

export function Landing({ start, demo, templates, story, openMemory }: { start: () => void; demo: () => void; templates: () => void; story: () => void; openMemory: (index: number) => void }) {
  const [selected,setSelected] = useState(0)
  const showcase = [journalTemplates[0],journalTemplates[1],journalTemplates[3],journalTemplates[4]]
  return <main className="landing redesign-landing">
    <div className="launch-hero">
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="eyebrow"><span className="status-dot" /> YOUR PERSONAL MEMORY UNIVERSE</div>
        <h1 id="hero-title">Life, a little<br /><em>less fleeting.</em></h1>
        <p>A little home on the internet for everything you want to hold on to. Collect your moments, make them yours, and come back any time.</p>
        <div className="hero-actions"><button className="button primary" onClick={start}>Create my space <Arrow /></button><a className="button ghost" href="#explore">Explore a journal <ArrowDown size={16} /></a></div>
      </div>
      <DraggableCardContainer className="hero-art hero-prints">
        <DraggableCardBody className="hero-print hero-print-main">
          <button type="button" className="landing-print" onClick={() => openMemory(0)} aria-label="Open The long way home">
            <img src={photos.coast} alt="The Pacific Coast Highway curving around the cliffs of Big Sur" fetchPriority="high" draggable={false}/>
            <span>Big Sur, California</span>
          </button>
        </DraggableCardBody>
        <DraggableCardBody className="hero-print hero-print-third">
          <button type="button" className="landing-print" onClick={() => openMemory(2)} aria-label="Open Somewhere in the desert">
            <img src={photos.desert} alt="Joshua tree at sunset" draggable={false}/>
            <span>Joshua Tree</span>
          </button>
        </DraggableCardBody>
        <span className="hero-sticker" aria-hidden="true"><Sparkles size={35} strokeWidth={1.3} /></span>
        <DraggableCardBody className="hero-print hero-print-snapshot">
          <figure className="landing-print"><img src={photos.waves} alt="Waves rolling in along rocky cliffs" draggable={false}/><figcaption>the good days ♡</figcaption></figure>
        </DraggableCardBody>
      </DraggableCardContainer>
    </section></div>
    <section className="sample" id="explore" aria-labelledby="sample-title"><div className="wrap">
      <Reveal className="section-head"><div><div className="eyebrow"><span className="status-dot"/> THE DEMO JOURNAL</div><h2 id="sample-title">A few things <em>worth keeping.</em></h2></div><button className="button outline" onClick={demo}>Open the journal <Arrow /></button></Reveal>
      <div className="entry-grid">{entries.map(({ title, category, date, image, alt, icon: Icon, color }, index) => <button className="entry" key={title} onClick={() => openMemory(index)}><div className="entry-image"><img src={image} alt={alt} loading="lazy" /><span className="category" style={{ background: color }}><Icon size={13}/>{category}</span></div><div className="entry-label"><div><span className="eyebrow">{date}</span><h3>{title}</h3></div><span className="round-arrow"><Arrow /></span></div></button>)}</div>
    </div></section>
    <section className="landing-template-showcase wrap"><div><h2>Make it yours.</h2><p>Try a journal look before choosing a starting point.</p><div className="toolbar">{showcase.map((item,index) => <button key={item.id} className={'button ' + (selected === index ? 'dark' : 'outline')} aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.name}</button>)}</div><button className="button primary" onClick={templates}>Browse all templates <Arrow/></button></div><TemplatePreview template={showcase[selected]}/></section>
    <section className="feature-band wrap"><Reveal><h2>See your year <em>in colour.</em></h2><p>Play a personal recap, from the moments that stayed with you to the words you want to carry forward.</p></Reveal><Reveal className="story-promo"><img src={photos.desert} alt="" loading="lazy"/><button className="button light" onClick={story}><Play size={16}/> Play a memory story</button></Reveal></section>
  </main>
}
