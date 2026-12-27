// startsy world: telling others (founder, 2026-12-25: "he should have an option of posting it in startsy app with a default image of
// pixel form of his startup"). The picture and the words are shown first, so nobody posts something they have not seen.
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { Account } from './Crew'
import { pictureOf } from './art/picture'
import { addressOf, post, saying, share } from './share'
import { Btn, Icon, Sheet } from './ui'

export default function Tell({ s, what: about, last = 'Not now', toast, onClose }) { // what: see saying() in share.js
  const [what] = useState(about), opened = what === 'opened', { user } = useAuth(), [text, setText] = useState(() => saying(s, what)), [url, setUrl] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { let made; pictureOf(s, what).then((b) => setUrl(made = URL.createObjectURL(b))); return () => URL.revokeObjectURL(made) }, [s, what])
  const tell = async () => { setBusy(true); try { await post(s, what, user.username, text.trim()); toast('tick', 'Posted on startsy.'); onClose() } catch (e) { toast('close', e.message); setBusy(false) } }
  const send = async () => { const r = await share({ text, url: addressOf(user?.username), s, what }); if (r) toast(r === 'sent' ? 'tick' : 'copy', r === 'sent' ? 'Sent.' : 'Copied. Paste it into any chat.') }
  return (
    <Sheet title={opened ? `${s.name} is open` : 'Post on startsy'} onClose={onClose} picture={<div className="flex justify-center bg-night" style={{ height: 'min(400px, 42svh)' }}>{url && <img src={url} alt={`${s.name}, drawn as a pixel model`} className="h-full w-auto" />}</div>}>
      {user ? <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} aria-label="The words of your post" className="field resize-none !rounded-2xl text-sm" /> : opened ? <p className="text-soft">Tell somebody you know: with a friend next door you both get a head start.</p> : <Account>Posting on startsy needs an account. It is free, and your startup comes along.</Account>}
      {user ? <Btn className="w-full" disabled={busy || !text.trim()} data-cta="world_posted" onClick={tell}><Icon name="share" size={18} />{busy ? 'Posting it…' : 'Post it on startsy'}</Btn> : opened && <Btn className="w-full" onClick={onClose}>{last}</Btn>}
      <Btn tone="quiet" className="w-full" data-cta="world_invite" onClick={send}><Icon name="send" size={18} />Send to friends</Btn>
      {(user || !opened) && <Btn tone="quiet" className="w-full" onClick={onClose}>{last}</Btn>}
    </Sheet>
  )
}
