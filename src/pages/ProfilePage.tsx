import { FormEvent, useState } from 'react'
import { Icon } from '../assets/icons/Icon'
import { User } from '../types/marketplace'
import { PageHeader } from '../components/Ui'

export function ProfilePage({
  user,
  onSave,
  onPasswordChanged,
  onBack,
}: {
  user: User
  onSave: (user: User) => Promise<void>
  onPasswordChanged: (currentPassword: string, newPassword: string) => Promise<void>
  onBack: () => void
}) {
  const [name, setName] = useState(user.name)
  const [barangay, setBarangay] = useState(user.barangay)
  const [email, setEmail] = useState(user.email)
  const [changingPassword, setChangingPassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await onSave({
        ...user,
        name: name.trim(),
        barangay,
        email: email.trim(),
        initials: name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(),
      })
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Your profile could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault()
    if (!currentPassword || newPassword.length < 8) {
      setPasswordError('Enter your current password and a new password with at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }
    setPasswordError('')
    try {
      await onPasswordChanged(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setChangingPassword(false)
    } catch (reason) {
      setPasswordError(reason instanceof Error ? reason.message : 'Your password could not be updated.')
    }
  }

  return (
    <>
      <button className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900" onClick={onBack}>
        <Icon name="arrowLeft" size={17} />
        Back to workspace
      </button>
      <PageHeader eyebrow="ACCOUNT SETTINGS" title="Edit your profile" description="Keep your contact details and neighborhood current for the local marketplace." />
      <div className="profile-layout">
        <form className="panel profile-form" onSubmit={save}>
          <div className="profile-avatar">{user.initials}</div>
          <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
          <label>Sign-in email<input type="email" value={user.loginEmail ?? user.email} disabled className="bg-slate-50 text-slate-500" /></label>
          <label>Contact email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /><small className="text-xs font-normal text-slate-500">This can differ from your sign-in email.</small></label>
          <label>Barangay<select value={barangay} onChange={(e) => setBarangay(e.target.value)}><option>Biñan barangay</option><option>San Antonio</option><option>Canlalay</option></select></label>
          <label>Phone number<input value={user.phone} disabled className="bg-slate-50 text-slate-500" /></label>
          {formError && <p className="form-error">{formError}</p>}
          <button className="button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </form>
        <aside className="panel profile-help">
          <h2>Change your password</h2>
          <p>Keep your account secure with a password only you know.</p>
          {!changingPassword ? (
            <button className="button secondary w-full" type="button" onClick={() => setChangingPassword(true)}>
              Change password
            </button>
          ) : (
            <form className="mt-4 grid gap-3" onSubmit={submitPassword}>
              <label className="text-xs font-bold text-slate-700">
                Current password
                <input
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value.replace(/\s/g, ''))}
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                New password
                <input
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value.replace(/\s/g, ''))}
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Confirm new password
                <input
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-500"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value.replace(/\s/g, ''))}
                />
              </label>
              {passwordError && <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{passwordError}</p>}
              <div className="flex gap-2 pt-1">
                <button className="button primary flex-1" type="submit">Update</button>
                <button className="button secondary" type="button" onClick={() => { setChangingPassword(false); setPasswordError('') }}>Cancel</button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </>
  )
}

export function NotFoundPage({ onHome }: { onHome: () => void }) {
  return (
    <div className="mx-auto grid max-w-lg place-items-center rounded-3xl border border-slate-200 bg-white px-8 py-16 text-center shadow-sm">
      <span className="mb-4 rounded-full bg-emerald-50 px-4 py-1.5 text-xs font-extrabold tracking-widest text-emerald-700">404</span>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">That workspace page does not exist.</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">The page may have moved, or you may not have access to it with this role.</p>
      <button className="button primary mt-6" onClick={onHome}>Return to overview</button>
    </div>
  )
}
