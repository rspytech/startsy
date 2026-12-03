// A small, safe markdown renderer. It builds React elements (never HTML strings), so nothing a person types
// can run as code. Supports: ## and ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*,
// `code`, [text](https://link) and bare https:// links.
const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`/g

function inline(text, keyBase) {
  const out = []
  let last = 0
  let m
  let i = 0
  LINK.lastIndex = 0
  while ((m = LINK.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = `${keyBase}-${i++}`
    if (m[1]) out.push(<a key={k} href={m[2]} target="_blank" rel="noopener noreferrer nofollow">{m[1]}</a>)
    else if (m[3]) out.push(<a key={k} href={m[3]} target="_blank" rel="noopener noreferrer nofollow">{m[3].replace(/^https?:\/\//, '')}</a>)
    else if (m[4]) out.push(<strong key={k}>{m[4]}</strong>)
    else if (m[5]) out.push(<em key={k}>{m[5]}</em>)
    else if (m[6]) out.push(<code key={k}>{m[6]}</code>)
    last = LINK.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text = '', className = '' }) {
  const blocks = []
  const lines = String(text).replace(/\r\n/g, '\n').split('\n')
  let para = []
  let list = null
  const flushPara = () => { if (para.length) blocks.push({ t: 'p', text: para.join(' ') }); para = [] }
  const flushList = () => { if (list) blocks.push(list); list = null }
  for (const raw of lines) {
    const line = raw.trimEnd()
    let m
    if (!line.trim()) { flushPara(); flushList(); continue }
    if ((m = line.match(/^(#{2,3})\s+(.*)/))) { flushPara(); flushList(); blocks.push({ t: m[1].length === 2 ? 'h2' : 'h3', text: m[2] }); continue }
    if ((m = line.match(/^#\s+(.*)/))) { flushPara(); flushList(); blocks.push({ t: 'h2', text: m[1] }); continue }
    if ((m = line.match(/^\s*[-*]\s+(.*)/))) { flushPara(); if (list?.t !== 'ul') { flushList(); list = { t: 'ul', items: [] } } list.items.push(m[1]); continue }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { flushPara(); if (list?.t !== 'ol') { flushList(); list = { t: 'ol', items: [] } } list.items.push(m[1]); continue }
    if ((m = line.match(/^>\s?(.*)/))) { flushPara(); flushList(); blocks.push({ t: 'q', text: m[1] }); continue }
    flushList()
    para.push(line.trim())
  }
  flushPara()
  flushList()
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        if (b.t === 'ul' || b.t === 'ol') {
          const L = b.t
          return <L key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</L>
        }
        const Tag = { p: 'p', h2: 'h2', h3: 'h3', q: 'blockquote' }[b.t]
        return <Tag key={i}>{inline(b.text, i)}</Tag>
      })}
    </div>
  )
}

// Plain-text preview (for cards and meta descriptions).
export const plain = (text = '') => text.replace(/[#>*`_]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim()
