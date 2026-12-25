// /privacy and /terms. DRAFTS written in plain English; they need a lawyer's review before being relied on.
import { useTitle } from '../../components/ui'

const UPDATED = '25 December 2026'

const PAGES = {
  privacy: {
    title: 'Privacy policy',
    sections: [
      ['Who we are', 'startsy is run by RSPY Tech in India. Contact: teamstartsy@gmail.com.'],
      ['What we collect', 'Your email address and a scrambled (hashed) form of your password; what you put in your profile (name, username, college or city, bio, links, startup details or skills); what you post, comment, upvote and report; the feedback you send us; and basic records of when you sign in and use the site.'],
      ['Why', 'To run your account and the Community, show your public profile and posts, send you sign-up and password-reset codes, keep the Community safe (moderation and abuse limits), and understand how the site is used.'],
      ['What is public', 'Your profile (not your email), your posts, comments and articles. A short preview of the latest posts and questions, showing only the author’s first name and role, appears on the startsy.in home page for visitors. If you post a question or comment anonymously, other members do not see who you are; startsy admins can, for moderation only.'],
      ['How we count visits', 'startsy counts visits itself, without any outside analytics company: which pages are opened, how long they stay on screen and how far people scroll, which buttons are pressed, the steps of sign-up, and error messages shown. A random number kept in your browser tells one visitor from another, and the site that sent you (for example Instagram) is noted, as is which of our own shared links you opened. We do not store your IP address or use other companies’ cookies, and visit records are deleted after 90 days. If your browser sends Do Not Track or Global Privacy Control, none of this is recorded.'],
      ['startsy world', 'When you play startsy world we keep your startup and what you do in it, what stays with you when it ends (reputation and badges), the days you played, who invited whom, the cheers and deals between you and other players, and what you write to the startsy fund, with our answer. Everybody can see your startup, also without an account: its name, business, cities, team size, stage, rating, badges, what it is worth and earns and its place in the rankings, next to your name and username. Only you and startsy see its cash, costs and loans. Your browser keeps a copy of your game, so that it opens at once, and your best round at Dot’s chai stall. If you play without an account, your startup stays in your browser until you save it with one. We also still keep what the first version of the game stored for a few days in December 2026. It is no longer shown, and it goes when your account goes.'],
      ['The earlier game on the home page', 'Until December 2026 the home page had a short game with a ranking. We still keep its answers, scores, times and the names typed before playing, with a random number from the browser. They are no longer shown on the site, and we delete yours if you ask.'],
      ['Who we share it with', 'We do not sell your data. We use service providers to run the site: MongoDB Atlas (database), Render (server), GitHub Pages (website), Cloudinary (images), and Brevo and Google’s Gmail (email delivery). They only process data to provide their service to us.'],
      ['How long we keep it', 'While your account exists. Removed posts are kept hidden for moderation records. Ask us to delete your account and we will remove your personal data, except where the law requires us to keep it.'],
      ['Your choices', 'We may email you about activity on your profile and new posts. You can stop any kind of email with the unsubscribe link in it. You can edit your profile any time, delete your posts and comments, and ask for a copy or deletion of your data by writing to teamstartsy@gmail.com.'],
      ['Security', 'Passwords are stored hashed, connections are encrypted (HTTPS), and sign-in codes expire after 10 minutes. No system is perfectly secure; tell us at once if you think your account was misused.'],
      ['Children', 'startsy is for people aged 18 and over.'],
      ['Changes', 'If we change this policy we will update this page and the date below, and tell members about important changes.'],
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      ['Using startsy', 'startsy is a community for founders and builders. You must be 18 or older and give a real email address. One account per person.'],
      ['Your content', 'You own what you post. By posting you allow startsy to show it on the site and in previews of it. Articles are public on the web.'],
      ['Community rules', 'Be honest and respectful. No harassment, hate, spam, scams, impersonation, illegal content, or sharing other people\'s private information. Do not use anonymous posting to attack anyone.'],
      ['startsy world', 'startsy world is a game. Its S bills, shares, loans and deals are made up: they are worth nothing outside the game, can’t be bought, sold or exchanged, and win no prizes. The S Bank, the S Tax and everything else with an S are made up too, so nothing in the game is advice on real money, taxes or laws. Keep names respectful. We can take a name away.'],
      ['Moderation', 'Members can report content. Content reported by several people is hidden until an admin reviews it. We may remove content or suspend accounts that break these rules.'],
      ['No advice', 'Posts are members\' opinions, not legal, financial or investment advice. Check things yourself before relying on them.'],
      ['Availability', 'We try to keep startsy running but cannot promise it will always be available or error-free.'],
      ['Liability', 'To the extent the law allows, startsy is not responsible for losses arising from your use of the site or from other members\' content or actions.'],
      ['Ending', 'You can stop using startsy at any time and ask us to delete your account. We may close accounts that break these terms.'],
      ['Law', 'These terms are governed by the laws of India.'],
      ['Contact', 'teamstartsy@gmail.com'],
    ],
  },
}

export default function Legal({ page }) {
  const p = PAGES[page]
  useTitle(p.title)
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-14">
      <p className="mb-6 rounded-lg border border-line-strong px-4 py-3 text-sm text-soft">Draft, under review. This page is a plain-English draft and has not yet been reviewed by a lawyer.</p>
      <h1 className="font-display text-4xl text-ink">{p.title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>
      <div className="prose-startsy mt-8">
        {p.sections.map(([h, t]) => (
          <section key={h}><h2>{h}</h2><p>{t}</p></section>
        ))}
      </div>
    </div>
  )
}
