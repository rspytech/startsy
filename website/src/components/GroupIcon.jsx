// The round picture for a group chat (groups have no photo).
import { Users } from 'lucide-react'

export default function GroupIcon({ size = 44 }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className="inline-grid shrink-0 place-items-center rounded-full bg-raised text-soft">
      <Users size={size * 0.45} strokeWidth={1.75} />
    </span>
  )
}
