// Who is waiting for the server right now, and why. The free server falls asleep when nobody is there and needs about a minute to
// get up; when many people come at once, it answers later. components/StatusBar.jsx says so, components/Waiting.jsx gives people
// something to do meanwhile.
import { useEffect, useSyncExternalStore } from 'react'

const LATE = 2500 // an answer that takes longer is worth a word
const ASLEEP = 10 * 60_000 // quiet for this long: it has probably gone to sleep (it does after 15 minutes)
// The wait that is on, or the last one: 'waking' or 'busy', when it began, and whether the server answered in the end.
export const wait = { why: 'waking', since: 0, ok: true }
const on = { page: 0, button: 0 } // parts of the page that are empty, and buttons that are busy, until the server answers
let late = 0 // how many answers are late right now
let over = 0 // when the last of them came
let heard = 0 // when the server last answered
let woke = 0 // when it last got up
const told = new Set()
const listen = (fn) => (told.add(fn), () => told.delete(fn))
const tell = () => told.forEach((fn) => fn())

// Call this when you ask the server for something, and what it returns when that is over: true if the server itself answered.
export function watch() {
  let counted = false
  const timer = setTimeout(() => {
    counted = true
    const now = Date.now()
    if (!late++ && now - over > LATE * 2) Object.assign(wait, { why: now - heard > ASLEEP || now - woke < 60_000 ? 'waking' : 'busy', since: now - LATE }) // else one wait after another: to a person that is one
    tell()
  }, LATE)
  return (answered) => {
    clearTimeout(timer)
    if (answered) {
      if (counted && wait.why === 'waking') woke = Date.now()
      heard = Date.now()
    }
    if (!counted) return
    wait.ok = answered
    if (!--late) over = Date.now()
    tell()
  }
}
export const useLate = () => useSyncExternalStore(listen, () => late > 0)

// What waits for the server: 'page' where there is nothing else to look at (the waiting place may cover it), 'button' where there
// is (a small note is enough). hold() starts it and returns how to end it.
export function hold(what) {
  on[what]++
  tell()
  return () => { on[what]--; tell() }
}
export const useStuck = (yes = true) => useEffect(() => (yes ? hold('page') : undefined), [yes])
export const useHeld = () => useSyncExternalStore(listen, () => (on.page ? 'page' : on.button ? 'button' : ''))
