// startsy.in: who Startsy is for, the two ways in (Founder, Builder), how it works, and real recent articles.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useLoad, useTitle } from '../../components/ui'
import { ArticleRow, ArticleSkeleton } from '../../components/ArticleList'

const STEPS = [
  ['Sign up in two minutes', 'Your email, a 6-digit code, a password. Then tell us if you are building, joining, or both.'],
  ['Show what you bring', 'Founders add their startup and its stage. Builders add their skills, their hours a week and one link that proves it.'],
  ['Ask, share, write', 'Post what you are working on, ask the question you would not ask in class (anonymously if you like), or write up what worked.'],
]

function RoleDoor({ to, who, line }) {
  return (
    <Link to={to} className="group flex items-center justify-between gap-4 rounded-xl border border-line-strong px-5 py-4 transition-colors hover:border-go hover:bg-surface">
      <span>
        <span className="block font-display text-lg text-ink">{who}</span>
        <span className="block text-sm text-muted">{line}</span>
      </span>
      <ArrowRight size={20} className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-go" aria-hidden="true" />
    </Link>
  )
}

export default function Landing() {
  useTitle(null)
  const { status } = useAuth()
  const articles = useLoad(() => api('/articles?limit=3', { auth: false }), [])
  const posts = articles.data?.posts || []

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-20 lg:pb-24">
        <h1 className="rise max-w-[18ch] font-display text-[2.4rem] leading-[1.08] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.5rem]">
          The network for India's first-time founders <span className="text-go">and the builders who join them.</span>
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg text-soft">
          For students and first-time founders: ask what you're stuck on, share what you're building, and meet the people who will build it with you.
        </p>
        {status === 'in' ? (
          <Link to="/home" className="btn btn-go mt-8 h-12 px-6 text-base">Open the Community</Link>
        ) : (
          <div className="mt-9 grid max-w-2xl gap-3 sm:grid-cols-2">
            <RoleDoor to="/signup?role=founder" who="I'm building something" line="Join as a Founder" />
            <RoleDoor to="/signup?role=builder" who="I want to join a startup" line="Join as a Builder" />
          </div>
        )}
        {status !== 'in' && <p className="mt-4 text-sm text-muted">Both? You can pick both. Already a member? <Link to="/login" className="text-ink underline">Log in</Link></p>}
      </section>

      <section aria-labelledby="how" className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr] lg:py-20">
          <h2 id="how" className="font-display text-3xl text-ink">How it works</h2>
          <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="tnum font-display text-go" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-2 text-lg font-medium text-ink">{title}</h3>
                <p className="mt-2 text-soft">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="reading" className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_2fr] lg:py-20">
          <div>
            <h2 id="reading" className="font-display text-3xl text-ink">From the Community</h2>
            <p className="mt-3 max-w-[34ch] text-muted">What founders and builders on Startsy have written down. Free to read, no account needed.</p>
            <Link to="/blog" className="mt-5 inline-flex items-center gap-1.5 text-go hover:underline">All articles <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div>
            {articles.loading ? (
              <ArticleSkeleton />
            ) : posts.length ? (
              <ul>{posts.map((p) => <ArticleRow key={p.id} post={p} />)}</ul>
            ) : (
              <p className="border-t border-line py-6 text-muted">
                {articles.error ? 'Articles could not load right now.' : 'The first articles are being written. Join and write one.'}
              </p>
            )}
          </div>
        </div>
      </section>

      {status !== 'in' && (
        <section className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="max-w-[26ch] font-display text-2xl text-ink sm:text-3xl">Start with one question. It takes two minutes.</p>
            <Link to="/signup" className="btn btn-go h-12 px-6 text-base">Create your account</Link>
          </div>
        </section>
      )}
    </>
  )
}
