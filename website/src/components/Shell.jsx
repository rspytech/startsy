// Layouts. PublicLayout: header + footer for the landing, blog and legal pages.
// AppLayout: signed-in pages; bottom tabs on phones, a left rail from 1024px. Feedback and Settings sit in the top right
// corner (founder, 2026-12-21), so Search gets the place in the tabs.
import { useEffect } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Home, MessageCircle, MessageSquarePlus, Search, Settings, Shield, User } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useUnread } from '../lib/live'
import { Logo, Spinner } from './ui'

export function PublicHeader() {
  const { status } = useAuth()
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
      <Logo />
      <nav aria-label="Site" className="flex items-center gap-1 sm:gap-2">
        <NavLink to="/blog" className="btn px-3 text-soft hover:text-ink">Blog</NavLink>
        {status === 'in' ? (
          <Link to="/home" className="btn btn-go">Open startsy</Link>
        ) : (
          <>
            <Link to="/login" className="btn px-3 text-soft hover:text-ink">Log in</Link>
            <Link to="/signup" data-cta="header_join" className="btn btn-quiet hidden sm:inline-flex">Join</Link>
          </>
        )}
      </nav>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} startsy, by RSPY Tech</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/blog" className="hover:text-ink">Blog</Link>
          <Link to="/privacy" className="hover:text-ink">Privacy</Link>
          <Link to="/terms" className="hover:text-ink">Terms</Link>
          <a href="mailto:teamstartsy@gmail.com" className="hover:text-ink">Contact</a>
        </nav>
      </div>
    </footer>
  )
}

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  )
}

// Feedback and Settings, top right on every signed-in page.
function Corner() {
  const icon = ({ isActive }) => `grid size-11 place-items-center rounded-full transition-colors ${isActive ? 'bg-surface text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`
  return (
    <nav aria-label="Account" className="flex items-center gap-1">
      <NavLink to="/feedback" className={({ isActive }) => `flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm transition-colors ${isActive ? 'bg-surface text-ink' : 'text-muted hover:bg-surface hover:text-ink'}`}>
        <MessageSquarePlus size={18} strokeWidth={1.75} aria-hidden="true" />Feedback
      </NavLink>
      <NavLink to="/settings" aria-label="Settings" title="Settings" className={icon}><Settings size={19} strokeWidth={1.75} aria-hidden="true" /></NavLink>
    </nav>
  )
}

export function AppLayout({ admin = false }) {
  const { user, status } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const unread = useUnread(status === 'in' && user.profileComplete, location.pathname)
  useEffect(() => { // somebody without a player accepted an offer or took a job in startsy world: first the player, then back here
    const go = () => navigate('/world', { state: { then: location.pathname + location.search } })
    window.addEventListener('startsy:player', go)
    return () => window.removeEventListener('startsy:player', go)
  }, [navigate, location])
  if (status === 'loading') return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  if (status === 'out') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (!user.profileComplete && location.pathname !== '/signup') return <Navigate to={location.pathname.startsWith('/world') ? '/signup?play=1' : '/signup'} replace />
  if (admin && !user.isAdmin) return <Navigate to="/home" replace />

  const tabs = [
    { to: '/home', label: 'Home', Icon: Home },
    { to: '/search', label: 'Search', Icon: Search },
    { to: '/messages', label: 'Messages', Icon: MessageCircle, badge: unread.chats },
    { to: '/notifications', label: 'Notifications', Icon: Bell, badge: unread.notifications },
    { to: `/u/${user.username}`, label: 'Profile', Icon: User },
    ...(user.isAdmin ? [{ to: '/admin', label: 'Admin', Icon: Shield }] : []),
  ]
  const tab = ({ isActive }) =>
    `relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${isActive ? 'bg-surface text-ink' : 'text-muted hover:text-ink'}`
  const Badge = ({ n }) => (n > 0 ? <span className="tnum ml-auto rounded-full bg-go px-1.5 text-xs font-medium text-on-go">{n > 99 ? '99+' : n}</span> : null)

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-go focus:px-3 focus:py-2 focus:text-on-go">Skip to content</a>
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-line p-4 lg:flex">
        <Logo to="/home" className="mb-6 px-3 pt-2" />
        {tabs.map(({ to, label, Icon, badge }) => (
          <NavLink key={to} to={to} className={tab} end={to === '/home'}>
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />{label}<Badge n={badge} />
          </NavLink>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-night/95 px-4 lg:hidden">
          <Logo to="/home" />
          <Corner />
        </header>
        <div className="flex min-w-0 flex-1">
          <main id="main" key={location.pathname} className={`page-in w-full min-w-0 flex-1 lg:border-r lg:border-line ${admin ? '' : 'max-w-2xl'}`}><Outlet /></main>
          <div className="sticky top-0 hidden h-min shrink-0 px-3 py-3 lg:ml-auto lg:block"><Corner /></div>
        </div>
      </div>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-night pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ to, label, Icon, badge }) => (
          <NavLink key={to} to={to} end={to === '/home'} aria-label={label}
            className={({ isActive }) => `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] transition-colors duration-200 ${isActive ? 'tab-active text-go' : 'text-muted'}`}>
            <span aria-hidden="true" className="tab-bar-line absolute inset-x-[30%] top-0 h-0.5 rounded-full bg-go" />
            <Icon size={21} strokeWidth={1.75} aria-hidden="true" className="tab-icon" />
            {label}
            {badge > 0 && <span className="dot-in absolute right-[calc(50%-18px)] top-2 size-2 rounded-full bg-go" aria-label={`${badge} unread`} />}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
