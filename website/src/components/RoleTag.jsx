// The role tag beside a member's name, with their level from the levels game (/search): "L2 Founder · L1 Builder".
// Level 1 keeps the tag's own colour, level 2 is startsy green, level 3 gold (founder, 2026-12-21). No level: "Founder".
const TONE = { 2: 'text-go', 3: 'text-gold' }
const NAME = { founder: 'Founder', builder: 'Builder' }

export const levelTone = (level) => TONE[level] || ''

export function roleParts(user) {
  return ['founder', 'builder'].filter((r) => user?.roles?.includes(r)).map((r) => {
    const level = user.levels?.[r] || 0
    return { role: r, level, text: `${level ? `L${level} ` : ''}${NAME[r]}` }
  })
}

export default function RoleTag({ user }) {
  const parts = roleParts(user)
  if (!parts.length) return null
  return parts.map((p, i) => (
    <span key={p.role}>
      {i > 0 && ' · '}
      <span className={p.level > 1 ? `font-medium ${TONE[p.level]}` : ''}>{p.text}</span>
    </span>
  ))
}
