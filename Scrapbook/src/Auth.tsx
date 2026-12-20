import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Arrow, Brand } from './ui'
import { initialSpace } from './model'
import { displayNameError, getAccount, ownerOf, registerAccount, type Owner } from './accounts'
import { AuthShader } from './AuthShader'
import { ImageParticles } from './ImageParticles'
import { SignupCompare } from './SignupCompare'
import { photos } from './photos'
export type AuthMode = 'signup' | 'login'

async function passwordDigest(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const result = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 100_000, salt: new TextEncoder().encode(salt) }, key, 256)
  return Array.from(new Uint8Array(result), value => value.toString(16).padStart(2, '0')).join('')
}

export function Auth({ mode, setMode, close, demo, signedIn }: {
  mode: AuthMode; setMode: (mode: AuthMode) => void; close: () => void; demo: () => void; signedIn: (owner: Owner, remember: boolean) => void
}) {
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    const password = String(data.get('password'))
    setError(''); setBusy(true)
    try {
      if (signup) {
        const name = String(data.get('name')).trim()
        const invalidName = displayNameError(name)
        if (invalidName) { setError(invalidName); return }
        const salt = crypto.randomUUID()
        const account = { id: crypto.randomUUID(), email, salt, digest: await passwordDigest(password, salt) }
        if (!registerAccount(account, initialSpace(name, false))) {
          setError('A journal already exists for this email. Log in to open it.')
          return
        }
        signedIn(ownerOf(account), data.has('remember'))
      } else {
        const account = getAccount(email)
        if (!account || await passwordDigest(password, account.salt) !== account.digest) {
          setError('That email and password did not match a journal in this browser.')
          return
        }
        signedIn(ownerOf(account), data.has('remember'))
      }
    } catch { setError('We couldn’t open your account. Check that browser storage is available and try again on localhost or HTTPS.') }
    finally { setBusy(false) }
  }

  return <main className={'auth-page' + (signup ? ' auth-signup-page' : ' auth-particle-page')}>
    <div className="auth-workspace">
      <header className="auth-header"><Brand onClick={close}/><button className="button ghost auth-back" onClick={close}><ArrowLeft size={16}/> Back to Scrapbook</button></header>
      <section className="auth-center" aria-labelledby="auth-title">
        <p className="eyebrow auth-brandline">Personal Memory Universe</p>
        <h1 id="auth-title">{signup ? 'Make it yours.' : 'Welcome back.'}</h1>
        <p className="auth-intro">{signup ? 'Create a personal journal for the moments you want to keep.' : 'Log in to pick up where you left off.'}</p>
        <form className="auth-form" autoComplete="off" onSubmit={submit} aria-busy={busy}>
          {signup && <div className="auth-field"><label htmlFor="auth-name">Your name</label><div className="auth-input"><UserRound size={17} aria-hidden="true"/><input id="auth-name" name="name" autoComplete="name" autoFocus required maxLength={60}/></div></div>}
          <div className="auth-field"><label htmlFor="auth-email">Email address</label><div className="auth-input"><Mail size={17} aria-hidden="true"/><input id="auth-email" type="email" name="email" autoComplete="off" spellCheck={false} autoFocus={!signup} required/></div></div>
          <div className="auth-field"><label htmlFor="auth-password">Password</label><div className="auth-input"><LockKeyhole size={17} aria-hidden="true"/><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={signup ? 'new-password' : 'off'} minLength={signup ? 8 : undefined} aria-describedby={signup ? 'auth-password-hint' : undefined} required/>
            <button type="button" className="auth-password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="auth-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
          </div>{signup && <span id="auth-password-hint" className="quiet">Use at least 8 characters.</span>}</div>
          <label className="auth-remember"><input name="remember" type="checkbox" defaultChecked/> Remember me on this browser</label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button primary auth-submit" disabled={busy}>{busy ? signup ? 'Creating journal…' : 'Logging in…' : signup ? 'Create my journal' : 'Log in'}<Arrow/></button>
        </form>
        <p className="auth-switch">{signup ? 'Already have a journal?' : 'New to Scrapbook?'}{' '}<a href={signup ? '#/login' : '#/signup'} onClick={event => { event.preventDefault(); if (!busy) setMode(signup ? 'login' : 'signup') }}>{signup ? 'Log in' : 'Sign up'}</a></p>
      </section>
      <footer className="auth-footer"><span>Your account is stored in this browser.</span><button className="text-button" onClick={demo}>Explore the sample journal <Arrow size={14}/></button></footer>
    </div>
    <aside className="auth-editorial">
      <AuthShader/>
      {signup ? <SignupCompare/>
        : <figure className="auth-particle-art"><ImageParticles src={photos.waves} alt="Waves washing over a rocky California shoreline"/><figcaption id="auth-particle-caption">Move across the photo or tap to scatter the dots.</figcaption></figure>}
      <p>Keep what matters.</p>
    </aside>
  </main>
}
