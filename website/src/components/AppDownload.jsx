// "Download the Android app": shown once the owner has put an APK in Admin -> App. Pressing it goes through our
// server (GET /web/v1/app/download), which counts the download for Admin -> Insights and hands over the APK file,
// so the phone starts downloading at once. Hidden on iPhones and iPads (they cannot install an APK).
import { Download } from 'lucide-react'
import { downloadUrl } from '../lib/track'
import { useLoad } from './ui'

const apple = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export default function AppDownload({ className = '', from, children = 'Download the Android app' }) {
  const { data } = useLoad('/app/version')
  if (!data?.url || apple()) return null
  return (
    <a href={downloadUrl(from)} className={className} rel="nofollow">
      <Download size={18} aria-hidden="true" /> {children}
    </a>
  )
}
