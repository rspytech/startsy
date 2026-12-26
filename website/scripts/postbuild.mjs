// After `vite build`: makes startsy.in work on GitHub Pages, which only serves files.
// 1. Every fixed address (/blog, /signup, /home, ...) gets its own copy of index.html, so it loads with
//    status 200 instead of going through the 404 page.
// 2. Every public article gets /blog/<slug>/index.html with its own title, description and text, so search
//    engines and link previews see the article. (New articles work at once through 404.html and get their own
//    file at the next publish.)
// 3. 404.html = the app, which shows the right page for any other address (/post/..., /u/..., /admin/...).
// The website's server sleeps on Render's free plan, so this first wakes it (up to ~3 minutes) before asking
// for the articles. Before 2026-12-06 it gave up too early, so article pages were missing and answered 404.
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const api = (process.env.VITE_API_URL || 'https://startsy-web.onrender.com').replace(/\/$/, '') + '/web/v1'
const SITE = (process.env.SITE_URL || 'https://www.startsy.in').replace(/\/$/, '') // the address GitHub Pages serves
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const write = (route, content) => {
  const dir = path.join(dist, route)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), content)
}

// Search engines (2026-12-17): each page gets its own title, description and address (canonical), and pages that
// only work for members are kept out of search results (noindex). Addresses end in "/" because GitHub Pages
// redirects /blog to /blog/.
function withMeta(page, { title, desc, route, noindex, image }) {
  const url = `${SITE}/${route ? `${route}/` : ''}`
  let out = page
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${esc(url)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${esc(url)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(title)}"`)
  if (desc) out = out.replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`).replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(desc)}"`)
  if (image) out = out.replace(/(<meta property="og:image" content=")[^"]*"/, `$1${SITE}/${image}"`).replace('<meta name="twitter:card" content="summary" />', '<meta name="twitter:card" content="summary_large_image" />')
  if (noindex) out = out.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>')
  return out
}
const PAGES = {
  blog: { title: 'Blog · startsy', desc: "Articles from India's first-time founders and builders: what worked, what didn't, and what they would do again." },
  signup: { title: 'Join startsy', desc: "Join startsy free with your email. Meet India's first-time founders and the builders who join them, ask anything (anonymously if you like) and build your first team." },
  world: { title: 'startsy world: run a startup before you start one', desc: 'A free startup simulator game. Open a startup in one of 52 Indian cities, hire, advertise and raise money next to other founders. Fail here, not in real life.', image: 'world.png' }, // what a friend sees in a chat
  privacy: { title: 'Privacy policy · startsy', desc: 'What startsy collects, why, and how to have it removed.' },
  terms: { title: 'Terms of use · startsy', desc: 'The rules for using startsy.' },
  login: { title: 'Log in · startsy', noindex: true },
  forgot: { title: 'Reset your password · startsy', noindex: true },
  unsubscribe: { title: 'Unsubscribe · startsy', noindex: true },
}
for (const r of ['home', 'hq', 'messages', 'notifications', 'search', 'settings', 'feedback', 'admin', ...['product', 'marketing', 'finance', 'admin', 'india', 'friends', 'settings', 'new', 'me'].map((r) => `world/${r}`)]) PAGES[r] = { title: 'startsy', noindex: true }
for (const [r, meta] of Object.entries(PAGES)) write(r, withMeta(html, { ...meta, route: r }))
fs.writeFileSync(path.join(dist, '404.html'), html)

// The home page: readable words for search engines and link previews before the app starts. The first screen
// looks like the app's own first frame (the green word on the dark hero), so nobody sees a flash; the app
// replaces all of it as soon as it starts.
const homeText = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#16181a"><p style="margin:0;font:700 12.9vw Poppins,Alata,system-ui,sans-serif;color:#04e065">startsy.</p></div>
      <main style="max-width:64rem;margin:0 auto;padding:6rem 1rem;color:#ccc;font-family:Roboto,system-ui,sans-serif">
        <h1>Starting made easy.</h1>
        <p>A great startup community shouldn't be hard to get into, or depend on who you know. startsy is India's most accessible startup community, where first-time founders and builders find each other and get to work.</p>
        <h2>Learn from founders. Find builders for your first team.</h2><p>Follow the people you rate. Once they follow back, message them.</p>
        <h2>Post your idea. Ask anything. Anonymously, if you like.</h2><p>Straight answers from founders who've been there.</p>
        <h2>Run your startup from one HQ.</h2><p>Team, tasks, reviews and a ship log, all in one place.</p>
        <h2>Run a startup before you start one.</h2><p>startsy world is a free startup simulator game: fail here, not in real life. Open a startup in one of 52 cities, from a cloud kitchen to a space company. Make products, hire people, do your marketing, read your books, take investors in, and see on the map of India what other founders build.</p>
        <p><a href="/signup/">Join startsy</a> · <a href="/world/">Play startsy world</a> · <a href="/login/">Log in</a> · <a href="/blog/">Read the blog</a></p>
      </main>`
fs.writeFileSync(path.join(dist, 'index.html'), html.replace('<div id="root"></div>', `<div id="root">${homeText}</div>`))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function wakeServer() {
  for (let i = 1; i <= 6; i++) {
    try {
      const res = await fetch(`${api}/health`, { signal: AbortSignal.timeout(60_000) })
      if (res.ok) return
    } catch { /* still waking */ }
    console.log(`postbuild: waiting for the server to wake (try ${i} of 6)`)
    await sleep(10_000)
  }
  throw new Error('the server did not wake up')
}

async function getJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(90_000) })
      if (res.ok) return res.json()
      if (res.status < 500) throw new Error(`HTTP ${res.status}`)
    } catch (e) {
      if (i === 2) throw e
    }
    await sleep(5_000)
  }
  throw new Error(`${url}: no answer`)
}

