import { initialSpace, kinds, sectionNames, type Space } from './model'

export type JournalLoad = { space: Space; issue?: string }

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function hasRecords(value: unknown, predicate: (item: Record<string, unknown>) => boolean) {
  return Array.isArray(value) && value.every(item => isObject(item) && typeof item.id === 'string' && predicate(item))
    && new Set(value.map(item => item.id)).size === value.length
}
function hasStrings(value: unknown) {
  return Array.isArray(value) && value.every(item => typeof item === 'string')
}
function isSpace(value: unknown): value is Space {
  if (!isObject(value) || typeof value.name !== 'string' || typeof value.bio !== 'string') return false
  const prefs = value.preferences
  return isObject(prefs) && ['background','ink','accent','font'].every(key => typeof prefs[key] === 'string')
    && Array.isArray(prefs.sections) && prefs.sections.every(item => isObject(item) && sectionNames.includes(item.name as Space['preferences']['sections'][number]['name']) && typeof item.visible === 'boolean' && typeof item.layout === 'string')
    && hasRecords(value.memories, item => typeof item.title === 'string' && typeof item.text === 'string' && kinds.includes(item.kind as Space['memories'][number]['kind']) && typeof item.date === 'string' && (item.tags === undefined || hasStrings(item.tags)) && (item.media === undefined || typeof item.media === 'string'))
    && hasRecords(value.collections, item => typeof item.title === 'string' && hasStrings(item.memoryIds))
    && hasRecords(value.stories, item => typeof item.title === 'string' && hasStrings(item.memoryIds) && typeof item.color === 'string')
    && hasRecords(value.pages, item => typeof item.title === 'string' && typeof item.background === 'string' && hasRecords(item.objects, layer =>
      typeof layer.value === 'string' && ['photo','video','note','sticker','tape','stamp','text','shape'].includes(String(layer.type))
      && ['x','y','size','rotation'].every(key => typeof layer[key] === 'number' && Number.isFinite(layer[key]))))
    && (value.books === undefined || hasRecords(value.books, book => typeof book.title === 'string' && typeof book.color === 'string'
      && ['linen','glow','paper'].includes(String(book.style)) && hasStrings(book.pageIds) && (book.cover === undefined || typeof book.cover === 'string')))
    && (value.stickers === undefined || isObject(value.stickers) && hasStrings(value.stickers.favourites) && hasStrings(value.stickers.recent))
}
export function loadJournal(key: string, name?: string): JournalLoad {
  const fallback = () => initialSpace(name ?? 'My journal', key === 'space.demo')
  try {
    const raw = localStorage.getItem('scrapbook.' + key)
    if (raw === null) return { space: key === 'space.demo' ? initialSpace() : fallback() }
    const parsed: unknown = JSON.parse(raw)
    const record = isObject(parsed) && 'version' in parsed ? parsed.version === 1 || parsed.version === 2 ? parsed.journal : null : parsed
    if (isSpace(record)) return { space: record }
  } catch { /* Preserve the original data when it cannot be read. */ }
  return { space: fallback(), issue: 'This saved journal could not be read. Its original data is preserved. Editing is disabled for this journal.' }
}
export function saveJournal(key: string, journal: Space) {
  localStorage.setItem('scrapbook.' + key, JSON.stringify({ version: 2, journal }))
}

