import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Bell, Home, MessageCircle, PlusSquare, Search, User } from 'lucide-react'
import { AuthProvider, useAuth } from './auth'
import { NetworkBanner, Spinner } from './ui'
import Login from './screens/Login'
import Feed from './screens/Feed'

// Less-used screens load on first visit, keeping the first download small.
const Signup = lazy(() => import('./screens/Signup'))
const Forgot = lazy(() => import('./screens/Forgot'))
const Profile = lazy(() => import('./screens/Profile'))
const Notifications = lazy(() => import('./screens/Notifications'))
const SearchScreen = lazy(() => import('./screens/Search'))
const Create = lazy(() => import('./screens/Create'))
const Inbox = lazy(() => import('./screens/Inbox'))
const Chat = lazy(() => import('./screens/Chat'))
const Settings = lazy(() => import('./screens/Settings'))
const PostPage = lazy(() => import('./screens/PostPage'))
const Onboarding = lazy(() => import('./screens/Onboarding'))
const Jobs = lazy(() => import('./screens/Jobs'))
const EditProfile = lazy(() => import('./screens/EditProfile'))

const Loading = () => (
  <div className="grid min-h-[50dvh] place-items-center text-muted"><Spinner /></div>
)

function RequireAuth() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  // Admin accounts may have no member profile; they skip onboarding.
  if (user.status === false && !user.isAdmin && user.role !== 'Admin' && location.pathname !== '/onboarding') return <Navigate to="/onboarding" replace />
  return <Outlet />
}

const tabs = [
  { to: '/', label: 'Feed', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/create', label: 'Create', icon: PlusSquare },
  { to: '/inbox', label: 'Inbox', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: User },
]

function Shell() {
  const tab = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors duration-150 ${isActive ? 'text-go lg:bg-raised lg:text-ink' : 'text-muted hover:text-ink'}`
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1200px]">
      {/* Left rail from 1024px */}
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-line p-4 lg:flex">
        <a href="/" className="mb-6 flex items-center gap-2 px-3 py-2">
          <img src="/startsyLogo.svg" alt="" width={26} height={26} />
          <span className="font-display text-lg text-ink">Startsy</span>
        </a>
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tab}><Icon size={18} strokeWidth={1.75} />{label}</NavLink>
        ))}
        <NavLink to="/notifications" className={tab}><Bell size={18} strokeWidth={1.75} />Notifications</NavLink>
      </nav>

      <div className="min-w-0 flex-1">
        {/* Top bar on phones */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-night px-4 py-3 lg:hidden">
          <img src="/startsyLogo.svg" alt="Startsy" width={26} height={26} />
          <NavLink to="/notifications" aria-label="Notifications" className={({ isActive }) => (isActive ? 'text-go' : 'text-muted')}>
            <Bell size={20} strokeWidth={1.75} />
          </NavLink>
        </header>
        <main className="mx-auto w-full max-w-[640px] pb-24 lg:pb-10">
          <Suspense fallback={<Loading />}><Outlet /></Suspense>
        </main>
      </div>

      {/* Bottom tabs on phones */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-night pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} aria-label={label}
            className={({ isActive }) => `flex min-w-14 flex-col items-center gap-1 px-2 py-2.5 text-[11px] ${isActive ? 'text-go' : 'text-muted'}`}>
            <Icon size={22} strokeWidth={1.75} />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/app">
        <NetworkBanner />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route element={<RequireAuth />}>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route element={<Shell />}>
                <Route index element={<Feed />} />
                <Route path="/search" element={<SearchScreen />} />
                <Route path="/create" element={<Create />} />
                <Route path="/inbox" element={<Inbox />} />
                <Route path="/chat/:type/:id" element={<Chat />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/u/:id" element={<Profile />} />
                <Route path="/post/:id" element={<PostPage />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/jobs" element={<Jobs />} />
                <Route path="/profile/edit" element={<EditProfile />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
