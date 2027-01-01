// /world/...: startsy world, a web app of its own inside startsy (founder, 2026-12-25). It has its own frame, its own five pages and
// a button back to startsy. The rules are in web-backend/src/world, the memory in store.js, the pictures in art/.
import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useLive } from '../lib/live'
import Layout from './Layout'
import { again, by, enter, heard, run, soon, useWorld } from './store'
import Admin from './pages/Admin'
import Finance from './pages/Finance'
import Friends from './pages/Friends'
import India from './pages/India'
import Life from './pages/Life'
import Place from './pages/Place'
import Marketing from './pages/Marketing'
import Product from './pages/Product'
import Ranks from './pages/Ranks'
import Settings from './pages/Settings'
import Start from './pages/Start'
import Visit, { Outside } from './pages/Visit'
import World from './pages/World'
import './world.css'

export default function Game() {
  const { user, status } = useAuth(), { pathname, state } = useLocation(), [params] = useSearchParams(), id = status === 'loading' ? undefined : user?.id ?? null
  useEffect(() => { if (params.get('by')) by(params.get('by').slice(0, 40)) }, [params]) // a friend sent them here
  useEffect(() => { if (!user || user.username) enter(id) }, [id, user])
  useEffect(run, [])
  useLive('world', soon)
  useLive('crew', heard) // somebody has done something in the startup they run together
  useLive('resync', again) // a letter may have come while the connection was being made
  const { game } = useWorld(), plays = game && !game.over
  if (user && !user.username) return <Navigate to="/signup?play=1" replace /> // the profile first: other founders should know who they meet
  for (const [q, to] of [['s', 's'], ['open', 'new']]) if (params.get(q)) return <Navigate to={`/world/${to}/${encodeURIComponent(params.get(q))}`} replace /> // the addresses in posts and chats: share.js
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<World />} />
        <Route path="product/:part?" element={<Product />} />
        <Route path="marketing/:part?" element={<Marketing />} />
        <Route path="finance/:part?" element={<Finance />} />
        <Route path="admin/:part?" element={<Admin />} />
        <Route path="india" element={<India />} />
        <Route path="ranks" element={<Ranks />} />
        <Route path="life" element={<Life />} />
        <Route path="friends/:part?" element={<Friends />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="new" element={<Start />} />
      <Route path="new/:business" element={<Start />} />
      <Route element={plays ? <Layout /> : <Outside />}><Route path="s/:username" element={<Visit key={pathname} />} /></Route>
      <Route element={plays ? <Layout /> : <Outside />}><Route path="place/:id" element={<Place key={pathname} />} /></Route>
      <Route path="me" element={<Navigate to={user ? `/world/s/${user.username}` : '/world'} state={state} replace />} />
      <Route path="*" element={<Navigate to="/world" replace />} />
    </Routes>
  )
}
