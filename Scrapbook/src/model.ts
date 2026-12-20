import { photos } from './photos'
import type { gradients, patterns } from './theme'

export const sectionNames = ['Introduction', 'My World', 'Favourite Things', 'My Memories', 'My Stories', 'My Collections', 'My Scrapbooks'] as const
export const kinds = ['Photos & videos', 'Movies', 'Music', 'Books', 'Quotes', 'Travel', 'Personal notes', 'Favourite things', 'Dreams & inspiration'] as const
export type Section = typeof sectionNames[number]
export type Kind = typeof kinds[number]
export type Layout = 'editorial' | 'gallery' | 'collage' | 'list' | 'strip' | 'spotlight'
export interface Memory { id: string; title: string; text: string; kind: Kind; date: string; media?: string; video?: boolean; pinned?: boolean; category?: string; tags?: string[]; creator?: string; location?: string; year?: string; rating?: string; duration?: string; attribution?: string; subtitle?: string; exif?: string; accent?: string }
export interface Collection { id: string; title: string; kind: Kind; memoryIds: string[] }
export type SceneLayout = 'cover' | 'spotlight' | 'highlights' | 'world' | 'timeline' | 'quote' | 'split' | 'collage' | 'closing' | 'text'
export type StoryPreset = 'classic' | 'afterglow' | 'fieldnotes' | 'constellation' | 'neon' | 'sunset' | 'midnight' | 'annual' | 'diary' | 'timeline' | 'dreamscape' | 'minimal' | 'collage'
export interface StorySceneSettings { layout?: SceneLayout; color?: string; caption?: string }
export interface Story { id: string; title: string; memoryIds: string[]; color: string; preset?: StoryPreset; subtitle?: string; closing?: string; sceneSettings?: Record<string, StorySceneSettings> }
export interface PageObject { id: string; type: 'photo' | 'video' | 'note' | 'sticker' | 'text' | 'tape' | 'stamp' | 'shape'; value: string; x: number; y: number; size: number; rotation: number; opacity?: number; caption?: string; color?: string; frame?: 'polaroid' | 'clean' | 'bordered'; font?: 'journal' | 'editorial' | 'mono' }
export interface ScrapBook { id: string; title: string; color: string; cover?: string; style: 'linen' | 'glow' | 'paper'; pageIds: string[] }
export interface StickerPrefs { favourites: string[]; recent: string[] }
export interface ScrapPage { id: string; title: string; background: string; objects: PageObject[]; paper?: 'plain' | 'dots' | 'grid' | 'lined' | 'linen' | 'cork' | 'aurora' | 'ink'; description?: string }
export interface Preferences { background: string; ink: string; accent: string; font: 'serif' | 'sans' | 'mono' | 'handwritten'; motion: boolean; motionLevel?: 'gentle' | 'expressive'; gradient?: keyof typeof gradients; pattern?: typeof patterns[number]; bodyStyle?: 'standard' | 'monospace'; templateId?: string; sections: { name: Section; visible: boolean; layout: Layout }[] }
export interface Profile { portrait?: string; tagline?: string; location?: string; handle?: string; reading?: string; listening?: string; obsession?: string; dream?: string }
export interface Space { name: string; bio: string; profile?: Profile; preferences: Preferences; memories: Memory[]; collections: Collection[]; stories: Story[]; pages: ScrapPage[]; books?: ScrapBook[]; stickers?: StickerPrefs }
export const uid = () => crypto.randomUUID()
export const today = () => new Date().toLocaleDateString('en-CA')
export const formatDate = (date: string) => new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const defaults: Preferences = { background: '#faf8f0', ink: '#22251e', accent: '#ddeb9b', font: 'serif', motion: true, gradient: 'aurora', sections: sectionNames.map(name => ({ name, visible: true, layout: 'editorial' })) }
export function journalSections(prefs: Preferences): Preferences['sections'] {
  return prefs.sections.some(section => section.name === 'Introduction')
    ? prefs.sections
    : [{ name: 'Introduction', layout: 'editorial', visible: true }, ...prefs.sections]
}
export const sampleMemories: Memory[] = [
  { id: 'coast', title: 'The long way home', kind: 'Travel', pinned: true, location: 'Big Sur, California', tags: ['road trip', 'coast'], date: '2025-06-14', text: 'We missed the turnoff and kept driving. By the time we pulled over, the whole coast had turned silver. We stayed until the wind got cold.', media: photos.coast },
  { id: 'morning', title: 'A slow Sunday', kind: 'Photos & videos', date: '2025-05-26', text: 'Coffee, an open book, and nowhere I needed to be until later. I left my phone in the other room.', media: photos.morning },
  { id: 'desert', title: 'Somewhere in the desert', kind: 'Photos & videos', date: '2025-04-08', text: 'By dusk the sky had gone pink. We watched it change from the side of the road, leaning against the hood of the car.', media: photos.desert },
  { id: 'book', title: 'The Summer Book', kind: 'Books', creator: 'Tove Jansson', pinned: true, date: '2025-05-10', text: 'Tove Jansson. One to keep on the nightstand and read in little pieces.' },
  { id: 'music', title: 'Pink Moon', kind: 'Music', creator: 'Nick Drake', date: '2025-04-10', text: 'Nick Drake, usually played while the kettle comes to a boil.' },
  { id: 'note', title: 'For later', kind: 'Personal notes', date: '2025-03-11', text: 'Print the photos from the coast. Call back. Leave a few Sundays open.' },
]
export const sampleStory: Story = { id: 'sample-story', title: 'Days I want to keep', memoryIds: ['coast', 'morning', 'desert'], color: '#222f26' }
export function initialSpace(name = 'Alex Morgan', sample = true): Space {
  return { name, bio: sample ? 'A collection of little things, long drives, and days I want to remember.' : 'A place for the things I want to remember.', profile: sample ? { tagline: 'Always taking the long way home.', location: 'California', reading: 'The Summer Book', listening: 'Pink Moon', obsession: '35 mm photographs', dream: 'Kyoto in the rain' } : {}, preferences: structuredClone(defaults), memories: sample ? structuredClone(sampleMemories) : [], collections: sample ? [{ id: 'weekends', title: 'Weekend postcards', kind: 'Travel', memoryIds: ['coast', 'desert'] }, { id: 'favourites', title: 'On my shelf', kind: 'Favourite things', memoryIds: ['book', 'music'] }] : [], stories: sample ? [sampleStory, { ...sampleStory, id: 'sample-recap', title: 'The year in little things', subtitle: 'Three days I keep coming back to.', preset: 'afterglow', closing: 'Here’s to finding more days like these.' }] : [], pages: sample ? [{ id: 'first-page', title: 'Postcards from California', background: '#f1e5c7', objects: [
    { id: 'first-photo', type: 'photo', value: photos.coast, x: 9, y: 18, size: 43, rotation: -8 },
    { id: 'second-photo', type: 'photo', value: photos.desert, x: 52, y: 40, size: 36, rotation: 8 },
    { id: 'first-note', type: 'note', value: 'Take the scenic route', x: 53, y: 13, size: 40, rotation: 4 },
    { id: 'first-sticker', type: 'sticker', value: '✷', x: 45, y: 61, size: 12, rotation: -10 },
  ] }] : [] }
}
export function read<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem('scrapbook.' + key); return value ? JSON.parse(value) as T : fallback } catch { return fallback }
}
export function write<T>(key: string, value: T) { localStorage.setItem('scrapbook.' + key, JSON.stringify(value)); return value }


