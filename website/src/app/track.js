// PMF events. Does nothing until an analytics tool is chosen (see MORNING_REPORT "Needs your decision").
// shortcut: logs in dev only; wire a provider here once picked.
export function track(event, props = {}) {
  if (import.meta.env.DEV) console.debug('[track]', event, props)
}

// "Send feedback" link target; set VITE_FEEDBACK_URL at build time.
export const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || ''
