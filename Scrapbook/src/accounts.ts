import { read, write, type Space } from './model'
import { loadJournal, saveJournal, type JournalLoad } from './storage'

export interface Account { id?: string; email: string; salt: string; digest: string }
export interface Owner { id: string; email: string }

export function getAccount(email: string) {
  return read<Account[]>('accounts', []).find(account => account.email === email)
}

export function ownerOf(account: Account): Owner {
  // Old records already have immutable login addresses and unique salts.
  return { id: account.id ?? 'legacy-' + account.salt + '-' + encodeURIComponent(account.email), email: account.email }
}

export function journalKey(owner: Owner) { return 'space.user.' + owner.id }

export function registerAccount(account: Account, journal: Space) {
  const accounts = read<Account[]>('accounts', [])
  if (accounts.some(item => item.email === account.email)) return false
  saveJournal(journalKey(ownerOf(account)), journal)
  write('accounts', [...accounts, account])
  return true
}

export function loadPersonalJournal(owner: Owner): JournalLoad {
  const destination = journalKey(owner)
  const legacyKey = 'space.' + owner.email
  try {
    if (localStorage.getItem('scrapbook.' + destination) !== null) return loadJournal(destination)
    const original = localStorage.getItem('scrapbook.' + legacyKey)
    if (original === null) return loadJournal(destination)
    const prior = loadJournal(legacyKey)
    if (prior.issue) return prior
    try {
      // Copy first. The old record remains a recovery copy until storage is cleared.
      saveJournal(destination, prior.space)
      return prior
    } catch {
      return { space: prior.space, issue: 'Your journal is readable, but browser storage is too full to copy it. The original is preserved. Editing is disabled until it can be copied.' }
    }
  } catch {
    return loadJournal(destination)
  }
}

export function displayNameError(name: string) {
  if (!name.trim()) return 'Enter a display name.'
  if (!/\p{L}/u.test(name)) return 'Enter a name with at least one letter.'
  if (name.trim().length > 60) return 'Use 60 characters or fewer.'
  return ''
}

