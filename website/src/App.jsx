// Every address on startsy.in. Public pages load first; the signed-in area and admin load when opened.
import { Component, lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { tokens } from './lib/api'
import { AuthProvider, useAuth } from './lib/auth'
import { AppLayout, PublicLayout } from './components/Shell'
import StatusBar from './components/StatusBar'
import { ErrorState, Spinner } from './components/ui'
import { PageTracker, trackError } from './lib/track'

// The entry page carries the scroll animations; it loads on its own so the member pages stay light.
const page = (load) => Object.assign(lazy(load), { load })
const Landing = lazy(() => import('./pages/public/Landing'))
const Blog = lazy(() => import('./pages/public/Blog'))
const Article = lazy(() => import('./pages/public/Article'))
const Login = lazy(() => import('./pages/public/Login'))
const Signup = lazy(() => import('./pages/public/Signup'))
const Forgot = lazy(() => import('./pages/public/Forgot'))
const Legal = lazy(() => import('./pages/public/Legal'))
const Unsubscribe = lazy(() => import('./pages/public/Unsubscribe'))
const Home = page(() => import('./pages/app/Home'))
const PostPage = page(() => import('./pages/app/PostPage'))
const Profile = page(() => import('./pages/app/Profile'))
const Notifications = page(() => import('./pages/app/Notifications'))
const Settings = page(() => import('./pages/app/Settings'))
const Search = page(() => import('./pages/app/Search'))
const Feedback = lazy(() => import('./pages/app/Feedback'))
const People = lazy(() => import('./pages/app/People'))
const Messages = page(() => import('./pages/app/Messages'))
const NewGroup = lazy(() => import('./pages/app/NewGroup'))
const Chat = page(() => import('./pages/app/Chat'))
const Admin = lazy(() => import('./pages/admin/Admin'))
const HqHome = lazy(() => import('./pages/app/hq/HqHome'))
const HqSetup = lazy(() => import('./pages/app/hq/HqSetup'))
const HqJoin = lazy(() => import('./pages/app/hq/HqJoin'))
const Hq = lazy(() => import('./pages/app/hq/Hq'))
const HqItem = lazy(() => import('./pages/app/hq/HqItem'))
// startsy world, the game: a web app of its own, without startsy's frame (docs/WORLD.md)
const World = page(() => import('./world/Game'))

// The code of the page you open starts loading at once, while the sign-in is being checked; the other main pages
// follow when nothing else is going on, so moving between them never waits for code.
const MAIN = { home: Home, messages: Messages, notifications: Notifications, u: Profile, post: PostPage, settings: Settings, search: Search, world: World }
const ahead = (p) => p?.load().catch(() => {})
if (tokens.hasRefresh) ahead(MAIN[window.location.pathname.split('/')[1]])
function LoadAhead() {
  const { status } = useAuth()
  useEffect(() => {
    if (status !== 'in') return
    const t = setTimeout(() => [...Object.values(MAIN), Chat].forEach(ahead), 1500)
    return () => clearTimeout(t)
  }, [status])
  return null
}

const Loading = () => <div className="grid min-h-[50dvh] place-items-center"><Spinner /></div>

// A page that breaks would leave a black screen. Mostly it is a tab from before a release, whose files are gone by now: loading the
// page once more brings the new ones.
const BROKE = new Error('Something on this page broke. Loading it again usually helps.')
class Broken extends Component {
  state = { broke: false }
  static getDerivedStateFromError() { return { broke: true } }
  componentDidCatch({ message }) {
    trackError(message)
    if (!/dynamically imported|module script|preload/i.test(message) || Date.now() - sessionStorage.getItem('startsy.again') < 60_000) return
    sessionStorage.setItem('startsy.again', Date.now())
    window.location.reload()
  }
  render() { return this.state.broke ? <main className="grid min-h-dvh place-items-center"><ErrorState error={BROKE} onRetry={() => window.location.reload()} /></main> : this.props.children }
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <PageTracker />
        <LoadAhead />
        <StatusBar />
        <Broken><Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route element={<PublicLayout />}>
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<Article />} />
              <Route path="/privacy" element={<Legal page="privacy" />} />
              <Route path="/terms" element={<Legal page="terms" />} />
              <Route path="/unsubscribe" element={<Unsubscribe />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route element={<AppLayout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/hq" element={<HqHome />} />
              <Route path="/hq/new" element={<HqSetup />} />
              <Route path="/hq/join/:token" element={<HqJoin />} />
              <Route path="/hq/:id/items/:itemId" element={<HqItem />} />
              <Route path="/hq/:id/*" element={<Hq />} />
              <Route path="/post/:id" element={<PostPage />} />
              <Route path="/u/:username" element={<Profile />} />
              <Route path="/u/:username/followers" element={<People list="followers" />} />
              <Route path="/u/:username/following" element={<People list="following" />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/messages/new-group" element={<NewGroup />} />
              <Route path="/messages/:id" element={<Chat />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/search" element={<Search />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/feedback" element={<Feedback />} />
            </Route>
            <Route path="/world/*" element={<World />} />
            <Route element={<AppLayout admin />}>
              <Route path="/admin/*" element={<Admin />} />
            </Route>
            <Route path="/app/*" element={<Navigate to="/home" replace />} />
            <Route path="*" element={<PublicLayout />}>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense></Broken>
      </AuthProvider>
    </BrowserRouter>
  )
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl">This page doesn't exist</h1>
      <p className="mt-3 text-muted">The link may be old, or the post was removed.</p>
      <a href="/" className="btn btn-quiet mt-6">Go to the home page</a>
    </div>
  )
}
