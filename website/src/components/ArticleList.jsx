// A ruled list of articles (landing page and /blog). Titles lead; meta is quiet.
import { Link } from 'react-router-dom'
import { BadgeCheck } from 'lucide-react'
import { plain } from '../lib/markdown'
import { fullDate, readingMinutes } from '../lib/format'

export function ArticleRow({ post, big = false }) {
  return (
    <li className="border-t border-line first:border-t-0">
      <Link to={`/blog/${post.slug}`} className="group block py-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted">
          {post.isOfficial && <span className="inline-flex items-center gap-1 text-go"><BadgeCheck size={14} aria-hidden="true" />From Startsy</span>}
          <span>{post.author?.name || post.author?.username}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.createdAt}>{fullDate(post.createdAt)}</time>
          <span aria-hidden="true">·</span>
          <span>{readingMinutes(post.body)} min read</span>
        </div>
        <h3 className={`mt-2 font-display text-ink transition-colors group-hover:text-go ${big ? 'text-2xl sm:text-[1.75rem]' : 'text-xl'}`}>{post.title}</h3>
        <p className="mt-2 line-clamp-2 max-w-[68ch] text-soft">{plain(post.body).slice(0, 220)}</p>
      </Link>
    </li>
  )
}

export function ArticleSkeleton({ count = 3 }) {
  return (
    <ul aria-busy="true" aria-label="Loading articles">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="space-y-3 border-t border-line py-6 first:border-t-0">
          <div className="skel h-3 w-48" /><div className="skel h-5 w-3/4" /><div className="skel h-3 w-full" />
        </li>
      ))}
    </ul>
  )
}
