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

for (const r of ['blog', 'login', 'signup', 'forgot', 'privacy', 'terms', 'unsubscribe', 'home', 'hq', 'messages', 'notifications', 'settings', 'admin']) write(r, html)
fs.writeFileSync(path.join(dist, '404.html'), html)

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
    const url = `${SITE}/blog/${post.slug}`
    const image = post.images?.[0] || `${SITE}/logo.png`
    const tags = [
      `<link rel="canonical" href="${esc(url)}" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      `<meta property="og:site_name" content="startsy" />`,
      `<meta name="twitter:card" content="${post.images?.[0] ? 'summary_large_image' : 'summary'}" />`,
      `<meta name="twitter:title" content="${esc(post.title)}" />`,
      `<meta name="twitter:description" content="${esc(desc)}" />`,
      `<meta name="twitter:image" content="${esc(image)}" />`,
    ].join('\n    ')
    const page = html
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
  const urls = ['', 'blog', 'privacy', 'terms', 'signup', ...list.map((p) => `blog/${p.slug}`)]
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}\n</urlset>\n`)
  console.log(`postbuild: ${list.length} article pages`)
} catch (e) {
  console.warn(`postbuild: articles skipped (${e.message}); they still work through 404.html`)
}
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /unsubscribe\nSitemap: ${SITE}/sitemap.xml\n`)