async function articles() {
  const all = []
  let cursor = ''
  for (let i = 0; i < 25; i++) {
    const d = await getJson(`${api}/articles?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)
    all.push(...d.posts)
    if (!d.nextCursor) break
    cursor = d.nextCursor
  }
  return all
}

try {
  await wakeServer()
  const list = await articles()
  for (const p of list) {
    const post = (await getJson(`${api}/articles/${encodeURIComponent(p.slug)}`)).post
    const desc = post.body.replace(/[#>*`_]/g, '').replace(/\s+/g, ' ').trim().slice(0, 155)
    const url = `${SITE}/blog/${post.slug}/`
    const image = post.images?.[0] || `${SITE}/logo.png`
    const tags = [
      `<meta name="twitter:card" content="${post.images?.[0] ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${esc(post.title)}" />`,
      `<meta name="twitter:description" content="${esc(desc)}" />`,
      `<meta name="twitter:image" content="${esc(image)}" />`,
      `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: desc, image, url, datePublished: post.createdAt, dateModified: post.updatedAt || post.createdAt, publisher: { '@id': `${SITE}/#org` } }).replace(/</g, '\\u003c')}</script>`,
    ].join('\n    ')
    const page = html
      .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${esc(url)}"`)
      .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${esc(url)}"`)
      .replace('<meta property="og:type" content="website" />', '<meta property="og:type" content="article" />')
      .replace(/<meta name="twitter:card"[^>]*>\n\s*/, '')
      .replace(/(<meta property="og:image" content=")[^"]*"/, `$1${esc(image)}"`)
      .replace('</head>', `  ${tags}\n  </head>`)
      .replace(/<title>.*?<\/title>/, `<title>${esc(post.title)} · startsy</title>`)
      .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`)
      .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(post.title)}"`)
      .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(desc)}"`)
      // Readable text for crawlers; the app replaces it as soon as it starts.
      .replace('<div id="root"></div>', `<div id="root"><article><h1>${esc(post.title)}</h1>${post.body.split(/\n{2,}/).map((b) => `<p>${esc(b)}</p>`).join('')}</article></div>`)
    write(path.join('blog', p.slug), page)
  }
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '')
  const urls = [['', day(Date.now())], ['blog/', day(list[0]?.createdAt)], ['signup/'], ['world/'], ['privacy/'], ['terms/'], ...list.map((p) => [`blog/${p.slug}/`, day(p.updatedAt || p.createdAt)])]
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `  <url><loc>${SITE}/${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`)
  console.log(`postbuild: ${list.length} article pages`)
} catch (e) {
  console.warn(`postbuild: articles skipped (${e.message}); they still work through 404.html`)
}
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /unsubscribe\nSitemap: ${SITE}/sitemap.xml\n`)
