// Frame for log in, sign up and password reset: logo, one focused column, a way back.
import { Logo } from './ui'

export default function AuthFrame({ title, intro, step, top, children, below }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6"><Logo /></header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-4 pb-16 pt-6 sm:pt-12">
        {top}
        {step && <p className="tnum mb-3 text-sm text-muted">Step {step[0]} of {step[1]}</p>}
        <h1 className="font-display text-3xl text-ink">{title}</h1>
        {intro && <p className="mt-2 text-soft">{intro}</p>}
        <div className="mt-8">{children}</div>
        {below && <div className="mt-8 text-sm text-muted">{below}</div>}
      </main>
    </div>
  )
}
