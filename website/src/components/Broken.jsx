// A page that breaks would leave a black screen. When only its file did not arrive (a weak connection, or a tab from before a release,
// whose files are gone by now) the site is loaded again, up to three times. Anything else says so, with the reason in small, so that a
// screenshot is enough to find it: the owner's own browser is not in Admin -> Insights. inside: only this part broke, what is around it goes on.
import { Component } from 'react'
import { trackError } from '../lib/track'
import { ErrorState, Spinner } from './ui'

const GONE = Object.assign(new Error('The page did not arrive. Check your connection and try again.'), { status: 0 })
const BROKE = new Error('Something on this page broke. Loading it again usually helps.')
const KEY = 'startsy.again', TRIES = 3
const again = () => { try { const x = JSON.parse(sessionStorage.getItem(KEY)); return Date.now() - x.at < 60_000 ? x.n : 0 } catch { return 0 } }

export default class Broken extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { const gone = /dynamically imported|module script|preload/i.test(error?.message); return { error, gone, wait: gone && again() < TRIES } }
  componentDidCatch(error) {
    trackError(error?.message)
    if (!this.state.wait) return
    const n = again()
    sessionStorage.setItem(KEY, JSON.stringify({ n: n + 1, at: Date.now() }))
    setTimeout(() => window.location.reload(), n * 2000)
  }
  render() {
    const { error, gone, wait } = this.state, { inside, children } = this.props
    if (!error) return children
    const retry = () => (inside ? this.setState({ error: null }) : window.location.reload())
    return (
      <main className={`grid place-items-center ${inside ? 'w-page' : 'min-h-dvh'}`}>
        {wait ? <Spinner /> : <div><ErrorState error={gone ? GONE : BROKE} onRetry={retry} />{!gone && <p className="mx-auto -mt-8 max-w-sm break-words px-6 text-center text-xs text-muted">{String(error.message || error).slice(0, 160)}</p>}</div>}
      </main>
    )
  }
}
