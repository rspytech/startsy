// startsy world: what the page of an attraction knows. The server decides everything there (web-backend/src/services/world/venues.js), this asks and shows.
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { S, venue } from './store'

export const venueArt = (name) => `${import.meta.env.BASE_URL}world/venue/${name}.webp`
export function useVenue(id) { // { x: the attraction, act(...what): do something there, error }
  const [x, setX] = useState(null), [error, setError] = useState(''), user = S.user
  useEffect(() => {
    let here = true
    const look = () => venue(id).then((r) => here && setX((old) => (old?.mine?.play ? old : r)), (e) => here && setError(e.message)) // not in the middle of a match
    look(); const t = setInterval(() => !document.hidden && look(), 60_000)
    return () => { here = false; clearInterval(t) }
  }, [id, user])
  return { x, error, act: async (...what) => { const r = await venue(id, ...what); setX(r); return r } }
}
export function useOwned() { // what somebody owns in all of them: { track: { team, name, worth, till, ready } }
  const [all, setAll] = useState({}), user = S.user
  useEffect(() => { let here = true; if (user) api('/world/venues').then((r) => here && setAll(r), () => {}); return () => { here = false } }, [user])
  return all
}
