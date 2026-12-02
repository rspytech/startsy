// Your job posts and who applied (the app's Jobposted + Applicant screens).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase } from 'lucide-react'
import { api, ApiError } from '../api'
import { Avatar, Button, EmptyState, ErrorState, Skeleton, timeAgo } from '../ui'

function Applicants({ jobId, applicantIds }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/posts/getAppliedJobApplicants', { method: 'POST', body: { jobId, jobPostIds: applicantIds } }).then((d) => setList(d.data || []), (e) => setError(e.message))
  }, [jobId])
  if (error) return <p className="mt-2 text-sm text-alert">{error}</p>
  if (!list) return <Skeleton className="mt-3 h-12" />
  if (!list.length) return <p className="mt-3 text-sm text-muted">No applications yet.</p>
  return (
    <ul className="mt-3 space-y-3">
      {list.map((a) => (
        <li key={a._id} className="rounded-lg border border-line p-3">
          <Link to={`/u/${a.user_id?._id}`} className="flex items-center gap-3">
            <Avatar src={a.user_id?.profilePhoto} name={a.user_id?.userName} size={32} />
            <span className="text-ink">{a.user_id?.userName}</span>
            <span className="ml-auto text-[12px] text-muted">{timeAgo(a.createdAt)}</span>
          </Link>
          {a.userDescription && <p className="mt-2 whitespace-pre-line text-sm text-soft">{a.userDescription}</p>}
          {a.resume && /^https?:\/\//.test(a.resume) && <a href={a.resume} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-go hover:underline">Resume</a>}
          {a.user_id?.email && <p className="mt-1 text-[13px] text-muted">{a.user_id.email}{a.user_id.contactInfo ? ` · ${a.user_id.contactInfo}` : ''}</p>}
        </li>
      ))}
    </ul>
  )
}

export default function Jobs() {
  const [jobs, setJobs] = useState(null)
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const load = () => {
    setError('')
    api('/posts/getPostedJobs').then((d) => setJobs(d.data || []), (e) => (e instanceof ApiError && e.status === 404 ? setJobs([]) : setError(e.message)))
  }
  useEffect(load, [])

  if (error) return <ErrorState message={error} onRetry={load} />
  return (
    <section className="p-4">
      <h1 className="mb-4 font-display text-2xl text-ink">Your job posts</h1>
      {!jobs && <Skeleton className="h-20" />}
      {jobs?.length === 0 && <EmptyState title="No job posts yet"><Link to="/create" className="text-go hover:underline">Post a job</Link></EmptyState>}
      <ul className="space-y-3">
        {jobs?.map((p) => {
          const j = p.jobPosts || {}
          return (
            <li key={p._id} className="rounded-xl border border-line bg-surface p-4">
              <p className="flex items-center gap-2 font-medium text-ink"><Briefcase size={16} strokeWidth={1.75} />{j.role}</p>
              <p className="mt-1 text-[13px] text-muted">{[j.duration, j.pay, j.amount].filter(Boolean).join(' · ')} · {j.jobApplicants?.length || 0} applied</p>
              <Button variant="quiet" className="mt-3 py-1.5" aria-expanded={open === j._id} onClick={() => setOpen(open === j._id ? null : j._id)}>
                {open === j._id ? 'Hide applicants' : 'View applicants'}
              </Button>
              {open === j._id && <Applicants jobId={j._id} applicantIds={j.jobApplicants || []} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
