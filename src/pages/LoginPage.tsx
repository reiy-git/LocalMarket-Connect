import { FormEvent, useState } from 'react'
import { brand } from '../config/brand'
import { Icon } from '../assets/icons/Icon'

type Registration = { name: string; phone: string; email: string; password: string; barangay: string; role: 'buyer' | 'seller' }

export function LoginPage({
  onSignIn,
  onSignUp,
  onRecovery,
}: {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (input: Registration) => Promise<boolean>
  onRecovery: () => void
}) {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [barangay, setBarangay] = useState('Biñan barangay')
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer')
  const [error, setError] = useState('')
  const [confirmationSent, setConfirmationSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const normalizePhone = (value: string) => setPhone(value.replace(/\s/g, '').replace(/[^0-9+]/g, ''))
  const normalizePassword = (value: string) => setPassword(value.replace(/\s/g, ''))
  const normalizeEmail = (value: string) => setEmail(value.trim().toLowerCase())
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'signUp') {
        if (!name.trim() || !email.trim() || !/^09\d{9}$/.test(phone) || password.length < 8) {
          setError('Enter your name, email, a valid Philippine mobile number, and a password with at least 8 characters.')
          return
        }
        const needsEmailConfirmation = await onSignUp({ name: name.trim(), phone, email: email.trim(), password, barangay, role })
        if (needsEmailConfirmation) setConfirmationSent(true)
      } else {
        if (!email.trim() || password.length === 0) {
          setError('Enter your email address and password.')
          return
        }
        await onSignIn(email.trim(), password)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete that request. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const passwordInput = (
    <div className="password-control">
      <input value={password} onChange={(event) => normalizePassword(event.target.value)} type={showPassword ? 'text' : 'password'} placeholder="Enter your password" autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} required />
      <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
        <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
      </button>
    </div>
  )
  return (
    <main className="login-page">
      <section className="login-intro">
        <img className="login-logo" src={brand.assets.logo} alt={brand.productName} />
        <h1>Local commerce,<br /><em>made dependable.</em></h1>
        <p>A shared marketplace that helps local producers sell with predictable community pickup.</p>
        <div className="benefits">
          <div><b>Local first</b><span>Discover trusted producers nearby.</span></div>
          <div><b>Simple collection</b><span>Coordinate orders at community pickup points.</span></div>
          <div><b>Clear operations</b><span>Keep every buyer, order, and listing on track.</span></div>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          {confirmationSent ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6">
              <span className="mb-4 grid size-11 place-items-center rounded-full bg-emerald-700 text-white"><Icon name="check" size={22} /></span>
              <p className="eyebrow">EMAIL CONFIRMATION</p>
              <h2>Check your inbox</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Open the confirmation link sent to {email}. You can sign in after confirming your email.</p>
              <button className="button primary mt-6 w-full" onClick={() => { setConfirmationSent(false); setMode('signIn') }}>Back to sign in</button>
            </div>
          ) : (
            <>
              <p className="eyebrow">{mode === 'signIn' ? 'WELCOME BACK' : 'JOIN YOUR LOCAL MARKET'}</p>
              <h2>{mode === 'signIn' ? 'Sign in to your account' : 'Create your account'}</h2>
              <p className="muted">{mode === 'signIn' ? 'Manage your orders, messages, and community pickups.' : 'Create an account to buy local goods or sell from your shop.'}</p>
              <form onSubmit={submit}>
                {mode === 'signUp' && (
                  <>
                    <div className="mt-4">
                      <span className="block text-xs font-bold text-slate-700">I am a…</span>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {(['buyer', 'seller'] as const).map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setRole(option)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                              role === option
                                ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                            }`}
                          >
                            {option === 'buyer' ? 'Buyer' : 'Seller / Farmer'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label>Full name<input value={name} onChange={(event) => setName(event.target.value.replace(/\s{2,}/g, ' '))} placeholder="Your full name" required /></label>
                  </>
                )}
                <label>Email address<input type="email" value={email} onChange={(event) => normalizeEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
                {mode === 'signUp' && <label>Phone number for contact<input value={phone} onChange={(event) => normalizePhone(event.target.value)} inputMode="numeric" autoComplete="tel-national" placeholder="09xx xxx xxxx" required /></label>}
                {mode === 'signUp' && <label>Barangay<select value={barangay} onChange={(event) => setBarangay(event.target.value)}><option>Biñan barangay</option><option>San Antonio</option><option>Canlalay</option></select></label>}
                <label>Password{passwordInput}</label>
                {mode === 'signUp' && <p className="text-xs leading-5 text-slate-500">We’ll send an account confirmation link to your email. Your phone number is for contact only.</p>}
                {error && <p className="form-error">{error}</p>}
                <button className="button primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signIn' ? 'Sign in' : 'Create account'}</button>
              </form>
              {mode === 'signIn' && <button className="text-auth-button mt-4" onClick={onRecovery}>Forgot password?</button>}
              <p className="login-footer">{mode === 'signIn' ? 'New to LocalMarket?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'signIn' ? 'signUp' : 'signIn'); setError('') }}>{mode === 'signIn' ? 'Create an account' : 'Sign in'}</button></p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
