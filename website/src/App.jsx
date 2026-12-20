// Every address on startsy.in. Public pages load first; the signed-in area and admin load when opened.
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { AppLayout, PublicLayout } from './components/Shell'
import { Spinner, StatusBar } from './components/ui'
import { PageTracker } from './lib/track'

// The entry page carries the scroll animations; it loads on its own so the member pages stay light.
const Landing = lazy(() => import('./pages/public/Landing'))
const Blog = lazy(() => import('./pages/public/Blog'))
const Article = lazy(() => import('./pages/public/Article'))
const Login = lazy(() => import('./pages/public/Login'))
const Signup = lazy(() => import('./pages/public/Signup'))
const Forgot = lazy(() => import('./pages/public/Forgot'))
const Legal = lazy(() => import('./pages/public/Legal'))
const Unsubscribe = lazy(() => import('./pages/public/Unsubscribe'))
const Home = lazy(() => import('./pages/app/Home'))
const PostPage = lazy(() => import('./pages/app/PostPage'))
const Profile = lazy(() => import('./pages/app/Profile'))
const Notifications = lazy(() => import('./pages/app/Notifications'))
const Settings = lazy(() => import('./pages/app/Settings'))
const Feedback = lazy(() => import('./pages/app/Feedback'))
const People = lazy(() => import('./pages/app/People'))
const Messages = lazy(() => import('./pages/app/Messages'))
const NewGroup = lazy(() => import('./pages/app/NewGroup'))
const Chat = lazy(() => import('./pages/app/Chat'))
const Admin = lazy(() => import('./pages/admin/Admin'))
const HqHome = lazy(() => import('./pages/app/hq/HqHome'))
const HqSetup = lazy(() => import('./pages/app/hq/HqSetup'))
const HqJoin = lazy(() => import('./pages/app/hq/HqJoin'))
const Hq = lazy(() => import('./pages/app/hq/Hq'))
const HqItem = lazy(() => import('./pages/app/hq/HqItem'))

const Loading = () => <div className="grid min-h-[50dvh] place-items-center"><Spinner /></div>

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
        <StatusBar />
        <Suspense fallback={<Loading />}>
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
              <Route path="/settings" element={<Settings />} />
              <Route path="/feedback" element={<Feedback />} />
            </Route>
            <Route element={<AppLayout admin />}>
              <Route path="/admin/*" element={<Admin />} />
            </Route>
            <Route path="/app/*" element={<Navigate to="/home" replace />} />
            <Route path="*" element={<PublicLayout />}>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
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
