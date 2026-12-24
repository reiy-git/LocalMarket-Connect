import { ReactNode, useState } from 'react'
import { Icon, IconName } from '../assets/icons/Icon'
import { brand } from '../config/brand'
import { User, View } from '../types/marketplace'

const buyerLinks: Array<[View, string, IconName]> = [['dashboard', 'Overview', 'home'], ['products', 'Marketplace', 'market'], ['orders', 'My orders', 'orders'], ['messages', 'Messages', 'message']]
const sellerLinks: Array<[View, string, IconName]> = [['dashboard', 'Overview', 'home'], ['shop', 'My shop', 'market'], ['new-product', 'Add product', 'plus'], ['orders', 'Order queue', 'orders'], ['messages', 'Messages', 'message']]
const adminLinks: Array<[View, string, IconName]> = [['dashboard', 'Overview', 'home'], ['admin-listings', 'Listings', 'market'], ['admin-users', 'Users', 'users'], ['admin-orders', 'Orders', 'orders'], ['admin-reports', 'Reports', 'report']]

export function AppShell({
  user,
  view,
  onNavigate,
  onSignOut,
  onProfile,
  children,
}: {
  user: User
  view: View
  onNavigate: (view: View) => void
  onSignOut: () => void
  onProfile: () => void
  children: ReactNode
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const links = user.role === 'buyer' ? buyerLinks : user.role === 'seller' ? sellerLinks : adminLinks
  const navigate = (next: View) => {
    onNavigate(next)
    setMenuOpen(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
  }
  const openProfile = () => {
    setMenuOpen(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
    onProfile()
  }
  return (
    <div className="min-h-screen bg-[#f5f7f4] font-sans text-slate-800 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] -translate-x-full flex-col bg-emerald-950 px-4 py-7 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuOpen ? 'translate-x-0 shadow-2xl' : ''}`}>
        <button className="px-3 text-left" onClick={() => navigate('dashboard')}>
          <img className="h-8 w-auto object-contain object-left" src={brand.assets.logo} alt={brand.productName} />
        </button>
        <p className="mb-3 mt-12 px-3 text-[10px] font-bold tracking-[.16em] text-emerald-200">
          {user.role === 'admin' ? 'ADMIN CONSOLE' : user.role === 'seller' ? 'SELLER WORKSPACE' : 'BUYER WORKSPACE'}
        </p>
        <nav className="grid gap-1">
          {links.map(([key, label, icon]) => (
            <button
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold transition ${view === key || (key === 'products' && view === 'seller-shop') ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-900'}`}
              key={key}
              onClick={() => navigate(key)}
            >
              <Icon name={icon} size={17} />
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="m-1 rounded-xl border border-emerald-800 bg-emerald-900 p-3">
            <b className="block text-xs">Community pickup</b>
            <small className="mt-1 block text-[11px] text-emerald-200">Buy local, collect together.</small>
          </div>
          <div className="mt-4 flex items-center gap-2 px-2">
            <button className="flex flex-1 items-center gap-2 text-left" onClick={openProfile}>
              <span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-xs font-black text-emerald-900">{user.initials}</span>
              <span>
                <b className="block text-xs">{user.name}</b>
                <small className="block text-[10px] text-emerald-200">{user.barangay}</small>
              </span>
            </button>
            <button className="rounded-lg p-2 text-emerald-200 hover:bg-emerald-800" aria-label="Sign out" onClick={onSignOut}>
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7">
          <button className="rounded-lg p-2 text-emerald-900 hover:bg-emerald-50 lg:hidden" aria-label="Open navigation menu" onClick={() => setMenuOpen(!menuOpen)}>
            <Icon name="menu" size={22} />
          </button>
          <button className="lg:hidden" onClick={() => navigate('dashboard')}>
            <img className="h-7 w-auto object-contain object-left" src={brand.assets.logoDark} alt={brand.productName} />
          </button>
          <div className="relative ml-auto flex items-center gap-2">
            <button
              className="relative rounded-full p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
              aria-label="Notifications"
              onClick={() => {
                setNotificationsOpen(!notificationsOpen)
                setProfileOpen(false)
              }}
            >
              <Icon name="bell" size={18} />
            </button>
            <button
              className="grid size-9 place-items-center rounded-full bg-emerald-100 text-xs font-black text-emerald-800"
              aria-label="Open profile menu"
              onClick={() => {
                setProfileOpen(!profileOpen)
                setNotificationsOpen(false)
              }}
            >
              {user.initials}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl" style={{ animation: 'pop-in .15s ease-out' }}>
                <b className="block px-2 py-2 text-sm">Notifications</b>
                <p className="px-2 py-3 text-xs text-slate-500">Activity notifications are not enabled yet.</p>
              </div>
            )}
            {profileOpen && (
              <div className="absolute right-0 top-12 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl" style={{ animation: 'pop-in .15s ease-out' }}>
                <b className="block px-2 py-1 text-sm">{user.name}</b>
                <button className="w-full rounded-lg p-2 text-left text-xs hover:bg-emerald-50" onClick={openProfile}>
                  Edit profile
                </button>
                <button className="w-full rounded-lg p-2 text-left text-xs hover:bg-emerald-50" onClick={onSignOut}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-5 pb-28 sm:p-8 lg:p-12">{children}</main>
        <nav className="fixed bottom-4 left-3 right-3 z-20 flex justify-around rounded-2xl border border-emerald-100 bg-white/95 p-1.5 shadow-xl backdrop-blur lg:hidden">
          {links.slice(0, 5).map(([key, label, icon]) => (
            <button
              className={`grid min-w-13 place-items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-bold ${view === key || (key === 'products' && view === 'seller-shop') ? 'bg-emerald-700 text-white' : 'text-slate-500'}`}
              key={key}
              onClick={() => navigate(key)}
            >
              <Icon name={icon} size={17} />
              {label === 'Overview' ? 'Home' : label === 'My shop' ? 'Shop' : label === 'Add product' ? 'Add' : label === 'My orders' || label === 'Order queue' ? 'Orders' : label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}
