// After `vite build`: makes startsy.in work on GitHub Pages, which only serves files.
// 1. Every fixed address (/blog, /signup, /home, ...) gets its own copy of index.html, so it loads with
//    status 200 instead of going through the 404 page.
// 2. Every public article gets /blog/<slug>/index.html with its own title, description and text, so search
//    engines and link previews see the article. (New articles work at once through 404.html and get their own
//    file at the next publish.)
// 3. 404.html = the app, which shows the right page for any other address (/post/..., /u/..., /admin/...).
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const api = (process.env.VITE_API_URL || 'https://startsy-web.onrender.com').replace(/\/$/, '') + '/web/v1'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const write = (route, content) => {
  const dir = path.join(dist, route)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), content)
}

for (const r of ['blog', 'login', 'signup', 'forgot', 'privacy', 'terms', 'home', 'messages', 'notifications', 'settings', 'admin']) write(r, html)
fs.writeFileSync(path.join(dist, '404.html'), html)

async function articles() {
  const all = []
  let cursor = ''
  for (let i = 0; i < 25; i++) {
    const res = await fetch(`${api}/articles?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { signal: AbortSignal.timeout(90_000) })
    if (!res.ok) throw new Error(`articles: HTTP ${res.status}`)
    const d = await res.json()
    all.push(...d.posts)
    if (!d.nextCursor) break
    cursor = d.nextCursor
  }
  return all
}

try {
  const list = await articles()
  for (const p of list) {
    const full = await (await fetch(`${api}/articles/${encodeURIComponent(p.slug)}`)).json()
    const post = full.post
    const desc = post.body.replace(/[#>*`_]/g, '').replace(/\s+/g, ' ').trim().slice(0, 155)
    const page = html
      .replace(/<title>.*?<\/title>/, `<title>${esc(post.title)} · startsy</title>`)
      .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`)
      .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(post.title)}"`)
      .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(desc)}"`)
      // Readable text for crawlers; the app replaces it as soon as it starts.
      .replace('<div id="root"></div>', `<div id="root"><article><h1>${esc(post.title)}</h1>${post.body.split(/\n{2,}/).map((b) => `<p>${esc(b)}</p>`).join('')}</article></div>`)
    write(path.join('blog', p.slug), page)
  }
  const urls = ['', 'blog', 'privacy', 'terms', 'signup', ...list.map((p) => `blog/${p.slug}`)]
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>https://startsy.in/${u}</loc></url>`).join('\n')}\n</urlset>\n`)
  console.log(`postbuild: ${list.length} article pages`)
} catch (e) {
  console.warn(`postbuild: articles skipped (${e.message}); they still work through 404.html`)
}
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin-legacy\nSitemap: https://startsy.in/sitemap.xml\n')
