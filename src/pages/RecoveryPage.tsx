import { FormEvent, useState } from 'react'
import { Icon } from '../assets/icons/Icon'
import { brand } from '../config/brand'

type RecoveryMode = 'request' | 'update'

export function RecoveryPage({
  mode,
  onBack,
  onRequestReset,
  onResetPassword,
}: {
  mode: RecoveryMode
  onBack: () => void
  onRequestReset: (email: string) => Promise<void>
  onResetPassword: (password: string) => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [linkSent, setLinkSent] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (mode === 'update' && password.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }
    if (mode === 'update' && password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'request') {
        await onRequestReset(email.trim())
        setLinkSent(true)
      } else {
        await onResetPassword(password)
        setSubmitted(true)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete that request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-intro">
        <img className="login-logo" src={brand.assets.logo} alt={brand.productName} />
        <h1>Get back to<br /><em>your market.</em></h1>
        <p>We’ll help you securely restore access to your LocalMarket account.</p>
      </section>
      <section className="login-panel">
        <div className="login-card">
          {submitted ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6">
              <span className="mb-4 grid size-11 place-items-center rounded-full bg-emerald-700 text-white"><Icon name="check" size={22} /></span>
              <p className="eyebrow">PASSWORD UPDATED</p>
              <h2>You can sign in now</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Your password has been changed. Sign in with your new password.</p>
              <button className="button primary mt-6 w-full" onClick={onBack}>Back to sign in</button>
            </div>
          ) : linkSent ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-6">
              <span className="mb-4 grid size-11 place-items-center rounded-full bg-emerald-700 text-white"><Icon name="check" size={22} /></span>
              <p className="eyebrow">ACCOUNT RECOVERY</p>
              <h2>Check your inbox</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">If an account exists for {email}, we’ve sent a password reset link. Follow it to choose a new password.</p>
              <button className="button primary mt-6 w-full" onClick={onBack}>Back to sign in</button>
            </div>
          ) : (
            <>
              {mode === 'request' && (
                <button className="mb-7 inline-flex items-center gap-1 text-sm font-bold text-emerald-700" onClick={onBack}>
                  <Icon name="arrowLeft" size={17} />Back to sign in
                </button>
              )}
              <p className="eyebrow">ACCOUNT RECOVERY</p>
              <h2>{mode === 'update' ? 'Choose a new password' : 'Reset your password'}</h2>
              <p className="muted">
                {mode === 'update'
                  ? 'Set a new password for your account.'
                  : 'Enter the email address on your account. We’ll send you a secure reset link.'}
              </p>
              <form onSubmit={submit}>
                {mode === 'request' ? (
                  <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value.trim())} autoComplete="email" required /></label>
                ) : (
                  <>
                    <label>New password<input value={password} onChange={(event) => setPassword(event.target.value.replace(/\s/g, ''))} type="password" autoComplete="new-password" required /></label>
                    <label>Confirm new password<input value={confirmation} onChange={(event) => setConfirmation(event.target.value.replace(/\s/g, ''))} type="password" autoComplete="new-password" required /></label>
                  </>
                )}
                {error && <p className="form-error">{error}</p>}
                <button className="button primary" type="submit" disabled={busy}>
                  {busy ? 'Please wait…' : mode === 'update' ? 'Update password' : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
